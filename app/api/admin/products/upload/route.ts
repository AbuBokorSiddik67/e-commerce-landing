import { getAdminSession } from '@/lib/admin-auth';
import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';

export const runtime = 'nodejs';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request: Request) {
  if (!(await getAdminSession()))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File))
    return NextResponse.json(
      { error: 'Choose a product image to upload.' },
      { status: 400 },
    );
  if (!allowedTypes.has(file.type))
    return NextResponse.json(
      { error: 'Use a JPG, PNG, or WebP image.' },
      { status: 415 },
    );
  if (file.size > 5 * 1024 * 1024)
    return NextResponse.json(
      { error: 'Images must be 5 MB or smaller.' },
      { status: 413 },
    );
  try {
    const blob = await put(
      `products/${randomUUID()}.${extensions[file.type]}`,
      file,
      { access: 'public', addRandomSuffix: false, contentType: file.type },
    );
    return NextResponse.json({ url: blob.url }, { status: 201 });
  } catch {
    return NextResponse.json(
      {
        error:
          'Image upload failed. Check the Blob store configuration and try again.',
      },
      { status: 500 },
    );
  }
}
