import type { Metadata } from 'next';
import Home from '../home';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata: Metadata = pageMetadata.en;

export const dynamic='force-dynamic';

export default function EnglishPage() {
  return <Home locale="en" currentYear={new Date().getUTCFullYear()} />;
}
