import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
export const metadata: Metadata = {title:'re:git — 올해의 코드를 다시 읽다',description:'GitHub에 남긴 한 해의 기록을 장면으로 엮는 연말결산.',openGraph:{title:'re:git — 올해의 코드를 다시 읽다',description:'GitHub에 남긴 한 해의 기록을 다시 읽다.'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ko"><head><link rel="preload" href="/fonts/PretendardVariable.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head><body>{children}<Analytics /></body></html>}
