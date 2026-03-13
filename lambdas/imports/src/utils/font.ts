export async function registerFontByFontUrl(fontFamily: string, fontUrl: string) {
  const { registerFont } = require('canvas');
  const fs = require('fs');
  const axios = require('axios');
  const fileName = fontUrl.split('/').pop()?.split('?')[0];
  const fontPath = `/tmp/${fileName}`;

  const response = await axios.get(fontUrl, { responseType: 'arraybuffer' });
  fs.writeFileSync(fontPath, Buffer.from(response.data));
  registerFont(fontPath, { family: fontFamily });
}