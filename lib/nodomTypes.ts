export const NODOM_COMMISSION_RATE = 0.05;
export const ADMIN_EMAIL = 'doulinf.daff91@gmail.com';

export type WorkspaceRole = 'client' | 'pro' | 'admin';

export type OfferingType = 'product' | 'service';
export type ProType = 'artisan' | 'vendeur';
export type PaymentMethod =
  | 'wave'
  | 'orange_money'
  | 'paypal'
  | 'card'
  | 'mobile_money';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'shipping'
  | 'delivered'
  | 'cancelled';
export type QuoteStatus =
  | 'new'
  | 'in_progress'
  | 'answered'
  | 'accepted'
  | 'closed';
export type ComplaintCategory = 'order' | 'service' | 'payment' | 'other';
export type ComplaintStatus = 'open' | 'resolved';
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';

export interface Offering {
  id: string;
  ownerId: string;
  ownerName: string;
  type: OfferingType;
  category: string;
  title: string;
  description: string;
  price: number;
  region: string;
  city: string;
  stock: number;
  active: boolean;
  rating: number;
  reviewsCount: number;
  imageKey: string;
  createdAt?: string;
  isDemo?: boolean;
}

export interface Professional {
  id: string;
  ownerId: string;
  displayName: string;
  specialty: string;
  proType: ProType;
  city: string;
  region: string;
  distanceKm: number;
  bio: string;
  rating: number;
  reviewsCount: number;
  clientsCount: number;
  salesCount: number;
  experienceYears: number;
  available: boolean;
  verified: boolean;
  servicesList: string[];
  avatarKey: string;
  accountStatus?: 'active' | 'suspended';
  performancePct?: number;
  memberSince?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  itemTitle: string;
  itemType: OfferingType;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  commission: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  city: string;
  dateLabel: string;
  imageKey?: string;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  clientId: string;
  clientName: string;
  proOwnerId: string;
  proName: string;
  serviceCategory: string;
  description: string;
  estimatedPrice?: number;
  status: QuoteStatus;
  dateLabel: string;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  body: string;
  read: boolean;
  timeLabel: string;
}

export interface Complaint {
  id: string;
  ticketNumber: string;
  authorId: string;
  authorName: string;
  subject: string;
  message: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  dateLabel: string;
}

export interface Appointment {
  id: string;
  proOwnerId: string;
  clientName: string;
  title: string;
  dateIso: string;
  timeSlot: string;
  status: AppointmentStatus;
}

export interface ReviewItem {
  id: string;
  targetName: string;
  authorName: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

export interface CartItem {
  offering: Offering;
  quantity: number;
}

export interface UserNotification {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
}

export interface PrivateProfile {
  phone: string;
  address: string;
  region: string;
  city: string;
}

export function formatFCFA(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}

export function computeCommission(subtotal: number): {
  subtotal: number;
  commission: number;
  total: number;
} {
  const commission = Math.round(subtotal * NODOM_COMMISSION_RATE);
  return {
    subtotal,
    commission,
    total: subtotal + commission,
  };
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  in_progress: 'En cours',
  shipping: 'En livraison',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  new: 'Nouvelle',
  in_progress: 'En étude',
  answered: 'Répondue',
  accepted: 'Acceptée',
  closed: 'Clôturée',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  wave: 'Wave',
  orange_money: 'Orange Money',
  paypal: 'PayPal',
  card: 'Carte bancaire',
  mobile_money: 'Mobile Money (Sénégal)',
};

export const IMAGE_PATHS: Record<string, string> = {
  hero_dakar: '/images/nodom_hero_dakar_1798755213444.jpg',
  plumber: '/images/nodom_artisan_plumber_1798755213972.jpg',
  electrician: '/images/nodom_artisan_electrician_1798755214536.jpg',
  phone: '/images/nodom_product_phone_1798755214581.jpg',
  faucet: '/images/nodom_product_faucet_1798755214155.jpg',
  heater: '/images/nodom_product_heater_1798755214726.jpg',
};
