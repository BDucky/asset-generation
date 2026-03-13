import { SQSEvent, Context } from "aws-lambda";
import { DesignVersionType, ListingDesignType, ListingVersionType } from "@shared/API";
import { GenerateListingThumb } from "@output/types";
import DesignApi from "@output/api/designApi";
import ListingApi from "@output/api/listingApi";
import { ListingDesign } from "@shared/API";
import { SentryService } from '@shared/services/sentry';

export const handler = SentryService.awsLambdaWrapHandler(async (event: SQSEvent, context: Context) => {
  console.log('Received event: ', JSON.stringify(event));
  await Promise.all(
    event.Records.map(async (record: any) => {
      const input: GenerateListingThumb = JSON.parse(record.body);
      console.log('Updating thumbnail for listing record: ', JSON.stringify(input));
      const action = 'listing-thumbnail';
      const transaction = SentryService.startTransaction(action);
      try {
        await updateListingThumbnail(input);
        console.log('Thumbnail update complete for listingId: ', input.listingId);
        transaction.finish();
      } catch (error) {
        SentryService.captureException(context, { error, input, action });
        transaction.finish();
      }
    })
  );
  console.log('Event complete');
});

const updateListingThumbnail = async (input: GenerateListingThumb) => {
  let designMap: string[] = input.designMap ?? [];
  if (designMap.length === 0) {
    console.log(`> DesignMap empty for listingId ${input.listingId}, no update performed`);
    return;
  }

  const designs: ListingDesign[] = input.designs?.items ?? [];
  const designIds = designs.filter(val => val.listingDesignType === ListingDesignType.EDITABLE).map(val => val.designId);
  if (designIds.length > 0) {
    designMap = designMap.filter(id => designIds.includes(id));
  }

  const listing = await ListingApi.getListing({
    listingId: input.listingId,
    listingVersionType: ListingVersionType.PUBLISHED,
    version: input.version,
  });
  if (!listing) {
    throw new Error(`Invalid response from ListingAPI: ${listing}`);
  }
  console.log('> Got response from ListingAPI.getListing: ', listing);

  const isCustomUploadedThumbnail = listing.listingThumbnail?.includes('/thumbs/listings');
  const isManuallySetCustomThumbnail = listing.listingThumbnail?.includes('?custom=true');
  if (isCustomUploadedThumbnail || isManuallySetCustomThumbnail) {
    // This when the user manually set a listing thumbnail beforehand
    console.log(`> Found custom thumbnail already set for listingId ${input.listingId}, no update performed`);
    return;
  }

  // Get the thumbnail for the first page of the first design in the listing, and use its thumbnail for the entire listing
  console.log(`> Fetching designPages for design ${designMap[0]}`);
  const designMeta = await DesignApi.getDesignMeta(designMap[0]);
  console.log('> Got response from DesignAPI.designMeta: ', JSON.stringify(designMeta));
  const newThumbnailPath = designMeta.thumbnailFilePath || null;
  if (!newThumbnailPath) {
    console.warn(`> No thumbnail path found for first page of design ${designMap[0]}. Listing thumbnail will be set to null`);
    //todo is there a better way to handle this? maybe try to get the thumbnail for another designMap item?
  }

  console.log(`> Updating listing ${input.listingId} with new thumbnail path: ${newThumbnailPath}`);
  const res = await ListingApi.updateListing({
    listingId: input.listingId,
    version: input.version,
    listingThumbnail: newThumbnailPath,
    skipUpdatedAt: true
  });
  console.log('> Got response from ListingAPI.updateListing: ', res);
}