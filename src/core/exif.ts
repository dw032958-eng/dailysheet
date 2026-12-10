/**
 * 极简 EXIF 读取：只为了拿到「拍摄时间」。
 * 支持 JPEG（APP1/TIFF 里的 DateTimeOriginal 0x9003，退化到 DateTime 0x0132）。
 * 其他格式一律返回 null，由调用方回落到文件修改时间。
 */

const TAG_DATE_TIME = 0x0132;
const TAG_EXIF_IFD = 0x8769;
const TAG_DATE_TIME_ORIGINAL = 0x9003;

export async function readPhotoDate(file: File): Promise<Date | null> {
  const name = file.name.toLowerCase();
  if (!/\.(jpe?g)$/.test(name) && file.type !== "image/jpeg") {
    return null;
  }
  try {
    // EXIF 都在文件头部，读 256KB 足够
    const head = await file.slice(0, 256 * 1024).arrayBuffer();
    return readExifDate(head);
  } catch {
    return null;
  }
}

export function readExifDate(buf: ArrayBuffer): Date | null {
  const v = new DataView(buf);
  if (v.byteLength < 8) return null;
  if (v.getUint16(0, false) !== 0xffd8) return null;

  let off = 2;
  while (off + 4 <= v.byteLength) {
    if (v.getUint8(off) !== 0xff) {
      off += 1;
      continue;
    }
    const marker = v.getUint8(off + 1);
    if (marker === 0xd9 || marker === 0xda) break; // EOI / SOS：后面是图像数据
    if (marker === 0x00 || marker === 0xff) {
      off += 1;
      continue;
    }
    const len = v.getUint16(off + 2, false);
    if (len < 2) break;
    if (marker === 0xe1) {
      const start = off + 4;
      if (
        v.byteLength >= start + 6 &&
        v.getUint8(start) === 0x45 && // E
        v.getUint8(start + 1) === 0x78 && // x
        v.getUint8(start + 2) === 0x69 && // i
        v.getUint8(start + 3) === 0x66 && // f
        v.getUint8(start + 4) === 0x00 &&
        v.getUint8(start + 5) === 0x00
      ) {
        const d = parseTiff(v, start + 6);
        if (d) return d;
      }
    }
    off += 2 + len;
  }
  return null;
}

function parseTiff(v: DataView, base: number): Date | null {
  if (base + 8 > v.byteLength) return null;
  const order = v.getUint16(base, false);
  const le = order === 0x4949; // "II"
  if (!le && order !== 0x4d4d) return null;
  if (v.getUint16(base + 2, le) !== 42) return null;

  const ifd0 = v.getUint32(base + 4, le);
  const found = readIfd(v, base, ifd0, le, [TAG_DATE_TIME_ORIGINAL, TAG_DATE_TIME, TAG_EXIF_IFD]);
  const exifPtr = found.get(TAG_EXIF_IFD);
  if (typeof exifPtr === "number" && exifPtr > 0) {
    const sub = readIfd(v, base, exifPtr, le, [TAG_DATE_TIME_ORIGINAL]);
    for (const src of [sub, found]) {
      const s = src.get(TAG_DATE_TIME_ORIGINAL) ?? src.get(TAG_DATE_TIME);
      if (typeof s === "string") {
        const d = parseExifText(s);
        if (d) return d;
      }
    }
  }
  for (const key of [TAG_DATE_TIME_ORIGINAL, TAG_DATE_TIME]) {
    const s = found.get(key);
    if (typeof s === "string") {
      const d = parseExifText(s);
      if (d) return d;
    }
  }
  return null;
}

function readIfd(
  v: DataView,
  base: number,
  ifdOffset: number,
  le: boolean,
  want: number[],
): Map<number, string | number> {
  const out = new Map<number, string | number>();
  const start = base + ifdOffset;
  if (start + 2 > v.byteLength) return out;
  const count = v.getUint16(start, le);
  for (let i = 0; i < count; i++) {
    const e = start + 2 + i * 12;
    if (e + 12 > v.byteLength) break;
    const tag = v.getUint16(e, le);
    if (!want.includes(tag)) continue;
    const type = v.getUint16(e + 2, le);
    const num = v.getUint32(e + 4, le);
    if (type === 2) {
      // ASCII：4 字节以内直接内联
      const inline = e + 8;
      const str = num <= 4 ? readAscii(v, inline, Math.min(num, 4)) : readAscii(v, base + v.getUint32(e + 8, le), Math.min(num, 20));
      out.set(tag, str);
    } else if (type === 4 || type === 3) {
      out.set(tag, v.getUint32(e + 8, le));
    }
  }
  return out;
}

function readAscii(v: DataView, at: number, len: number): string {
  let s = "";
  for (let i = 0; i < len; i++) {
    const b = v.getUint8(at + i);
    if (b === 0) break;
    s += String.fromCharCode(b);
  }
  return s.trim();
}

/** "2024:05:21 09:31:07" -> Date（本地时区） */
function parseExifText(s: string): Date | null {
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(s.trim());
  if (!m) return null;
  const d = new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4]),
    Number(m[5]),
    Number(m[6]),
  );
  return Number.isNaN(d.getTime()) ? null : d;
}
