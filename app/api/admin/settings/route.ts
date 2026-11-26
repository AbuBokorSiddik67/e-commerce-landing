import { getAdminSession } from '@/lib/admin-auth';
import { pool } from '@/lib/db';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  const text = (key: string, max: number) =>
    typeof body[key] === 'string'
      ? (body[key] as string).trim().slice(0, max)
      : null;
  const currency = 'BDT';
  const analyticsId = text('analyticsId', 80);
  if (
    (currency && !/^[A-Z]{3}$/.test(currency)) ||
    (analyticsId && !/^(G-[A-Z0-9]+|UA-\d+-\d+)$/.test(analyticsId))
  )
    return NextResponse.json(
      { error: 'Check your currency or analytics ID.' },
      { status: 400 },
    );
  const settings = {
    storeName: text('storeName', 120),
    storeUrl: text('storeUrl', 255),
    contactEmail: text('contactEmail', 254),
    currency,
    seoTitle: text('seoTitle', 60),
    seoDescription: text('seoDescription', 160),
    analyticsId,
  };
  if (
    settings.contactEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.contactEmail)
  )
    return NextResponse.json(
      { error: 'Enter a valid contact email.' },
      { status: 400 },
    );
  await pool.query(
    `INSERT INTO store_settings ("userId", store_name, store_url, contact_email, currency, seo_title, seo_description, analytics_id, updated_at)
    VALUES ($1,COALESCE($2,'RADO-FASHION'),COALESCE($3,''),COALESCE($4,''),COALESCE($5,'BDT'),COALESCE($6,''),COALESCE($7,''),COALESCE($8,''),now())
    ON CONFLICT ("userId") DO UPDATE SET store_name=COALESCE(EXCLUDED.store_name,store_settings.store_name),store_url=COALESCE(EXCLUDED.store_url,store_settings.store_url),contact_email=COALESCE(EXCLUDED.contact_email,store_settings.contact_email),currency=COALESCE(EXCLUDED.currency,store_settings.currency),seo_title=COALESCE(EXCLUDED.seo_title,store_settings.seo_title),seo_description=COALESCE(EXCLUDED.seo_description,store_settings.seo_description),analytics_id=COALESCE(EXCLUDED.analytics_id,store_settings.analytics_id),updated_at=now()`,
    [
      session.user.id,
      settings.storeName,
      settings.storeUrl,
      settings.contactEmail,
      settings.currency,
      settings.seoTitle,
      settings.seoDescription,
      settings.analyticsId,
    ],
  );
  return NextResponse.json({ ok: true });
}
