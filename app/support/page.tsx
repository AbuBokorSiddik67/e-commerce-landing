import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { StorePageLayout } from '@/components/store-page-layout'

export const metadata: Metadata = { title: 'Support — RADO-FASHION', description: 'Answers to common questions about orders, delivery, returns, and finding your fit.' }

const questions = [
  { question: 'How can I check my order status?', answer: <>Visit our <Link href="/track-order">order tracking page</Link> and enter the order number and email used at checkout.</> },
  { question: 'How does delivery work?', answer: 'We will share delivery updates as your order makes its way to you. Shipping cost inside dhaka 70 taka. Outside dhaka 120 taka.' },  { question: 'Can I return or exchange an item?', answer: 'If something is not quite right, please contact us with your order number and we will help you with the next steps.' },
  { question: 'Need help choosing a size?', answer: 'Send us a note with the piece you are considering and we will be happy to help you find a comfortable fit.' },
]

export default function SupportPage() {
  return <StorePageLayout><main className="info-page support-page"><p className="eyebrow">A LITTLE HELP</p><h1>Here for you.</h1><p className="info-lead">Thoughtful shopping includes thoughtful support. Find a quick answer below or get in touch with our team.</p><div className="support-faq">{questions.map(({ question, answer }) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div><Link className="button-dark" href="/contact">Talk to our team <ArrowRight /></Link></main></StorePageLayout>
}
