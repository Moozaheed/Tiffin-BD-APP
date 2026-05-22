// Web mock for @react-native-firebase/messaging — no-op for dev/web

type MessageHandler = (message: Record<string, unknown>) => void;

const messaging = () => ({
  requestPermission: async () => 1,
  getToken: async () => 'web-dev-mock-fcm-token',
  onMessage: (_handler: MessageHandler) => () => {},
  onNotificationOpenedApp: (_handler: MessageHandler) => () => {},
  getInitialNotification: async () => null,
  setBackgroundMessageHandler: (_handler: MessageHandler) => {},
  deleteToken: async () => {},
});

export default messaging;
