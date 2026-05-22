declare module 'react-native-sunmi-inner-printer' {
  const SunmiInnerPrinter: {
    printerInit(): Promise<void>;
    printText(text: string): Promise<void>;
    printTextWithFont(text: string, typeface: string, fontSize: number): Promise<void>;
    printBitmap(base64: string): Promise<void>;
    lineWrap(lines: number): Promise<void>;
    cutPaper(): Promise<void>;
    getPrinterSerialNo(): Promise<string>;
    getPrinterVersion(): Promise<string>;
    getDeviceModel(): Promise<string>;
    getPrinterPaper(): Promise<string>;
  };
  export default SunmiInnerPrinter;
}
