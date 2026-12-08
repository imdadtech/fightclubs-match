/** Poids maximal d'un fichier choisi par le club (10 Mo) ; l'API refuse au-delà. */
export const POSTER_MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Taille maximale (px) du grand côté d'une affiche envoyée. */
export const POSTER_MAX_SIDE = 1400;
/** Poids visé après réduction : l'affiche s'affiche sur la page d'accueil publique, elle doit rester légère. */
export const POSTER_MAX_BYTES = 1_500_000;

/** Dimensions réduites pour tenir dans `max` px sur le grand côté, sans jamais agrandir. */
export function scaledSize(width: number, height: number, max = POSTER_MAX_SIDE) {
  const ratio = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

const toBlob = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

/** Réduit une image en JPEG assez léger pour l'API ; échoue si le fichier n'est pas une image lisible. */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = scaledSize(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  // Fond blanc : un PNG transparent ne doit pas devenir noir en JPEG.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  for (const quality of [0.85, 0.75, 0.65, 0.5]) {
    const blob = await toBlob(canvas, quality);
    if (blob && blob.size <= POSTER_MAX_BYTES) return blob;
  }
  throw new Error("too_large");
}
