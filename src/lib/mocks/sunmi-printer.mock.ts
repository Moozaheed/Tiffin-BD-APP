// Web mock for react-native-sunmi-inner-printer — no-op for dev/web

const SunmiInnerPrinter = {
  printerInit: async () => {},
  printText: async (_text: string) => {},
  printTextWithFont: async (_text: string, _typeface: string, _fontSize: number) => {},
  printBitmap: async (_base64: string) => {},
  lineWrap: async (_lines: number) => {},
  cutPaper: async () => {},
  getPrinterSerialNo: async () => 'WEB-DEV-MOCK',
  getPrinterVersion: async () => '0.0.0',
  getDeviceModel: async () => 'Web Dev',
  getPrinterPaper: async () => '58mm',
};

export default SunmiInnerPrinter;
