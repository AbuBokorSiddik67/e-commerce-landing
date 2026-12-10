'use client'

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import type { AdminProduct } from './types'

type ProductsPanelProps = {
  products: AdminProduct[]
  total: number
  categories: string[]
  search: string
  category: string
  page: number
  pageCount: number
  loading: boolean
  onSearch: (value: string) => void
  onCategory: (value: string) => void
  onPageChange: (page: number) => void
  onEdit: (product: AdminProduct) => void
  onDelete: (product: AdminProduct) => void
  onExport: () => void
}

export function ProductsPanel({
  products,
  total,
  categories,
  search,
  category,
  page,
  pageCount,
  loading,
  onSearch,
  onCategory,
  onPageChange,
  onEdit,
  onDelete,
  onExport,
}: ProductsPanelProps) {
  return (
    <section className="dashboard-card management-card">
      <div className="management-tools">
        <label className="table-search">
          <Search />
          <input
            key="products-search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </label>
        <label className="filter-select">
          <SlidersHorizontal />
          <select value={category} onChange={(event) => onCategory(event.target.value)}>
            <option>All categories</option>
            {categories.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <button
          className="icon-button export-button"
          aria-label="Export products"
          onClick={onExport}
        >
          <Download />
        </button>
      </div>
      <div className={`table-scroll ${loading ? 'table-loading' : ''}`}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>PRODUCT</th>
              <th>SKU</th>
              <th>COLLECTION</th>
              <th>CATEGORY</th>
              <th>PRICE</th>
              <th>IN STOCK</th>
              <th>PIECES</th>
              <th>STATUS</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.length ? (
              products.map((product) => (
                <tr key={product.sku}>
                  <td>
                    <div className="product-cell">
                      <span
                        className="table-product-image"
                        style={{ backgroundImage: `url(${product.image})` }}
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
                  <td>
                    {product.stock} {product.stock === 1 ? 'pack' : 'packs'}
                  </td>
                  <td>
                    {product.piece}/pack
                    {product.comboPieces && product.comboDiscount ? (
                      <small className="table-combo-note">
                        {product.comboPieces} pcs · {product.comboDiscount}% off
                      </small>
                    ) : null}
                  </td>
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
                        onClick={() => onEdit(product)}
                      >
                        <MoreHorizontal />
                      </button>
                      <button
                        className="table-action delete-product-action"
                        aria-label={`Delete ${product.name}`}
                        onClick={() => onDelete(product)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="empty-table" colSpan={9}>
                  No products match your search or filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <span>
          Showing {products.length} of {total} products
        </span>
        <div>
          <button
            aria-label="Previous page"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            <ChevronLeft />
          </button>
          <span>
            {page} / {pageCount}
          </span>
          <button
            aria-label="Next page"
            disabled={page >= pageCount || loading}
            onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  )
}
