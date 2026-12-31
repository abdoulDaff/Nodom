'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Headphones,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useNodom } from '@/components/NodomProvider';
import { useFirebase } from '@/components/FirebaseProvider';
import { MediaImage } from '@/components/MediaImage';
import {
  ComplaintCategory,
  ORDER_STATUS_LABELS,
  OfferingType,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
  Professional,
  formatFCFA,
} from '@/lib/nodomTypes';
import {
  PRODUCT_CATEGORIES,
  SENEGAL_REGIONS,
  SERVICE_CATEGORIES,
} from '@/lib/nodomSeed';

export type ClientTab =
  | 'accueil'
  | 'catalogue'
  | 'professionnels'
  | 'commandes'
  | 'messagerie'
  | 'profil';

interface ClientMarketplaceProps {
  activeTab: ClientTab;
  onTabChange: (tab: ClientTab) => void;
}

const ORDER_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'confirmed', label: 'Confirmée' },
  { key: 'in_progress', label: 'En cours' },
  { key: 'shipping', label: 'En livraison' },
  { key: 'delivered', label: 'Livrée' },
];

function orderStepIndex(status: OrderStatus): number {
  if (status === 'pending') return 0;
  if (status === 'confirmed') return 0;
  if (status === 'in_progress') return 1;
  if (status === 'shipping') return 2;
  if (status === 'delivered') return 3;
  return -1;
}

export function ClientMarketplace({
  activeTab,
  onTabChange,
}: ClientMarketplaceProps) {
  const {
    offerings,
    professionals,
    orders,
    messages,
    privateProfile,
    addToCart,
    createQuote,
    sendMessage,
    createComplaint,
    savePrivateProfile,
  } = useNodom();
  const { user, signInWithGoogle, logOut, authBusy } = useFirebase();

  const [searchQuery, setSearchQuery] = useState('');
  const [catalogType, setCatalogType] = useState<'all' | OfferingType>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('Toutes');
  const [selectedCategory, setSelectedCategory] = useState<string>('Toutes');
  const [proFilter, setProFilter] = useState<'all' | 'artisan' | 'vendeur'>(
    'all'
  );
  const [ordersFilter, setOrdersFilter] = useState<'active' | 'done'>('active');

  // Modals / Drawers
  const [selectedPro, setSelectedPro] = useState<Professional | null>(null);
  const [quotePro, setQuotePro] = useState<Professional | null>(null);
  const [quoteCategory, setQuoteCategory] = useState('Plomberie & Sanitaire');
  const [quoteDesc, setQuoteDesc] = useState('');

  // Messaging state
  const [activeConvId, setActiveConvId] = useState('conv_mamadou');
  const [draftMessage, setDraftMessage] = useState('');

  // Profile & Support state
  const [phoneInput, setPhoneInput] = useState(privateProfile.phone);
  const [addressInput, setAddressInput] = useState(privateProfile.address);
  const [cityInput, setCityInput] = useState(privateProfile.city);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketCategory, setTicketCategory] =
    useState<ComplaintCategory>('order');

  const activeOfferings = useMemo(
    () => offerings.filter((o) => o.active),
    [offerings]
  );

  const filteredOfferings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeOfferings.filter((item) => {
      if (catalogType !== 'all' && item.type !== catalogType) return false;
      if (selectedRegion !== 'Toutes' && item.region !== selectedRegion)
        return false;
      if (selectedCategory !== 'Toutes' && item.category !== selectedCategory)
        return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.ownerName.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q)
      );
    });
  }, [activeOfferings, catalogType, selectedRegion, selectedCategory, searchQuery]);

  const filteredPros = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return professionals.filter((pro) => {
      if (proFilter !== 'all' && pro.proType !== proFilter) return false;
      if (selectedRegion !== 'Toutes' && pro.region !== selectedRegion)
        return false;
      if (!q) return true;
      return (
        pro.displayName.toLowerCase().includes(q) ||
        pro.specialty.toLowerCase().includes(q) ||
        pro.city.toLowerCase().includes(q)
      );
    });
  }, [professionals, proFilter, selectedRegion, searchQuery]);

  const visibleOrders = useMemo(() => {
    if (ordersFilter === 'done') {
      return orders.filter(
        (o) => o.status === 'delivered' || o.status === 'cancelled'
      );
    }
    return orders.filter(
      (o) => o.status !== 'delivered' && o.status !== 'cancelled'
    );
  }, [orders, ordersFilter]);

  const conversations = useMemo(
    () => [
      {
        id: 'conv_mamadou',
        name: 'Mamadou Diop',
        role: 'Plombier · Kanel',
        recipientId: 'demo_pro_mamadou',
        avatarKey: 'plumber',
      },
      {
        id: 'conv_aminata',
        name: 'Aminata Seck',
        role: 'Électricienne · Matam',
        recipientId: 'demo_pro_aminata',
        avatarKey: 'electrician',
      },
      {
        id: 'conv_support',
        name: 'Support NODOM',
        role: 'Assistance client',
        recipientId: 'support_nodom',
        avatarKey: 'hero_dakar',
      },
    ],
    []
  );

  const activeConv =
    conversations.find((c) => c.id === activeConvId) || conversations[0];
  const convMessages = messages.filter(
    (m) => m.conversationId === activeConv.id
  );

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotePro || quoteDesc.trim().length < 5) return;
    await createQuote({
      pro: quotePro,
      serviceCategory: quoteCategory,
      description: quoteDesc.trim(),
    });
    setQuoteDesc('');
    setQuotePro(null);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftMessage.trim()) return;
    await sendMessage({
      conversationId: activeConv.id,
      recipientId: activeConv.recipientId,
      recipientName: activeConv.name,
      body: draftMessage,
    });
    setDraftMessage('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePrivateProfile({
      phone: phoneInput,
      address: addressInput,
      region: privateProfile.region,
      city: cityInput,
    });
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketSubject.trim().length < 3 || ticketMessage.trim().length < 5)
      return;
    await createComplaint({
      subject: ticketSubject.trim(),
      message: ticketMessage.trim(),
      category: ticketCategory,
    });
    setTicketSubject('');
    setTicketMessage('');
  };

  const categoriesList =
    catalogType === 'product'
      ? ['Toutes', ...PRODUCT_CATEGORIES]
      : catalogType === 'service'
      ? ['Toutes', ...SERVICE_CATEGORIES]
      : ['Toutes', ...SERVICE_CATEGORIES.slice(0, 4), ...PRODUCT_CATEGORIES.slice(0, 4)];

  return (
    <div className="space-y-8">
      {/* === TAB: ACCUEIL === */}
      {activeTab === 'accueil' && (
        <div className="space-y-10">
          {/* Editorial Hero Split */}
          <section className="relative rounded-2xl overflow-hidden bg-[#064e28] border border-[#0b5e32]">
            <div className="grid lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold tracking-wide text-[#ffc700]">
                    Acheter · Trouver · Faire réaliser
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white leading-[1.12] tracking-tight text-balance">
                    La plateforme sénégalaise qui connecte clients, artisans et vendeurs
                  </h1>
                  <p className="text-[15px] text-white/85 leading-relaxed max-w-xl">
                    Trouvez un artisan vérifié près de chez vous ou commandez
                    des produits garantis avec paiement sécurisé Wave et Orange
                    Money.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onTabChange('catalogue');
                  }}
                  className="flex flex-col sm:flex-row gap-2.5 bg-white p-1.5 rounded-xl max-w-xl"
                >
                  <div className="flex-1 flex items-center gap-2 px-3">
                    <Search className="w-4 h-4 text-[#64746c] shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher un service ou un produit…"
                      className="w-full py-2 text-sm text-[#0c1f17] placeholder:text-[#64746c] focus:outline-none bg-transparent"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#ffc700] hover:bg-[#e5b300] text-[#0c1f17] text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    Rechercher
                  </button>
                </form>

                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogType('service');
                      onTabChange('catalogue');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#00a04a] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4" />
                    Trouver un service
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogType('product');
                      onTabChange('catalogue');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Explorer les produits
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[380px]">
                <MediaImage
                  imageKey="hero_dakar"
                  alt="Artisans et commerçants NODOM à Dakar"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#064e28]/70 via-transparent to-transparent lg:block hidden" />
              </div>
            </div>
          </section>

          {/* 3 Trust Pillars + Fast Space Links */}
          <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-[#00873e] font-semibold text-sm">
                <MapPin className="w-4 h-4 shrink-0" />
                Proximité locale
              </div>
              <p className="text-xs text-[#64746c] leading-relaxed">
                Artisans et vendeurs actifs à Dakar, Thiès, Matam, Kanel et dans
                tout le Sénégal.
              </p>
            </div>
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-[#00873e] font-semibold text-sm">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Confiance & vérification
              </div>
              <p className="text-xs text-[#64746c] leading-relaxed">
                Profils contrôlés, avis clients vérifiés et commission
                transparente de 5 %.
              </p>
            </div>
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-[#00873e] font-semibold text-sm">
                <Clock className="w-4 h-4 shrink-0" />
                Rapidité & suivi
              </div>
              <p className="text-xs text-[#64746c] leading-relaxed">
                Demande de devis en quelques clics et suivi d’avancement en
                temps réel.
              </p>
            </div>
            <Link
              href="/pro"
              className="block text-left bg-[#f9f3d9] border border-[#ebd77f] hover:border-[#d4ba45] rounded-xl p-5 space-y-1.5 transition-colors"
            >
              <div className="flex items-center justify-between text-[#0c1f17] font-semibold text-sm">
                <span>Vous êtes artisan ?</span>
                <ArrowRight className="w-4 h-4" />
              </div>
              <p className="text-xs text-[#544a1f] leading-relaxed">
                Ouvrez votre espace professionnel pour gérer offres, devis et
                revenus.
              </p>
            </Link>
          </section>

          {/* Featured Products & Services */}
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#0c1f17] tracking-tight">
                  Offres populaires près de chez vous
                </h2>
                <p className="text-sm text-[#64746c] mt-0.5">
                  Produits disponibles en stock et prestations d’artisans
                  certifiés
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCatalogType('all');
                  onTabChange('catalogue');
                }}
                className="text-sm font-semibold text-[#00873e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Voir tout
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeOfferings.slice(0, 6).map((item) => (
                <article
                  key={item.id}
                  className="group bg-white border border-[#e1e8e3] rounded-xl overflow-hidden flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="aspect-[4/3] bg-[#f3f7f4] overflow-hidden">
                    <MediaImage imageKey={item.imageKey} alt={item.title} />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="text-xs text-[#64746c] flex items-center gap-1.5">
                        <span>{item.type === 'product' ? 'Produit' : 'Service'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.city}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#0c1f17] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#64746c] line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#eef2ef] gap-2">
                      <div>
                        <p className="font-mono text-base font-bold text-[#064e28] tabular-nums">
                          {formatFCFA(item.price)}
                        </p>
                        <p className="text-xs text-[#64746c] flex items-center gap-1 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#ffc700] text-[#ffc700]" />
                          {item.rating.toFixed(1)} ({item.reviewsCount} avis)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="px-3.5 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        Ajouter au panier
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Featured Professionals */}
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#0c1f17] tracking-tight">
                  Professionnels les mieux notés
                </h2>
                <p className="text-sm text-[#64746c] mt-0.5">
                  Demandez un devis gratuit ou échangez directement par message
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTabChange('professionnels')}
                className="text-sm font-semibold text-[#00873e] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tous les pros
              </button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {professionals.slice(0, 3).map((pro) => (
                <div
                  key={pro.id}
                  className="bg-white border border-[#e1e8e3] rounded-xl p-5 flex flex-col gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 bg-[#f3f7f4]">
                      <MediaImage
                        imageKey={pro.avatarKey}
                        alt={pro.displayName}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-bold text-[#0c1f17] truncate">
                          {pro.displayName}
                        </h3>
                        {pro.verified && (
                          <BadgeCheck className="w-4 h-4 text-[#0f6fe6] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#64746c]">
                        {pro.specialty} · {pro.city}
                      </p>
                      <p className="text-xs font-medium text-[#0c1f17] flex items-center gap-1 mt-1 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#ffc700] text-[#ffc700]" />
                        {pro.rating.toFixed(1)} · {pro.reviewsCount} avis ·{' '}
                        {pro.distanceKm} km
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 pt-2 border-t border-[#eef2ef]">
                    <button
                      type="button"
                      onClick={() => setSelectedPro(pro)}
                      className="flex-1 py-2 rounded-lg border border-[#d6e0d9] hover:bg-[#f3f7f4] text-xs font-semibold text-[#0c1f17] transition-colors cursor-pointer"
                    >
                      Voir profil
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuotePro(pro);
                        setQuoteCategory(pro.specialty);
                      }}
                      className="flex-1 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Demander devis
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* === TAB: CATALOGUE === */}
      {activeTab === 'catalogue' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0c1f17]">
                Catalogue Produits & Services
              </h1>
              <p className="text-sm text-[#64746c]">
                {filteredOfferings.length} résultat(s) disponible(s)
              </p>
            </div>
            <div className="inline-flex p-1 bg-[#e7eeea] rounded-lg self-start">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'service', label: 'Services' },
                  { id: 'product', label: 'Produits' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setCatalogType(opt.id);
                    setSelectedCategory('Toutes');
                  }}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    catalogType === opt.id
                      ? 'bg-white text-[#064e28] shadow-sm'
                      : 'text-[#42544b] hover:text-[#0c1f17]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#e1e8e3] rounded-xl p-4 grid md:grid-cols-3 gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#f3f7f4] border border-[#e1e8e3]">
              <Search className="w-4 h-4 text-[#64746c] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Mot-clé, artisan ou ville…"
                className="w-full text-sm bg-transparent focus:outline-none"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#f3f7f4] border border-[#e1e8e3] text-sm text-[#0c1f17] focus:outline-none"
            >
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  Catégorie : {cat}
                </option>
              ))}
            </select>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#f3f7f4] border border-[#e1e8e3] text-sm text-[#0c1f17] focus:outline-none"
            >
              {SENEGAL_REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  Région : {reg}
                </option>
              ))}
            </select>
          </div>

          {filteredOfferings.length === 0 ? (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-12 text-center space-y-3">
              <p className="text-base font-semibold text-[#0c1f17]">
                Aucune offre ne correspond à vos filtres
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCatalogType('all');
                  setSelectedCategory('Toutes');
                  setSelectedRegion('Toutes');
                }}
                className="px-4 py-2 rounded-lg bg-[#00873e] text-white text-xs font-semibold cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredOfferings.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#e1e8e3] rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-all"
                >
                  <div className="aspect-[4/3] bg-[#f3f7f4] overflow-hidden">
                    <MediaImage imageKey={item.imageKey} alt={item.title} />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#64746c]">
                        {item.type === 'product' ? 'Produit' : 'Service'} ·{' '}
                        {item.category} · {item.city}
                      </p>
                      <h3 className="text-base font-bold text-[#0c1f17]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#64746c] line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#eef2ef] gap-2">
                      <div>
                        <p className="font-mono text-base font-bold text-[#064e28] tabular-nums">
                          {formatFCFA(item.price)}
                        </p>
                        <p className="text-xs text-[#64746c]">
                          {item.ownerName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="px-3.5 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        Ajouter au panier
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* === TAB: PROFESSIONNELS === */}
      {activeTab === 'professionnels' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0c1f17]">
                Artisans & Vendeurs vérifiés
              </h1>
              <p className="text-sm text-[#64746c]">
                Professionnels recommandés par la communauté NODOM au Sénégal
              </p>
            </div>
            <div className="inline-flex p-1 bg-[#e7eeea] rounded-lg self-start">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'artisan', label: 'Artisans' },
                  { id: 'vendeur', label: 'Vendeurs' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProFilter(opt.id)}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    proFilter === opt.id
                      ? 'bg-white text-[#064e28] shadow-sm'
                      : 'text-[#42544b] hover:text-[#0c1f17]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPros.map((pro) => (
              <div
                key={pro.id}
                className="bg-white border border-[#e1e8e3] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 bg-[#f3f7f4]">
                      <MediaImage
                        imageKey={pro.avatarKey}
                        alt={pro.displayName}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-bold text-[#0c1f17] truncate">
                          {pro.displayName}
                        </h3>
                        {pro.verified && (
                          <BadgeCheck className="w-4 h-4 text-[#0f6fe6] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#64746c]">
                        {pro.specialty} · {pro.city}
                      </p>
                      <p className="text-xs text-[#00873e] font-medium mt-0.5">
                        {pro.available ? 'Disponible' : 'Indisponible'} ·{' '}
                        {pro.distanceKm} km
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#42544b] leading-relaxed">
                    {pro.bio}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-[#64746c] tabular-nums pt-1">
                    <span className="flex items-center gap-1 text-[#0c1f17] font-semibold">
                      <Star className="w-3.5 h-3.5 fill-[#ffc700] text-[#ffc700]" />
                      {pro.rating.toFixed(1)} ({pro.reviewsCount})
                    </span>
                    <span>{pro.clientsCount}+ clients</span>
                    <span>{pro.experienceYears} ans d’exp.</span>
                  </div>
                </div>
                <div className="flex gap-2.5 pt-3 border-t border-[#eef2ef]">
                  <button
                    type="button"
                    onClick={() => setSelectedPro(pro)}
                    className="flex-1 py-2 rounded-lg border border-[#d6e0d9] hover:bg-[#f3f7f4] text-xs font-semibold text-[#0c1f17] transition-colors cursor-pointer"
                  >
                    Voir profil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuotePro(pro);
                      setQuoteCategory(pro.specialty);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Demander devis
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === TAB: COMMANDES === */}
      {activeTab === 'commandes' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0c1f17]">
                Suivi de mes commandes
              </h1>
              <p className="text-sm text-[#64746c]">
                Consultez l’avancement de vos achats et interventions en cours
              </p>
            </div>
            <div className="inline-flex p-1 bg-[#e7eeea] rounded-lg self-start">
              <button
                type="button"
                onClick={() => setOrdersFilter('active')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  ordersFilter === 'active'
                    ? 'bg-white text-[#064e28] shadow-sm'
                    : 'text-[#42544b]'
                }`}
              >
                En cours
              </button>
              <button
                type="button"
                onClick={() => setOrdersFilter('done')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  ordersFilter === 'done'
                    ? 'bg-white text-[#064e28] shadow-sm'
                    : 'text-[#42544b]'
                }`}
              >
                Terminées
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {visibleOrders.length === 0 ? (
              <div className="bg-white border border-[#e1e8e3] rounded-xl p-10 text-center text-sm text-[#64746c]">
                Aucune commande dans cette section pour le moment.
              </div>
            ) : (
              visibleOrders.map((order) => {
                const currentIdx = orderStepIndex(order.status);
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-16 h-14 rounded-lg overflow-hidden bg-[#f3f7f4] shrink-0">
                          <MediaImage
                            imageKey={order.imageKey || 'faucet'}
                            alt={order.itemTitle}
                          />
                        </div>
                        <div>
                          <p className="text-xs font-mono text-[#64746c]">
                            #{order.orderNumber} · {order.dateLabel} ·{' '}
                            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                          </p>
                          <h3 className="text-base font-bold text-[#0c1f17]">
                            {order.itemTitle}
                          </h3>
                          <p className="text-xs text-[#42544b]">
                            Professionnel : {order.sellerName} · {order.city}
                          </p>
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-base font-bold text-[#064e28] tabular-nums">
                          {formatFCFA(order.total)}
                        </p>
                        <p className="text-xs font-semibold text-[#0f6fe6]">
                          {ORDER_STATUS_LABELS[order.status]}
                        </p>
                      </div>
                    </div>

                    {/* Progress Steps */}
                    {currentIdx >= 0 && (
                      <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#eef2ef]">
                        {ORDER_STEPS.map((st, idx) => {
                          const done = idx <= currentIdx;
                          return (
                            <div
                              key={st.key}
                              className="flex flex-col items-center text-center gap-1.5"
                            >
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                  done
                                    ? 'bg-[#00873e] text-white'
                                    : 'bg-[#e7eeea] text-[#64746c]'
                                }`}
                              >
                                {done ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : idx === 2 ? (
                                  <Truck className="w-3.5 h-3.5" />
                                ) : (
                                  <Package className="w-3.5 h-3.5" />
                                )}
                              </div>
                              <span
                                className={`text-[11px] font-medium ${
                                  done ? 'text-[#064e28]' : 'text-[#64746c]'
                                }`}
                              >
                                {st.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* === TAB: MESSAGERIE === */}
      {activeTab === 'messagerie' && (
        <div className="grid lg:grid-cols-12 gap-5 min-h-[520px]">
          <div className="lg:col-span-4 bg-white border border-[#e1e8e3] rounded-xl overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[#e1e8e3]">
              <h2 className="text-base font-bold text-[#0c1f17]">Messagerie</h2>
              <p className="text-xs text-[#64746c]">
                Échanges directs avec vos professionnels
              </p>
            </div>
            <div className="divide-y divide-[#eef2ef] flex-1">
              {conversations.map((conv) => {
                const active = conv.id === activeConv.id;
                const last = messages
                  .filter((m) => m.conversationId === conv.id)
                  .slice(-1)[0];
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className={`w-full text-left p-4 flex items-center gap-3 transition-colors cursor-pointer ${
                      active ? 'bg-[#e7f4ec]/70' : 'hover:bg-[#f7faf8]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 bg-[#f3f7f4]">
                      <MediaImage imageKey={conv.avatarKey} alt={conv.name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#0c1f17] truncate">
                          {conv.name}
                        </p>
                        {last && (
                          <span className="text-[11px] text-[#64746c] shrink-0">
                            {last.timeLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64746c] truncate">
                        {last ? last.body : conv.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#e1e8e3] rounded-xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#064e28] text-white flex items-center gap-3">
              <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-white/15">
                <MediaImage
                  imageKey={activeConv.avatarKey}
                  alt={activeConv.name}
                />
              </div>
              <div>
                <p className="text-sm font-bold">{activeConv.name}</p>
                <p className="text-xs text-white/80">{activeConv.role}</p>
              </div>
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-[#f6f9f7] max-h-[380px]">
              {convMessages.map((msg) => {
                const isMine =
                  msg.senderId === (user?.uid || 'demo_client_abdoul');
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm space-y-1 ${
                        isMine
                          ? 'bg-[#00873e] text-white'
                          : 'bg-white border border-[#e1e8e3] text-[#0c1f17]'
                      }`}
                    >
                      <p>{msg.body}</p>
                      <p
                        className={`text-[11px] text-right ${
                          isMine ? 'text-white/75' : 'text-[#64746c]'
                        }`}
                      >
                        {msg.timeLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3.5 border-t border-[#e1e8e3] flex items-center gap-2.5 bg-white"
            >
              <input
                type="text"
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                placeholder="Écrire un message…"
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#f3f7f4] border border-[#e1e8e3] text-sm focus:outline-none focus:border-[#00873e]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Envoyer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* === TAB: PROFIL & SUPPORT === */}
      {activeTab === 'profil' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#eef2ef]">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-[#e7f4ec] text-[#064e28] flex items-center justify-center font-bold text-lg">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Profil'}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0c1f17]">
                    {user?.displayName || 'Abdoul Daff (Mode découverte)'}
                  </h2>
                  <p className="text-xs text-[#64746c]">
                    {user?.email || 'Connectez-vous pour synchroniser vos données'}
                  </p>
                </div>
              </div>
              {user ? (
                <button
                  type="button"
                  onClick={() => void logOut()}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#d6e0d9] text-xs font-semibold text-[#b42318] hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Déconnexion
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={authBusy}
                  className="px-4 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold cursor-pointer"
                >
                  Connexion Google
                </button>
              )}
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h3 className="text-sm font-bold text-[#0c1f17]">
                Mes coordonnées privées (protégées)
              </h3>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#42544b]">
                  Téléphone
                </label>
                <input
                  type="text"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#42544b]">
                  Ville
                </label>
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#42544b]">
                  Adresse de livraison
                </label>
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold cursor-pointer"
              >
                Enregistrer
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#eef2ef]">
              <div>
                <h2 className="text-base font-bold text-[#0c1f17] flex items-center gap-2">
                  <Headphones className="w-5 h-5 text-[#00873e]" />
                  Aide & Réclamations
                </h2>
                <p className="text-xs text-[#64746c] mt-0.5">
                  Service client NODOM disponible 7j/7
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold text-[#064e28]">
                <Phone className="w-4 h-4" />
                +221 77 123 45 67
              </span>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#42544b]">
                  Motif
                </label>
                <select
                  value={ticketCategory}
                  onChange={(e) =>
                    setTicketCategory(e.target.value as ComplaintCategory)
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                >
                  <option value="order">Suivi de commande</option>
                  <option value="service">Qualité d’intervention</option>
                  <option value="payment">Paiement Wave / Orange Money</option>
                  <option value="other">Autre demande</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#42544b]">
                  Objet
                </label>
                <input
                  type="text"
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Ex: Retard de livraison Dakar"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#42544b]">
                  Description
                </label>
                <textarea
                  required
                  rows={3}
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  placeholder="Décrivez votre demande pour une résolution rapide…"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#064e28] hover:bg-[#086935] text-white text-sm font-semibold cursor-pointer"
              >
                Envoyer au support
              </button>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL: PROFIL PROFESSIONNEL === */}
      {selectedPro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedPro(null)}
            className="absolute inset-0 bg-[#0c1f17]/45 backdrop-blur-[2px]"
          />
          <div className="relative bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#e1e8e3]">
            <div className="bg-[#064e28] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-white/15 shrink-0">
                  <MediaImage
                    imageKey={selectedPro.avatarKey}
                    alt={selectedPro.displayName}
                  />
                </div>
                <div>
                  <h3 className="text-lg font-bold flex items-center gap-1.5">
                    {selectedPro.displayName}
                    {selectedPro.verified && (
                      <BadgeCheck className="w-4 h-4 text-[#ffc700]" />
                    )}
                  </h3>
                  <p className="text-xs text-white/80">
                    {selectedPro.specialty} · {selectedPro.city},{' '}
                    {selectedPro.region}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPro(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-3 gap-3 text-center bg-[#f3f7f4] rounded-xl p-3">
                <div>
                  <p className="font-mono text-base font-bold text-[#0c1f17] tabular-nums">
                    {selectedPro.rating.toFixed(1)}/5
                  </p>
                  <p className="text-[11px] text-[#64746c]">
                    {selectedPro.reviewsCount} avis
                  </p>
                </div>
                <div>
                  <p className="font-mono text-base font-bold text-[#0c1f17] tabular-nums">
                    {selectedPro.clientsCount}+
                  </p>
                  <p className="text-[11px] text-[#64746c]">Clients</p>
                </div>
                <div>
                  <p className="font-mono text-base font-bold text-[#0c1f17] tabular-nums">
                    {selectedPro.experienceYears} ans
                  </p>
                  <p className="text-[11px] text-[#64746c]">Expérience</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-[#0c1f17]">À propos</h4>
                <p className="text-sm text-[#42544b] leading-relaxed">
                  {selectedPro.bio}
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-[#0c1f17]">
                  Services proposés
                </h4>
                <ul className="space-y-1.5">
                  {selectedPro.servicesList.map((srv) => (
                    <li
                      key={srv}
                      className="text-sm text-[#42544b] flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#00873e] shrink-0" />
                      {srv}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPro;
                    setSelectedPro(null);
                    setActiveConvId(
                      target.displayName.includes('Aminata')
                        ? 'conv_aminata'
                        : 'conv_mamadou'
                    );
                    onTabChange('messagerie');
                  }}
                  className="flex-1 py-2.5 rounded-lg border border-[#d6e0d9] text-sm font-semibold text-[#0c1f17] hover:bg-[#f3f7f4] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  Contacter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuotePro(selectedPro);
                    setQuoteCategory(selectedPro.specialty);
                    setSelectedPro(null);
                  }}
                  className="flex-1 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold cursor-pointer"
                >
                  Demander un devis
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: DEMANDE DE DEVIS === */}
      {quotePro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setQuotePro(null)}
            className="absolute inset-0 bg-[#0c1f17]/45 backdrop-blur-[2px]"
          />
          <form
            onSubmit={handleSubmitQuote}
            className="relative bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#e1e8e3]"
          >
            <div className="bg-[#064e28] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">
                Demande de devis — {quotePro.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setQuotePro(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#42544b]">
                  Type de service
                </label>
                <input
                  type="text"
                  required
                  value={quoteCategory}
                  onChange={(e) => setQuoteCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#42544b]">
                  Décrivez votre besoin
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={4}
                  value={quoteDesc}
                  onChange={(e) => setQuoteDesc(e.target.value)}
                  placeholder="Ex : Réparer une fuite d'eau dans la cuisine à Kanel…"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setQuotePro(null)}
                  className="px-4 py-2.5 rounded-lg border border-[#d6e0d9] text-sm font-semibold text-[#42544b] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold cursor-pointer"
                >
                  Envoyer la demande
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
