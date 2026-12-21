/** Turn a gallery photo into a small square data URL for the profile picture (done in the browser; never uploaded). */
export async function processAvatarPhoto(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Please choose a PNG, JPG or WebP photo.");
  if (file.size > 12 * 1024 * 1024) throw new Error("That photo is over 12 MB — choose a smaller one.");
  let src: CanvasImageSource, w: number, h: number, close = () => {};
  if (typeof createImageBitmap === "function") {
    try { const b = await createImageBitmap(file); src = b; w = b.width; h = b.height; close = () => b.close(); } catch { src = new Image(); w = 0; h = 0; }
  } else { src = new Image(); w = 0; h = 0; }
  if (!w) {
    const url = URL.createObjectURL(file), img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("That photo couldn't be read.")); img.src = url; });
    src = img; w = img.naturalWidth; h = img.naturalHeight; close = () => URL.revokeObjectURL(url);
  }
  try {
    const s = Math.min(w, h), sx = (w - s) / 2, sy = (h - s) / 2; // centre square crop
    let last = "";
    for (const [px, q] of [[256, 0.85], [256, 0.7], [192, 0.6]] as const) {
      const cv = document.createElement("canvas"); cv.width = px; cv.height = px;
      const g = cv.getContext("2d"); if (!g) throw new Error("Image tools aren't available in this browser.");
      g.drawImage(src, sx, sy, s, s, 0, 0, px, px);
      const url = cv.toDataURL("image/webp", q);
      last = url.startsWith("data:image/webp") ? url : cv.toDataURL("image/jpeg", q); // older Safari: no WebP encoder
      if (last.length <= 80_000) return last;
    }
    return last;
  } finally { close(); }
}
