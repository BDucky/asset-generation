import { API } from '@aws-amplify/api';
import { awsconfig } from '@shared/aws-config';

API.configure(awsconfig.api);

export default class ExternalApi {
    private static apiName = 'ExternalAPI';

    private static headers = {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
    }

    public static async post<T>(path: string, body: Object) {
        console.log('post config', JSON.stringify(awsconfig.api));
        try {
            const result = (await API.post(
                this.apiName,
                path,
                {
                    body,
                    headers: this.headers
                })) as T;
            return result;
        } catch (error) {
            console.error('externalAPI post error');
            return undefined;
        }
    }
}
