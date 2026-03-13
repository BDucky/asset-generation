import axios from 'axios';
import {
  GeneratePageBody,
  FileAssemblerInput,
  GenerateThumbDesignPageInput,
} from '@corjl1-output/types';
import { retryWithBackoff } from '@shared/helpers/backoffWithJitter';

export default class GeneratorServerService {
  private static headers = { 'Content-Type': 'application/json' };

  private static domainServer = `${process.env.DOMAIN_ASSET_GENERATION_SERVER}/asset-generation/corjl1`;

  private static getErrorMessage(error: any): string {
    try {
      return error.response.data ? error.response.data : JSON.stringify(error);
    } catch (error) {
      return JSON.stringify(error);
    }
  }

  public static async generatePageByServer(input: GeneratePageBody) {
    try {
      const generatePageURL = `${this.domainServer}/api/page-output-generator`;
      console.log('Calling generatePageByServer server for input ', generatePageURL, JSON.stringify(input));

      const actionFn = async () => {
        return await axios.post(generatePageURL, input, { headers: this.headers });
      }

      const response = await retryWithBackoff(actionFn, 3, 3000);
      console.log('Received response.data from generatePageByServer server: ', response.data);
      if (!response.data.resultFilePath) {
        throw new Error('Invalid response received from generatePageByServer: ' + JSON.stringify(response));
      }
      return response.data.resultFilePath as string;
    } catch (error) {
      throw new Error(this.getErrorMessage(error));
    }
  }

  public static async generateFinalizeOutputByServer(input: FileAssemblerInput) {
    try {
      const generateFinalizeOutputURL = `${this.domainServer}/api/finalize-output-generator`;
      console.log('Calling generateFinalizeOutputByServer server for input ', generateFinalizeOutputURL, JSON.stringify(input));
      const actionFn = async () => {
        return await axios.post(generateFinalizeOutputURL, input, { headers: this.headers });
      }
      const response = await retryWithBackoff(actionFn, 3, 3000);
      console.log('Received response.data from generateFinalizeOutputByServer: ', response.data);
      if (!response.data.resultFilePaths) {
        throw new Error('Invalid response received from generateFinalizeOutputByServer: ' + JSON.stringify(response));
      }
      return response.data.resultFilePaths as string[];
    } catch (error) {
      throw new Error(this.getErrorMessage(error));
    }
  }

  public static async generateThumbPageByServer(input: GenerateThumbDesignPageInput) {
    const pageOutputGeneratorURL = `${this.domainServer}/api/thumbnail-page-output-generator`;
    console.log('Calling GenerateThumbPageByServer server for designId ', pageOutputGeneratorURL, JSON.stringify(input));
    const actionFn = async () => {
      return await axios.post(pageOutputGeneratorURL, input, { headers: this.headers });
    }
    const response = await retryWithBackoff(actionFn, 3, 3000);
    console.log('Received response.data from GenerateThumbPageByServer: ', response.data);
    if (response.status !== 200) {
      throw new Error('Non 200 response received from generateThumbPageByServer: ' + JSON.stringify(response));
    }
    if (!response.data?.resultFilePath) {
      throw new Error('Invalid response received from generateThumbPageByServer: ' + JSON.stringify(response));
    }
    return response.data.resultFilePath as string;
  }
}
