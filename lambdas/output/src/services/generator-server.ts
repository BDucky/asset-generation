import axios from 'axios';
import { PrintPageInfo } from '@shared/API';
import {
  InputConvertSvgToPdf,
  GeneratePageBody,
  FinalizeEvent,
  GenerateDesignPage,
  InputConvertRGBToCMYK,
} from '@output/types';
import { retryWithBackoff } from '@shared/helpers/backoffWithJitter';

export default class GeneratorServerService {
  private static headers = { 'Content-Type': 'application/json' };
  private static domainServer = `${process.env.DOMAIN_ASSET_GENERATION_SERVER}/asset-generation/corjl2`;
  public static async convertSvgToPdf(input: InputConvertSvgToPdf) {
    try {
      const convertSvgToPdfURL = `${this.domainServer}/api/convert-svg-to-pdf?flatten=${input.flatten}`;
      const actionFn = async () => {
        return await axios.post(convertSvgToPdfURL, input, { headers: this.headers });
      }
      const response = await retryWithBackoff(actionFn, 3, 3000);
      if (response.status !== 200) {
        throw new Error('Non 200 response received from convertSvgToPdf server: ' + JSON.stringify(response));
      }
      const url = response.data.pdfFilePath as string;
      return url;
    } catch (error) {
      console.error('Error in convertSvgToPdf: ', JSON.stringify(error));
      throw error;
    }
  }

  public static async generatePageByServer(input: GeneratePageBody) {
    console.log(this.domainServer, 'this.domainServer..');
    const pageOutputGeneratorURL = `${this.domainServer}/api/page-output-generator`;
    const actionFn = async () => {
      return await axios.post(pageOutputGeneratorURL, input, { headers: this.headers });
    }
    const response = await retryWithBackoff(actionFn, 3, 3000);
    if (response.status !== 200) {
      console.error('Non 200 response received from generatePageByServer: ' + JSON.stringify(response));
      throw new Error('Non 200 response received from generatePageByServer: ' + JSON.stringify(response));
    }
    if (!response.data?.resultFilePath) {
      console.error('Invalid response received from generatePageByServer: ' + JSON.stringify(response));
      throw new Error('Invalid response received from generatePageByServer: ' + JSON.stringify(response));
    }
    return response.data.resultFilePath as string;
  }

  public static async generateFinalizeOutputByServer(input: FinalizeEvent): Promise<{resultFilePaths: string[], printPageMap: PrintPageInfo[]}> {
    const pageOutputGeneratorURL = `${this.domainServer}/api/finalize-output-generator`;
    const actionFn = async () => {
      return await axios.post(pageOutputGeneratorURL, input, { headers: this.headers });
    }
    const response = await retryWithBackoff(actionFn, 3, 3000);
    if (response.status !== 200) {
      console.error('Non 200 response received from generateFinalizeOutputByServer: ' + JSON.stringify(response));
      throw new Error('Non 200 response received from generateFinalizeOutputByServer: ' + JSON.stringify(response));
    }
    if (!response.data?.resultFilePaths) {
      console.error('Invalid response received from generateFinalizeOutputByServer: ' + JSON.stringify(response));
      throw new Error('Invalid response received from generateFinalizeOutputByServer: ' + JSON.stringify(response));
    }
    return response.data as {resultFilePaths: string[], printPageMap: PrintPageInfo[]};
  }

  public static async generateThumbPageByServer(input: GenerateDesignPage) {
    const pageOutputGeneratorURL = `${this.domainServer}/api/thumbnail-page-output-generator`;
    const actionFn = async () => {
      return await axios.post(pageOutputGeneratorURL, input, { headers: this.headers });
    }
    const response = await retryWithBackoff(actionFn, 3, 3000);
    if (response.status !== 200) {
      console.error('Non 200 response received from generateThumbPageByServer: ' + JSON.stringify(response));
      throw new Error('Non 200 response received from generateThumbPageByServer: ' + JSON.stringify(response));
    }
    if (!response.data?.resultFilePath) {
      console.error('Invalid response received from generateThumbPageByServer: ' + JSON.stringify(response));
      throw new Error('Invalid response received from generateThumbPageByServer: ' + JSON.stringify(response));
    }
    return response.data.resultFilePath as string;
  }

  public static async convertPDFWithRGBColorsToCMYK(input: InputConvertRGBToCMYK) {
    try {
      const pageOutputGeneratorURL = `${this.domainServer}/api/convert-rgb-to-cymk`;
      const actionFn = async () => {
        return await axios.post(pageOutputGeneratorURL, input, { headers: this.headers });
      }
      const response = await retryWithBackoff(actionFn, 3, 3000);
      if (response.status !== 200) {
        throw new Error('Non 200 response received from convertSvgToPdf server: ' + JSON.stringify(response));
      }
      const url = response.data.pdfFilePath as string;
      return url;
    } catch (error) {
      console.error('Error in convertSvgToPdf: ', JSON.stringify(error));
      throw error;
    }
  }
}