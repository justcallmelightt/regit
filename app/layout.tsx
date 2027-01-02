import type { Metadata } from 'next';
import { PageAnalytics, VisitorAnalytics } from '@/components/visitor-analytics';
import { pageMetadata } from '@/lib/page-metadata';
import './pretendard.css';
import './globals.css';
export const metadata: Metadata = pageMetadata.ko;
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ko"><body>{children}<PageAnalytics /><VisitorAnalytics /></body></html>}
