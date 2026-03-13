import {
  IntegrationSource,
  AssetType,
  AssetSubType,
  SetType,
} from '@shared/API';

export type GraphQLResult<T> = {
  data: T;
};

export enum TypeUpload {
  JPG = 'jpg',
  JPEG = 'jpeg',
  PNG = 'png',
  HEIC = 'heic',
  HEIF = 'heif',
  SVG = 'svg',
  GIF = 'gif',
  ZIP = 'zip',
  TTF = 'ttf',
  WOFF = 'woff',
  WOFF2 = 'woff2',
  OTF = 'otf',
}

export type ShopIntegration = {
  integrationId: string;
  orgId: string;
  integrationUserId: string;
  source: IntegrationSource;
  credentials: {
    accessToken?: string;
    refreshToken?: string;
    shopifySigningKey?: string;
    consumerKey?: string;
    consumerSecret?: string;
    expirationTime?: string;
  }
  attributes: {
    shopId: string;
    shopName: string;
    shopUrl: string;
    shopLogo?: string | null;
  };
  old?: {
    accessToken?: string;
    consumerKey?: string;
    consumerSecret?: string;
    shopName: string;
    shopUrl: string;
  };
  createdAt: string;
};

export type MetaDataUploadAsset = {
  // if orgId starts with “GS”, then the pusher event will be sent to a channel that is the cognito user id
  user_id: string;
  org_id: string;
  asset_type: AssetType;
  asset_sub_type?: AssetSubType;
  set_id?: string;
  set_type?: SetType;
  channel_key: string;
  tags?: string;
  replace_asset_id?: string;
  corjl1_asset_id?: string;
  corjl1_user_id?: string;
  name?: string;
  source?: string;
  corjl_version?: string;
  data_sources: 'System' | 'Designer';
  created_at?: string;
  updated_at?: string;
  e_tag?: string;
  watermark_type?: 'IMAGE' | 'TEXT';
  watermark_url?: string;
  watermark_text?: string;
  uuid_frontend_asset_id?: string;
  no_notify?: string;
  is_convert_to_shape?: string;
  corjl1_asset_type?: string;
  asset_version?: string;
  is_import?: boolean;
  keywords?: string;
  original_file?: string; // JSON.stringify(OriginalFileMetadata)
};