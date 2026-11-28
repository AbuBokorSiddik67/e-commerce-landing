'use client'

import { Check, Settings } from 'lucide-react'
import type { AdminSettings } from './types'

type SettingsPanelProps = {
  settings: AdminSettings
  saved: boolean
  onSave: () => void
}

export function SettingsPanel({ settings, saved, onSave }: SettingsPanelProps) {
  return (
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
        <input id="store-email" type="email" defaultValue={settings.contactEmail} />
      </label>
      <label className="admin-field">
        Store currency
        <select id="store-currency" value="BDT" disabled>
          <option value="BDT">BDT — Bangladeshi Taka (৳)</option>
        </select>
        <small>Prices are shown in Bangladeshi Taka.</small>
      </label>
      <button className="button-dark save-settings" onClick={onSave}>
        <Check />
        {saved ? 'Settings saved' : 'Save preferences'}
      </button>
    </section>
  )
}
