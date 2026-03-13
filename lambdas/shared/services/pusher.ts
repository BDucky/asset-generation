import Pusher from 'pusher';

const pusherConfig = {
  appId: `${process.env.PUSHER_APP_ID}`,
  key: `${process.env.PUSHER_APP_KEY}`,
  secret: `${process.env.PUSHER_APP_SECRET}`,
  cluster: `${process.env.PUSHER_APP_CLUSTER}`,
};


export default class PusherService {
  private static pusher = new Pusher({
    appId: pusherConfig.appId,
    key: pusherConfig.key,
    secret: pusherConfig.secret,
    cluster: pusherConfig.cluster,
    useTLS: true,
  });

  public static async trigger<T>(channel: string, event: string, message: T) {
    const res = await this.pusher.trigger(channel, event, message)
    return res;
  }
}
