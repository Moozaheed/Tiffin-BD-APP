import SunmiInnerPrinter from 'react-native-sunmi-inner-printer';
import type { Order } from '../../types/order';

const LINE = '================================';
const DIVIDER = '--------------------------------';
const WIDTH = 32; // 58mm paper ~32 chars at default font

function pad(left: string, right: string, total: number): string {
  const gap = total - left.length - right.length;
  return left + ' '.repeat(Math.max(1, gap)) + right;
}

function center(text: string, width: number = WIDTH): string {
  const pad = Math.max(0, Math.floor((width - text.length) / 2));
  return ' '.repeat(pad) + text;
}

function formatBDT(amount: number): string {
  return `${Math.round(Number(amount)).toLocaleString('en-IN')}tk`;
}

function absoluteTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export async function printOrder(order: Order): Promise<void> {
  await SunmiInnerPrinter.printerInit();

  // Header
  await SunmiInnerPrinter.printTextWithFont(center('TIFFIN BD'), '', 28);
  await SunmiInnerPrinter.lineWrap(1);
  await SunmiInnerPrinter.printText(LINE + '\n');

  // Order ID — large and prominent for cross-matching
  await SunmiInnerPrinter.printTextWithFont(center(`ORDER #${order.externalId}`), '', 24);
  await SunmiInnerPrinter.lineWrap(1);
  await SunmiInnerPrinter.printText(LINE + '\n');

  // Meta
  await SunmiInnerPrinter.printText(`Date   : ${absoluteTime(order.createdAt)}\n`);
  await SunmiInnerPrinter.printText(`Source : ${order.source}\n`);
  if (order.branchName) {
    await SunmiInnerPrinter.printText(`Branch : ${order.branchName}\n`);
  }
  await SunmiInnerPrinter.printText(`Type   : ${order.orderType.replace('_', ' ')}\n`);
  await SunmiInnerPrinter.printText(`Status : ${order.status}\n`);
  await SunmiInnerPrinter.printText(LINE + '\n');

  // Customer
  await SunmiInnerPrinter.printText('CUSTOMER\n');
  await SunmiInnerPrinter.printText(DIVIDER + '\n');
  await SunmiInnerPrinter.printText(`Name   : ${order.customer.name}\n`);
  if (order.customer.phone) {
    await SunmiInnerPrinter.printText(`Phone  : ${order.customer.phone}\n`);
  }
  if (order.customer.address) {
    const addr = order.customer.address;
    // Word-wrap long addresses at WIDTH chars
    const words = addr.split(' ');
    let line = 'Address: ';
    for (const word of words) {
      if (line.length + word.length + 1 > WIDTH) {
        await SunmiInnerPrinter.printText(line + '\n');
        line = '         ' + word + ' ';
      } else {
        line += word + ' ';
      }
    }
    if (line.trim()) await SunmiInnerPrinter.printText(line.trim() + '\n');
  }
  if (order.customer.deliveryArea) {
    await SunmiInnerPrinter.printText(`Area   : ${order.customer.deliveryArea}\n`);
  }
  await SunmiInnerPrinter.printText(LINE + '\n');

  // Items
  await SunmiInnerPrinter.printText('ITEMS\n');
  await SunmiInnerPrinter.printText(DIVIDER + '\n');

  for (const item of order.items) {
    const qty = `x${item.quantity}`;
    const price = item.price > 0 ? formatBDT(item.price * item.quantity) : '';
    // Item name line — truncate if needed
    const nameMax = WIDTH - qty.length - price.length - 2;
    const name = item.name.length > nameMax ? item.name.slice(0, nameMax - 1) + '…' : item.name;
    await SunmiInnerPrinter.printText(pad(`${name} ${qty}`, price, WIDTH) + '\n');
    if (item.notes) {
      await SunmiInnerPrinter.printText(`  * ${item.notes}\n`);
    }
  }

  await SunmiInnerPrinter.printText(DIVIDER + '\n');
  await SunmiInnerPrinter.printTextWithFont(
    pad('TOTAL', formatBDT(order.totalAmount), WIDTH) + '\n',
    '', 20,
  );
  await SunmiInnerPrinter.printText(LINE + '\n');

  // Footer
  await SunmiInnerPrinter.lineWrap(1);
  await SunmiInnerPrinter.printText(center('Thank you!') + '\n');
  await SunmiInnerPrinter.printText(center('www.tiffinbd.com') + '\n');
  await SunmiInnerPrinter.lineWrap(3);
  await SunmiInnerPrinter.cutPaper();
}
