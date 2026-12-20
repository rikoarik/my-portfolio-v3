import { randomUUID } from 'node:crypto';
import { put } from '@vercel/blob';
import { ContentError } from './production-content.ts';

export async function webp(value: unknown, maxWidth: number) {
  if (typeof value !== 'string' || !/^data:image\/webp;base64,[a-z0-9+/]+=*$/i.test(value)) throw new ContentError('Pilih gambar WebP yang valid.');
  const bytes = Buffer.from(value.split(',')[1], 'base64');
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.readUInt32LE(4) !== bytes.length - 8 ||
      !/^WEBPVP8[ LX]$/.test(bytes.toString('ascii', 8, 16))) throw new ContentError('File gambar rusak.');
  try {
    const { default: sharp } = await import('sharp');
    const image = sharp(bytes, { limitInputPixels: 12_000_000, failOn: 'warning' });
    const info = await image.metadata();
    if (info.format !== 'webp' || info.width > maxWidth || info.height > 8192 || (info.pages ?? 1) !== 1) {
      throw new ContentError('Pilih gambar WebP statis dengan ukuran yang sesuai.');
    }
    // Decode the entire image and publish only fresh pixels, without original metadata.
    return await image.webp({ quality: 90 }).toBuffer();
  } catch (error) {
    if (error instanceof ContentError) throw error;
    throw new ContentError('Gambar gagal diproses. Coba file lain.');
  }
}

export async function uploadImage(data: { full: string; small?: string }, token: string) {
  const full = await webp(data.full, 1600);
  const small = data.small === undefined ? null : await webp(data.small, 480);
  const uuid = randomUUID();
  async function upload(id: string, bytes: Buffer) {
    await put('portfolio/images/' + id, bytes, { token, access: 'private', addRandomSuffix: false, contentType: 'image/webp' });
    return '/api/image?id=' + id;
  }
  const [src, thumbnail] = await Promise.all([
    upload(uuid + '.webp', full), small && upload(uuid + '-480.webp', small),
  ]);
  return { src, small: thumbnail || undefined, provenance: 'Portfolio upload' };
}
