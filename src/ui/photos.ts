import type { PhotoItem } from "../core/doc";
import { readPhotoDate } from "../core/exif";

export const MAX_PHOTOS = 60;

let seq = 0;

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片解码失败"));
    img.src = url;
  });
}

function isHeic(file: File): boolean {
  return /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

/** HEIC 只有 Safari 原生支持，其余浏览器按需动态加载转换器（不进主包） */
async function toDecodable(file: File): Promise<{ blob: Blob; name: string }> {
  if (!isHeic(file)) return { blob: file, name: file.name };
  let out: Blob | Blob[];
  try {
    const mod = (await import("heic2any")) as unknown as {
      default: (o: { blob: Blob; toType: string; quality: number }) => Promise<Blob | Blob[]>;
    };
    out = await mod.default({ blob: file, toType: "image/jpeg", quality: 0.92 });
  } catch {
    // 单文件版没有把转换器一起打包，file:// 也拿不到分包，这里给一句能看懂的话
    throw new Error("这张是 HEIC，当前这份文件里没有 HEIC 转换器；请先用系统相册导出成 JPG。");
  }
  const blob = Array.isArray(out) ? out[0] : out;
  return { blob, name: file.name.replace(/\.(heic|heif)$/i, ".jpg") };
}

export async function fileToPhoto(file: File): Promise<PhotoItem | null> {
  if (!/^image\//.test(file.type) && !isHeic(file)) return null;
  try {
    const takenAt = await readPhotoDate(file);
    const { blob, name } = await toDecodable(file);
    const url = URL.createObjectURL(blob);
    const img = await loadImage(url);
    return {
      id: `p${++seq}`,
      url,
      img,
      caption: "",
      name,
      takenAt: takenAt ?? (file.lastModified ? new Date(file.lastModified) : null),
    };
  } catch (err) {
    console.warn("[dailysheet] 跳过一张读不了的照片", file.name, err);
    return null;
  }
}

export async function filesToPhotos(files: File[]): Promise<{ items: PhotoItem[]; dropped: number }> {
  const list = files.filter((f) => /^image\//.test(f.type) || isHeic(f));
  const capped = list.slice(0, MAX_PHOTOS);
  const out: PhotoItem[] = [];
  for (const f of capped) {
    const p = await fileToPhoto(f);
    if (p) out.push(p);
  }
  return { items: sortByTime(out), dropped: list.length - capped.length };
}

/** 按拍摄时间排序；没有时间的按文件名兜底，仍不确定的排最后（保持稳定） */
export function sortByTime(items: PhotoItem[]): PhotoItem[] {
  return [...items].sort((a, b) => {
    const ta = a.takenAt ? a.takenAt.getTime() : Number.MAX_SAFE_INTEGER;
    const tb = b.takenAt ? b.takenAt.getTime() : Number.MAX_SAFE_INTEGER;
    if (ta !== tb) return ta - tb;
    return a.name.localeCompare(b.name, "zh-Hans-CN", { numeric: true });
  });
}

export function revokeAll(items: PhotoItem[]): void {
  for (const it of items) URL.revokeObjectURL(it.url);
}
