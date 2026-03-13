import {
  PageInfoInput,
  DesignType,
  DesignUnit,
  PixelDensityUnit,
  EditorType,
  ImportDesignMetaInput,
  ImportDesignDetailsInput,
  ImportPageSectionInput,
  SavePageSectionInput,
  ImportDesign2Input,
  DesignDetails,
  AssetType,
  AssetSubType,
} from "@shared/API";
import {
  AssetBySrc,
  DataInfoConvertToMasterElement,
  FabricObject,
  ImportDesignData,
  ResultPusherAssetUpload,
} from "@imports/types";
import {
  MasterElement,
  MasterPageStorage,
  MasterBackgroundElement,
} from '@imports/types/master-page-data';
import { BackgroundType } from '@imports/types/fabric-data';
import { replacer } from "@shared/helpers/mdoStringify";
import { encryptData } from '@shared/helpers/crypto';
import DesignApi from '@imports/api/designApi';
import ImportAssetService from "@imports/services/importAssetService";
import MasterElementConverter from "@imports/services/converter/masterElementConverter";
import PusherService from '@shared/services/pusher';

export default class ImportDesignService {
  private orgId: string;
  private designDataInput: ImportDesignData;

  constructor(orgId: string, designDataInput: ImportDesignData) {
    this.orgId = orgId;
    this.designDataInput = designDataInput;
  }

  private async convertToMasterElement(
    fabricObject: FabricObject,
    dataInfo: DataInfoConvertToMasterElement,
  ) {
    let object: MasterElement | undefined;
    const masterElementConverter = new MasterElementConverter(fabricObject, dataInfo);

    if (fabricObject.clipPath) {
      const object = await masterElementConverter.convertClipPathToMasterClippingElement();
      return object;
    }

    switch (fabricObject.type) {
      case 'textbox':
      case 'i-text':
      case 'text':
        object = await masterElementConverter.convertToMasterTextboxElement();
        break;
      case 'image':
      case 'svg':
        object = await masterElementConverter.convertMasterImageElement();
        break;
      case 'path':
        object = await masterElementConverter.convertPathTypeToMasterSvgElement();
        break;
      case 'shape':
        object = await masterElementConverter.convertShapeTypeToMasterShapeElement();
        break;
      default:
        console.log(`${fabricObject.type} not found`);
        break;
    }
    return object;
  }
  
  async getMasterBackgroundElement(input: {
    backgroundColor: string;
    sectionIndex: number;
    width: number;
    height: number;
  }) {
    const typeBackground: BackgroundType = 'color';
    const backgroundElement: MasterBackgroundElement = {
      name: 'Background',
      type: 'background',
      elementKey: `bg-${input.sectionIndex}`,
      typeBackground,
      sectionIndex: input.sectionIndex,
      left: 0,
      top: 0,
      visible: true,
      selectable: true,
      fill: input.backgroundColor,
      asset: undefined,
      assetConfigs: [],
      behavior: 'fill-canvas',
      width: input.width,
      height: input.height,
      tileSize: 100,
      scaleX: 1,
      scaleY: 1,
      backstage: {
        fill: {
          enabled: true,
          value: input.backgroundColor,
        },
      },
    };
  
    return backgroundElement;
  }

  private async getPayloadOfPageData(dataPageInfo: DataInfoConvertToMasterElement) {
    const { pageId, objects } = dataPageInfo;
    const orderArray: string[] = [];
    const objectMap = new Map<string, MasterElement>();
    for (const fabricObject of objects) {
      let masterElement = await this.convertToMasterElement(fabricObject, dataPageInfo);
      if (masterElement) {
        masterElement = { ...masterElement, sectionIndex: dataPageInfo.sectionIndex };
        orderArray.push(masterElement.elementKey);
        objectMap.set(masterElement.elementKey, masterElement);
      }
    }
  
    if (dataPageInfo.backgroundColor) {
      const backgroundObject = await this.getMasterBackgroundElement({
        backgroundColor: dataPageInfo.backgroundColor,
        sectionIndex: dataPageInfo.sectionIndex,
        width: dataPageInfo.sectionPageWidth,
        height: dataPageInfo.sectionPageHeight,
      });
      orderArray.unshift(backgroundObject.elementKey);
      objectMap.set(backgroundObject.elementKey, backgroundObject);
    }

    const masterDesignStorage: MasterPageStorage = { orderArray, objectMap };
    const payload = JSON.stringify(masterDesignStorage, replacer);
    // console.log(payload, 'payload');
    const payloadEncrypt = encryptData(payload, this.orgId);
    return {
      pageId,
      section: dataPageInfo.sectionIndex,
      payload: payloadEncrypt,
    };
  }

  private async getDesignPagesSections(assetBySrc: AssetBySrc) {
    const { pages } = this.designDataInput;
    const totalPage = pages.length
    const promisePayloadOfPages = [];
    const defaultPageWidth = pages[0].pageWidth;
    const defaultPageHeight = pages[0].pageHeight;
    for (let pageId = 1; pageId <= totalPage; pageId++) {
      const pageNum = pageId - 1;
      const pageInfo = pages[pageNum];
      const dataPageInfo: DataInfoConvertToMasterElement = {
        designName: this.designDataInput.designName,
        pageId,
        sectionPageWidth: defaultPageWidth,
        sectionPageHeight: defaultPageHeight,
        sectionIndex: 1,
        objects: pageInfo.objects,
        assetBySrc,
        backgroundColor: pageInfo.backgroundColor,
      };
      promisePayloadOfPages.push(this.getPayloadOfPageData(dataPageInfo));
    }
  
    const payloadOfPages = await Promise.all(promisePayloadOfPages);
    const payloadsGroup: { [key: string]: SavePageSectionInput[] | any } = [];
    for (const payload of payloadOfPages) {
      if (payloadsGroup[payload.pageId] === undefined) {
        payloadsGroup[payload.pageId] = [];
      }
      payloadsGroup[payload.pageId].push({
        section: payload.section,
        payload: payload.payload,
      });
    }
  
    const designPagesSections: ImportPageSectionInput[] = [];
    for (let pageId = 1; pageId <= totalPage; pageId++) {
      const pageSections = payloadsGroup[pageId] as SavePageSectionInput[];
      designPagesSections.push({
        pageId,
        pageSections,
      });
    }
    return designPagesSections;
  }

  public async importDesignData() {
    const { designName, pages, setId, checksum } = this.designDataInput;
    const allObjects = pages.flatMap((page) => page.objects);
    const displayUnit: DesignUnit = DesignUnit.inches;
    // console.log(`getListGraphicAndFontBySrc ${designName} | ${pages.length}`);
    const [graphicBySrc, fontBySrc] = await Promise.all([
      ImportAssetService.getListGraphicMapsFromObjects(this.orgId, allObjects),
      ImportAssetService.getListFontMapsFromObjects(this.orgId, allObjects),
    ]);
    // console.log(`getListGraphicAndFontBySrc ${designName} | ${pages.length}`);
    const assetBySrc = { ...graphicBySrc, ...fontBySrc };
    // console.log(JSON.stringify(assetBySrc), 'assetBySrc...');
    const customerFonts = Object.keys(fontBySrc).map(fontFamily => fontBySrc[fontFamily].assetId);
    const pageMap: PageInfoInput[] = [];
    for (let pageId = 1; pageId <= pages.length; pageId++) {
      pageMap.push({ pageId });
    }
  
    const designMeta: ImportDesignMetaInput = {
      designName,
      designType: DesignType.COMPOSITION,
      thumbnailFilePath: '',
      orgId: this.orgId,
      itemSets: setId ? [setId] : [],
    };

    const defaultPageWidth = pages[0].pageWidth;
    const defaultPageHeight = pages[0].pageHeight;
    const designDetailsInput: ImportDesignDetailsInput = {
      defaultPageRows: 1,
      defaultPageColumns: 1,
      defaultPageWidth: `${defaultPageWidth}`,
      defaultPageHeight: `${defaultPageHeight}`,
      defaultSectionWidth: Math.ceil(defaultPageWidth),
      defaultSectionHeight: Math.ceil(defaultPageHeight),
      defaultPageBleed: `37.5`,
      defaultDisplayPageBleed: false,
      displayUnit: displayUnit,
      pixelsPerUnit: 300,
      pixelDensityUnit: PixelDensityUnit.inches,
      editorType: EditorType.CANVAS,
      pageMap,
      customerFonts,
    };

    // console.log(JSON.stringify(designMeta), 'designMeta...');
    // console.log(JSON.stringify(designDetailsInput), 'designDetailsInput...');
    // console.log(JSON.stringify(assetBySrc), 'assetBySrc...');
    console.log(`getDesignPagesSections ${designName} | ${pages.length}`);
    const designPage: ImportPageSectionInput[] = await this.getDesignPagesSections(assetBySrc);
    console.log(`getDesignPagesSections ${designName} | ${pages.length}`);
    const inputImportDesign: ImportDesign2Input = {
      designMeta,
      designDetails: designDetailsInput,
      designPage,
    };
  
    const importDesign = await DesignApi.importDesign2(inputImportDesign);
    const designDetails = importDesign?.designDetails as unknown as DesignDetails;
    console.log(JSON.stringify(designDetails), 'designDetails...');
    const DESIGN_DEFAULT_THUMBNAIL = `${process.env.CORJL_ENV_DOMAIN}/cdn/images/thumbnails/DesignThumbnail.jpg`;
    const pusherData: ResultPusherAssetUpload = {
      status: { code: 200 },
      asset: {
        assetId: designDetails.designId,
        assetType: AssetType.DESIGN,
        name: designName,
        filename: designName,
        orgId: this.orgId,
        filePath: DESIGN_DEFAULT_THUMBNAIL,
        thumbnailFilePath: DESIGN_DEFAULT_THUMBNAIL,
        eTag: this.designDataInput.s3eTag,
        checksum,
        assetSubType: AssetSubType.IMAGE,
        createdAt: designDetails.createdAt,
        updatedAt: designDetails.updatedAt,
      },
    };

    await PusherService.trigger(this.orgId, `${AssetType.DESIGN}-uploaded`, pusherData);

    return importDesign?.designDetails as unknown as DesignDetails;
  }

}