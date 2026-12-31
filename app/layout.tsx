import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { FirebaseProvider } from '@/components/FirebaseProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { NodomProvider } from '@/components/NodomProvider';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-mono',
});

export const metadata: Metadata = {
  title: 'NODOM — Plateforme sénégalaise de services et produits',
  description:
    'Acheter, trouver et faire réaliser au Sénégal. Plateforme complète connectant clients, artisans, vendeurs et administrateurs avec gestion des devis, commandes, paiements Wave/Orange Money et messagerie.',
  openGraph: {
    title: 'NODOM — Plateforme sénégalaise de services et produits',
    description:
      'Acheter, trouver et faire réaliser au Sénégal. Artisans vérifiés, catalogue de produits, devis rapides et paiement sécurisé.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NODOM — Plateforme sénégalaise de services et produits',
    description:
      'Acheter, trouver et faire réaliser au Sénégal. Artisans vérifiés, catalogue de produits et paiement sécurisé.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#f3f7f4] text-[#0c1f17] font-sans min-h-screen"
      >
        <ErrorBoundary>
          <FirebaseProvider>
            <NodomProvider>{children}</NodomProvider>
          </FirebaseProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
