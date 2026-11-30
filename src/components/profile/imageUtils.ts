/**
 * Reads an image file chosen by the user, centre-crops it to a square and
 * resizes it so it can be stored safely as a data URL in localStorage.
 * Everything happens locally in the browser; the file is never uploaded.
 */
export type ImageResult =
  | { ok: true; dataUrl: string }
  | { ok: false; error: string };

const MAX_SOURCE_BYTES = 6 * 1024 * 1024;
const OUTPUT_SIZE = 256;
const MAX_DATA_URL_LENGTH = 700_000;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode failed"));
    image.src = url;
  });
}

export async function fileToAvatarDataUrl(file: File): Promise<ImageResult> {
  if (!file.type.startsWith("image/")) {
    return { ok: false, error: "Please choose an image file." };
  }
  if (file.size > MAX_SOURCE_BYTES) {
    return { ok: false, error: "That image is larger than 6 MB." };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const side = Math.min(image.width, image.height);
    if (!side) return { ok: false, error: "That image could not be read." };

    const sourceX = (image.width - side) / 2;
    const sourceY = (image.height - side) / 2;
    const output = Math.min(OUTPUT_SIZE, side);

    const canvas = document.createElement("canvas");
    canvas.width = output;
    canvas.height = output;
    const context = canvas.getContext("2d");
    if (!context) return { ok: false, error: "Could not process that image." };

    context.drawImage(image, sourceX, sourceY, side, side, 0, 0, output, output);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      return { ok: false, error: "That image is too detailed. Try a simpler one." };
    }
    return { ok: true, dataUrl };
  } catch {
    return { ok: false, error: "Could not read that image." };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
