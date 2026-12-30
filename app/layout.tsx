import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Inter is served from app/fonts instead of next/font/google, so neither dev nor
// the Netlify build depends on reaching Google Fonts.
const inter = localFont({
  src: './fonts/inter-latin.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
});

// Extended glyphs, including the rupee sign. unicode-range means browsers only
// download it on pages that use one of these characters.
const interExt = localFont({
  src: './fonts/inter-latin-ext.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter-ext',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://thinkarz.com'),
  title: {
    default: 'THINKARZ | Your Ultimate Car Destination',
    template: '%s | THINKARZ',
  },
  description:
    'THINKARZ - trusted pre-owned cars, transparent deals. Buy, sell, service and test drive quality used cars in Mumbai.',
  keywords: ['used cars', 'pre-owned cars', 'buy used cars Mumbai', 'sell car', 'car inspection', 'test drive'],
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: 'website',
    siteName: 'THINKARZ',
    title: 'THINKARZ | Your Ultimate Car Destination',
    description: 'Trusted pre-owned cars, transparent deals. Buy, sell, service and test drive quality used cars in Mumbai.',
    images: [
      {
        url: '/icon.png',
        width: 512,
        height: 512,
        alt: 'THINKARZ Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'THINKARZ | Your Ultimate Car Destination',
    description: 'Trusted pre-owned cars, transparent deals. Buy, sell, service and test drive quality used cars in Mumbai.',
    images: ['/icon.png'],
  },
  manifest: '/manifest.webmanifest',
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
      { url: '/favicon.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      // Genuinely 180x180 now; this previously served the full-size icon.
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F1B2E',
};

// Document shell only. Public-site chrome lives in app/(site)/layout.tsx so it
// does not leak into the admin console.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${interExt.variable} font-sans`} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
