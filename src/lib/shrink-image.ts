/** Covers the largest place a photo is shown, on a screen with three pixels per point. */
const MAX_WIDTH = 800;

/**
 * Redraws a photo at the size the site shows it, as a JPEG. A phone photo weighs several megabytes:
 * Next.js refuses a server action body over 1 MB, and the site serves images as stored.
 * Rejects when the browser cannot read the file as an image.
 */
export async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  // A JPEG has no transparency, and an empty canvas would turn black.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Safari cannot encode WebP, and every browser encodes JPEG.
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.82));
  if (!blob) throw new Error("The browser could not encode the photo");
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}
