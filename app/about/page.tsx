import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { StorePageLayout } from '@/components/store-page-layout'

export const metadata: Metadata = { title: 'About us — RADO-FASHION', description: 'Get to know RADO-FASHION: thoughtful modestwear made for everyday living.' }

export default function AboutPage() {
  return <StorePageLayout><main className="info-page about-page"><p className="eyebrow">THE HOUSE</p><h1>Made to feel<br />like you.</h1><p className="info-lead">RADO-FASHION is built around a simple idea: getting dressed should feel less like a decision and more like coming home.</p><div className="info-rule" /><section><h2>Considered, in every detail.</h2><p>We create modest pieces with ease at their heart: natural textures, thoughtful details, and silhouettes designed to move with real life. Not just for a moment, but for the everyday moments that make up a life.</p><p>Our approach is quiet by design. We believe in choosing well, wearing often, and feeling entirely yourself in what you wear.</p></section><Link className="button-dark" href="/#all-products">Explore the collection <ArrowRight /></Link></main></StorePageLayout>
}
