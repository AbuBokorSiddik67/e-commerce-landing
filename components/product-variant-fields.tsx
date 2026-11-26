'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { ImagePlus, Plus, Trash2, X } from 'lucide-react'
import type { ProductVariantDraft } from '@/lib/product-types'

export function ProductVariantFields({ variants, onChange, disabled }: { variants: ProductVariantDraft[]; onChange: (variants: ProductVariantDraft[]) => void; disabled: boolean }) {
  function updateVariant(index: number, updates: Partial<ProductVariantDraft>) {
    onChange(variants.map((variant, variantIndex) => variantIndex === index ? { ...variant, ...updates } : variant))
  }

  return (
    <section className="variant-editor" aria-labelledby="variant-editor-title">
      <div className="variant-editor-heading"><div><p className="eyebrow admin-eyebrow">PRODUCT OPTIONS</p><h3 id="variant-editor-title">Colors, photos & sizes</h3><p>Give each color its own gallery and available sizes.</p></div><span className="variant-limit">Up to 3 photos per color</span></div>
      <div className="variant-list">
        {variants.map((variant, index) => {
          const photoCount = variant.images.length + variant.files.length
          return (
            <fieldset className="variant-card" key={index} disabled={disabled}>
              <legend>Color option {index + 1}</legend>
              <div className="variant-card-top"><label className="admin-field">Color name<input required maxLength={40} value={variant.color} onChange={(event) => updateVariant(index, { color: event.target.value })} placeholder="e.g. Midnight black" /></label><button type="button" className="variant-remove" onClick={() => onChange(variants.filter((_, variantIndex) => variantIndex !== index))} aria-label={`Remove color option ${index + 1}`} disabled={disabled || variants.length === 1}><Trash2 /></button></div>
              <div className="variant-images" aria-label={`${variant.color || 'Color'} product photos`}>
                {variant.images.map((url, imageIndex) => <div className="variant-image-tile" key={`${url}-${imageIndex}`}><Image src={url} alt={`${variant.color || 'Product'} photo ${imageIndex + 1}`} fill sizes="84px" /><button type="button" aria-label={`Remove photo ${imageIndex + 1}`} onClick={() => updateVariant(index, { images: variant.images.filter((_, itemIndex) => itemIndex !== imageIndex) })}><X /></button></div>)}
                {variant.files.map((file, fileIndex) => <PendingImage key={`${file.name}-${file.lastModified}-${fileIndex}`} file={file} index={fileIndex} onRemove={() => updateVariant(index, { files: variant.files.filter((_, itemIndex) => itemIndex !== fileIndex) })} />)}
                {photoCount < 3 && <label className="variant-image-add"><ImagePlus /><span>Add photo</span><small>{3 - photoCount} remaining</small><input type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label={`Add up to ${3 - photoCount} photos for ${variant.color || `color option ${index + 1}`}`} onChange={(event) => { const files = Array.from(event.target.files ?? []).slice(0, 3 - photoCount); updateVariant(index, { files: [...variant.files, ...files] }); event.currentTarget.value = '' }} /></label>}
              </div>
              <label className="admin-field">Available sizes<input required maxLength={160} value={variant.sizes} onChange={(event) => updateVariant(index, { sizes: event.target.value })} placeholder="S, M, L, XL" /><small>Separate sizes with commas. Use “One size” for one-size items.</small></label>
            </fieldset>
          )
        })}
      </div>
      <button type="button" className="variant-add-button" disabled={disabled || variants.length >= 8} onClick={() => onChange([...variants, { color: '', images: [], sizes: '', files: [] }])}><Plus /> Add another color</button>
    </section>
  )
}

function PendingImage({ file, index, onRemove }: { file: File; index: number; onRemove: () => void }) {
  const preview = usePreviewUrl(file)
  return <div className="variant-image-tile">{preview && <Image src={preview} alt={`${file.name} preview ${index + 1}`} fill sizes="84px" unoptimized />}<button type="button" aria-label={`Remove selected photo ${file.name}`} onClick={onRemove}><X /></button></div>
}

function usePreviewUrl(file: File) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])
  return url
}
