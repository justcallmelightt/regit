import type { Metadata } from 'next';
import Home from '../home';

export const metadata: Metadata = {
  title: 're:git — Your year in code',
  description: 'A visual story of your year on GitHub.',
  openGraph: {title: 're:git — Your year in code', description: 'A visual story of your year on GitHub.'},
};

export const dynamic='force-dynamic';

export default function EnglishPage() {
  return <div lang="en"><Home locale="en" currentYear={new Date().getUTCFullYear()} /></div>;
}
