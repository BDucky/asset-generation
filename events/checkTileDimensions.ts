import ConfigService from './authConfigs';
import S3 from '../lambdas/shared/services/s3';
import * as gm from 'gm';

const checkTileDimensions = async () => {
  await ConfigService.login();

  const paths = [
    "output/org/GD01HHE0HGV05VPEJ5TGT5BF14CT/downloads/DC01KJPSSHWMGHWKHHJ0A96FYQR3/U01KKBG7W6XQSKCY7EFV3XSNH77/0203-NTest-Letter-Size-1.png",
  ];

  for (const p of paths) {
    const buf = await S3.getBufferFile(p);
    console.log(`File: ${p.split('/').pop()}`);
    console.log(`Buffer size: ${buf.length} bytes`);

    const im = gm.subClass({ imageMagick: true });
    await new Promise<void>((resolve) => {
      im(buf).size((err: any, size: any) => {
        if (err) console.log('gm error:', err.message);
        else console.log('TILE_DIMENSIONS:', JSON.stringify(size));
        resolve();
      });
    });
  }
};

checkTileDimensions()
  .then(() => { console.log('Done'); process.exit(0); })
  .catch((e) => { console.error(e); process.exit(1); });
