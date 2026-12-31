'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useNodom } from '@/components/NodomProvider';
import { MediaImage } from '@/components/MediaImage';
import {
  Order,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  formatFCFA,
} from '@/lib/nodomTypes';

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  hint: string;
}> = [
  { id: 'wave', label: 'Wave', hint: 'Paiement instantané sans frais cachés' },
  {
    id: 'orange_money',
    label: 'Orange Money',
    hint: 'Confirmation sécurisée par code OTP',
  },
  { id: 'paypal', label: 'PayPal', hint: 'Paiement international protégé' },
  { id: 'card', label: 'Carte bancaire', hint: 'Visa & Mastercard' },
  {
    id: 'mobile_money',
    label: 'Mobile Money (Sénégal)',
    hint: 'Free Money, E-Money & partenaires',
  },
];

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    cartCommission,
    cartTotal,
    updateCartQty,
    removeFromCart,
    placeOrder,
    privateProfile,
  } = useNodom();

  const [step, setStep] = useState<'cart' | 'payment' | 'receipt'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wave');
  const [deliveryCity, setDeliveryCity] = useState(
    privateProfile.city || 'Dakar'
  );
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<Order | null>(null);

  const handleClose = () => {
    setCartOpen(false);
    window.setTimeout(() => {
      if (step === 'receipt') {
        setStep('cart');
        setReceipt(null);
      }
    }, 200);
  };

  const handleConfirmPayment = async () => {
    setSubmitting(true);
    try {
      const order = await placeOrder(paymentMethod, deliveryCity);
      if (order) {
        setReceipt(order);
        setStep('receipt');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#0c1f17]/40 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-[#e1e8e3]"
            aria-label="Panier et paiement NODOM"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-[#064e28] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#ffc700]" />
                <h2 className="text-base font-bold">
                  {step === 'cart' && 'Mon panier'}
                  {step === 'payment' && 'Paiement sécurisé'}
                  {step === 'receipt' && 'Commande confirmée'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Fermer le panier"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {step === 'receipt' && receipt ? (
                <div className="space-y-5 py-4 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#e7f4ec] text-[#00873e] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-[#0c1f17]">
                      Merci pour votre commande
                    </h3>
                    <p className="text-sm text-[#42544b]">
                      Référence{' '}
                      <span className="font-mono font-semibold text-[#064e28]">
                        #{receipt.orderNumber}
                      </span>
                    </p>
                  </div>
                  <div className="bg-[#f3f7f4] rounded-xl p-4 text-left space-y-2.5 text-sm border border-[#e1e8e3]">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#42544b]">Article</span>
                      <span className="font-semibold text-[#0c1f17] text-right">
                        {receipt.itemTitle}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#42544b]">Moyen de paiement</span>
                      <span className="font-medium text-[#0c1f17]">
                        {PAYMENT_METHOD_LABELS[receipt.paymentMethod]}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#42544b]">Livraison</span>
                      <span className="font-medium text-[#0c1f17]">
                        {receipt.city}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-[#d8e3db] flex justify-between gap-4">
                      <span className="font-semibold text-[#0c1f17]">
                        Total réglé
                      </span>
                      <span className="font-mono font-bold text-[#00873e] tabular-nums">
                        {formatFCFA(receipt.total)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-3 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Suivre ma commande
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#f3f7f4] text-[#64746c] flex items-center justify-center">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <p className="text-base font-semibold text-[#0c1f17]">
                    Votre panier est vide
                  </p>
                  <p className="text-sm text-[#64746c] max-w-xs">
                    Parcourez le catalogue de produits et services sénégalais
                    pour ajouter vos articles.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-2 px-5 py-2.5 rounded-lg bg-[#00873e] hover:bg-[#006e32] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Explorer le catalogue
                  </button>
                </div>
              ) : step === 'cart' ? (
                <div className="space-y-4">
                  {cart.map(({ offering, quantity }) => (
                    <div
                      key={offering.id}
                      className="flex gap-3.5 pb-4 border-b border-[#e1e8e3] last:border-b-0"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 bg-[#f3f7f4]">
                        <MediaImage
                          imageKey={offering.imageKey}
                          alt={offering.title}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#0c1f17] truncate">
                          {offering.title}
                        </p>
                        <p className="text-xs text-[#64746c]">
                          {offering.ownerName} · {offering.city}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-sm font-semibold text-[#064e28] tabular-nums">
                            {formatFCFA(offering.price * quantity)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(offering.id, -1)}
                              className="w-7 h-7 rounded-md border border-[#d6e0d9] flex items-center justify-center hover:bg-[#f3f7f4] cursor-pointer"
                              aria-label="Diminuer la quantité"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-sm font-mono font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(offering.id, 1)}
                              className="w-7 h-7 rounded-md border border-[#d6e0d9] flex items-center justify-center hover:bg-[#f3f7f4] cursor-pointer"
                              aria-label="Augmenter la quantité"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(offering.id)}
                              className="ml-1 w-7 h-7 rounded-md text-[#b42318] hover:bg-red-50 flex items-center justify-center cursor-pointer"
                              aria-label="Supprimer l'article"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <label
                      htmlFor="delivery-city"
                      className="text-xs font-semibold text-[#42544b]"
                    >
                      Ville de livraison / intervention
                    </label>
                    <input
                      id="delivery-city"
                      type="text"
                      value={deliveryCity}
                      onChange={(e) => setDeliveryCity(e.target.value)}
                      placeholder="Ex: Dakar, Thiès, Matam, Kanel"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#d6e0d9] text-sm focus:outline-none focus:ring-2 focus:ring-[#00873e]/30 focus:border-[#00873e]"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-[#42544b]">
                      Choisissez votre mode de paiement
                    </p>
                    {PAYMENT_OPTIONS.map((opt) => {
                      const active = paymentMethod === opt.id;
                      const Icon =
                        opt.id === 'card'
                          ? CreditCard
                          : opt.id === 'paypal'
                          ? Wallet
                          : Smartphone;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`w-full text-left px-4 py-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#00873e] bg-[#e7f4ec]/60'
                              : 'border-[#e1e8e3] hover:border-[#b7c9bd]'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#00873e] text-white'
                                : 'bg-[#f3f7f4] text-[#42544b]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#0c1f17]">
                              {opt.label}
                            </p>
                            <p className="text-xs text-[#64746c] truncate">
                              {opt.hint}
                            </p>
                          </div>
                          <span
                            className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                              active
                                ? 'border-[#00873e] bg-[#00873e]'
                                : 'border-[#c8d4cc]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Totals */}
            {step !== 'receipt' && cart.length > 0 && (
              <div className="p-6 border-t border-[#e1e8e3] bg-[#f8faf9] space-y-3 shrink-0">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#42544b]">
                    <span>Sous-total</span>
                    <span className="font-mono tabular-nums">
                      {formatFCFA(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#42544b]">
                    <span>Frais de service NODOM (5 %)</span>
                    <span className="font-mono tabular-nums">
                      {formatFCFA(cartCommission)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#dce5de] text-base font-bold text-[#0c1f17]">
                    <span>Total</span>
                    <span className="font-mono text-[#00873e] tabular-nums">
                      {formatFCFA(cartTotal)}
                    </span>
                  </div>
                </div>

                {step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setStep('payment')}
                    className="w-full py-3 rounded-lg bg-[#ffc700] hover:bg-[#e5b300] text-[#0c1f17] text-sm font-bold transition-colors cursor-pointer"
                  >
                    Passer la commande
                  </button>
                ) : (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep('cart')}
                      className="px-4 py-3 rounded-lg border border-[#d6e0d9] text-sm font-semibold text-[#42544b] hover:bg-white cursor-pointer"
                    >
                      Retour
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmPayment}
                      className="flex-1 py-3 rounded-lg bg-[#00873e] hover:bg-[#006e32] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
                    >
                      {submitting
                        ? 'Validation…'
                        : `Payer ${formatFCFA(cartTotal)}`}
                    </button>
                  </div>
                )}

                <p className="flex items-center justify-center gap-1.5 text-xs text-[#64746c]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00873e]" />
                  Paiement sécurisé et données protégées
                </p>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
