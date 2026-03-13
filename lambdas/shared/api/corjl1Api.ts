import fetch from 'node-fetch';
import { AssetType, AssetSubType } from '@shared/API';

export default class Corjl1Api {
  static async updateAssetIdForCorjl1(assetId: number, input: {
    orgId: string;
    userId: number;
    corjl2AssetId: string;
    assetType: AssetType;
    assetSubType?: AssetSubType;
    source?: string;
    attributes?: any;
    dataSources: 'System' | 'Designer';
  }): Promise<void> {
    const domain = process.env.DOMAIN_CORJL1_CALLBACK ?? 'https://api.corjl.com';
    const headers: {[key: string]: any} = {
      'Content-Type': 'application/json',
      "x-orgid": input.orgId,
      "x-userid": Number(input.userId),
    };
    await fetch(`${domain}/api/migrations/assets/update-corjl2-asset-id/${assetId}`, {
      method: 'post',
      body: JSON.stringify(input),
      headers,
    });
  }
}
