import * as AWS from 'aws-sdk';
import express from 'express';
import bodyParser from 'body-parser';
import corjl1Router from '@image-generation-server/routes/corjl1Router';
import corjl2Router from '@image-generation-server/routes/corjl2Router';
import ConfigService from '../../../../events/authConfigs';

ConfigService.amplifyConfigure();

process.env.AWS_SDK_JS_SUPPRESS_MAINTENANCE_MODE_MESSAGE = '1';
AWS.config.update({ region: 'us-west-2' });
process.setMaxListeners(0);


const app = express();
app.use(bodyParser.json({ limit: 'Infinity' }));
app.use(bodyParser.urlencoded({ limit: 'Infinity', extended: true }));

app.use('/asset-generation/corjl1', corjl1Router);
app.use('/asset-generation/corjl2', corjl2Router);

const PORT = process.env.PORT || 4100;
app.listen(PORT, () => {
  console.log(`Express server listening on port ${PORT}`);
});
