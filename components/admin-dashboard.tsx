'use client';

import { CatalogManager } from '@/components/catalog-manager';
import { ProductEditor } from '@/components/product-editor';
import {
  ORDER_STATUSES,
  statusBadgeClass,
  statusLabel,
} from '@/lib/order-status';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  Eye,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Tag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { authClient } from '@/lib/auth-client';
import type { ProductVariant } from '@/lib/product-types';

type AdminProduct = {
  id: string;
  name: string;
  sku: string;
  category: string;
  collection: string;
  description: string;
  price: number;
  salePrice: number | null;
  stock: number;
  status: string;
  image: string;
  variants: ProductVariant[];
};
type AdminOrder = {
  id: string;
  customer: string;
  date: string;
  total: string;
  status: string;
};
const fallbackProductImage =
  'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p2-bKXe7GzbqSg8pBeu9njoqWY6gogYTE.jpeg';
const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Orders', icon: ClipboardList },
  { label: 'Products', icon: Package },
  { label: 'Collections', icon: Boxes },
  { label: 'Categories', icon: Tag },
];
const periods = ['7 days', '30 days', '90 days', '12 months'];

type AdminSettings = {
  storeName: string;
  storeUrl: string;
  contactEmail: string;
  currency: string;
  seoTitle: string;
  seoDescription: string;
  analyticsId: string;
};

export function AdminDashboard({
  initialProducts,
  initialOrders,
  dailyRevenue,
  grossRevenue,
  orderCount,
  confirmedOrderCount,
  settings,
}: {
  initialProducts: AdminProduct[];
  initialOrders: AdminOrder[];
  dailyRevenue: number[];
  grossRevenue: number;
  orderCount: number;
  confirmedOrderCount: number;
  settings: AdminSettings;
}) {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState('Overview');
  const [period, setPeriod] = useState('30 days');
  const [rangeOpen, setRangeOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [products, setProducts] = useState(initialProducts);
  const [catalogCategories, setCatalogCategories] = useState<string[]>([]);
  const [catalogCollections, setCatalogCollections] = useState<string[]>([]);
  const [orders, setOrders] = useState(initialOrders);
  const [statusOrder, setStatusOrder] = useState<AdminOrder | null>(null);
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [reportPending, setReportPending] = useState(false);
  const [category, setCategory] = useState('All categories');
  const [saved, setSaved] = useState(false);
  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(
    null,
  );
  const [orderFilter, setOrderFilter] = useState('All orders');
  const [notice, setNotice] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    if (activeNav !== 'Products') return;
    fetch('/api/admin/taxonomies')
      .then((response) => response.json())
      .then((result) => {
        const values = (result.taxonomies || []) as {
          kind: string;
          name: string;
        }[];
        setCatalogCategories(
          values
            .filter((item) => item.kind === 'Category')
            .map((item) => item.name),
        );
        setCatalogCollections(
          values
            .filter((item) => item.kind === 'Collection')
            .map((item) => item.name),
        );
      })
      .catch(() => undefined);
  }, [activeNav]);
  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);
  async function updateOrderStatus(order: AdminOrder, status: string) {
    setUpdatingOrder(order.id);
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderNumber: order.id, status }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setNotice(result?.error || 'Could not update the order status.');
        return;
      }
      setOrders((current) =>
        current.map((item) =>
          item.id === order.id
            ? { ...item, status: statusLabel(status) }
            : item,
        ),
      );
      setStatusOrder(null);
      setNotice(`Order ${order.id} marked as ${statusLabel(status)}`);
      router.refresh();
    } catch {
      setNotice('Could not update the order status. Please try again.');
    } finally {
      setUpdatingOrder(null);
    }
  }
  async function downloadReport() {
    setReportPending(true);
    try {
      const response = await fetch('/api/admin/reports/orders');
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setNotice(result?.error || 'Could not download the report.');
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `orders-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setNotice('Order report downloaded');
    } catch {
      setNotice('Could not download the report. Please try again.');
    } finally {
      setReportPending(false);
    }
  }
  const maxRevenue = Math.max(...dailyRevenue, 1);
  const chartValues = dailyRevenue.map((amount) =>
    Math.round((amount / maxRevenue) * 100),
  );
  const visibleProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.name.toLowerCase().includes(productSearch.toLowerCase()) &&
          (category === 'All categories' || product.category === category),
      ),
    [category, productSearch, products],
  );
  const heading = activeNav === 'Overview' ? 'Good morning' : activeNav;
  const revenue = `৳${grossRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const orderData =
    orderFilter === 'All orders'
      ? orders
      : orders.filter((order) => order.status === orderFilter);
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result?.error) {
        setNotice('Could not sign out. Please try again.');
        setSigningOut(false);
        return;
      }
      router.replace('/admin/sign-in');
      router.refresh();
    } catch {
      setNotice('Could not sign out. Please try again.');
      setSigningOut(false);
    }
  }
  async function saveSettings() {
    const value = (id: string) =>
      (
        document.getElementById(id) as
          | HTMLInputElement
          | HTMLTextAreaElement
          | HTMLSelectElement
          | null
      )?.value;
    const response = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        storeName: value('store-name'),
        storeUrl: value('store-url'),
        contactEmail: value('store-email'),
        currency: value('store-currency'),
        seoTitle: value('seo-title'),
        seoDescription: value('seo-description'),
        analyticsId: value('analytics-id'),
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      setNotice(result.error || 'Could not save settings');
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }
  return (
    <main className="admin-shell">
      <aside className={`admin-sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <a href="/" className="admin-brand">
          RADO-FASHION
        </a>
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Admin navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => {
                setActiveNav(label);
                setMobileNavOpen(false);
              }}
              className={`sidebar-link ${activeNav === label ? 'active' : ''}`}
              aria-current={activeNav === label ? 'page' : undefined}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <p className="nav-caption secondary-caption">GROW YOUR STORE</p>
        <button
          className={`sidebar-link ${activeNav === 'Marketing & SEO' ? 'active' : ''}`}
          onClick={() => setActiveNav('Marketing & SEO')}
        >
          <TrendingUp />
          <span>Marketing & SEO</span>
        </button>
        <div className="sidebar-bottom">
          <button
            className={`sidebar-link ${activeNav === 'Settings' ? 'active' : ''}`}
            onClick={() => setActiveNav('Settings')}
          >
            <Settings />
            <span>Settings</span>
          </button>
          <button
            className="sidebar-link sidebar-signout"
            onClick={() => void signOut()}
            disabled={signingOut}
          >
            <LogOut />
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      </aside>
      {mobileNavOpen && (
        <button
          className="nav-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <div className="admin-main">
        <header className="admin-topbar">
          <button
            className="mobile-menu-button"
            aria-label="Open navigation"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu />
          </button>
          <div className="breadcrumbs">
            <span>Studio</span>
            <ChevronRight />
            <strong>{activeNav}</strong>
          </div>
          <div className="topbar-actions">
            <a
              className="view-store-link"
              href="/"
              target="_blank"
              rel="noreferrer"
            >
              <Eye /> View storefront <ArrowUpRight />
            </a>
            {/* <button
              className="icon-button notification-button"
              aria-label="Notifications"
            >
              <Bell />
              <i />
            </button> */}
            {/* <span className="topbar-divider" />
            <span className="profile-avatar top-profile">J</span> */}
          </div>
        </header>
        <div className="admin-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow admin-eyebrow">YOUR STORE, AT A GLANCE</p>
              <h1>
                {heading}
                <span className="heading-period">.</span>
              </h1>
              <p>
                {activeNav === 'Overview'
                  ? 'Here’s what’s happening with your store today.'
                  : `Manage your ${activeNav.toLowerCase()} and keep everything in order.`}
              </p>
            </div>
            {(activeNav === 'Products' || activeNav === 'Overview') && (
              <button
                className="button-dark admin-add-button"
                disabled={reportPending}
                onClick={() => {
                  if (activeNav === 'Products') {
                    setEditingProduct(null);
                    setProductModal(true);
                  } else downloadReport();
                }}
              >
                {activeNav === 'Products' ? <Plus /> : <Download />}{' '}
                {activeNav === 'Products'
                  ? 'Add product'
                  : reportPending
                    ? 'Preparing…'
                    : 'Download report'}
              </button>
            )}
          </div>
          {notice && (
            <div className="admin-notice">
              <Check />
              {notice}
              <button
                aria-label="Dismiss notification"
                onClick={() => setNotice('')}
              >
                <X />
              </button>
            </div>
          )}
          {activeNav === 'Overview' || activeNav === 'Analytics' ? (
            <>
              <div className="analytics-toolbar">
                <div className="live-status">
                  <span /> All systems looking good
                </div>
                <div className="toolbar-right">
                  <span className="updated-label">Updated just now</span>
                  <div className="range-select">
                    <button
                      className="range-button"
                      onClick={() => setRangeOpen(!rangeOpen)}
                    >
                      <CalendarDays />
                      {period}
                      <ChevronDown />
                    </button>
                    {rangeOpen && (
                      <div className="range-menu">
                        {periods.map((option) => (
                          <button
                            key={option}
                            onClick={() => {
                              setPeriod(option);
                              setRangeOpen(false);
                            }}
                          >
                            {option}
                            {period === option && <Check />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <section className="metrics-grid" aria-label="Store metrics">
                <Metric
                  label="Gross revenue"
                  value={revenue}
                  change="—"
                  icon={TrendingUp}
                  period={period}
                />
                <Metric
                  label="Orders"
                  value={String(orderCount)}
                  change="—"
                  icon={ShoppingBag}
                  period={period}
                />
                <Metric
                  label="Average order value"
                  value={`৳${confirmedOrderCount ? (grossRevenue / confirmedOrderCount).toFixed(2) : '0.00'}`}
                  change="—"
                  icon={Activity}
                  period={period}
                />
                <Metric
                  label="Products in stock"
                  value={String(
                    products.reduce((sum, product) => sum + product.stock, 0),
                  )}
                  change={`${products.filter((product) => product.stock < 5).length} low`}
                  icon={Boxes}
                  period={period}
                  stock
                />
              </section>
              <section className="overview-grid">
                <article className="dashboard-card revenue-card">
                  <div className="card-heading">
                    <div>
                      <p className="card-kicker">REVENUE OVER TIME</p>
                      <div className="chart-title">
                        {revenue}
                        <span className="chart-change">
                          Based on your orders
                        </span>
                      </div>
                    </div>
                    <button
                      className="quiet-action"
                      aria-label="More chart options"
                    >
                      <MoreHorizontal />
                    </button>
                  </div>
                  <div className="chart-wrap">
                    <div className="chart-y-labels">
                      <span>৳4,000</span>
                      <span>৳3,000</span>
                      <span>৳2,000</span>
                      <span>৳1,000</span>
                      <span>৳0</span>
                    </div>
                    <svg
                      className="revenue-chart"
                      viewBox="0 0 700 220"
                      role="img"
                      aria-label={`Revenue chart for the last ${period}`}
                      preserveAspectRatio="none"
                    >
                      <defs>
                        <linearGradient
                          id="chart-fill"
                          x1="0"
                          x2="0"
                          y1="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#a95546"
                            stopOpacity=".17"
                          />
                          <stop
                            offset="100%"
                            stopColor="#a95546"
                            stopOpacity="0"
                          />
                        </linearGradient>
                      </defs>
                      {[20, 65, 110, 155, 200].map((y) => (
                        <line
                          key={y}
                          x1="0"
                          x2="700"
                          y1={y}
                          y2={y}
                          stroke="#ece9e4"
                          strokeDasharray="3 5"
                        />
                      ))}
                      <path
                        d={`M 0 ${196 - chartValues[0] * 1.6} ${chartValues.map((height, index) => `L ${index * 63.6} ${196 - height * 1.6}`).join(' ')} L 700 200 L 0 200 Z`}
                        fill="url(#chart-fill)"
                      />
                      <path
                        d={`M 0 ${196 - chartValues[0] * 1.6} ${chartValues.map((height, index) => `L ${index * 63.6} ${196 - height * 1.6}`).join(' ')}`}
                        fill="none"
                        stroke="#a95546"
                        strokeWidth="2.5"
                        vectorEffect="non-scaling-stroke"
                      />
                      {chartValues.map((height, index) => (
                        <circle
                          key={index}
                          cx={index * 63.6}
                          cy={196 - height * 1.6}
                          r="3"
                          fill="#fff"
                          stroke="#a95546"
                          strokeWidth="2"
                          vectorEffect="non-scaling-stroke"
                        />
                      ))}
                    </svg>
                  </div>
                  <div className="chart-x-labels">
                    <span>Oct 1</span>
                    <span>Oct 5</span>
                    <span>Oct 10</span>
                    <span>Oct 15</span>
                    <span>Oct 20</span>
                    <span>Oct 25</span>
                    <span>Oct 30</span>
                  </div>
                </article>
                <article className="dashboard-card source-card">
                  <div className="card-heading">
                    <div>
                      <p className="card-kicker">YOUR CATALOGUE</p>
                      <span className="subtle-card-text">
                        Current inventory
                      </span>
                    </div>
                    <button
                      className="quiet-action"
                      aria-label="More product options"
                    >
                      <MoreHorizontal />
                    </button>
                  </div>
                  <div className="top-products">
                    {products.slice(0, 4).map((product, index) => (
                      <div className="top-product" key={product.sku}>
                        <span className="rank">0{index + 1}</span>
                        <span
                          className="mini-product"
                          style={{ backgroundImage: `url(${product.image})` }}
                        />
                        <div className="top-product-name">
                          <strong>{product.name}</strong>
                          <small>{product.sku}</small>
                        </div>
                        <span className="units-sold">
                          {product.stock} in stock
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    className="inline-card-link"
                    onClick={() => setActiveNav('Products')}
                  >
                    View products <ArrowRight />
                  </button>
                </article>
              </section>
              <section className="dashboard-card orders-card">
                <div className="card-heading">
                  <div>
                    <p className="card-kicker">RECENT ORDERS</p>
                    <span className="subtle-card-text">
                      A little look at what&apos;s moving
                    </span>
                  </div>
                  <button
                    className="text-link admin-view-all"
                    onClick={() => setActiveNav('Orders')}
                  >
                    View all orders <ArrowRight />
                  </button>
                </div>
                <OrdersTable orders={orders.slice(0, 3)} />
              </section>
              <div className="admin-footer-note">
                <ShieldCheck /> Your store data is securely stored and
                protected.
              </div>
            </>
          ) : activeNav === 'Products' ? (
            <section className="dashboard-card management-card">
              <div className="management-tools">
                <label className="table-search">
                  <Search />
                  <input
                    key="products-search"
                    placeholder="Search products..."
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                  />
                </label>
                <label className="filter-select">
                  <SlidersHorizontal />
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    <option>All categories</option>
                    {Array.from(
                      new Set(products.map((product) => product.category)),
                    ).map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
                <button
                  className="icon-button export-button"
                  aria-label="Export products"
                  onClick={() =>
                    setNotice('Your product list is ready to export')
                  }
                >
                  <Download />
                </button>
              </div>
              <div className="table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>SKU</th>
                      <th>COLLECTION</th>
                      <th>CATEGORY</th>
                      <th>PRICE</th>
                      <th>IN STOCK</th>
                      <th>STATUS</th>
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleProducts.map((product) => (
                      <tr key={product.sku}>
                        <td>
                          <div className="product-cell">
                            <span
                              className="table-product-image"
                              style={{
                                backgroundImage: `url(${product.image})`,
                              }}
                            />
                            <strong>{product.name}</strong>
                          </div>
                        </td>
                        <td>{product.sku}</td>
                        <td>{product.collection}</td>
                        <td>{product.category}</td>
                        <td>
                          {product.salePrice !== null &&
                          product.salePrice < product.price ? (
                            <>
                              <del>
                                ৳
                                {product.price.toLocaleString('en-BD', {
                                  minimumFractionDigits: 2,
                                })}
                              </del>{' '}
                              <strong>
                                ৳
                                {product.salePrice.toLocaleString('en-BD', {
                                  minimumFractionDigits: 2,
                                })}
                              </strong>
                            </>
                          ) : (
                            <>
                              ৳
                              {product.price.toLocaleString('en-BD', {
                                minimumFractionDigits: 2,
                              })}
                            </>
                          )}
                        </td>
                        <td>{product.stock} units</td>
                        <td>
                          <span
                            className={`status-badge ${product.status === 'Low stock' ? 'status-low' : 'status-active'}`}
                          >
                            <i />
                            {product.status}
                          </span>
                        </td>
                        <td>
                          <div className="product-row-actions">
                            <button
                              className="table-action"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => {
                                setEditingProduct(product);
                                setProductModal(true);
                              }}
                            >
                              <MoreHorizontal />
                            </button>
                            <button
                              className="table-action delete-product-action"
                              aria-label={`Delete ${product.name}`}
                              onClick={async () => {
                                if (
                                  !window.confirm(
                                    `Delete ${product.name}? This cannot be undone.`,
                                  )
                                )
                                  return;
                                const response = await fetch(
                                  '/api/admin/products',
                                  {
                                    method: 'DELETE',
                                    headers: {
                                      'content-type': 'application/json',
                                    },
                                    body: JSON.stringify({ id: product.id }),
                                  },
                                );
                                const result = await response.json();
                                if (!response.ok)
                                  setNotice(
                                    result.error || 'Could not delete product',
                                  );
                                else {
                                  setProducts((current) =>
                                    current.filter(
                                      (item) => item.id !== product.id,
                                    ),
                                  );
                                  setNotice('Product deleted');
                                }
                              }}
                            >
                              <Trash2 />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="table-footer">
                <span>
                  Showing {visibleProducts.length} of {products.length} products
                </span>
                <div>
                  <button aria-label="Previous page" disabled>
                    <ChevronLeft />
                  </button>
                  <span>1</span>
                  <button aria-label="Next page" disabled>
                    <ChevronRight />
                  </button>
                </div>
              </div>
            </section>
          ) : activeNav === 'Orders' ? (
            <section className="dashboard-card management-card">
              <div className="management-tools">
                <label className="table-search">
                  <Search />
                  <input
                    key="orders-search"
                    placeholder="Search orders or customers..."
                  />
                </label>
                <label className="filter-select">
                  <SlidersHorizontal />
                  <select
                    value={orderFilter}
                    onChange={(event) => setOrderFilter(event.target.value)}
                  >
                    <option>All orders</option>
                    <option>Processing</option>
                    <option>Confirmed</option>
                    <option>Shipped</option>
                    <option>Delivered</option>
                    <option>Cancelled</option>
                  </select>
                  <ChevronDown />
                </label>
              </div>
              <div className="table-scroll">
                <OrdersTable
                  orders={orderData}
                  detailed
                  onOpenStatus={setStatusOrder}
                />
              </div>
              <div className="table-footer">
                <span>Showing {orderData.length} orders</span>
                <div>
                  <button aria-label="Previous page" disabled>
                    <ChevronLeft />
                  </button>
                  <span>1</span>
                  <button aria-label="Next page" disabled>
                    <ChevronRight />
                  </button>
                </div>
              </div>
            </section>
          ) : activeNav === 'Collections' || activeNav === 'Categories' ? (
            <CatalogManager
              kind={activeNav === 'Collections' ? 'Collection' : 'Category'}
            />
          ) : activeNav === 'Marketing & SEO' ? (
            <section className="seo-grid">
              <div className="dashboard-card settings-card">
                <div className="card-heading">
                  <div>
                    <p className="card-kicker">SEARCH ENGINE OPTIMIZATION</p>
                    <span className="subtle-card-text">
                      Help the right people find your store.
                    </span>
                  </div>
                  <span className="settings-icon">
                    <Search />
                  </span>
                </div>
                <label className="admin-field">
                  Homepage title
                  <input
                    id="seo-title"
                    defaultValue={settings.seoTitle}
                    maxLength={60}
                  />
                  <small>Keep it under 60 characters for search results.</small>
                </label>
                <label className="admin-field">
                  Meta description
                  <textarea
                    id="seo-description"
                    defaultValue={settings.seoDescription}
                    maxLength={160}
                  />
                  <small>Shown below your page title in search results.</small>
                </label>
                <label className="admin-field">
                  Social sharing image URL
                  <input placeholder="https://yourstore.com/og-image.jpg" />
                </label>
                <label className="admin-field">
                  Google Analytics measurement ID
                  <input
                    id="analytics-id"
                    defaultValue={settings.analyticsId}
                    placeholder="G-XXXXXXXXXX"
                  />
                </label>
                <label className="admin-field">
                  Google Search Console verification
                  <input placeholder="Paste your verification token" />
                </label>
                <button
                  className="button-dark save-settings"
                  onClick={saveSettings}
                >
                  {saved ? <Check /> : <Check />}
                  {saved ? 'Settings saved' : 'Save settings'}
                </button>
              </div>
              {/* <div className="dashboard-card settings-card marketing-side">
                <p className="card-kicker">SEARCH PREVIEW</p>
                <div className="search-preview">
                  <small>jenniferstudio.com</small>
                  <a href="/">Jennifer Studio — Considered modestwear</a>
                  <p>
                    Thoughtful modest fashion for everyday living. Discover
                    considered layers, natural textures, and modern silhouettes
                    at Jennifer Studio.
                  </p>
                </div>
                <div className="tracking-note">
                  <Activity />
                  <div>
                    <strong>Analytics at a glance</strong>
                    <p>
                      Connect your Google Analytics ID to understand how
                      visitors discover and move through your store.
                    </p>
                  </div>
                </div>
              </div> */}
            </section>
          ) : (
            <section className="dashboard-card settings-card general-settings">
              <div className="card-heading">
                <div>
                  <p className="card-kicker">STORE PREFERENCES</p>
                  <span className="subtle-card-text">
                    Your storefront details and operations.
                  </span>
                </div>
                <span className="settings-icon">
                  <Settings />
                </span>
              </div>
              <label className="admin-field">
                Store name
                <input id="store-name" defaultValue={settings.storeName} />
              </label>
              <label className="admin-field">
                Store URL
                <input id="store-url" defaultValue={settings.storeUrl} />
              </label>
              <label className="admin-field">
                Contact email
                <input
                  id="store-email"
                  type="email"
                  defaultValue={settings.contactEmail}
                />
              </label>
              <label className="admin-field">
                Store currency
                <select id="store-currency" value="BDT" disabled>
                  <option value="BDT">BDT — Bangladeshi Taka (৳)</option>
                </select>
                <small>Prices are shown in Bangladeshi Taka.</small>
              </label>
              <button
                className="button-dark save-settings"
                onClick={saveSettings}
              >
                <Check />
                {saved ? 'Settings saved' : 'Save preferences'}
              </button>
            </section>
          )}
        </div>
      </div>
      {statusOrder && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setStatusOrder(null);
          }}
        >
          <div
            className="status-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-status-title"
          >
            <button
              className="modal-close"
              aria-label="Close status dialog"
              onClick={() => setStatusOrder(null)}
            >
              <X />
            </button>
            <p className="eyebrow admin-eyebrow">UPDATE ORDER</p>
            <h2 id="order-status-title">{statusOrder.id}</h2>
            <p className="status-modal-copy">
              {statusOrder.customer} · {statusOrder.total}
            </p>
            <div className="status-options">
              {ORDER_STATUSES.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={
                    statusOrder.status.toLowerCase() === option ? 'active' : ''
                  }
                  disabled={updatingOrder !== null}
                  onClick={() => updateOrderStatus(statusOrder, option)}
                >
                  <span>{statusLabel(option)}</span>
                  {statusOrder.status.toLowerCase() === option && <Check />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {productModal && (
        <ProductEditor
          product={editingProduct}
          categories={Array.from(
            new Set([
              ...catalogCategories,
              ...products.map((product) => product.category),
              'Abayas',
              'Hijabs',
              'Layers',
              'Sets',
            ]),
          )}
          collections={Array.from(
            new Set([
              ...catalogCollections,
              ...products.map((product) => product.collection),
              'New arrivals',
              'The Everyday Edit',
              'Layering Pieces',
            ]),
          )}
          onClose={() => setProductModal(false)}
          onSaved={(savedProduct) => {
            setProducts((current) =>
              editingProduct
                ? current.map((product) =>
                    product.id === savedProduct.id ? savedProduct : product,
                  )
                : [savedProduct, ...current],
            );
            setProductModal(false);
            setEditingProduct(null);
            setNotice(
              editingProduct
                ? 'Product changes saved'
                : 'Product saved to your catalogue',
            );
          }}
        />
      )}
    </main>
  );
}

function Metric({
  label,
  value,
  change,
  icon: Icon,
  period,
  stock = false,
}: {
  label: string;
  value: string;
  change: string;
  icon: React.ComponentType<{ className?: string }>;
  period: string;
  stock?: boolean;
}) {
  return (
    <article className="dashboard-card metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <Icon />
      </div>
      <strong className="metric-value">{value}</strong>
      <div className={`metric-delta ${stock ? 'stock-delta' : ''}`}>
        {stock ? <ArrowDownRight /> : <ArrowUpRight />}
        <span>{change}</span>
        <small>{stock ? 'need attention' : `vs. previous ${period}`}</small>
      </div>
    </article>
  );
}

function OrdersTable({
  orders,
  detailed = false,
  onOpenStatus,
}: {
  orders: AdminOrder[];
  detailed?: boolean;
  onOpenStatus?: (order: AdminOrder) => void;
}) {
  const router = useRouter();
  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>ORDER</th>
          <th>CUSTOMER</th>
          <th>DATE</th>
          <th>TOTAL</th>
          <th>STATUS</th>
          {detailed && (
            <th>
              <span className="sr-only">Actions</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {orders.length ? (
          orders.map((order) => (
            <tr
              key={order.id}
              className={detailed ? 'order-row' : undefined}
              onClick={
                detailed
                  ? () =>
                      router.push(
                        `/admin/orders/${encodeURIComponent(order.id)}`,
                      )
                  : undefined
              }
            >
              <td className="order-id">
                {detailed ? (
                  <Link
                    href={`/admin/orders/${encodeURIComponent(order.id)}`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {order.id}
                  </Link>
                ) : (
                  order.id
                )}
              </td>
              <td>{order.customer}</td>
              <td>{order.date}</td>
              <td className="order-total">{order.total}</td>
              <td>
                <span
                  className={`status-badge ${statusBadgeClass(order.status)}`}
                >
                  <i />
                  {order.status}
                </span>
              </td>
              {detailed && (
                <td>
                  <button
                    className="table-action"
                    aria-label={`Update status for order ${order.id}`}
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpenStatus?.(order);
                    }}
                  >
                    <MoreHorizontal />
                  </button>
                </td>
              )}
            </tr>
          ))
        ) : (
          <tr>
            <td className="empty-table" colSpan={detailed ? 6 : 5}>
              Orders will appear here once your store receives them.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
