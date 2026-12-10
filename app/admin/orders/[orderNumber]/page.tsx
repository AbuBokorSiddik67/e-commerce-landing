import { OrderDetailStatus } from '@/components/order-detail-status';
import { auth } from '@/lib/auth';
import { pool } from '@/lib/db';
import { statusBadgeClass, statusLabel } from '@/lib/order-status';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Eye,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  ReceiptText,
  UserRound,
} from 'lucide-react';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

type OrderItem = {
  sku?: string;
  name?: string;
  color?: string;
  size?: string;
  quantity?: number;
  price?: number;
  piece?: number;
  discount?: number;
  bundleDiscount?: number;
  total?: number;
  image?: string;
};

const money = (value: number) =>
  `৳${value.toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    const count = await pool.query('SELECT 1 FROM "user" LIMIT 1');
    redirect(count.rowCount ? '/admin/sign-in' : '/admin/setup');
  }
  if (session.user.role !== 'admin') redirect('/');

  const result = await pool.query(
    'SELECT order_number, customer_name, customer_email, customer_phone, shipping_address, subtotal, total, status, delivery_charge, discount_total, note, created_at, items, payment_method FROM store_orders WHERE "userId" = $1 AND upper(order_number) = upper($2) LIMIT 1',
    [session.user.id, orderNumber],
  );
  if (!result.rowCount) notFound();

  const order = result.rows[0];
  const items: OrderItem[] = Array.isArray(order.items) ? order.items : [];
  const subtotal = Number(order.subtotal);
  const total = Number(order.total);
  const status = String(order.status);
  const deliveryCharge = Number(order.delivery_charge);
  const comboDiscount = items.reduce(
    (sum, item) => sum + (Number(item.discount) || 0),
    0,
  );
  const shirtBundleSavings = items.reduce(
    (sum, item) => sum + (Number(item.bundleDiscount) || 0),
    0,
  );
  const placedAt = new Date(order.created_at);
  const itemCount = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) || 0) * (Number(item.piece) >= 1 ? Number(item.piece) : 1),
    0,
  );
  const paymentMethod = order.payment_method || 'Cash on delivery';

  return (
    <main className="admin-shell">
      <div className="admin-main order-detail-main">
        <header className="admin-topbar">
          <Link className="order-detail-back" href="/admin">
            <ArrowLeft /> Back to orders
          </Link>
          <div className="breadcrumbs">
            <span>Studio</span>
            <ChevronRight />
            <Link href="/admin">Orders</Link>
            <ChevronRight />
            <strong>{order.order_number}</strong>
          </div>
          <div className="topbar-actions">
            <Link
              className="view-store-link"
              href="/"
              target="_blank"
              rel="noreferrer"
            >
              <Eye /> View storefront <ArrowUpRight />
            </Link>
          </div>
        </header>
        <div className="admin-content">
          <div className="page-heading order-detail-heading">
            <div>
              <p className="eyebrow admin-eyebrow">ORDER DETAILS</p>
              <h1>{order.order_number}</h1>
              <div className="order-detail-meta">
                <span className={`status-badge ${statusBadgeClass(status)}`}>
                  <i />
                  {statusLabel(status)}
                </span>
                <span>
                  <CalendarDays />
                  {placedAt.toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
                <span>
                  <Package />
                  {itemCount} {itemCount === 1 ? 'piece' : 'pieces'}
                </span>
              </div>
            </div>
            <div className="order-detail-amount">
              <span>ORDER TOTAL</span>
              <strong>{money(total)}</strong>
            </div>
          </div>

          <div className="order-detail-grid">
            <section className="dashboard-card order-detail-card">
              <div className="order-card-heading">
                <div>
                  <p className="card-kicker">ITEMS</p>
                  <h2>Order items</h2>
                </div>
                <span className="subtle-card-text">
                  {items.length} {items.length === 1 ? 'line' : 'lines'}
                </span>
              </div>
              {items.length ? (
                <div className="table-scroll">
                  <table className="admin-table order-items-table">
                    <thead>
                      <tr>
                        <th>PRODUCT</th>
                        <th>SKU</th>
                        <th>VARIANT</th>
                        <th>QTY</th>
                        <th>PRICE</th>
                        <th>TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, index) => {
                        const quantity = Number(item.quantity) || 0;
                        const price = Number(item.price) || 0;
                        const lineDiscount = Number(item.discount) || 0;
                        const bundleDiscount = Number(item.bundleDiscount) || 0;
                        const piece = Number(item.piece) >= 1 ? Number(item.piece) : 1;
                        return (
                          <tr key={`${item.sku || 'item'}-${index}`}>
                            <td>
                              <div className="order-item-product">
                                {item.image ? (
                                  <span
                                    className="order-item-image"
                                    style={{
                                      backgroundImage: `url(${item.image})`,
                                    }}
                                  />
                                ) : (
                                  <span className="order-item-image order-item-image-empty">
                                    <Package />
                                  </span>
                                )}
                                <span>
                                  <strong>{item.name || 'Item'}</strong>
                                  <small>
                                    {item.color || 'Original'} ·{' '}
                                    {item.size || 'One size'}
                                  </small>
                                </span>
                              </div>
                            </td>
                            <td>{item.sku || '—'}</td>
                            <td>
                              {item.color || 'Original'} /{' '}
                              {item.size || 'One size'}
                              {piece > 1 && (
                                <small className="order-piece-note">
                                  {piece} pcs/pack · {quantity * piece} pieces
                                </small>
                              )}
                              {bundleDiscount > 0 && (
                                <small className="order-piece-note">
                                  Shirt bundle −{money(bundleDiscount)}
                                </small>
                              )}
                            </td>
                            <td>{quantity}</td>
                            <td>{money(price)}</td>
                            <td className="order-total">
                              {money(
                                price * quantity -
                                  lineDiscount -
                                  bundleDiscount,
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="order-detail-empty">
                  Item-level details aren’t available for this order.
                </p>
              )}
              <div className="order-summary">
                <div className="order-summary-row">
                  <span>Subtotal</span>
                  <span>{money(subtotal)}</span>
                </div>
                {comboDiscount > 0 && (
                  <div className="order-summary-row">
                    <span>Combo discount</span>
                    <span>−{money(comboDiscount)}</span>
                  </div>
                )}
                {shirtBundleSavings > 0 && (
                  <div className="order-summary-row">
                    <span>Shirt bundle · 3 single shirts</span>
                    <span>−{money(shirtBundleSavings)}</span>
                  </div>
                )}
                <div className="order-summary-row">
                  <span>Delivery</span>
                  <span>{money(deliveryCharge)}</span>
                </div>
                <div className="order-summary-row total">
                  <span>Order total</span>
                  <strong>{money(total)}</strong>
                </div>
              </div>
            </section>

            <aside className="order-detail-side">
              <OrderDetailStatus
                orderNumber={order.order_number}
                status={status}
              />

              <section className="dashboard-card order-detail-card">
                <div className="order-card-heading">
                  <div>
                    <p className="card-kicker">CUSTOMER</p>
                    <h2>Contact details</h2>
                  </div>
                </div>
                <div className="order-info-list">
                  <div className="order-info-row">
                    <UserRound />
                    <div>
                      <small>Name</small>
                      <span>{order.customer_name}</span>
                    </div>
                  </div>
                  {order.customer_email && (
                    <div className="order-info-row">
                      <Mail />
                      <div>
                        <small>Email</small>
                        <a href={`mailto:${order.customer_email}`}>
                          {order.customer_email}
                        </a>
                      </div>
                    </div>
                  )}
                  {order.customer_phone && (
                    <div className="order-info-row">
                      <Phone />
                      <div>
                        <small>Phone</small>
                        <a href={`tel:${order.customer_phone}`}>
                          {order.customer_phone}
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="dashboard-card order-detail-card">
                <div className="order-card-heading">
                  <div>
                    <p className="card-kicker">DELIVERY</p>
                    <h2>Shipping address</h2>
                  </div>
                </div>
                <div className="order-info-list">
                  <div className="order-info-row">
                    <MapPin />
                    <div>
                      <small>Deliver to</small>
                      <span>
                        {order.shipping_address ||
                          'No shipping address provided.'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {order.note && (
                <section className="dashboard-card order-detail-card">
                  <div className="order-card-heading">
                    <div>
                      <p className="card-kicker">CUSTOMER NOTE</p>
                      <h2>Note from the buyer</h2>
                    </div>
                  </div>
                  <div className="order-info-list">
                    <div className="order-info-row">
                      <MessageSquare />
                      <div>
                        <small>Note</small>
                        <span>{order.note}</span>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              <section className="dashboard-card order-detail-card">
                <div className="order-card-heading">
                  <div>
                    <p className="card-kicker">PAYMENT</p>
                    <h2>Payment method</h2>
                  </div>
                </div>
                <div className="order-info-list">
                  <div className="order-info-row">
                    <ReceiptText />
                    <div>
                      <small>Method</small>
                      <span>{paymentMethod}</span>
                    </div>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </main>
  );
}
