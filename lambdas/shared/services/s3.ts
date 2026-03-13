import * as AWS from 'aws-sdk';
import * as fs from 'fs';
import * as stream from 'stream';
import { extractFilename } from "@shared/helpers/filename";

export default class S3Service {

  public static getS3() {
    const s3 = new AWS.S3();
    return s3;
  }

  /**
   * Public helper to convert Body to Buffer
   */
  public static async bodyToBuffer(body: any): Promise<Buffer> {
    if (Buffer.isBuffer(body)) {
      return body;
    }
    if (body instanceof Uint8Array) {
      return Buffer.from(body);
    }
    if (typeof body === 'string') {
      return Buffer.from(body);
    }
    // Stream
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      body.on('data', (chunk: Buffer) => chunks.push(chunk));
      body.on('error', reject);
      body.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  /**
   * Public helper to convert Body to string
   */
  public static async bodyToString(body: any, encoding: BufferEncoding = 'utf-8'): Promise<string> {
    const buffer = await this.bodyToBuffer(body);
    return buffer.toString(encoding);
  }

  public static async get(Key: string, bucket?: string) {
    const s3 = this.getS3();
    const Bucket = `${bucket ?? process.env.S3_USER_CONTENT_BUCKET}`;
    const getResult = await s3.getObject({ Bucket, Key }).promise();
    return getResult;
  }

  public static async exists(Key: string, bucket?: string) {
    const s3 = this.getS3();
    const Bucket = `${bucket ?? process.env.S3_USER_CONTENT_BUCKET}`;
    console.log('>>S3: checking if object exists at key: ', Key);
    try {
      const headObject = await s3.headObject({ Bucket, Key }).promise();
      console.log('>>S3: headObject result: ', JSON.stringify(headObject));
      return true;
    } catch (error) {
      return false;
    }
  }

  public static async put(params: AWS.S3.PutObjectRequest) {
    const s3 = this.getS3();
    const uploadResult = await s3.putObject(params).promise();
    return uploadResult;
  }

  public static async delete(Key: string, bucket?: string) {
    try {
      const s3 = this.getS3();
      const Bucket = `${bucket ?? process.env.S3_USER_CONTENT_BUCKET}`;
      console.log('>>S3: deleting key: ', Key);
      const deleteResult = await s3.deleteObject({ Bucket, Key }).promise();
      console.log('>>S3: delete result: ' + JSON.stringify(deleteResult));
      return deleteResult;
    } catch (error) {
      console.error('>>S3: Error occurred during delete: ', error);
    }
  }

  public static async copy(params: AWS.S3.CopyObjectRequest) {
    const s3 = this.getS3();
    const copyResult = await s3.copyObject({
      ...params,
      CopySource: encodeURI(params.CopySource || '')
    }).promise();
    console.log('>>S3: copy result: ', JSON.stringify(copyResult));
    return copyResult;
  }

  public static async uploadByContent(content: Buffer | string | Uint8Array, filePath: string, contentType = 'application/pdf') {
    try {
      const res = await this.put({
        Bucket: `${process.env.S3_USER_CONTENT_BUCKET}`,
        Key: filePath,
        Body: content,
        CacheControl: "no-cache",
        ContentType: contentType,
      });
      return res;
    } catch (error) {
      throw new Error(`${error}`);
    }
  }

  public static async uploadByFile(tmpFile: string, filename: string, contentType = 'application/pdf') {
    try {
      const content: Buffer = await new Promise((resolve, reject) => {
        fs.readFile(tmpFile, (err, data) => {
          if (err) return reject(err);
          resolve(data);
        });
      });
      return await this.uploadByContent(content, filename, contentType)
    } catch (error) {
      throw new Error(`${error}`);
    }
  }

  public static async writeStreamToFileWithDirectory(Key: string, directory: string, bucket?: string) {
    const filename = extractFilename(Key);
    const tmpInputFilename = `${directory}/${filename}`;
    const Bucket = `${bucket ?? process.env.S3_USER_CONTENT_BUCKET}`;
    console.log(Bucket, Key);
    const fileStream = fs.createWriteStream(tmpInputFilename);
    const s3 = this.getS3();
    const response = await s3.getObject({ Bucket, Key }).promise();

    if (response.Body) {
      const bodyBuffer = response.Body as Buffer;
      fs.writeFileSync(tmpInputFilename, bodyBuffer);
    } else {
      throw new Error('Response body is empty');
    }
    return tmpInputFilename;
  }

  public static async getBufferFile(filePath: string): Promise<Buffer> {
    let key = filePath;
    // Add the public dir onto the file path if it's not there already
    // Needed because some services (i.e generator-server) will add this prefix beforehand
    if (!filePath.includes('public/')) {
      key = `public/${filePath}`;
    }

    const object = await this.get(key);
    if (object?.Body) {
      return object.Body as Buffer;
    } else {
      console.error(`Error during S3.getBufferFile(): object at key ${key} did not contain a valid Body. File will not be included in assembled output.`);
      return Buffer.from('');
    }
  }

  /**
   * Fetches each file listed in filePaths from S3, and returns them in a list of Buffers
   * @param filePaths a list of file paths to fetch from S3
   * @returns
   */
  public static async getBufferFiles(filePaths: string[]): Promise<Buffer[]> {
    const bufferFiles: Buffer[] = [];
    for (let i = 0; i < filePaths.length; i++) {
      //todo try making this less synchronous, use promise.all()
      const bufferFile = await this.getBufferFile(filePaths[i]);
      bufferFiles.push(bufferFile);
    }
    return bufferFiles;
  }

  /**
   * Fetches payload content for a DesignPage from S3, and deserializes it for use throughout the rest of the download process
   * @param designPage a DesignPage represented by an S3 file key
  */
  // If the bucket name can ever change, we'll need to use the one included in the request data instead of this env
  public static async fetchDesignPageDataFromS3<T>(designPage: {
    key: string,
    bucket: string,
    pageId: string
  }) {
    const pageDataFileKey = designPage.key;
    try {
      console.log(`Retrieving file from S3: ${pageDataFileKey}`, process.env.S3_DOWNLOAD_REQUESTS_BUCKET);
      const s3GetResult = await this.get(pageDataFileKey, process.env.S3_DOWNLOAD_REQUESTS_BUCKET);
      if (!s3GetResult?.Body) {
        throw new Error(`S3 DesignPageData for pageId ${designPage.pageId} did not contain a Body`);
      }
      const jsonPageData = (s3GetResult.Body as Buffer).toString('utf-8');
      const deserializedPage = JSON.parse(jsonPageData);
      return deserializedPage as T;
    } catch (error) {
      console.error(error);
      throw new Error(`Failed to deserialize GenerateDesignPage for page ${designPage.pageId}`);
    }
  }


  public static uploadStream = (params: AWS.S3.PutObjectRequest) => {
    const pass = new stream.PassThrough();
    const s3 = this.getS3();

    const uploadPromise = s3.upload({
      ...params,
      Body: pass,
      CacheControl: 'no-cache',
    }).promise();

    return {
      writeStream: pass,
      promise: uploadPromise,
    };
  };

  public static async upload(params: AWS.S3.PutObjectRequest) {
    const uploadParams: AWS.S3.PutObjectRequest = {
      ...params,
      CacheControl: 'no-cache',
    };
    const s3 = this.getS3();
    return await s3.putObject(uploadParams).promise();
  }

}
