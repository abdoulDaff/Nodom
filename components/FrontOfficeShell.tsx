'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Briefcase,
  Shield,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import { useNodom } from '@/components/NodomProvider';
import { useFirebase } from '@/components/FirebaseProvider';
import { NodomLogo } from '@/components/NodomLogo';
import { CartDrawer } from '@/components/CartDrawer';
import { ClientMarketplace, ClientTab } from '@/components/ClientMarketplace';
import { NodomToastHost } from '@/components/NodomToastHost';

interface FrontOfficeShellProps {
  initialTab?: ClientTab;
}

export function FrontOfficeShell({
  initialTab = 'accueil',
}: FrontOfficeShellProps) {
  const { cartCount, setCartOpen } = useNodom();
  const { user } = useFirebase();
  const [clientTab, setClientTab] = useState<ClientTab>(initialTab);

  const navLinks: Array<{ id: ClientTab; label: string }> = [
    { id: 'accueil', label: 'Accueil' },
    { id: 'catalogue', label: 'Catalogue' },
    { id: 'professionnels', label: 'Professionnels' },
    { id: 'commandes', label: 'Commandes' },
    { id: 'messagerie', label: 'Messagerie' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f7f4] text-[#0c1f17]">
      {/* Strict 3-Zone Public Front-Office Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#e1e8e3]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setClientTab('accueil')}
            className="whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Accueil NODOM"
          >
            <NodomLogo />
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#42544b]"
            aria-label="Navigation boutique"
          >
            {navLinks.map((link) => {
              const active = clientTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => setClientTab(link.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#064e28] font-semibold border-[#00873e]'
                      : 'border-transparent hover:text-[#064e28]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Panier</span>
            <span className="font-mono text-xs bg-[#ffc700] text-[#0c1f17] font-bold px-1.5 py-0.5 rounded tabular-nums">
              {cartCount}
            </span>
          </button>
        </div>
      </header>

      {/* Main Public Storefront */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-7">
        {/* Mobile Nav */}
        <div className="md:hidden flex gap-1.5 overflow-x-auto pb-4 -mx-1 px-1">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => setClientTab(link.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                clientTab === link.id
                  ? 'bg-[#00873e] text-white'
                  : 'bg-white border border-[#e1e8e3] text-[#42544b]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </div>

        <ClientMarketplace activeTab={clientTab} onTabChange={setClientTab} />
      </main>

      {/* Footer with Clear Separation Links to Client / Pro / Admin Back-Office */}
      <footer className="bg-[#064e28] text-white mt-14">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 grid md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <NodomLogo variant="light" />
            <p className="text-sm text-white/80 max-w-sm leading-relaxed">
              La plateforme sénégalaise qui connecte clients, artisans et
              vendeurs. Paiement sécurisé Wave, Orange Money, PayPal et carte
              bancaire.
            </p>
            <p className="text-xs text-white/70 font-mono">
              Service client : +221 77 123 45 67 · Commission transparente 5 %
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-bold text-[#ffc700] tracking-wide">
              Front-office Client
            </h3>
            <ul className="space-y-2 text-sm text-white/85">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Boutique & Services
                </Link>
              </li>
              <li>
                <Link
                  href="/client"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  {user?.displayName || 'Espace Client'}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-xs font-bold text-[#ffc700] tracking-wide">
              Back-office & Portails dédiés
            </h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <Link
                href="/pro"
                className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#ffc700]" />
                  Espace Pro
                </span>
                <ArrowUpRight className="w-4 h-4 opacity-80" />
              </Link>
              <Link
                href="/admin"
                className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#ffc700]" />
                  Administration
                </span>
                <ArrowUpRight className="w-4 h-4 opacity-80" />
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <CartDrawer />
      <NodomToastHost />
    </div>
  );
}
