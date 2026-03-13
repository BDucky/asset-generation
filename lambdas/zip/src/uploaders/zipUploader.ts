const yauzl = require('yauzl');
const mime = require('mime-types');
import { AssetType } from '@shared/API';
import { escapeFilePath, extractFileExtension, getFileName } from '@shared/helpers/filename';
import {
  blacklistCheck,
  fontsImagesCheck,
  getUploadPrefixByType,
  limitSizeOfType,
} from '@shared/helpers/utility';
import S3Service from '@shared/services/s3';

export class ZipUploader {
  public static async processZip(s3Bucket: string, s3File: any, filePath: string) {
    const assetType: AssetType = s3File.Metadata?.asset_type;
    console.log('assetType', assetType);
    const uploadFiles: string[] = [];
    return new Promise((resolve, reject) => {
      yauzl.fromBuffer(s3File.Body, { lazyEntries: true }, function (err: Error, zipfile: any) {
        if (err) {
          reject(err);
        }
        zipfile.readEntry();
        zipfile.on('entry', function (entry: any) {
          if (/\/$/.test(entry.fileName)) {
            // Directory entry
            // skip to the next entry
            zipfile.readEntry();
          } else {
            // file entry
            zipfile.openReadStream(entry, function (err: Error, readStream: any) {
              if (err) {
                reject(err);
              }
              // readStream.on("end", function() {
              //   zipfile.readEntry();
              // });
              if (!blacklistCheck(entry.fileName) && fontsImagesCheck(entry.fileName, assetType)) {
                const sizeFile = entry.uncompressedSize;
                const extFile = extractFileExtension(entry.fileName);
                console.log('file, size, ext', JSON.stringify({ filename: entry.fileName, sizeFile, extFile }));
                if (sizeFile && sizeFile <= limitSizeOfType(extFile)) {
                  const prefixUploadFile: string | undefined = getUploadPrefixByType(entry.fileName);
                  const filePathAsset: string = filePath.replace('uploads/zip/', `${prefixUploadFile}`);
                  const Key: string = filePathAsset + escapeFilePath(entry.fileName);
                  const pushParams = {
                    Bucket: s3Bucket,
                    Key,
                    ContentType: mime.lookup(entry.fileName),
                    Metadata: {
                      ...s3File.Metadata,
                      // entry.fileName: folder-1/filename.jpeg
                      name: encodeURIComponent(getFileName(entry.fileName)),
                    },
                  };
                  console.log('s3 upload', JSON.stringify(pushParams));
                  const { writeStream, promise } = S3Service.uploadStream(pushParams);
                  readStream.pipe(writeStream);
                  promise.then(() => {
                    uploadFiles.push(Key);
                    zipfile.readEntry();
                  });
                } else {
                  zipfile.readEntry();
                }
              } else {
                zipfile.readEntry();
              }
            });
          }
        });
        zipfile.on('end', () => resolve(uploadFiles));
      });
    });
  }
}
