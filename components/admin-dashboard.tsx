'use client';

import dynamic from 'next/dynamic';
import {
  ArrowUpRight,
  Boxes,
  Check,
  ChevronRight,
  ClipboardList,
  Download,
  Eye,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';

import type {
  AdminOrder,
  AdminProduct,
  AdminSettings,
} from '@/components/admin/types';
import { authClient } from '@/lib/auth-client';
import {
  adminSectionSlug,
  type AdminSection,
} from '@/lib/admin-sections';
import { ADMIN_PAGE_SIZE } from '@/lib/admin-pagination';
import { ORDER_STATUSES, statusLabel } from '@/lib/order-status';

const OverviewPanel = dynamic(
  () =>
    import('@/components/admin/overview-panel').then(
      (module) => module.OverviewPanel,
    ),
  { loading: () => <PanelLoading /> },
);
const OrdersPanel = dynamic(
  () =>
    import('@/components/admin/orders-panel').then(
      (module) => module.OrdersPanel,
    ),
  { loading: () => <PanelLoading /> },
);
const ProductsPanel = dynamic(
  () =>
    import('@/components/admin/products-panel').then(
      (module) => module.ProductsPanel,
    ),
  { loading: () => <PanelLoading /> },
);
const MarketingPanel = dynamic(
  () =>
    import('@/components/admin/marketing-panel').then(
      (module) => module.MarketingPanel,
    ),
  { loading: () => <PanelLoading /> },
);
const SettingsPanel = dynamic(
  () =>
    import('@/components/admin/settings-panel').then(
      (module) => module.SettingsPanel,
    ),
  { loading: () => <PanelLoading /> },
);
const CatalogManager = dynamic(
  () =>
    import('@/components/catalog-manager').then(
      (module) => module.CatalogManager,
    ),
  {
    ssr: false,
    loading: () => <PanelLoading />,
  },
);
const ProductEditor = dynamic(
  () =>
    import('@/components/product-editor').then((module) => module.ProductEditor),
  { ssr: false },
);

function PanelLoading() {
  return <p className="subtle-card-text">Loading…</p>;
}

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Orders', icon: ClipboardList },
  { label: 'Products', icon: Package },
  { label: 'Collections', icon: Boxes },
  { label: 'Categories', icon: Tag },
];
const periods = ['7 days', '30 days', '90 days', '12 months'];

export function AdminDashboard({
  initialSection,
  initialProducts,
  initialProductTotal,
  productStock,
  lowStockCount,
  initialOrders,
  initialOrderTotal,
  dailyRevenue,
  grossRevenue,
  orderCount,
  confirmedOrderCount,
  settings,
}: {
  initialSection: AdminSection;
  initialProducts: AdminProduct[];
  initialProductTotal: number;
  productStock: number;
  lowStockCount: number;
  initialOrders: AdminOrder[];
  initialOrderTotal: number;
  dailyRevenue: number[];
  grossRevenue: number;
  orderCount: number;
  confirmedOrderCount: number;
  settings: AdminSettings;
}) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [activeNav, setActiveNav] = useState<string>(initialSection);
  const [period, setPeriod] = useState('30 days');
  const [rangeOpen, setRangeOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [products, setProducts] = useState(initialProducts);
  const [productTotal, setProductTotal] = useState(initialProductTotal);
  const [productPage, setProductPage] = useState(1);
  const [productPageCount, setProductPageCount] = useState(
    Math.max(1, Math.ceil(initialProductTotal / ADMIN_PAGE_SIZE)),
  );
  const [productSearch, setProductSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [productsLoading, setProductsLoading] = useState(false);
  const [catalogCategories, setCatalogCategories] = useState<string[]>([]);
  const [catalogCollections, setCatalogCollections] = useState<string[]>([]);

  const [orders, setOrders] = useState(initialOrders);
  const [orderTotal, setOrderTotal] = useState(initialOrderTotal);
  const [orderPage, setOrderPage] = useState(1);
  const [orderPageCount, setOrderPageCount] = useState(
    Math.max(1, Math.ceil(initialOrderTotal / ADMIN_PAGE_SIZE)),
  );
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('All orders');
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [statusOrder, setStatusOrder] = useState<AdminOrder | null>(null);
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [reportPending, setReportPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(
    null,
  );
  const [notice, setNotice] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  const productsInitialised = useRef(false);
  const ordersInitialised = useRef(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('view', adminSectionSlug(activeNav));
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}?${url.searchParams.toString()}${url.hash}`,
    );
  }, [activeNav]);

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

  const loadProducts = useCallback(
    async (signal?: AbortSignal) => {
      setProductsLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(productPage),
          search: productSearch,
          category,
        });
        const response = await fetch(`/api/admin/products?${params}`, {
          signal,
        });
        if (!response.ok) throw new Error('Could not load products');
        const result = (await response.json()) as {
          products: AdminProduct[];
          total: number;
          page: number;
          pageCount: number;
        };
        setProducts(result.products);
        setProductTotal(result.total);
        setProductPageCount(result.pageCount);
        if (result.page !== productPage) setProductPage(result.page);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          setNotice('Could not load products. Please try again.');
        }
      } finally {
        setProductsLoading(false);
      }
    },
    [category, productPage, productSearch],
  );

  const loadOrders = useCallback(
    async (signal?: AbortSignal) => {
      setOrdersLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(orderPage),
          search: orderSearch,
          status: orderFilter,
        });
        const response = await fetch(`/api/admin/orders?${params}`, { signal });
        if (!response.ok) throw new Error('Could not load orders');
        const result = (await response.json()) as {
          orders: AdminOrder[];
          total: number;
          page: number;
          pageCount: number;
        };
        setOrders(result.orders);
        setOrderTotal(result.total);
        setOrderPageCount(result.pageCount);
        if (result.page !== orderPage) setOrderPage(result.page);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          setNotice('Could not load orders. Please try again.');
        }
      } finally {
        setOrdersLoading(false);
      }
    },
    [orderFilter, orderPage, orderSearch],
  );

  useEffect(() => {
    if (!productsInitialised.current) {
      productsInitialised.current = true;
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => void loadProducts(controller.signal),
      productSearch ? 300 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProducts, productSearch]);

  useEffect(() => {
    if (!ordersInitialised.current) {
      ordersInitialised.current = true;
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => void loadOrders(controller.signal),
      orderSearch ? 300 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadOrders, orderSearch]);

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
      void loadOrders();
      startRefresh(() => router.refresh());
    } catch {
      setNotice('Could not update the order status. Please try again.');
    } finally {
      setUpdatingOrder(null);
    }
  }

  async function deleteProduct(product: AdminProduct) {
    if (
      !window.confirm(`Delete ${product.name}? This cannot be undone.`)
    ) {
      return;
    }
    try {
      const response = await fetch('/api/admin/products', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: product.id }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setNotice(result?.error || 'Could not delete product');
        return;
      }
      setNotice('Product deleted');
      await loadProducts();
      startRefresh(() => router.refresh());
    } catch {
      setNotice('Could not delete product. Please try again.');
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

  const maxRevenue = Math.max(...dailyRevenue, 1);
  const chartValues = dailyRevenue.map((amount) =>
    Math.round((amount / maxRevenue) * 100),
  );
  const heading = activeNav === 'Overview' ? 'Good morning' : activeNav;
  const revenue = `৳${grossRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const productCategories = Array.from(
    new Set(
      [
        ...catalogCategories,
        ...products.map((product) => product.category),
      ].filter(Boolean),
    ),
  );
  const productCollections = Array.from(
    new Set(
      [
        ...catalogCollections,
        ...products.map((product) => product.collection),
      ].filter(Boolean),
    ),
  );
  if (!productCollections.length) productCollections.push('New Arrivals');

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
            {isRefreshing && (
              <span className="admin-sync-indicator" role="status">
                <LoaderCircle className="spin-icon" aria-hidden="true" />
                <span className="sr-only">Refreshing dashboard</span>
              </span>
            )}
            <a
              className="view-store-link"
              href="/"
              target="_blank"
              rel="noreferrer"
            >
              <Eye /> View storefront <ArrowUpRight />
            </a>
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
            <OverviewPanel
              products={initialProducts}
              orders={initialOrders}
              revenue={revenue}
              grossRevenue={grossRevenue}
              orderCount={orderCount}
              confirmedOrderCount={confirmedOrderCount}
              totalStock={productStock}
              lowStockCount={lowStockCount}
              chartValues={chartValues}
              period={period}
              periods={periods}
              rangeOpen={rangeOpen}
              onToggleRange={() => setRangeOpen(!rangeOpen)}
              onSelectPeriod={(option) => {
                setPeriod(option);
                setRangeOpen(false);
              }}
              onNavigate={setActiveNav}
            />
          ) : activeNav === 'Products' ? (
            <ProductsPanel
              products={products}
              total={productTotal}
              categories={productCategories}
              search={productSearch}
              category={category}
              page={productPage}
              pageCount={productPageCount}
              loading={productsLoading}
              onSearch={(value) => {
                setProductSearch(value);
                setProductPage(1);
              }}
              onCategory={(value) => {
                setCategory(value);
                setProductPage(1);
              }}
              onPageChange={setProductPage}
              onEdit={(product) => {
                setEditingProduct(product);
                setProductModal(true);
              }}
              onDelete={(product) => void deleteProduct(product)}
              onExport={() =>
                setNotice('Your product list is ready to export')
              }
            />
          ) : activeNav === 'Orders' ? (
            <OrdersPanel
              orders={orders}
              total={orderTotal}
              search={orderSearch}
              filter={orderFilter}
              page={orderPage}
              pageCount={orderPageCount}
              loading={ordersLoading}
              onSearch={(value) => {
                setOrderSearch(value);
                setOrderPage(1);
              }}
              onFilter={(value) => {
                setOrderFilter(value);
                setOrderPage(1);
              }}
              onPageChange={setOrderPage}
              onOpenStatus={setStatusOrder}
              hasFilters={
                Boolean(orderSearch.trim()) || orderFilter !== 'All orders'
              }
            />
          ) : activeNav === 'Collections' || activeNav === 'Categories' ? (
            <CatalogManager
              kind={activeNav === 'Collections' ? 'Collection' : 'Category'}
            />
          ) : activeNav === 'Marketing & SEO' ? (
            <MarketingPanel
              settings={settings}
              saved={saved}
              onSave={() => void saveSettings()}
            />
          ) : (
            <SettingsPanel
              settings={settings}
              saved={saved}
              onSave={() => void saveSettings()}
            />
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
          categories={productCategories}
          collections={productCollections}
          onClose={() => setProductModal(false)}
          onSaved={(savedProduct) => {
            if (editingProduct) {
              setProducts((current) =>
                current.map((product) =>
                  product.id === savedProduct.id ? savedProduct : product,
                ),
              );
            }
            setProductModal(false);
            setEditingProduct(null);
            setNotice(
              editingProduct
                ? 'Product changes saved'
                : 'Product saved to your catalogue',
            );
            void loadProducts();
            startRefresh(() => router.refresh());
          }}
        />
      )}
    </main>
  );
}
