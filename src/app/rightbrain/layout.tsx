import type { Metadata } from 'next';
import { ART_SITE_URL, PRIMARY_SITE_URL } from '@/lib/sites';

const title = 'Adrian | Right Brain';
const description =
  'A curated archive of visual design, documentary photography, editorial print, and motion direction.';

export const metadata: Metadata = {
  metadataBase: new URL(PRIMARY_SITE_URL),
  title: {
    absolute: title,
    template: '%s | Right Brain',
  },
  description,
  keywords: [
    'Adrian',
    'Dri4n',
    'Drian',
    'Adrian Unhas',
    'Adrian Teknik Informatika',
    'Adrian Universitas Hasanuddin',
    'Adrian PK Identitas Unhas',
    'Visual Designer Makassar',
    'Brand Identity',
    'Editorial Print Design',
    'Photography Makassar',
    'Motion Graphics',
  ],
  alternates: {
    canonical: '/rightbrain',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: ART_SITE_URL,
    title,
    description,
    siteName: 'Adrian | Right Brain',
    images: [
      {
        url: '/rightbrain/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Adrian | Right Brain',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    creator: '@adrianbahri',
    images: ['/rightbrain/opengraph-image'],
  },
};

export default function ArtLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen">{children}</div>;
}
