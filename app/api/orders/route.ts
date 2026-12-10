import {
  isShirtCategory,
  lineTotalsForPieces,
  qualifiesForShirtBundle,
  roundMoney,
  shirtBundleDiscount,
} from '@/lib/combo';
import { pool } from '@/lib/db';
import type { ProductVariant } from '@/lib/product-types';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { revalidateStorefront } from '@/lib/store-revalidate';
import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    if (await isRateLimited('order', requestIp(request), 10, 600)) {
      return NextResponse.json(
        { error: 'Too many order attempts. Please wait a few minutes and try again.' },
        { status: 429 },
      );
    }
  } catch {
    // Never block checkout because the rate-limit store is unavailable.
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid order details.' },
      { status: 400 },
    );
  }
  const name =
    typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  const email =
    typeof body.email === 'string'
      ? body.email.trim().toLowerCase().slice(0, 254)
      : '';
  const phone =
    typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
  const phoneDigits = phone.replace(/\D/g, '');
  const address =
    typeof body.address === 'string' ? body.address.trim().slice(0, 500) : '';
  const note =
    typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
  const idempotencyKey =
    typeof body.idempotencyKey === 'string'
      ? body.idempotencyKey.trim().slice(0, 100)
      : '';
  const requested = Array.isArray(body.items) ? body.items : [];
  if (
    !name ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15 ||
    address.length < 8 ||
    requested.length < 1 ||
    requested.length > 10
  )
    return NextResponse.json(
      {
        error:
          'Enter your name, a valid phone number, delivery address, and at least one item. Email is optional.',
      },
      { status: 400 },
    );
  const quantitiesBySku = new Map<string, number>();
  const linesByKey = new Map<
    string,
    { sku: string; quantity: number; color: string; size: string }
  >();
  for (const item of requested) {
    const sku =
      item &&
      typeof item === 'object' &&
      'sku' in item &&
      typeof item.sku === 'string'
        ? item.sku.trim().slice(0, 80)
        : '';
    const quantity =
      item && typeof item === 'object' && 'quantity' in item
        ? Number(item.quantity)
        : NaN;
    const color =
      item &&
      typeof item === 'object' &&
      'color' in item &&
      typeof item.color === 'string'
        ? item.color.trim().slice(0, 40)
        : '';
    const size =
      item &&
      typeof item === 'object' &&
      'size' in item &&
      typeof item.size === 'string'
        ? item.size.trim().slice(0, 20)
        : '';
    if (
      !sku ||
      !color ||
      !size ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 20
    )
      return NextResponse.json(
        { error: 'One or more item options or quantities are invalid.' },
        { status: 400 },
      );
    const key = JSON.stringify([sku, color, size]);
    const existing = linesByKey.get(key);
    linesByKey.set(key, {
      sku,
      color,
      size,
      quantity: (existing?.quantity || 0) + quantity,
    });
    quantitiesBySku.set(sku, (quantitiesBySku.get(sku) || 0) + quantity);
  }
  if (
    [...quantitiesBySku.values()].some((quantity) => quantity > 20) ||
    [...linesByKey.values()].some((line) => line.quantity > 20)
  )
    return NextResponse.json(
      { error: 'The maximum quantity per product is 20.' },
      { status: 400 },
    );
  const requestedLines = [...linesByKey.values()];
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase();
  if (!owner)
    return NextResponse.json(
      { error: 'Store checkout is not available right now.' },
      { status: 503 },
    );
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userResult = await client.query(
      'SELECT id FROM "user" WHERE email = $1 AND role = $2 LIMIT 1',
      [owner, 'admin'],
    );
    if (!userResult.rowCount) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'Store checkout is not available right now.' },
        { status: 503 },
      );
    }
    const userId = userResult.rows[0].id;
    if (idempotencyKey) {
      // Serialize repeated submissions of the same checkout so a slow network
      // or double click can never create more than one order.
      await client.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [`${userId}:${idempotencyKey}`],
      );
      const existingOrder = await client.query(
        'SELECT order_number, total FROM store_orders WHERE "userId" = $1 AND idempotency_key = $2 LIMIT 1',
        [userId, idempotencyKey],
      );
      if (existingOrder.rowCount) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          {
            orderNumber: existingOrder.rows[0].order_number,
            total: Number(existingOrder.rows[0].total),
            currency: 'BDT',
            duplicate: true,
          },
          { status: 200 },
        );
      }
    }
    const skuList = [...quantitiesBySku.keys()];
    const productResult = await client.query(
      'SELECT id, sku, name, category, price, sale_price, stock, piece, combo_pieces, combo_discount, image_url, variants FROM store_products WHERE "userId" = $1 AND status = $2 AND sku = ANY($3::text[]) FOR UPDATE',
      [userId, 'active', skuList],
    );
    if (productResult.rowCount !== skuList.length) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'A product is no longer available. Please refresh your bag.' },
        { status: 409 },
      );
    }
    const productsBySku = new Map<string, Record<string, unknown>>(
      productResult.rows.map((product) => [product.sku, product]),
    );
    for (const line of requestedLines) {
      const product = productsBySku.get(line.sku)!;
      const variants = Array.isArray(product.variants)
        ? (product.variants as ProductVariant[])
        : [];
      const selectedVariant = variants.find(
        (variant) => variant.color === line.color,
      );
      const validSelection = variants.length
        ? selectedVariant?.sizes.includes(line.size)
        : line.color === 'Original' && line.size === 'One size';
      if (!validSelection) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          {
            error:
              'A selected color or size is no longer available. Please refresh the product page.',
          },
          { status: 409 },
        );
      }
    }
    for (const [sku, quantity] of quantitiesBySku) {
      const product = productsBySku.get(sku)!;
      if (Number(product.stock) < quantity)
        throw new Error(`Not enough stock for ${product.name}.`);
    }
    // Combo thresholds are per product (SKU), so different colours or sizes
    // of the same product count towards the same offer.
    const piecesBySku = new Map<string, number>();
    for (const [sku, quantity] of quantitiesBySku) {
      const product = productsBySku.get(sku)!;
      const piece = Number(product.piece) >= 1 ? Number(product.piece) : 1;
      piecesBySku.set(sku, piece * quantity);
    }
    const linePricing = requestedLines.map((line) => {
      const product = productsBySku.get(line.sku)!;
      const piece = Number(product.piece) >= 1 ? Number(product.piece) : 1;
      const comboPieces =
        product.combo_pieces === null || product.combo_pieces === undefined
          ? null
          : Number(product.combo_pieces);
      const comboDiscount =
        product.combo_discount === null || product.combo_discount === undefined
          ? null
          : Number(product.combo_discount);
      const totals = lineTotalsForPieces(
        {
          price: Number(product.price),
          salePrice:
            product.sale_price === null || product.sale_price === undefined
              ? null
              : Number(product.sale_price),
          piece,
          comboPieces,
          comboDiscount,
        },
        line.quantity,
        piecesBySku.get(line.sku) ?? 0,
      );
      return { line, product, piece, totals };
    });

    // Automatic shirt bundle: exactly 3 single shirts cost ৳1,250 in total.
    const shirtEntries = linePricing
      .map((entry, index) => ({ ...entry, index }))
      .filter((entry) => isShirtCategory(String(entry.product.category)));
    const shirtBundleEligible = qualifiesForShirtBundle(
      shirtEntries.map((entry) => ({
        quantity: entry.line.quantity,
        product: {
          category: String(entry.product.category),
          piece: entry.piece,
        },
      })),
    );
    const shirtNetTotal = roundMoney(
      shirtEntries.reduce((sum, entry) => sum + entry.totals.total, 0),
    );
    const shirtBundleSavings = shirtBundleDiscount(
      shirtNetTotal,
      shirtBundleEligible,
    );
    const bundleAllocations = new Map<number, number>();
    if (shirtBundleSavings > 0 && shirtNetTotal > 0) {
      let remaining = shirtBundleSavings;
      shirtEntries.forEach((entry, position) => {
        const allocation =
          position === shirtEntries.length - 1
            ? remaining
            : roundMoney(
                (shirtBundleSavings * entry.totals.total) / shirtNetTotal,
              );
        bundleAllocations.set(entry.index, allocation);
        remaining = roundMoney(remaining - allocation);
      });
    }

    const items = linePricing.map(({ line, product, piece, totals }, index) => {
      const bundleDiscount = bundleAllocations.get(index) || 0;
      return {
        sku: line.sku,
        name: product.name,
        category: String(product.category),
        color: line.color,
        size: line.size,
        quantity: line.quantity,
        piece,
        price: totals.unitPrice,
        discount: totals.discount,
        bundleDiscount,
        total: roundMoney(totals.total - bundleDiscount),
        image: product.image_url || '',
      };
    });

    // `subtotal` stays the pre-discount value so the order record is auditable;
    // combo and shirt-bundle savings are stored separately and subtracted.
    const subtotal = roundMoney(
      items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    );
    const discountTotal = roundMoney(
      items.reduce(
        (sum, item) => sum + item.discount + item.bundleDiscount,
        0,
      ),
    );

    const deliveryArea =
      typeof body.deliveryArea === 'string' ? body.deliveryArea : '';

    const deliveryCharges: Record<string, number> = {
      inside_dhaka: 70,
      outside_dhaka: 120,
    };

    const deliveryCharge = deliveryCharges[deliveryArea];

    if (deliveryCharge === undefined) {
      await client.query('ROLLBACK');

      return NextResponse.json(
        { error: 'Please select a valid delivery area.' },
        { status: 400 },
      );
    }
    const total = roundMoney(subtotal - discountTotal + deliveryCharge);
    for (const [sku, quantity] of quantitiesBySku)
      await client.query(
        'UPDATE store_products SET stock = stock - $3, updated_at = now() WHERE "userId" = $1 AND sku = $2',
        [userId, sku, quantity],
      );
    const orderNumber = `JEN-${randomBytes(4).toString('hex').toUpperCase()}`;
    await client.query(
      'INSERT INTO store_orders (id, "userId", order_number, customer_name, customer_email, subtotal, total, status, delivery_charge, customer_phone, shipping_address, items, payment_method, idempotency_key, note, discount_total) VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14, $15)',
      [
        userId,
        orderNumber,
        name,
        email || null,
        subtotal,
        total,
        'processing',
        deliveryCharge,
        phone,
        address,
        JSON.stringify(items),
        'Cash on delivery',
        idempotencyKey || null,
        note || null,
        discountTotal,
      ],
    );
    await client.query('COMMIT');
    revalidateStorefront();
    return NextResponse.json(
      { orderNumber, total, currency: 'BDT' },
      { status: 201 },
    );
  } catch (error) {
    await client.query('ROLLBACK');
    return NextResponse.json(
      {
        error:
          error instanceof Error && error.message.startsWith('Not enough stock')
            ? error.message
            : 'Could not place your order. Please try again.',
      },
      {
        status:
          error instanceof Error && error.message.startsWith('Not enough stock')
            ? 409
            : 500,
      },
    );
  } finally {
    client.release();
  }
}
