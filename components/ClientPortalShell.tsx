'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ClipboardList,
  MessageSquare,
  Package,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import { useNodom } from '@/components/NodomProvider';
import { NodomLogo } from '@/components/NodomLogo';
import { CartDrawer } from '@/components/CartDrawer';
import { ClientMarketplace, ClientTab } from '@/components/ClientMarketplace';
import { NodomToastHost } from '@/components/NodomToastHost';
import { QUOTE_STATUS_LABELS, formatFCFA } from '@/lib/nodomTypes';

type PortalTab = 'commandes' | 'devis' | 'messagerie' | 'profil';

export function ClientPortalShell() {
  const { quotes, cartCount, setCartOpen } = useNodom();
  const [tab, setTab] = useState<PortalTab>('commandes');

  const navItems: Array<{
    id: PortalTab;
    label: string;
    icon: React.ElementType;
  }> = [
    { id: 'commandes', label: 'Mes Commandes', icon: Package },
    { id: 'devis', label: 'Mes Devis', icon: ClipboardList },
    { id: 'messagerie', label: 'Messagerie', icon: MessageSquare },
    { id: 'profil', label: 'Mon Profil & Aide', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f3f7f4] text-[#0c1f17]">
      <header className="sticky top-0 z-40 bg-[#064e28] text-white border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="shrink-0">
              <NodomLogo variant="light" />
            </Link>
            <span className="hidden sm:inline text-xs font-medium text-white/75">
              Espace Client
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Boutique
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#ffc700] hover:bg-[#e5b300] text-[#0c1f17] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Panier ({cartCount})
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
        <div className="flex flex-wrap gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#00873e] text-white'
                    : 'bg-white border border-[#e1e8e3] text-[#42544b] hover:text-[#064e28]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'devis' ? (
          <div className="bg-white border border-[#e1e8e3] rounded-2xl p-6 space-y-4">
            <h1 className="text-xl font-bold text-[#0c1f17]">
              Mes demandes de devis ({quotes.length})
            </h1>
            <div className="divide-y divide-[#eef2ef]">
              {quotes.map((qt) => (
                <div
                  key={qt.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-[#64746c]">
                      #{qt.quoteNumber} · {qt.dateLabel} ·{' '}
                      {QUOTE_STATUS_LABELS[qt.status]}
                    </p>
                    <p className="text-sm font-bold text-[#0c1f17]">
                      {qt.proName} — {qt.serviceCategory}
                    </p>
                    <p className="text-xs text-[#42544b] max-w-2xl">
                      {qt.description}
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-[#064e28] tabular-nums">
                      {qt.estimatedPrice
                        ? formatFCFA(qt.estimatedPrice)
                        : 'En attente de chiffrage'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <ClientMarketplace
            activeTab={tab as ClientTab}
            onTabChange={(next) => {
              if (
                next === 'commandes' ||
                next === 'messagerie' ||
                next === 'profil'
              ) {
                setTab(next);
              }
            }}
          />
        )}
      </main>

      <CartDrawer />
      <NodomToastHost />
    </div>
  );
}
