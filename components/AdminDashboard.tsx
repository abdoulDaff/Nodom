'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  Flag,
  Headphones,
  LayoutDashboard,
  MapPin,
  Package,
  PauseCircle,
  PlayCircle,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useNodom } from '@/components/NodomProvider';
import { useFirebase } from '@/components/FirebaseProvider';
import { MediaImage } from '@/components/MediaImage';
import { NodomLogo } from '@/components/NodomLogo';
import {
  ADMIN_ACTIVITY_SERIES,
  ADMIN_REPORTS_DATA,
  SENEGAL_REGION_STATS,
} from '@/lib/nodomSeed';
import {
  ORDER_STATUS_LABELS,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
  Professional,
  formatFCFA,
} from '@/lib/nodomTypes';

type AdminSection =
  | 'overview'
  | 'pros'
  | 'clients'
  | 'offerings'
  | 'orders'
  | 'payments'
  | 'reviews'
  | 'complaints'
  | 'reports'
  | 'settings';

const CATEGORY_SPLIT = [
  { name: 'Services', value: 65, color: '#00873e' },
  { name: 'Produits', value: 35, color: '#0f6fe6' },
];

export function AdminDashboard() {
  const {
    professionals,
    orders,
    quotes,
    complaints,
    offerings,
    reviews,
    notifications,
    resolveComplaint,
    updateOrderStatus,
    toggleOfferingActive,
    toggleProfessionalStatus,
    updateProfessional,
    flagProfessional,
  } = useNodom();
  const { user, isAdmin } = useFirebase();

  const [section, setSection] = useState<AdminSection>('overview');
  const [range, setRange] = useState<'7j' | '30j' | '90j' | '1an'>('30j');
  const [reportTab, setReportTab] =
    useState<keyof typeof ADMIN_REPORTS_DATA>('ventes');
  const [selectedRegionId, setSelectedRegionId] = useState('dakar');

  // Master-detail state for "Gestion des professionnels et support" (Image 5)
  const [selectedProId, setSelectedProId] = useState(
    professionals[0]?.id || 'pro_mamadou_diop'
  );
  const [editingPro, setEditingPro] = useState<Professional | null>(null);
  const [editName, setEditName] = useState('');
  const [editSpecialty, setEditSpecialty] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editBio, setEditBio] = useState('');

  const selectedPro =
    professionals.find((p) => p.id === selectedProId) || professionals[0];

  const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;
  const openCount = complaints.length - resolvedCount;
  const resolutionPct =
    complaints.length > 0
      ? Math.round(((resolvedCount + 46) / (complaints.length + 46)) * 100)
      : 92;

  const supportChartData = useMemo(
    () => [
      { name: 'Résolues', value: resolutionPct, color: '#00873e' },
      {
        name: 'En attente',
        value: Math.max(0, 100 - resolutionPct),
        color: '#f5b800',
      },
    ],
    [resolutionPct]
  );

  const extraOrdersRevenue = useMemo(
    () => orders.reduce((acc, o) => acc + o.total, 0),
    [orders]
  );
  const totalCommission = useMemo(
    () => orders.reduce((acc, o) => acc + o.commission, 0),
    [orders]
  );
  const totalRevenueDisplay = 235403500 + extraOrdersRevenue;
  const totalOrdersDisplay = 12845 + orders.length;

  const selectedRegion =
    SENEGAL_REGION_STATS.find((r) => r.id === selectedRegionId) ||
    SENEGAL_REGION_STATS[0];

  const clientsList = useMemo(() => {
    const map = new Map<
      string,
      { name: string; city: string; ordersCount: number; spent: number }
    >();
    orders.forEach((o) => {
      const existing = map.get(o.buyerName) || {
        name: o.buyerName,
        city: o.city,
        ordersCount: 0,
        spent: 0,
      };
      existing.ordersCount += 1;
      existing.spent += o.total;
      map.set(o.buyerName, existing);
    });
    return Array.from(map.values());
  }, [orders]);

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ElementType;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'pros', label: 'Professionnels', icon: Store },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'offerings', label: 'Produits & Services', icon: Package },
    {
      id: 'orders',
      label: 'Commandes',
      icon: ShoppingCart,
      badge: orders.length,
    },
    { id: 'payments', label: 'Paiements & Comm.', icon: CreditCard },
    { id: 'reviews', label: 'Avis & Évaluations', icon: Star },
    {
      id: 'complaints',
      label: 'Réclamations',
      icon: Headphones,
      badge: openCount,
    },
    { id: 'reports', label: 'Rapports & Analyses', icon: BarChart3 },
    { id: 'settings', label: 'Paramètres', icon: Settings },
  ];

  const openEditModal = (pro: Professional) => {
    setEditingPro(pro);
    setEditName(pro.displayName);
    setEditSpecialty(pro.specialty);
    setEditCity(pro.city);
    setEditBio(pro.bio);
  };

  const handleSavePro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPro) return;
    await updateProfessional(editingPro.id, {
      displayName: editName.trim() || editingPro.displayName,
      specialty: editSpecialty.trim() || editingPro.specialty,
      city: editCity.trim() || editingPro.city,
      bio: editBio.trim(),
    });
    setEditingPro(null);
  };

  return (
    <div className="min-h-screen flex bg-[#f3f7f4] text-[#0c1f17]">
      {/* Standalone Full-Height Back-Office Sidebar */}
      <aside className="w-[260px] shrink-0 bg-[#064e28] text-white hidden lg:flex flex-col p-5 sticky top-0 h-screen overflow-y-auto">
        <div className="pb-5 border-b border-white/15 space-y-2">
          <NodomLogo variant="light" />
          <p className="text-xs text-white/75">
            Back-office Administration
          </p>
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
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                      active ? 'bg-[#064e28] text-white' : 'bg-red-500 text-white'
                    }`}
                  >
                    {item.badge}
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
              href="/pro"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Pro
            </Link>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <div className="w-10 h-10 rounded-full bg-[#ffc700] text-[#064e28] flex items-center justify-center text-sm font-bold shrink-0">
              AD
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">
                {user?.displayName || 'Abdoul Daff'}
              </p>
              <p className="text-xs text-white/75 truncate">
                {isAdmin ? 'Super Administrateur' : 'Administrateur'}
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
              {section === 'pros'
                ? 'Gestion des professionnels et support'
                : 'NODOM — Administration & Analyses'}
            </h1>
            <p className="text-xs text-[#64746c]">
              {section === 'pros'
                ? 'Piloter NODOM, accompagner nos artisans et vendeurs'
                : 'Gérez la plateforme, suivez l’activité et prenez les bonnes décisions'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-[#064e28] bg-[#e7f4ec] px-3 py-1.5 rounded-lg whitespace-nowrap">
              Sénégal · FCFA
            </span>
            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d6e0d9] text-xs font-semibold text-[#0c1f17]"
            >
              Boutique
            </Link>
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
          {/* === OVERVIEW (Images 1 & 2) === */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#00873e] text-white rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/85">
                      Utilisateurs inscrits
                    </span>
                    <Users className="w-5 h-5 text-white/85" />
                  </div>
                  <p className="font-mono text-2xl font-extrabold tabular-nums">
                    48 750
                  </p>
                  <p className="text-xs font-semibold text-[#ffe170] inline-flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> +18 %
                  </p>
                </div>
                <div className="bg-[#0f6fe6] text-white rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/85">
                      Professionnels actifs
                    </span>
                    <Store className="w-5 h-5 text-white/85" />
                  </div>
                  <p className="font-mono text-2xl font-extrabold tabular-nums">
                    4 280
                  </p>
                  <p className="text-xs font-semibold text-[#d9ecff] inline-flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> +15 %
                  </p>
                </div>
                <div className="bg-[#ffc700] text-[#0c1f17] rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0c1f17]/80">
                      Commandes réalisées
                    </span>
                    <ShoppingCart className="w-5 h-5 text-[#0c1f17]/80" />
                  </div>
                  <p className="font-mono text-2xl font-extrabold tabular-nums">
                    {totalOrdersDisplay.toLocaleString('fr-FR')}
                  </p>
                  <p className="text-xs font-bold text-[#064e28] inline-flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> +20 %
                  </p>
                </div>
                <div className="bg-[#064e28] text-white rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/85">
                      Chiffre d’affaires
                    </span>
                    <CreditCard className="w-5 h-5 text-[#ffc700]" />
                  </div>
                  <p className="font-mono text-xl font-extrabold tabular-nums">
                    {formatFCFA(totalRevenueDisplay)}
                  </p>
                  <p className="text-xs font-semibold text-[#ffe170] inline-flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> +22 %
                  </p>
                </div>
              </div>

              <div className="grid xl:grid-cols-12 gap-6">
                <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#0c1f17]">
                      Évolution d’activité
                    </h2>
                    <div className="inline-flex p-0.5 bg-[#e7eeea] rounded-md">
                      {(['7j', '30j', '90j', '1an'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRange(r)}
                          className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                            range === r
                              ? 'bg-white text-[#064e28] shadow-xs'
                              : 'text-[#64746c]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ADMIN_ACTIVITY_SERIES[range]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e9efeb" />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#64746c' }}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: '#64746c' }}
                          tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                        />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="utilisateurs"
                          name="Utilisateurs"
                          stroke="#00873e"
                          strokeWidth={2}
                          dot={{ r: 2.5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="commandes"
                          name="Commandes"
                          stroke="#0f6fe6"
                          strokeWidth={2}
                          dot={{ r: 2.5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="ca"
                          name="CA (k FCFA)"
                          stroke="#f5b800"
                          strokeWidth={2}
                          dot={{ r: 2.5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="xl:col-span-3 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <h2 className="text-sm font-bold text-[#0c1f17]">
                    Répartition par catégorie
                  </h2>
                  <div className="h-[175px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={CATEGORY_SPLIT}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={52}
                          outerRadius={74}
                          paddingAngle={3}
                        >
                          {CATEGORY_SPLIT.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => `${val} %`} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="font-mono text-xl font-extrabold text-[#0c1f17] tabular-nums">
                        65%
                      </span>
                      <span className="text-[11px] text-[#64746c]">
                        Services
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-around text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-[#0c1f17]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00873e]" />
                      Services 65 %
                    </span>
                    <span className="flex items-center gap-1.5 font-semibold text-[#0c1f17]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0f6fe6]" />
                      Produits 35 %
                    </span>
                  </div>
                </div>

                <div className="xl:col-span-4 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0c1f17]">
                      Top régions (ventes)
                    </h2>
                    <span className="text-xs text-[#64746c]">Sénégal</span>
                  </div>
                  <div className="grid grid-cols-[1fr_135px] gap-3 items-center">
                    <div className="relative h-[165px] rounded-xl bg-[#eef6f0] border border-[#dce8df] overflow-hidden">
                      <svg
                        viewBox="0 0 100 90"
                        className="w-full h-full"
                        aria-label="Carte des régions du Sénégal"
                      >
                        <path
                          d="M12,42 Q18,22 36,16 L60,12 Q78,16 86,28 L90,46 Q84,66 70,74 L48,79 Q28,76 18,64 Q10,55 12,42 Z"
                          fill="#ccead5"
                          stroke="#8fc9a2"
                          strokeWidth="1.5"
                        />
                      </svg>
                      {SENEGAL_REGION_STATS.map((reg) => {
                        const active = reg.id === selectedRegionId;
                        return (
                          <button
                            key={reg.id}
                            type="button"
                            onClick={() => setSelectedRegionId(reg.id)}
                            style={{ left: `${reg.x}%`, top: `${reg.y}%` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform cursor-pointer ${
                              active
                                ? 'scale-125 z-10'
                                : 'opacity-85 hover:scale-110'
                            }`}
                            aria-label={`Sélectionner ${reg.name}`}
                          >
                            <MapPin
                              className="w-6 h-6 drop-shadow"
                              style={{ color: reg.color, fill: reg.color }}
                              stroke="#ffffff"
                              strokeWidth={1.6}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-1.5">
                      {SENEGAL_REGION_STATS.map((reg) => (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => setSelectedRegionId(reg.id)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                            selectedRegionId === reg.id
                              ? 'bg-[#e7f4ec] text-[#064e28] font-bold'
                              : 'hover:bg-[#f3f7f4] text-[#42544b]'
                          }`}
                        >
                          <div className="flex justify-between gap-2">
                            <span className="truncate">{reg.name}</span>
                            <span className="font-mono tabular-nums">
                              {reg.share}%
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-[#64746c] tabular-nums">
                    {selectedRegion.name} :{' '}
                    <strong className="text-[#0c1f17]">
                      {selectedRegion.orders.toLocaleString('fr-FR')} commandes
                    </strong>
                  </p>
                </div>
              </div>

              <div className="grid xl:grid-cols-12 gap-6">
                <div className="xl:col-span-4 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0c1f17]">
                      Top 5 des professionnels
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection('pros')}
                      className="text-xs font-semibold text-[#00873e] hover:underline cursor-pointer"
                    >
                      Gérer tous
                    </button>
                  </div>
                  <div className="divide-y divide-[#eef2ef]">
                    {professionals.slice(0, 5).map((pro, idx) => (
                      <button
                        key={pro.id}
                        type="button"
                        onClick={() => {
                          setSelectedProId(pro.id);
                          setSection('pros');
                        }}
                        className="w-full py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[#f7faf8] text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-4 font-mono text-[#64746c]">
                            {idx + 1}
                          </span>
                          <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-[#f3f7f4]">
                            <MediaImage
                              imageKey={pro.avatarKey}
                              alt={pro.displayName}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0c1f17] truncate">
                              {pro.displayName}
                            </p>
                            <p className="text-[11px] text-[#64746c] truncate">
                              {pro.specialty}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <p className="font-semibold text-[#0c1f17] inline-flex items-center gap-0.5">
                            {pro.rating.toFixed(1)}
                            <Star className="w-3 h-3 fill-[#ffc700] text-[#ffc700]" />
                          </p>
                          <p className="text-[11px] text-[#64746c]">
                            {pro.salesCount} ventes
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0c1f17]">
                      Commandes récentes
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection('orders')}
                      className="text-xs font-semibold text-[#00873e] hover:underline cursor-pointer"
                    >
                      Voir toutes
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-left text-[#64746c] border-b border-[#e1e8e3]">
                          <th className="py-2 pr-2 font-medium">N°</th>
                          <th className="py-2 pr-2 font-medium">Client</th>
                          <th className="py-2 pr-2 font-medium text-right">
                            Montant
                          </th>
                          <th className="py-2 font-medium text-right">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef2ef]">
                        {orders.slice(0, 5).map((ord) => (
                          <tr key={ord.id}>
                            <td className="py-2.5 pr-2 font-mono text-[#064e28] whitespace-nowrap">
                              #{ord.orderNumber.slice(-7)}
                            </td>
                            <td className="py-2.5 pr-2 text-[#0c1f17]">
                              {ord.buyerName}
                            </td>
                            <td className="py-2.5 pr-2 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                              {formatFCFA(ord.total)}
                            </td>
                            <td className="py-2.5 text-right whitespace-nowrap text-[#0f6fe6] font-medium">
                              {ORDER_STATUS_LABELS[ord.status]}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="xl:col-span-3 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0c1f17]">
                      Support & Réclamations
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection('complaints')}
                      className="text-xs font-semibold text-[#00873e] hover:underline cursor-pointer"
                    >
                      Voir plus
                    </button>
                  </div>
                  <div className="h-[155px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={supportChartData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={48}
                          outerRadius={66}
                        >
                          {supportChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => `${val} %`} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="font-mono text-xl font-extrabold text-[#0c1f17] tabular-nums">
                        {resolutionPct}%
                      </span>
                      <span className="text-[11px] text-[#64746c]">
                        Résolues
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#eef2ef]">
                    <div>
                      <p className="font-mono font-bold text-[#0c1f17] tabular-nums">
                        128
                      </p>
                      <p className="text-[#64746c]">Messages</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-[#b42318] tabular-nums">
                        {openCount}
                      </p>
                      <p className="text-[#64746c]">Ouvertes</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid xl:grid-cols-12 gap-6">
                <div className="xl:col-span-7 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#0c1f17]">
                      Rapports et Analyses
                    </h2>
                    <div className="inline-flex p-0.5 bg-[#e7eeea] rounded-md">
                      {(
                        [
                          { id: 'ventes', label: 'Ventes' },
                          { id: 'utilisateurs', label: 'Utilisateurs' },
                          { id: 'professionnels', label: 'Pros' },
                          { id: 'produits', label: 'Produits' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setReportTab(t.id)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                            reportTab === t.id
                              ? 'bg-[#00873e] text-white'
                              : 'text-[#42544b]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="h-[190px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ADMIN_REPORTS_DATA[reportTab]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e9efeb" />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#64746c' }}
                        />
                        <YAxis tick={{ fontSize: 10, fill: '#64746c' }} />
                        <Tooltip />
                        <Bar
                          dataKey="value"
                          fill="#00873e"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <h2 className="text-sm font-bold text-[#0c1f17]">
                    Activités récentes
                  </h2>
                  <div className="space-y-3 text-xs">
                    {orders.slice(0, 2).map((o) => (
                      <div
                        key={o.id}
                        className="flex justify-between gap-2 pb-2.5 border-b border-[#eef2ef]"
                      >
                        <span>
                          Nouvelle commande{' '}
                          <strong className="font-mono">#{o.orderNumber}</strong>
                        </span>
                        <span className="text-[#64746c] shrink-0">
                          {o.dateLabel}
                        </span>
                      </div>
                    ))}
                    {quotes.slice(0, 2).map((q) => (
                      <div
                        key={q.id}
                        className="flex justify-between gap-2 pb-2.5 border-b border-[#eef2ef]"
                      >
                        <span>
                          Devis de <strong>{q.clientName}</strong> (
                          {q.serviceCategory})
                        </span>
                        <span className="text-[#64746c] shrink-0">
                          {q.dateLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === GESTION DES PROFESSIONNELS ET SUPPORT (Image 5!) === */}
          {section === 'pros' && (
            <div className="space-y-6">
              {/* Top 4 KPI Tiles matching Image 5 */}
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#00873e] text-white rounded-xl p-5 space-y-1">
                  <p className="text-xs text-white/85">Professionnels inscrits</p>
                  <p className="font-mono text-2xl font-extrabold tabular-nums">
                    {240 + professionals.length}
                  </p>
                  <p className="text-xs text-[#ffe170] font-semibold">+12 %</p>
                </div>
                <div className="bg-[#0f6fe6] text-white rounded-xl p-5 space-y-1">
                  <p className="text-xs text-white/85">Clients actifs</p>
                  <p className="font-mono text-2xl font-extrabold tabular-nums">
                    1 850
                  </p>
                  <p className="text-xs text-[#d9ecff] font-semibold">+18 %</p>
                </div>
                <div className="bg-[#ffc700] text-[#0c1f17] rounded-xl p-5 space-y-1">
                  <p className="text-xs text-[#0c1f17]/80 font-medium">
                    Commandes traitées
                  </p>
                  <p className="font-mono text-2xl font-extrabold tabular-nums">
                    {1315 + orders.length}
                  </p>
                  <p className="text-xs text-[#064e28] font-bold">+20 %</p>
                </div>
                <div className="bg-[#064e28] text-white rounded-xl p-5 space-y-1">
                  <p className="text-xs text-white/85">Chiffre d’affaires</p>
                  <p className="font-mono text-xl font-extrabold tabular-nums">
                    {formatFCFA(24750000 + extraOrdersRevenue)}
                  </p>
                  <p className="text-xs text-[#ffe170] font-semibold">+15 %</p>
                </div>
              </div>

              {/* Split Master-Detail View */}
              <div className="grid xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-7 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-bold text-[#0c1f17]">
                    Liste des professionnels
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-[#64746c] border-b border-[#e1e8e3]">
                          <th className="py-2.5 pr-2 font-medium">#</th>
                          <th className="py-2.5 pr-3 font-medium">Nom</th>
                          <th className="py-2.5 pr-3 font-medium">Catégorie</th>
                          <th className="py-2.5 pr-3 font-medium">Statut</th>
                          <th className="py-2.5 font-medium text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef2ef]">
                        {professionals.map((pro, idx) => {
                          const isSelected = selectedPro?.id === pro.id;
                          const isSuspended = pro.accountStatus === 'suspended';
                          return (
                            <tr
                              key={pro.id}
                              onClick={() => setSelectedProId(pro.id)}
                              className={`cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#e7f4ec]/70'
                                  : 'hover:bg-[#f7faf8]'
                              }`}
                            >
                              <td className="py-3 pr-2 font-mono text-xs text-[#64746c]">
                                {idx + 1}
                              </td>
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-[#f3f7f4]">
                                    <MediaImage
                                      imageKey={pro.avatarKey}
                                      alt={pro.displayName}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#0c1f17] text-xs truncate">
                                      {pro.displayName}
                                    </p>
                                    <p className="text-[11px] text-[#64746c]">
                                      {pro.city}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 pr-3 text-xs text-[#42544b] whitespace-nowrap">
                                {pro.specialty}
                              </td>
                              <td className="py-3 pr-3 text-xs font-semibold whitespace-nowrap">
                                <span
                                  className={
                                    isSuspended
                                      ? 'text-[#b42318]'
                                      : 'text-[#00873e]'
                                  }
                                >
                                  {isSuspended ? 'Suspendu' : 'Actif'}
                                </span>
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedProId(pro.id);
                                    }}
                                    className="p-1.5 rounded-md hover:bg-[#e7f4ec] text-[#0f6fe6] cursor-pointer"
                                    aria-label="Voir le détail"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditModal(pro);
                                    }}
                                    className="p-1.5 rounded-md hover:bg-[#e7f4ec] text-[#064e28] cursor-pointer"
                                    aria-label="Modifier le profil"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right Detail Panel */}
                {selectedPro && (
                  <div className="xl:col-span-5 bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-5">
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#eef2ef]">
                      <div className="flex items-center gap-3.5">
                        <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 bg-[#f3f7f4]">
                          <MediaImage
                            imageKey={selectedPro.avatarKey}
                            alt={selectedPro.displayName}
                          />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-[#0c1f17] flex items-center gap-1.5">
                            {selectedPro.displayName}
                            {selectedPro.verified && (
                              <BadgeCheck className="w-4 h-4 text-[#00873e]" />
                            )}
                          </h3>
                          <p className="text-xs text-[#64746c]">
                            {selectedPro.specialty} · {selectedPro.city},{' '}
                            {selectedPro.region}
                          </p>
                          <p className="text-xs font-medium text-[#0c1f17] flex items-center gap-1 mt-1 tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-[#ffc700] text-[#ffc700]" />
                            {selectedPro.rating.toFixed(1)}/5 (
                            {selectedPro.reviewsCount} avis)
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-[#f3f7f4] border border-[#e1e8e3] space-y-1">
                        <p className="text-[11px] text-[#64746c]">
                          Statut du compte
                        </p>
                        <p
                          className={`text-sm font-bold flex items-center gap-1.5 ${
                            selectedPro.accountStatus === 'suspended'
                              ? 'text-[#b42318]'
                              : 'text-[#00873e]'
                          }`}
                        >
                          {selectedPro.accountStatus === 'suspended' ? (
                            <PauseCircle className="w-4 h-4" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          {selectedPro.accountStatus === 'suspended'
                            ? 'Suspendu'
                            : 'Actif'}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#f3f7f4] border border-[#e1e8e3] space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-[#64746c]">
                          <span>Performance</span>
                          <span className="font-mono font-bold text-[#064e28] tabular-nums">
                            {selectedPro.performancePct ?? 95}%
                          </span>
                        </div>
                        <div className="h-2 bg-[#d7e5dc] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#00873e] rounded-full"
                            style={{
                              width: `${selectedPro.performancePct ?? 95}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-[#42544b] leading-relaxed bg-[#f8faf9] p-3.5 rounded-xl border border-[#eef2ef]">
                      {selectedPro.bio}
                    </p>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(selectedPro)}
                        className="w-full py-2.5 rounded-lg bg-[#0f6fe6] hover:bg-[#0c5ec2] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                        Modifier le profil
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void toggleProfessionalStatus(selectedPro.id)
                        }
                        className="w-full py-2.5 rounded-lg bg-[#ffc700] hover:bg-[#e5b300] text-[#0c1f17] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {selectedPro.accountStatus === 'suspended' ? (
                          <>
                            <PlayCircle className="w-4 h-4" />
                            Réactiver le compte
                          </>
                        ) : (
                          <>
                            <PauseCircle className="w-4 h-4" />
                            Suspendre le compte
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void flagProfessional(
                            selectedPro.id,
                            `Signalement manuel ouvert depuis le panneau d'administration pour ${selectedPro.displayName}.`
                          )
                        }
                        className="w-full py-2.5 rounded-lg bg-[#b42318] hover:bg-[#912018] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Flag className="w-4 h-4" />
                        Signaler un abus
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom 3-column summary from Image 5 */}
              <div className="grid xl:grid-cols-3 gap-6">
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0c1f17]">
                      Commandes récentes
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('orders')}
                      className="text-xs font-semibold text-[#00873e] hover:underline cursor-pointer"
                    >
                      Voir toutes
                    </button>
                  </div>
                  <div className="divide-y divide-[#eef2ef] text-xs">
                    {orders.slice(0, 4).map((ord) => (
                      <div
                        key={ord.id}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-[#0c1f17]">
                          <strong className="font-mono">
                            #{ord.orderNumber.slice(-7)}
                          </strong>{' '}
                          · {ord.buyerName}
                        </span>
                        <span className="font-mono font-semibold tabular-nums shrink-0">
                          {formatFCFA(ord.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0c1f17]">
                      Réclamations et Support
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('complaints')}
                      className="text-xs font-semibold text-[#00873e] hover:underline cursor-pointer"
                    >
                      Voir toutes
                    </button>
                  </div>
                  <div className="divide-y divide-[#eef2ef] text-xs">
                    {complaints.slice(0, 4).map((cmp) => (
                      <div
                        key={cmp.id}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-[#0c1f17]">
                          {cmp.subject}
                        </span>
                        <span
                          className={`font-semibold shrink-0 ${
                            cmp.status === 'open'
                              ? 'text-[#b42318]'
                              : 'text-[#00873e]'
                          }`}
                        >
                          {cmp.status === 'open' ? 'Ouverte' : 'Résolue'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-[#0c1f17] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#00873e]" />
                    Notifications récentes
                  </h3>
                  <div className="divide-y divide-[#eef2ef] text-xs">
                    {notifications.slice(0, 4).map((n) => (
                      <div key={n.id} className="py-2 space-y-0.5">
                        <p className="font-semibold text-[#0c1f17]">
                          {n.title}
                        </p>
                        <p className="text-[#64746c] truncate">{n.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === CLIENTS === */}
          {section === 'clients' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0c1f17]">
                Clients actifs ({clientsList.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-[#64746c] border-b border-[#e1e8e3]">
                      <th className="py-2.5 pr-4 font-medium">Client</th>
                      <th className="py-2.5 pr-4 font-medium">Ville</th>
                      <th className="py-2.5 pr-4 font-medium text-right">
                        Commandes
                      </th>
                      <th className="py-2.5 font-medium text-right">
                        Total dépensé
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2ef]">
                    {clientsList.map((cl) => (
                      <tr key={cl.name}>
                        <td className="py-3 pr-4 font-semibold text-[#0c1f17]">
                          {cl.name}
                        </td>
                        <td className="py-3 pr-4 text-[#42544b]">{cl.city}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">
                          {cl.ordersCount}
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-[#064e28] tabular-nums">
                          {formatFCFA(cl.spent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* === OFFERINGS MODERATION === */}
          {section === 'offerings' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0c1f17]">
                Modération Produits & Services ({offerings.length})
              </h2>
              <div className="divide-y divide-[#eef2ef]">
                {offerings.map((o) => (
                  <div
                    key={o.id}
                    className="py-3.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-12 rounded-lg overflow-hidden shrink-0 bg-[#f3f7f4]">
                        <MediaImage imageKey={o.imageKey} alt={o.title} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0c1f17] truncate">
                          {o.title}
                        </p>
                        <p className="text-xs text-[#64746c]">
                          {o.type === 'product' ? 'Produit' : 'Service'} ·{' '}
                          {o.ownerName} · {formatFCFA(o.price)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleOfferingActive(o.id)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#d6e0d9] text-xs font-semibold hover:bg-[#f3f7f4] cursor-pointer shrink-0"
                    >
                      {o.active ? 'Masquer' : 'Publier'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === ORDERS === */}
          {section === 'orders' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0c1f17]">
                Supervision des commandes ({orders.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-[#64746c] border-b border-[#e1e8e3]">
                      <th className="py-2.5 pr-4 font-medium">N°</th>
                      <th className="py-2.5 pr-4 font-medium">Client</th>
                      <th className="py-2.5 pr-4 font-medium">Vendeur</th>
                      <th className="py-2.5 pr-4 font-medium text-right">
                        Commission
                      </th>
                      <th className="py-2.5 pr-4 font-medium text-right">
                        Total
                      </th>
                      <th className="py-2.5 font-medium text-right">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2ef]">
                    {orders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-3 pr-4 font-mono text-xs text-[#064e28] whitespace-nowrap">
                          #{ord.orderNumber}
                        </td>
                        <td className="py-3 pr-4">{ord.buyerName}</td>
                        <td className="py-3 pr-4 text-[#42544b]">
                          {ord.sellerName}
                        </td>
                        <td className="py-3 pr-4 font-mono text-right text-[#b88600] tabular-nums whitespace-nowrap">
                          {formatFCFA(ord.commission)}
                        </td>
                        <td className="py-3 pr-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                          {formatFCFA(ord.total)}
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
                            className="px-2.5 py-1.5 rounded-lg border border-[#d6e0d9] text-xs bg-white"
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

          {/* === PAYMENTS & COMMISSIONS === */}
          {section === 'payments' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs text-[#64746c]">Volume traité</p>
                  <p className="font-mono text-2xl font-bold text-[#0c1f17] tabular-nums mt-1">
                    {formatFCFA(extraOrdersRevenue)}
                  </p>
                </div>
                <div className="bg-[#064e28] text-white rounded-xl p-5">
                  <p className="text-xs text-white/80">
                    Commissions NODOM (5 %)
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#ffc700] tabular-nums mt-1">
                    {formatFCFA(totalCommission)}
                  </p>
                </div>
                <div className="bg-white border border-[#e1e8e3] rounded-xl p-5">
                  <p className="text-xs text-[#64746c]">Moyens actifs</p>
                  <p className="text-sm font-bold text-[#0c1f17] mt-2">
                    Wave · Orange Money · Carte · PayPal
                  </p>
                </div>
              </div>
              <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0c1f17]">
                  Détail des transactions
                </h2>
                <div className="divide-y divide-[#eef2ef] text-sm">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-mono text-xs text-[#064e28]">
                          #{ord.orderNumber} ·{' '}
                          {PAYMENT_METHOD_LABELS[ord.paymentMethod]}
                        </p>
                        <p className="text-xs text-[#42544b]">
                          {ord.buyerName} → {ord.sellerName}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-sm font-bold text-[#0c1f17]">
                          {formatFCFA(ord.total)}
                        </p>
                        <p className="text-[11px] text-[#00873e]">
                          Comm. : {formatFCFA(ord.commission)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === REVIEWS === */}
          {section === 'reviews' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0c1f17]">
                Avis & Évaluations ({reviews.length})
              </h2>
              <div className="divide-y divide-[#eef2ef]">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 space-y-1">
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="font-bold text-[#0c1f17]">
                        {rev.authorName} → {rev.targetName}
                      </span>
                      <span className="text-xs text-[#64746c]">
                        {rev.dateLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#0c1f17] font-medium tabular-nums">
                      Note : {rev.rating}/5
                    </p>
                    <p className="text-sm text-[#42544b]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === COMPLAINTS === */}
          {section === 'complaints' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0c1f17]">
                Réclamations & Support
              </h2>
              <div className="divide-y divide-[#eef2ef]">
                {complaints.map((cmp) => (
                  <div
                    key={cmp.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-mono text-[#64746c]">
                        #{cmp.ticketNumber} · {cmp.dateLabel} · {cmp.authorName}
                      </p>
                      <p className="text-sm font-bold text-[#0c1f17] flex items-center gap-1.5">
                        {cmp.status === 'open' ? (
                          <AlertTriangle className="w-4 h-4 text-[#b42318]" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#00873e]" />
                        )}
                        {cmp.subject}
                      </p>
                      <p className="text-xs text-[#42544b] max-w-2xl">
                        {cmp.message}
                      </p>
                    </div>
                    {cmp.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => void resolveComplaint(cmp.id)}
                        className="px-4 py-2 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        Marquer résolue
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#00873e] shrink-0">
                        Résolue
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === REPORTS === */}
          {section === 'reports' && (
            <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-5">
              <h2 className="text-lg font-bold text-[#0c1f17]">
                Rapports & Croissance mensuelle
              </h2>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ADMIN_REPORTS_DATA[reportTab]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e9efeb" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#64746c' }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64746c' }} />
                    <Tooltip />
                    <Bar
                      dataKey="value"
                      fill="#00873e"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    'ventes',
                    'utilisateurs',
                    'professionnels',
                    'produits',
                  ] as const
                ).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setReportTab(k)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      reportTab === k
                        ? 'bg-[#064e28] text-white'
                        : 'bg-[#f3f7f4] text-[#42544b]'
                    }`}
                  >
                    {k.charAt(0).toUpperCase() + k.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* === SETTINGS === */}
          {section === 'settings' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-2">
                <ShieldCheck className="w-6 h-6 text-[#00873e]" />
                <h3 className="text-base font-bold text-[#0c1f17]">
                  Sécurité & Règles Firestore
                </h3>
                <p className="text-sm text-[#42544b] leading-relaxed">
                  Les données personnelles sont isolées dans
                  /users/&#123;uid&#125;/private. Les accès administrateur sont
                  protégés par vérification d’identité.
                </p>
              </div>
              <div className="bg-white border border-[#e1e8e3] rounded-xl p-6 space-y-2">
                <CreditCard className="w-6 h-6 text-[#0f6fe6]" />
                <h3 className="text-base font-bold text-[#0c1f17]">
                  Commission plateforme
                </h3>
                <p className="text-sm text-[#42544b] leading-relaxed">
                  Taux unique fixé à <strong className="font-mono">5 %</strong>{' '}
                  sur chaque commande réglée par Wave, Orange Money, PayPal ou
                  carte bancaire.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Edit Professional Modal */}
      {editingPro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setEditingPro(null)}
            className="absolute inset-0 bg-[#0c1f17]/45 backdrop-blur-[2px]"
          />
          <form
            onSubmit={handleSavePro}
            className="relative bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#e1e8e3]"
          >
            <div className="bg-[#064e28] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold">
                Modifier le profil professionnel
              </h3>
              <button
                type="button"
                onClick={() => setEditingPro(null)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nom complet"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
              />
              <input
                type="text"
                required
                value={editSpecialty}
                onChange={(e) => setEditSpecialty(e.target.value)}
                placeholder="Spécialité"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
              />
              <input
                type="text"
                required
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                placeholder="Ville"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
              />
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Description"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm"
              />
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPro(null)}
                  className="px-4 py-2.5 rounded-lg border border-[#d6e0d9] text-sm font-semibold text-[#42544b] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
