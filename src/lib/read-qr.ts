type Reader = typeof import("zxing-wasm/reader");

/** More labels than fit in one view of the camera. */
const MAX_CODES = 16;

let reader: Promise<Reader> | null = null;

/** The reader is about 1 MB, so it is fetched when a camera opens. The site serves its own copy. */
async function loadReader(): Promise<Reader> {
  const zxing = await import("zxing-wasm/reader");
  const { href } = new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url);
  await zxing.prepareZXingModule({
    overrides: { locateFile: () => href },
    fireImmediately: true,
  });
  return zxing;
}

/** The text of every QR in the picture. */
export async function readQrCodes(picture: ImageData) {
  // A failed download is forgotten, so the next try starts it again.
  reader ??= loadReader().catch((error: unknown) => {
    reader = null;
    throw error;
  });
  const { readBarcodes } = await reader;
  const found = await readBarcodes(picture, { formats: ["QRCode"], maxNumberOfSymbols: MAX_CODES });
  return found.filter(({ isValid }) => isValid).map(({ text }) => text);
}
