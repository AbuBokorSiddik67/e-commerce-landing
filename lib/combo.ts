/**
 * Combo-pack pricing helpers.
 *
 * A product carries a `piece` value (how many pieces are in one pack) and can
 * optionally define a combo offer: once a shopper buys `comboPieces` individual
 * pieces of that product, every pack in the line receives `comboDiscount`
 * percent off. The same helpers run on the client (cart preview) and on the
 * server (authoritative order total), so both always agree.
 */

export type ComboProduct = {
  price: number
  salePrice: number | null
  piece: number
  comboPieces: number | null
  comboDiscount: number | null
}

/** Automatic shirt bundle: exactly 3 single shirts for a fixed price. */
export const SHIRT_BUNDLE_PRICE = 1250
export const SHIRT_BUNDLE_QUANTITY = 3

export function isShirtCategory(category: unknown): boolean {
  if (typeof category !== 'string') return false
  const normalized = category.trim().toLowerCase()
  return normalized === 'shirt' || normalized === 'shirts'
}

/**
 * The shirt bundle applies whenever the bag holds exactly three single shirts —
 * three separate shirts, or the same shirt with quantity increased to 3. Every
 * shirt must be a one-piece product (a 2+ piece pack never qualifies) and four
 * or more shirts do not qualify.
 */
export function qualifiesForShirtBundle(
  lines: Array<{
    quantity: number
    product: { category: string; piece: number }
  }>,
): boolean {
  const shirts = lines.filter((line) => isShirtCategory(line.product.category))
  if (!shirts.length) return false
  if (shirts.some((line) => normalizePiece(line.product.piece) !== 1)) {
    return false
  }
  return (
    shirts.reduce((total, line) => total + Math.floor(line.quantity), 0) ===
    SHIRT_BUNDLE_QUANTITY
  )
}

/** Extra discount needed so the qualifying shirts cost exactly ৳1,250. */
export function shirtBundleDiscount(
  shirtNetTotal: number,
  eligible: boolean,
): number {
  if (!eligible) return 0
  return roundMoney(Math.max(0, shirtNetTotal - SHIRT_BUNDLE_PRICE))
}

export type LineTotals = {
  pieces: number
  unitPrice: number
  gross: number
  discountPercent: number
  discount: number
  total: number
}

export function normalizePiece(value: unknown): number {
  const piece = Number(value)
  return Number.isInteger(piece) && piece >= 1 ? piece : 1
}

export function normalizeComboPieces(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const pieces = Number(value)
  return Number.isInteger(pieces) && pieces >= 1 ? pieces : null
}

export function normalizeComboDiscount(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const discount = Number(value)
  if (!Number.isFinite(discount) || discount <= 0 || discount > 100) return null
  return Math.round(discount * 100) / 100
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function unitPrice(product: Pick<ComboProduct, 'price' | 'salePrice'>): number {
  const price = Number(product.price)
  const rawSalePrice =
    product.salePrice === null || product.salePrice === undefined
      ? null
      : Number(product.salePrice)
  if (
    rawSalePrice !== null &&
    Number.isFinite(rawSalePrice) &&
    rawSalePrice >= 0 &&
    rawSalePrice < price
  ) {
    return rawSalePrice
  }
  return price
}

export function piecesFor(product: Pick<ComboProduct, 'piece'>, quantity: number): number {
  return normalizePiece(product.piece) * Math.max(0, Math.floor(quantity))
}

/**
 * Percentage discount unlocked once the cart contains enough pieces of the
 * product. The threshold is evaluated per SKU, so different colours/sizes of
 * the same product count towards the same combo.
 */
export function discountPercentForPieces(
  product: Pick<ComboProduct, 'comboPieces' | 'comboDiscount'>,
  pieces: number,
): number {
  const comboPieces = normalizeComboPieces(product.comboPieces)
  const comboDiscount = normalizeComboDiscount(product.comboDiscount)
  if (!comboPieces || !comboDiscount) return 0
  return pieces >= comboPieces ? comboDiscount : 0
}

export function lineTotalsForPieces(
  product: ComboProduct,
  quantity: number,
  pieces: number,
): LineTotals {
  const safeQuantity = Math.max(0, Math.floor(quantity))
  const unit = unitPrice(product)
  const gross = roundMoney(unit * safeQuantity)
  const discountPercent = discountPercentForPieces(product, pieces)
  const discount = roundMoney((gross * discountPercent) / 100)
  return {
    pieces,
    unitPrice: unit,
    gross,
    discountPercent,
    discount,
    total: roundMoney(gross - discount),
  }
}

export function lineTotals(product: ComboProduct, quantity: number): LineTotals {
  return lineTotalsForPieces(product, quantity, piecesFor(product, quantity))
}

/** Pieces still needed to unlock the combo offer, or 0 when unavailable/unlocked. */
export function piecesToComboForPieces(
  product: Pick<ComboProduct, 'piece' | 'comboPieces' | 'comboDiscount'>,
  pieces: number,
): number {
  const comboPieces = normalizeComboPieces(product.comboPieces)
  const comboDiscount = normalizeComboDiscount(product.comboDiscount)
  if (!comboPieces || !comboDiscount) return 0
  return Math.max(0, comboPieces - pieces)
}

export function piecesToCombo(
  product: Pick<ComboProduct, 'piece' | 'comboPieces' | 'comboDiscount'>,
  quantity: number,
): number {
  return piecesToComboForPieces(product, piecesFor(product, quantity))
}
