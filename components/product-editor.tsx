'use client'

import { useState, type FormEvent } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import { ProductVariantFields } from '@/components/product-variant-fields'
import type { ProductVariant, ProductVariantDraft } from '@/lib/product-types'

type ProductRecord = {
  id: string
  name: string
  sku: string
  category: string
  collection: string
  description: string
  price: number
  salePrice: number | null
  stock: number
  piece: number
  comboPieces: number | null
  comboDiscount: number | null
  status: string
  image: string
  variants: ProductVariant[]
}

type ProductEditorProps = {
  product?: ProductRecord | null
  categories: string[]
  collections: string[]
  onClose: () => void
  onSaved: (product: ProductRecord) => void
}

export function ProductEditor({ product, categories, collections, onClose, onSaved }: ProductEditorProps) {
  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(product?.category ?? categories[0] ?? 'Layers')
  const [collection, setCollection] = useState(product?.collection ?? collections[0] ?? 'New arrivals')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const [salePrice, setSalePrice] = useState(product?.salePrice ? String(product.salePrice) : '')
  const [stock, setStock] = useState(product ? String(product.stock) : '')
  const [piece, setPiece] = useState(product ? String(product.piece) : '1')
  const [comboPieces, setComboPieces] = useState(
    product?.comboPieces ? String(product.comboPieces) : '',
  )
  const [comboDiscount, setComboDiscount] = useState(
    product?.comboDiscount ? String(product.comboDiscount) : '',
  )
  const [variants, setVariants] = useState<ProductVariantDraft[]>(() => product?.variants?.length ? product.variants.map((variant) => ({ ...variant, sizes: variant.sizes.join(', '), files: [] })) : [{ color: product ? 'Original' : '', images: product?.image ? [product.image] : [], sizes: product ? 'One size' : '', files: [] }])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function uploadImage(file: File) {
    const formData = new FormData()
    formData.set('file', file)
    const response = await fetch('/api/admin/products/upload', { method: 'POST', body: formData })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || `Could not upload ${file.name}.`)
    return result.url as string
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const colorNames = variants.map((variant) => variant.color.trim().toLocaleLowerCase())
    const invalidVariant = variants.some((variant) => {
      const sizes = variant.sizes.split(',').map((size) => size.trim()).filter(Boolean)
      const photoCount = variant.images.length + variant.files.length
      return !variant.color.trim() || !sizes.length || sizes.length > 12 || new Set(sizes.map((size) => size.toLocaleLowerCase())).size !== sizes.length || photoCount < 1 || photoCount > 3
    })
    if (invalidVariant || !variants.length || new Set(colorNames).size !== colorNames.length) {
      setError('Each color needs a unique name, 1–3 photos, and at least one unique size.')
      return
    }
    const pieceValue = Number(piece)
    const hasCombo = comboPieces.trim() !== '' || comboDiscount.trim() !== ''
    if (!Number.isInteger(pieceValue) || pieceValue < 1 || pieceValue > 100000) {
      setError('Pieces per pack must be a whole number of 1 or more.')
      return
    }
    if (hasCombo) {
      const comboPiecesValue = Number(comboPieces)
      const comboDiscountValue = Number(comboDiscount)
      if (
        !Number.isInteger(comboPiecesValue) ||
        comboPiecesValue <= pieceValue ||
        comboPiecesValue > 100000 ||
        !Number.isFinite(comboDiscountValue) ||
        comboDiscountValue <= 0 ||
        comboDiscountValue > 100
      ) {
        setError(
          'For a combo offer, enter both a piece threshold (more than one pack) and a discount between 0.01% and 100%.',
        )
        return
      }
    }
    setPending(true)
    try {
      const savedVariants: ProductVariant[] = []
      for (const variant of variants) {
        const uploadedImages: string[] = []
        for (const file of variant.files) uploadedImages.push(await uploadImage(file))
        savedVariants.push({ color: variant.color.trim(), images: [...variant.images, ...uploadedImages], sizes: variant.sizes.split(',').map((size) => size.trim()).filter(Boolean) })
      }
      const response = await fetch('/api/admin/products', {
        method: product ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: product?.id, name, category, collection, description, price, salePrice: salePrice || null, stock, piece, comboPieces: comboPieces || null, comboDiscount: comboDiscount || null, variants: savedVariants }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not save product.')
      onSaved(result.product)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save product. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) onClose() }}>
      <form className="product-modal product-editor" onSubmit={save} aria-labelledby="product-editor-title">
        <button className="modal-close" type="button" aria-label="Close product editor" onClick={onClose} disabled={pending}><X /></button>
        <p className="eyebrow admin-eyebrow">{product ? 'UPDATE YOUR CATALOGUE' : 'ADD TO YOUR COLLECTION'}</p>
        <h2 id="product-editor-title">{product ? 'Edit product' : 'New product'}</h2>
        <label className="admin-field">Product name<input autoFocus required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. The everyday layer" /></label>
        <label className="admin-field">Description<textarea rows={3} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the fabric, fit, and details." /></label>
        <div className="modal-fields"><label className="admin-field">Category<select required value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((option) => <option key={option} value={option}>{option}</option>)}</select></label><label className="admin-field">Collection<select required value={collection} onChange={(event) => setCollection(event.target.value)}>{collections.map((option) => <option key={option} value={option}>{option}</option>)}</select></label></div>
        <div className="modal-fields"><label className="admin-field">Price (BDT ৳)<input type="number" min="0.01" max="1000000" step="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} placeholder="48.00" /></label><label className="admin-field">Sale price (optional)<input type="number" min="0.01" max="1000000" step="0.01" value={salePrice} onChange={(event) => setSalePrice(event.target.value)} placeholder="Leave blank for no sale" /><small>Must be lower than the regular price. Leave empty to turn off the sale.</small></label></div>
        <div className="modal-fields"><label className="admin-field">Total stock (packs)<input type="number" min="0" max="1000000" step="1" required value={stock} onChange={(event) => setStock(event.target.value)} placeholder="20" /></label><label className="admin-field">Pieces per pack<input type="number" min="1" max="100000" step="1" required value={piece} onChange={(event) => setPiece(event.target.value)} placeholder="1" /><small>How many pieces one pack/unit contains. Shown on the product page and order.</small></label></div>
        <div className="modal-fields"><label className="admin-field">Combo pieces (optional)<input type="number" min="2" max="100000" step="1" value={comboPieces} onChange={(event) => setComboPieces(event.target.value)} placeholder="e.g. 6" /><small>Pieces a shopper must buy to unlock the discount. Must be more than one pack.</small></label><label className="admin-field">Combo discount % (optional)<input type="number" min="0.01" max="100" step="0.01" value={comboDiscount} onChange={(event) => setComboDiscount(event.target.value)} placeholder="e.g. 10" /><small>Percentage off every pack in the line once the combo is unlocked.</small></label></div>
        <ProductVariantFields variants={variants} onChange={(nextVariants) => { setVariants(nextVariants); setError('') }} disabled={pending} />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose} disabled={pending}>Cancel</button><button className="button-dark" type="submit" disabled={pending}>{pending ? <><LoaderCircle className="spin-icon" /> Saving…</> : product ? 'Save changes' : 'Add product'}</button></div>
      </form>
    </div>
  )
}
