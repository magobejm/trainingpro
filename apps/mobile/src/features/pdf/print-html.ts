import { Platform } from 'react-native';

export async function printHtmlDocument(html: string, title: string): Promise<void> {
  const printer = await import('expo-print');
  if (Platform.OS === 'web') {
    await printer.printAsync({ html });
    return;
  }
  const file = await printer.printToFileAsync({ html, base64: false });
  const sharing = await import('expo-sharing');
  if (await sharing.isAvailableAsync()) {
    await sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
    return;
  }
  await printer.printAsync({ uri: file.uri });
}
