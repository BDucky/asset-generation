import axios from 'axios';
import { PrintPageInfo } from '@shared/API';
import {
  InputConvertSvgToPdf,
  InputConvertSvgToPdfOptimized,
  PdfOptimizationResult,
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

  /**
   * Converts SVG to PDF with image optimization for smaller file sizes.
   * This method applies JPEG compression to opaque images and downsamples
   * high-resolution images, typically reducing PDF size by 60-80%.
   * 
   * @param input - SVG to PDF conversion parameters with optimization options
   * @returns Promise<PdfOptimizationResult> - Includes file path and optimization stats
   */
  public static async convertSvgToPdfOptimized(input: InputConvertSvgToPdfOptimized): Promise<PdfOptimizationResult> {
    try {
      console.log('[GeneratorServerService] Starting optimized SVG to PDF conversion...');
      const convertSvgToPdfURL = `${this.domainServer}/api/convert-svg-to-pdf-optimized?flatten=${input.flatten}`;
      
      const actionFn = async () => {
        return await axios.post(convertSvgToPdfURL, input, { 
          headers: this.headers,
          timeout: 300000, // 5 minute timeout for large files
        });
      }
      
      const response = await retryWithBackoff(actionFn, 3, 5000);
      
      if (response.status !== 200) {
        throw new Error('Non 200 response received from convertSvgToPdfOptimized server: ' + JSON.stringify(response));
      }
      
      const result = response.data as PdfOptimizationResult;
      
      console.log(`[GeneratorServerService] Optimized PDF created: ${result.pdfFilePath}`);
      console.log(`[GeneratorServerService] Size reduction: ${result.optimizationStats.savings}`);
      console.log(`[GeneratorServerService] Images optimized: ${result.optimizationStats.imagesOptimized}`);
      
      return result;
    } catch (error) {
      console.error('Error in convertSvgToPdfOptimized: ', JSON.stringify(error));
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

