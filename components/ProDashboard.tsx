'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  ClipboardList,
  Copy,
  DollarSign,
  Headphones,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Star,
  Store,
  X,
} from 'lucide-react';
import { useNodom } from '@/components/NodomProvider';
import { MediaImage } from '@/components/MediaImage';
import { NodomLogo } from '@/components/NodomLogo';
import {
  NODOM_COMMISSION_RATE,
  ORDER_STATUS_LABELS,
  OfferingType,
  OrderStatus,
  QUOTE_STATUS_LABELS,
  QuoteStatus,
  formatFCFA,
} from '@/lib/nodomTypes';
import {
  PRO_MONTHLY_REVENUE,
  PRO_WEEKLY_REVENUE,
  PRODUCT_CATEGORIES,
  SENEGAL_REGIONS,
  SERVICE_CATEGORIES,
} from '@/lib/nodomSeed';

type ProSection =
  | 'overview'
  | 'quotes'
  | 'orders'
  | 'offerings'
  | 'revenue'
  | 'planning'
  | 'reviews'
  | 'messages'
  | 'marketing'
  | 'settings'
  | 'support';

const RATING_BREAKDOWN = [
  { stars: 5, pct: 78 },
  { stars: 4, pct: 15 },
  { stars: 3, pct: 5 },
  { stars: 2, pct: 1 },
  { stars: 1, pct: 1 },
];

const NOVEMBER_DAYS = Array.from({ length: 30 }, (_, i) => i + 1);

const FAQ_ITEMS = [
  {
    q: 'Comment fonctionne la commission NODOM de 5 % ?',
    a: 'La commission est prélevée uniquement sur les commandes confirmées et payées. Elle couvre la sécurisation Wave/Orange Money et la visibilité de votre profil.',
  },
  {
    q: 'Quand vais-je recevoir mes paiements ?',
    a: 'Les reversements Wave et Orange Money sont déclenchés sous 24h ouvrées après validation de la livraison ou de la prestation par le client.',
  },
  {
    q: 'Comment obtenir le badge Artisan Vérifié ?',
    a: 'Maintenez une note supérieure à 4,5/5 et complétez vos justificatifs d’activité depuis la section Paramètres.',
  },
];

export function ProDashboard() {
  const {
    professionals,
    offerings,
    orders,
    quotes,
    appointments,
    reviews,
    messages,
    addOffering,
    toggleOfferingActive,
    updateOrderStatus,
    updateQuote,
    updateProfessional,
    addAppointment,
    sendMessage,
    createComplaint,
    notify,
  } = useNodom();

  const currentPro =
    professionals.find((p) => p.id === 'pro_mamadou_diop') || professionals[0];

  const [section, setSection] = useState<ProSection>('overview');
  const [quoteFilter, setQuoteFilter] = useState<'all' | QuoteStatus>('all');
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'delivered'>(
    'all'
  );
  const [offeringTypeFilter, setOfferingTypeFilter] =
    useState<OfferingType>('service');

  // Add offering modal
  const [showAddOffer, setShowAddOffer] = useState(false);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerType, setOfferType] = useState<OfferingType>('service');
  const [offerCategory, setOfferCategory] = useState('Plomberie & Sanitaire');
  const [offerPrice, setOfferPrice] = useState('35000');
  const [offerRegion, setOfferRegion] = useState('Matam');
  const [offerCity, setOfferCity] = useState('Kanel');
  const [offerStock, setOfferStock] = useState('10');
  const [offerDesc, setOfferDesc] = useState('');

  // Planning state
  const [selectedDay, setSelectedDay] = useState(29);
  const [aptClient, setAptClient] = useState('');
  const [aptTitle, setAptTitle] = useState('');
  const [aptSlot, setAptSlot] = useState('09:00 - 11:00');

  // Quote reply price drafts
  const [quotePrices, setQuotePrices] = useState<Record<string, string>>({});

  // Message reply
  const [replyBody, setReplyBody] = useState('');

  // Marketing state
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDiscount, setPromoDiscount] = useState('15');
  const [campaigns, setCampaigns] = useState<
    Array<{ id: string; title: string; discount: number; status: string }>
  >([
    {
      id: 'camp_1',
      title: 'Offre rentrée : diagnostic plomberie offert',
      discount: 10,
      status: 'Active',
    },
  ]);

  // Settings state
  const [proName, setProName] = useState(currentPro?.displayName || 'Mamadou Diop');
  const [proSpecialty, setProSpecialty] = useState(
    currentPro?.specialty || 'Plombier'
  );
  const [proCity, setProCity] = useState(currentPro?.city || 'Kanel');
  const [proBio, setProBio] = useState(
    currentPro?.bio || 'Plombier certifié avec 10 ans d’expérience.'
  );
  const [payoutMethod, setPayoutMethod] = useState<'wave' | 'orange_money'>('wave');
  const [payoutNumber, setPayoutNumber] = useState('77 412 88 90');
  const [notifOrders, setNotifOrders] = useState(true);
  const [notifQuotes, setNotifQuotes] = useState(true);

  // Support state
  const [supportSubject, setSupportSubject] = useState('');
  const [supportBody, setSupportBody] = useState('');

  const grossRevenue = useMemo(() => {
    const dynamic = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((acc, o) => acc + o.subtotal, 0);
    return Math.max(245000, dynamic);
  }, [orders]);

  const nodomFee = Math.round(grossRevenue * NODOM_COMMISSION_RATE);
  const netRevenue = grossRevenue - nodomFee;

  const filteredQuotes = useMemo(() => {
    if (quoteFilter === 'all') return quotes;
    return quotes.filter((q) => q.status === quoteFilter);
  }, [quotes, quoteFilter]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'delivered') {
      return orders.filter((o) => o.status === 'delivered');
    }
    if (orderFilter === 'active') {
      return orders.filter(
        (o) => o.status !== 'delivered' && o.status !== 'cancelled'
      );
    }
    return orders;
  }, [orders, orderFilter]);

  const filteredOfferings = useMemo(
    () => offerings.filter((o) => o.type === offeringTypeFilter),
    [offerings, offeringTypeFilter]
  );

  const selectedDateIso = `2026-11-${String(selectedDay).padStart(2, '0')}`;
  const dayAppointments = appointments.filter(
    (a) => a.dateIso === selectedDateIso
  );

  const navItems: Array<{
    id: ProSection;
    label: string;
    icon: React.ElementType;
    count?: number;
  }> = [
    { id: 'overview', label: 'Tableau de bord', icon: LayoutDashboard },
    {
      id: 'quotes',
      label: 'Demandes de devis',
      icon: ClipboardList,
      count: quotes.filter((q) => q.status === 'new').length,
    },
    {
      id: 'orders',
      label: 'Mes Commandes',
      icon: Package,
      count: orders.filter(
        (o) => o.status === 'in_progress' || o.status === 'pending'
      ).length,
    },
    { id: 'offerings', label: 'Mes Offres', icon: Store },
    { id: 'revenue', label: 'Mes Revenus', icon: DollarSign },
    { id: 'planning', label: 'Mon Planning', icon: Calendar },
    { id: 'messages', label: 'Messagerie', icon: MessageSquare, count: 2 },
    { id: 'reviews', label: 'Avis & Évaluations', icon: Star },
    { id: 'marketing', label: 'Marketing', icon: Megaphone },
    { id: 'settings', label: 'Paramètres', icon: Settings },
    { id: 'support', label: 'Assistance', icon: Headphones },
  ];

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (offerTitle.trim().length < 2) return;
    await addOffering({
      title: offerTitle.trim(),
      type: offerType,
      category: offerCategory,
      description:
        offerDesc.trim() ||
        'Prestation professionnelle certifiée NODOM au Sénégal.',
      price: Number(offerPrice) || 15000,
      region: offerRegion,
      city: offerCity.trim() || offerRegion,
      stock: Number(offerStock) || 1,
      imageKey: offerType === 'product' ? 'phone' : 'faucet',
    });
    setOfferTitle('');
    setOfferDesc('');
    setShowAddOffer(false);
  };

  const handleAddApt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aptClient.trim() || !aptTitle.trim()) return;
    await addAppointment({
      clientName: aptClient.trim(),
      title: aptTitle.trim(),
      dateIso: selectedDateIso,
      timeSlot: aptSlot,
    });
    setAptClient('');
    setAptTitle('');
  };

  const handleProReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    await sendMessage({
      conversationId: 'conv_mamadou',
      recipientId: 'demo_client_abdoul',
      recipientName: 'Abdoul Daff',
      body: replyBody.trim(),
    });
    setReplyBody('');
  };

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoTitle.trim().length < 3) return;
    setCampaigns((prev) => [
      {
        id: `camp_${Date.now()}`,
        title: promoTitle.trim(),
        discount: Number(promoDiscount) || 10,
        status: 'Active',
      },
      ...prev,
    ]);
    setPromoTitle('');
    notify('Campagne promotionnelle lancée avec succès.', 'success');
  };

  const handleSaveProSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPro) {
      await updateProfessional(currentPro.id, {
        displayName: proName.trim() || currentPro.displayName,
        specialty: proSpecialty.trim() || currentPro.specialty,
        city: proCity.trim() || currentPro.city,
        bio: proBio.trim(),
      });
    } else {
      notify('Paramètres enregistrés.', 'success');
    }
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (supportSubject.trim().length < 3 || supportBody.trim().length < 5)
      return;
    await createComplaint({
      subject: `[PRO] ${supportSubject.trim()}`,
      message: supportBody.trim(),
      category: 'other',
    });
    setSupportSubject('');
    setSupportBody('');
  };

  const handleCopyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `https://nodom.sn/pros/${currentPro?.id || 'mamadou-diop'}`
      );
      notify('Lien de votre profil copié.', 'success');
    } catch {
      notify('Lien prêt à être partagé : nodom.sn/pros/mamadou-diop', 'info');
    }
  };

  const proMessages = messages.filter(
    (m) => m.conversationId === 'conv_mamadou'
  );

  const sectionHeading: Record<ProSection, { title: string; subtitle: string }> =
    {
      overview: {
        title: 'NODOM — Espace Professionnel',
        subtitle: 'Gérez votre activité, développez votre clientèle',
      },
      quotes: {
        title: 'Demandes de devis',
        subtitle: 'Répondez rapidement aux besoins des clients près de chez vous',
      },
      orders: {
        title: 'Mes Commandes',
        subtitle: 'Suivez l’avancement de vos ventes et interventions',
      },
      offerings: {
        title: 'Mes Offres & Produits',
        subtitle: 'Publiez, mettez à jour ou désactivez votre catalogue',
      },
      revenue: {
        title: 'Mes Revenus',
        subtitle: 'Transparence totale : commission NODOM fixée à 5 %',
      },
      planning: {
        title: 'Mon Planning',
        subtitle: 'Organisez vos rendez-vous et interventions sur le terrain',
      },
      messages: {
        title: 'Messagerie',
        subtitle: 'Échangez directement avec vos clients et le support NODOM',
      },
      reviews: {
        title: 'Avis & Évaluations',
        subtitle: 'Consultez les retours vérifiés de vos clients',
      },
      marketing: {
        title: 'Marketing & Promotion',
        subtitle: 'Boostez votre visibilité et attirez davantage de clients',
      },
      settings: {
        title: 'Paramètres du compte',
        subtitle: 'Gérez votre profil public, paiements et notifications',
      },
      support: {
        title: 'Assistance Professionnelle',
        subtitle: 'Une question ? Notre équipe NODOM vous accompagne',
      },
    };

  return (
    <div className="min-h-screen flex bg-[#f3f7f4] text-[#0c1f17]">
      {/* Standalone Full-Height Back-Office Sidebar */}
      <aside className="w-[260px] shrink-0 bg-[#064e28] text-white hidden lg:flex flex-col p-5 sticky top-0 h-screen overflow-y-auto">
        <div className="pb-5 border-b border-white/15 space-y-2">
          <NodomLogo variant="light" />
          <p className="text-xs text-white/75">Back-office Professionnel</p>
        </div>

        <nav className="py-5 space-y-1 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#ffc700] text-[#0c1f17]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                      active
                        ? 'bg-[#064e28] text-white'
                        : 'bg-red-500 text-white'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/15 space-y-3">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Boutique
            </Link>
            <Link
              href="/admin"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </Link>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-white/15">
              <MediaImage
                imageKey={currentPro?.avatarKey || 'plumber'}
                alt={currentPro?.displayName || 'Mamadou Diop'}
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold flex items-center gap-1 truncate">
                {currentPro?.displayName || 'Mamadou Diop'}
                <BadgeCheck className="w-4 h-4 text-[#ffc700] shrink-0" />
              </p>
              <p className="text-xs text-white/75 truncate">
                {currentPro?.specialty || 'Plombier'} ·{' '}
                {currentPro?.city || 'Kanel'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Back-Office Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Back-Office Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#e1e8e3] px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0c1f17]">
              {sectionHeading[section].title}
            </h1>
            <p className="text-xs text-[#64746c]">
              {sectionHeading[section].subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-block text-xs font-semibold text-[#064e28] bg-[#e7f4ec] px-3 py-1.5 rounded-lg whitespace-nowrap">
              Sénégal · FCFA
            </span>
            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d6e0d9] text-xs font-semibold text-[#0c1f17]"
            >
              Boutique
            </Link>
            <button
              type="button"
              onClick={() => setShowAddOffer(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter une offre
            </button>
          </div>
        </header>

        {/* Mobile Section Switcher */}
        <div className="lg:hidden bg-white border-b border-[#e1e8e3] px-4 py-2 flex gap-1.5 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                section === item.id
                  ? 'bg-[#064e28] text-white'
                  : 'bg-[#edf3ef] text-[#42544b]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-5 sm:p-7 space-y-6">
          {/* === OVERVIEW === */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#64746c]">
                    Demandes de devis
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#0f6fe6] mt-1 tabular-nums">
                    {122 + quotes.length}
                  </p>
                  <p className="text-xs text-[#64746c] mt-1">
                    {quotes.filter((q) => q.status === 'new').length} nouvelle(s)
                  </p>
                </div>
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#64746c]">
                    Commandes actives
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#00873e] mt-1 tabular-nums">
                    {43 + orders.length}
                  </p>
                  <p className="text-xs text-[#64746c] mt-1">
                    Suivi 30 derniers jours
                  </p>
                </div>
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#64746c]">
                    Revenus bruts
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#0c1f17] mt-1 tabular-nums">
                    {formatFCFA(grossRevenue)}
                  </p>
                  <p className="text-xs text-[#00873e] font-medium mt-1">
                    +18 % ce mois
                  </p>
                </div>
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs font-medium text-[#64746c]">
                    Avis clients
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#b88600] mt-1 tabular-nums">
                    4.8/5
                  </p>
                  <p className="text-xs text-[#64746c] mt-1">
                    120 avis vérifiés
                  </p>
                </div>
              </div>

              <div className="grid xl:grid-cols-12 gap-6">
                <div className="xl:col-span-7 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#0c1f17]">
                      Évolution de vos revenus
                    </h2>
                    <span className="text-xs text-[#64746c]">
                      7 derniers jours
                    </span>
                  </div>
                  <div className="h-[240px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={PRO_WEEKLY_REVENUE}>
                        <defs>
                          <linearGradient
                            id="proRevGrad"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#00873e"
                              stopOpacity={0.25}
                            />
                            <stop
                              offset="95%"
                              stopColor="#00873e"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e9efeb" />
                        <XAxis
                          dataKey="day"
                          tick={{ fontSize: 12, fill: '#64746c' }}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#64746c' }}
                          tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                        />
                        <Tooltip
                          formatter={(val) => [
                            formatFCFA(Number(val)),
                            'Revenus',
                          ]}
                        />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#00873e"
                          strokeWidth={2.5}
                          fill="url(#proRevGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#0c1f17]">
                      Prochains rendez-vous
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection('planning')}
                      className="text-xs font-semibold text-[#00873e] hover:underline cursor-pointer"
                    >
                      Voir planning
                    </button>
                  </div>
                  <div className="space-y-3">
                    {appointments.slice(0, 4).map((apt) => (
                      <div
                        key={apt.id}
                        className="flex items-start gap-3 pb-3 border-b border-[#eef2ef] last:border-b-0"
                      >
                        <div className="w-9 h-9 rounded-lg bg-[#e7f4ec] text-[#064e28] flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0c1f17] truncate">
                            {apt.title}
                          </p>
                          <p className="text-xs text-[#64746c] tabular-nums">
                            {apt.dateIso} · {apt.timeSlot} · Client :{' '}
                            {apt.clientName}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quick actions strip matching the mockup modules */}
              <div className="grid md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setSection('marketing')}
                  className="text-left bg-white border border-[#e1e8e3] hover:border-[#00873e] rounded-xl p-5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0c1f17]">
                      Marketing & Promotion
                    </p>
                    <p className="text-xs text-[#64746c] mt-0.5">
                      Créer une remise ou partager votre profil
                    </p>
                  </div>
                  <Megaphone className="w-5 h-5 text-[#00873e] shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setSection('settings')}
                  className="text-left bg-white border border-[#e1e8e3] hover:border-[#00873e] rounded-xl p-5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0c1f17]">
                      Paramètres & Paiements
                    </p>
                    <p className="text-xs text-[#64746c] mt-0.5">
                      Wave, Orange Money et fiche artisan
                    </p>
                  </div>
                  <Settings className="w-5 h-5 text-[#064e28] shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => setSection('support')}
                  className="text-left bg-white border border-[#e1e8e3] hover:border-[#00873e] rounded-xl p-5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0c1f17]">
                      Assistance NODOM
                    </p>
                    <p className="text-xs text-[#64746c] mt-0.5">
                      Contacter le support et consulter la FAQ
                    </p>
                  </div>
                  <Headphones className="w-5 h-5 text-[#0f6fe6] shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* === QUOTES === */}
          {section === 'quotes' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#0c1f17]">
                  Mes demandes de devis
                </h2>
                <div className="inline-flex p-1 bg-[#e7eeea] rounded-lg self-start">
                  {(
                    [
                      { id: 'all', label: 'Toutes' },
                      { id: 'new', label: 'Nouvelles' },
                      { id: 'in_progress', label: 'En étude' },
                      { id: 'answered', label: 'Répondues' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setQuoteFilter(opt.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        quoteFilter === opt.id
                          ? 'bg-white text-[#064e28] shadow-sm'
                          : 'text-[#42544b]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#eef2ef]">
                {filteredQuotes.map((qt) => (
                  <div
                    key={qt.id}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-mono text-[#64746c]">
                        #{qt.quoteNumber} · {qt.dateLabel} ·{' '}
                        {QUOTE_STATUS_LABELS[qt.status]}
                      </p>
                      <p className="text-sm font-bold text-[#0c1f17]">
                        {qt.clientName} — {qt.serviceCategory}
                      </p>
                      <p className="text-xs text-[#42544b] max-w-2xl">
                        {qt.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min={0}
                        placeholder="Prix FCFA"
                        value={
                          quotePrices[qt.id] ??
                          (qt.estimatedPrice ? String(qt.estimatedPrice) : '')
                        }
                        onChange={(e) =>
                          setQuotePrices((prev) => ({
                            ...prev,
                            [qt.id]: e.target.value,
                          }))
                        }
                        className="w-28 px-3 py-2 rounded-lg border border-[#d6e0d9] text-xs font-mono tabular-nums focus:outline-none focus:border-[#00873e]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void updateQuote(qt.id, {
                            status: 'answered',
                            estimatedPrice:
                              Number(quotePrices[qt.id] || qt.estimatedPrice) ||
                              25000,
                          })
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Envoyer devis
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === ORDERS === */}
          {section === 'orders' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#0c1f17]">
                  Mes commandes
                </h2>
                <div className="inline-flex p-1 bg-[#e7eeea] rounded-lg self-start">
                  {(
                    [
                      { id: 'all', label: 'Toutes' },
                      { id: 'active', label: 'En cours' },
                      { id: 'delivered', label: 'Livrées' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOrderFilter(opt.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        orderFilter === opt.id
                          ? 'bg-white text-[#064e28] shadow-sm'
                          : 'text-[#42544b]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-[#64746c] border-b border-[#e1e8e3]">
                      <th className="py-2.5 pr-4 font-medium">Référence</th>
                      <th className="py-2.5 pr-4 font-medium">Client</th>
                      <th className="py-2.5 pr-4 font-medium">
                        Prestation / Article
                      </th>
                      <th className="py-2.5 pr-4 font-medium text-right">
                        Montant
                      </th>
                      <th className="py-2.5 font-medium text-right">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2ef]">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#f8faf9]">
                        <td className="py-3 pr-4 font-mono text-xs text-[#064e28] whitespace-nowrap">
                          #{ord.orderNumber}
                        </td>
                        <td className="py-3 pr-4 text-[#0c1f17] whitespace-nowrap">
                          {ord.buyerName}
                        </td>
                        <td className="py-3 pr-4 text-[#42544b] max-w-[260px] truncate">
                          {ord.itemTitle}
                        </td>
                        <td className="py-3 pr-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                          {formatFCFA(ord.subtotal)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              void updateOrderStatus(
                                ord.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[#d6e0d9] text-xs font-medium bg-white focus:outline-none focus:border-[#00873e]"
                          >
                            {Object.entries(ORDER_STATUS_LABELS).map(
                              ([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              )
                            )}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* === OFFERINGS === */}
          {section === 'offerings' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex p-1 bg-[#e7eeea] rounded-lg self-start">
                  <button
                    type="button"
                    onClick={() => setOfferingTypeFilter('service')}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      offeringTypeFilter === 'service'
                        ? 'bg-white text-[#064e28] shadow-sm'
                        : 'text-[#42544b]'
                    }`}
                  >
                    Services
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfferingTypeFilter('product')}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      offeringTypeFilter === 'product'
                        ? 'bg-white text-[#064e28] shadow-sm'
                        : 'text-[#42544b]'
                    }`}
                  >
                    Produits
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddOffer(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Nouvelle offre
                </button>
              </div>

              <div className="divide-y divide-[#eef2ef]">
                {filteredOfferings.map((item) => (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-14 rounded-lg overflow-hidden bg-[#f3f7f4] shrink-0">
                        <MediaImage
                          imageKey={item.imageKey}
                          alt={item.title}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0c1f17] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#64746c]">
                          {item.category} · {item.city} ·{' '}
                          {item.active ? 'Active' : 'Désactivée'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-mono text-sm font-bold text-[#064e28] tabular-nums">
                        {formatFCFA(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void toggleOfferingActive(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          item.active
                            ? 'border-[#d6e0d9] text-[#42544b] hover:bg-[#f3f7f4]'
                            : 'border-[#00873e] text-[#00873e] hover:bg-[#e7f4ec]'
                        }`}
                      >
                        {item.active ? 'Désactiver' : 'Activer'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === REVENUE === */}
          {section === 'revenue' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs text-[#64746c]">
                    Chiffre d’affaires brut
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#0c1f17] mt-1 tabular-nums">
                    {formatFCFA(grossRevenue)}
                  </p>
                </div>
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs text-[#64746c]">
                    Commission NODOM (5 %)
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#b88600] mt-1 tabular-nums">
                    {formatFCFA(nodomFee)}
                  </p>
                </div>
                <div className="bg-[#064e28] text-white rounded-xl p-5">
                  <p className="text-xs text-white/75">Revenu net artisan</p>
                  <p className="font-mono text-2xl font-bold text-[#ffc700] mt-1 tabular-nums">
                    {formatFCFA(netRevenue)}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Comparatif revenus bruts / nets (FCFA)
                </h2>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={PRO_MONTHLY_REVENUE}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e9efeb" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12, fill: '#64746c' }}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64746c' }}
                        tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                      />
                      <Tooltip formatter={(val) => formatFCFA(Number(val))} />
                      <Bar
                        dataKey="gross"
                        name="Brut"
                        fill="#00873e"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="net"
                        name="Net (après 5%)"
                        fill="#ffc700"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* === PLANNING === */}
          {section === 'planning' && (
            <div className="grid xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0c1f17]">
                    Novembre 2026
                  </h2>
                  <span className="text-xs text-[#64746c]">
                    Sélectionnez une date
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-[#64746c]">
                  {['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                  {NOVEMBER_DAYS.map((day) => {
                    const iso = `2026-11-${String(day).padStart(2, '0')}`;
                    const hasApt = appointments.some((a) => a.dateIso === iso);
                    const active = day === selectedDay;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        className={`h-10 rounded-lg font-mono tabular-nums text-sm transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ffc700] text-[#0c1f17] font-bold'
                            : hasApt
                            ? 'bg-[#e7f4ec] text-[#064e28] font-semibold'
                            : 'hover:bg-[#f3f7f4] text-[#0c1f17]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Interventions du {selectedDay} novembre
                </h2>
                <div className="space-y-3">
                  {dayAppointments.length === 0 ? (
                    <p className="text-xs text-[#64746c]">
                      Aucun rendez-vous prévu ce jour.
                    </p>
                  ) : (
                    dayAppointments.map((apt) => (
                      <div
                        key={apt.id}
                        className="p-3 rounded-lg bg-[#f3f7f4] border border-[#e1e8e3] space-y-0.5"
                      >
                        <p className="text-sm font-semibold text-[#0c1f17]">
                          {apt.title}
                        </p>
                        <p className="text-xs text-[#42544b] tabular-nums">
                          {apt.timeSlot} · Client : {apt.clientName}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleAddApt}
                  className="space-y-3 pt-4 border-t border-[#eef2ef]"
                >
                  <h3 className="text-xs font-bold text-[#0c1f17]">
                    Ajouter un rendez-vous
                  </h3>
                  <input
                    type="text"
                    required
                    value={aptTitle}
                    onChange={(e) => setAptTitle(e.target.value)}
                    placeholder="Ex: Pose robinet cuisine"
                    className="w-full px-3 py-2 rounded-lg border border-[#d6e0d9] text-xs focus:outline-none focus:border-[#00873e]"
                  />
                  <input
                    type="text"
                    required
                    value={aptClient}
                    onChange={(e) => setAptClient(e.target.value)}
                    placeholder="Nom du client"
                    className="w-full px-3 py-2 rounded-lg border border-[#d6e0d9] text-xs focus:outline-none focus:border-[#00873e]"
                  />
                  <input
                    type="text"
                    value={aptSlot}
                    onChange={(e) => setAptSlot(e.target.value)}
                    placeholder="09:00 - 11:00"
                    className="w-full px-3 py-2 rounded-lg border border-[#d6e0d9] text-xs font-mono focus:outline-none focus:border-[#00873e]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold cursor-pointer"
                  >
                    Planifier
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* === REVIEWS === */}
          {section === 'reviews' && (
            <div className="grid xl:grid-cols-12 gap-6">
              <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <div className="text-center space-y-1">
                  <p className="font-mono text-4xl font-extrabold text-[#0c1f17] tabular-nums">
                    4.8/5
                  </p>
                  <div className="flex justify-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className="w-4 h-4 fill-[#ffc700] text-[#ffc700]"
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#64746c]">120 avis vérifiés</p>
                </div>
                <div className="space-y-2.5 pt-2">
                  {RATING_BREAKDOWN.map((row) => (
                    <div
                      key={row.stars}
                      className="flex items-center gap-3 text-xs"
                    >
                      <span className="w-16 text-[#42544b] tabular-nums">
                        {row.stars} étoile(s)
                      </span>
                      <div className="flex-1 h-2 bg-[#e7eeea] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.stars >= 4 ? 'bg-[#00873e]' : 'bg-[#ffc700]'
                          }`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono tabular-nums text-[#42544b]">
                        {row.pct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="xl:col-span-7 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Derniers avis clients
                </h2>
                <div className="divide-y divide-[#eef2ef]">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#0c1f17]">
                          {rev.authorName}
                        </p>
                        <span className="text-xs text-[#64746c]">
                          {rev.dateLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-3.5 h-3.5 fill-[#ffc700] text-[#ffc700]"
                          />
                        ))}
                      </div>
                      <p className="text-sm text-[#42544b]">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === MESSAGES === */}
          {section === 'messages' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl overflow-hidden flex flex-col max-h-[540px]">
              <div className="px-5 py-4 border-b border-[#e1e8e3] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#0c1f17]">
                    Discussion avec Abdoul Daff
                  </h2>
                  <p className="text-xs text-[#64746c]">Client NODOM · Dakar</p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#64746c]" />
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#f6f9f7]">
                {proMessages.map((msg) => {
                  const isPro = msg.senderName.includes('Mamadou');
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${
                        isPro ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[75%] rounded-xl px-4 py-2.5 text-sm ${
                          isPro
                            ? 'bg-[#064e28] text-white'
                            : 'bg-white border border-[#e1e8e3] text-[#0c1f17]'
                        }`}
                      >
                        <p>{msg.body}</p>
                        <p
                          className={`text-[11px] mt-1 text-right ${
                            isPro ? 'text-white/75' : 'text-[#64746c]'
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
                onSubmit={handleProReply}
                className="p-3.5 border-t border-[#e1e8e3] flex gap-2.5"
              >
                <input
                  type="text"
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Répondre au client…"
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
          )}

          {/* === MARKETING === */}
          {section === 'marketing' && (
            <div className="grid xl:grid-cols-12 gap-6">
              <div className="xl:col-span-6 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-[#0c1f17]">
                    Lancer une promotion locale
                  </h2>
                  <p className="text-xs text-[#64746c]">
                    Mettez en avant vos services à Dakar, Thiès ou Matam
                  </p>
                </div>

                <form onSubmit={handleCreateCampaign} className="space-y-3.5">
                  <input
                    type="text"
                    required
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    placeholder="Ex: -15 % sur l’installation sanitaire ce week-end"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:border-[#00873e]"
                  />
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-medium text-[#42544b] whitespace-nowrap">
                      Remise (%)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={60}
                      value={promoDiscount}
                      onChange={(e) => setPromoDiscount(e.target.value)}
                      className="w-24 px-3 py-2 rounded-lg border border-[#d6e0d9] text-sm font-mono tabular-nums"
                    />
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold cursor-pointer"
                    >
                      Lancer la campagne
                    </button>
                  </div>
                </form>

                <div className="pt-4 border-t border-[#eef2ef] space-y-2.5">
                  <p className="text-xs font-bold text-[#0c1f17]">
                    Partager votre profil artisan
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 rounded-lg bg-[#f3f7f4] border border-[#e1e8e3] text-xs font-mono text-[#064e28] truncate">
                      nodom.sn/pros/{currentPro?.id || 'mamadou-diop'}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyProfileLink()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#d6e0d9] hover:bg-[#f3f7f4] text-xs font-semibold text-[#0c1f17] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copier
                    </button>
                  </div>
                </div>
              </div>

              <div className="xl:col-span-6 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Campagnes actives ({campaigns.length})
                </h2>
                <div className="divide-y divide-[#eef2ef]">
                  {campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0c1f17] truncate">
                          {camp.title}
                        </p>
                        <p className="text-xs text-[#64746c] tabular-nums">
                          Réduction : -{camp.discount} %
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00873e] bg-[#e7f4ec] px-2.5 py-1 rounded-md shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {camp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === SETTINGS === */}
          {section === 'settings' && (
            <form
              onSubmit={handleSaveProSettings}
              className="grid xl:grid-cols-12 gap-6"
            >
              <div className="xl:col-span-7 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Informations du profil public
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#42544b]">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={proName}
                      onChange={(e) => setProName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#42544b]">
                      Spécialité
                    </label>
                    <input
                      type="text"
                      value={proSpecialty}
                      onChange={(e) => setProSpecialty(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#42544b]">
                    Ville d’intervention principale
                  </label>
                  <input
                    type="text"
                    value={proCity}
                    onChange={(e) => setProCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#42544b]">
                    Présentation professionnelle
                  </label>
                  <textarea
                    rows={3}
                    value={proBio}
                    onChange={(e) => setProBio(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold cursor-pointer"
                >
                  Enregistrer le profil
                </button>
              </div>

              <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[#0c1f17]">
                    Modes de versement
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPayoutMethod('wave')}
                      className={`py-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        payoutMethod === 'wave'
                          ? 'border-[#0f6fe6] bg-[#eef5ff] text-[#0f6fe6]'
                          : 'border-[#d6e0d9] text-[#42544b]'
                      }`}
                    >
                      Wave Sénégal
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayoutMethod('orange_money')}
                      className={`py-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        payoutMethod === 'orange_money'
                          ? 'border-[#d97706] bg-[#fff7ed] text-[#b45309]'
                          : 'border-[#d6e0d9] text-[#42544b]'
                      }`}
                    >
                      Orange Money
                    </button>
                  </div>
                  <input
                    type="text"
                    value={payoutNumber}
                    onChange={(e) => setPayoutNumber(e.target.value)}
                    placeholder="Numéro de réception FCFA"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm font-mono"
                  />
                </div>

                <div className="pt-4 border-t border-[#eef2ef] space-y-3">
                  <h3 className="text-sm font-bold text-[#0c1f17]">
                    Notifications
                  </h3>
                  <label className="flex items-center justify-between text-sm text-[#42544b] cursor-pointer">
                    <span>Alertes nouvelles commandes</span>
                    <input
                      type="checkbox"
                      checked={notifOrders}
                      onChange={(e) => setNotifOrders(e.target.checked)}
                      className="accent-[#00873e] w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between text-sm text-[#42544b] cursor-pointer">
                    <span>Alertes demandes de devis</span>
                    <input
                      type="checkbox"
                      checked={notifQuotes}
                      onChange={(e) => setNotifQuotes(e.target.checked)}
                      className="accent-[#00873e] w-4 h-4"
                    />
                  </label>
                </div>
              </div>
            </form>
          )}

          {/* === SUPPORT === */}
          {section === 'support' && (
            <div className="grid xl:grid-cols-12 gap-6">
              <div className="xl:col-span-6 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Contacter le support NODOM
                </h2>
                <form onSubmit={handleSupportSubmit} className="space-y-3.5">
                  <input
                    type="text"
                    required
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="Sujet de votre demande"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                  />
                  <textarea
                    rows={4}
                    required
                    value={supportBody}
                    onChange={(e) => setSupportBody(e.target.value)}
                    placeholder="Expliquez comment notre équipe peut vous aider…"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Headphones className="w-4 h-4" />
                    Envoyer au support
                  </button>
                </form>
              </div>

              <div className="xl:col-span-6 bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Questions fréquentes
                </h2>
                <div className="divide-y divide-[#eef2ef]">
                  {FAQ_ITEMS.map((item) => (
                    <div key={item.q} className="py-3.5 space-y-1">
                      <p className="text-sm font-bold text-[#0c1f17]">
                        {item.q}
                      </p>
                      <p className="text-xs text-[#42544b] leading-relaxed">
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* === MODAL: AJOUTER UNE OFFRE === */}
      {showAddOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setShowAddOffer(false)}
            className="absolute inset-0 bg-[#0c1f17]/45 backdrop-blur-[2px]"
          />
          <form
            onSubmit={handleCreateOffer}
            className="relative bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#e1e8e3]"
          >
            <div className="bg-[#064e28] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">
                Publier une nouvelle offre
              </h3>
              <button
                type="button"
                onClick={() => setShowAddOffer(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={offerType}
                  onChange={(e) => {
                    const next = e.target.value as OfferingType;
                    setOfferType(next);
                    setOfferCategory(
                      next === 'service'
                        ? SERVICE_CATEGORIES[0]
                        : PRODUCT_CATEGORIES[0]
                    );
                  }}
                  className="px-3 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                >
                  <option value="service">Service</option>
                  <option value="product">Produit</option>
                </select>
                <select
                  value={offerCategory}
                  onChange={(e) => setOfferCategory(e.target.value)}
                  className="px-3 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                >
                  {(offerType === 'service'
                    ? SERVICE_CATEGORIES
                    : PRODUCT_CATEGORIES
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                placeholder="Titre de l'offre (ex: Réparation fuite rapide)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  required
                  min={0}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder="Prix FCFA"
                  className="px-3 py-2.5 rounded-lg border border-[#d6e0d9] text-sm font-mono"
                />
                <select
                  value={offerRegion}
                  onChange={(e) => setOfferRegion(e.target.value)}
                  className="px-3 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
                >
                  {SENEGAL_REGIONS.filter((r) => r !== 'Toutes').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={offerStock}
                  onChange={(e) => setOfferStock(e.target.value)}
                  placeholder="Stock"
                  className="px-3 py-2.5 rounded-lg border border-[#d6e0d9] text-sm font-mono"
                />
              </div>
              <input
                type="text"
                value={offerCity}
                onChange={(e) => setOfferCity(e.target.value)}
                placeholder="Ville (ex: Kanel, Dakar)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
              />
              <textarea
                rows={3}
                value={offerDesc}
                onChange={(e) => setOfferDesc(e.target.value)}
                placeholder="Description détaillée de votre produit ou service…"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
              />
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddOffer(false)}
                  className="px-4 py-2.5 rounded-lg border border-[#d6e0d9] text-sm font-semibold text-[#42544b] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold cursor-pointer"
                >
                  Publier sur NODOM
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
