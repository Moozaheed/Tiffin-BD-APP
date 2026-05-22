export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  ForceChangePassword: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
};

export type MainStackParamList = {
  Dashboard: undefined;
  Settings: undefined;
  OrderQueue: undefined;
  OrderDetail: { orderId: string };
  RecentOrders: undefined;
};
