import type { Metadata } from 'next';
import Home from '../page';

export const metadata: Metadata = {
  title: 're:git — Your year in code',
  description: 'A visual story of your year on GitHub.',
  openGraph: {title: 're:git — Your year in code', description: 'A visual story of your year on GitHub.'},
};

export default function EnglishPage() {
  return <div lang="en"><Home locale="en" /></div>;
}
