// Web mock for react-native-config — uses localhost for web dev
const Config: Record<string, string> = {
  API_BASE_URL: 'http://localhost:3001',
  SOCKET_URL: 'http://localhost:3002',
};

export default Config;
