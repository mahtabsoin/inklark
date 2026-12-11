import { degrees } from "pdf-lib";
import { loadPdf, toPdf } from "./core.js";

export async function readPhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Choose a JPG, PNG or WebP photo.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    bitmap.close();
  }
}

export function paintPhoto(canvas, source, item, scale) {
  canvas.width = Math.max(1, Math.round(item.width * scale));
  canvas.height = Math.max(1, Math.round(item.height * scale));
  const cover = Math.max(canvas.width / source.width, canvas.height / source.height) * item.zoom;
  const w = source.width * cover, h = source.height * cover;
  canvas.getContext("2d").drawImage(source, (canvas.width - w) * item.panX,
    (canvas.height - h) * item.panY, w, h);
}

export async function applyPhotos(bytes, items, pages, sources) {
  const photos = items.filter(i => i.type === "photo");
  if (!photos.length) return bytes;
  const doc = await loadPdf(bytes);
  for (const item of photos) {
    const canvas = document.createElement("canvas");
    const g = pages[item.page - 1];
    paintPhoto(canvas, sources.get(item.id), item, Math.min(4, 2000 / Math.max(item.width, item.height)));
    const png = await doc.embedPng(canvas.toDataURL());
    doc.getPage(item.page - 1).drawImage(png, {
      ...toPdf(g, item.x, item.y + item.height),
      width: item.width, height: item.height, rotate: degrees(g.rotation),
    });
  }
  return doc.save({ updateFieldAppearances: false });
}
