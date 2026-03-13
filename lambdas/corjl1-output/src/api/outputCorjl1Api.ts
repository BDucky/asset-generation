import fetch from 'node-fetch';

export default class OutputCorjl1Api {
  static async updateDesignThumb(corjl1DesignId: number, input: {
    resultFilePath: string,
    pageId: number,
    designOrderId: number | null;
    sourceOrderId: string | null,
  }): Promise<void> {
    const headers: {[key: string]: any} = {
      'Content-Type': 'application/json',
    };
    const domain = process.env.DOMAIN_CORJL1_CALLBACK ?? 'https://api.corjl.com';
    const url = `${domain}/api/notify/designs/update-thumb/${corjl1DesignId}`;
    console.log('updateDesignThumb ', url, JSON.stringify(input));
    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(input),
      headers
    });
  
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
  
    console.log(`Update design thumb response: ${response.status}`);
  }
}
