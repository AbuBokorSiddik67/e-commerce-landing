'use client'

import { Check, Search } from 'lucide-react'
import type { AdminSettings } from './types'

type MarketingPanelProps = {
  settings: AdminSettings
  saved: boolean
  onSave: () => void
}

export function MarketingPanel({ settings, saved, onSave }: MarketingPanelProps) {
  return (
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
          <input id="seo-title" defaultValue={settings.seoTitle} maxLength={60} />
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
        <button className="button-dark save-settings" onClick={onSave}>
          <Check />
          {saved ? 'Settings saved' : 'Save settings'}
        </button>
      </div>
    </section>
  )
}
