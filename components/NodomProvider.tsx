'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { useFirebase } from '@/components/FirebaseProvider';
import {
  Appointment,
  CartItem,
  Complaint,
  ComplaintCategory,
  MessageItem,
  Offering,
  OfferingType,
  Order,
  OrderStatus,
  PaymentMethod,
  PrivateProfile,
  Professional,
  Quote,
  QuoteStatus,
  ReviewItem,
  UserNotification,
  WorkspaceRole,
  computeCommission,
} from '@/lib/nodomTypes';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_COMPLAINTS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFERINGS,
  INITIAL_ORDERS,
  INITIAL_PROFESSIONALS,
  INITIAL_QUOTES,
  INITIAL_REVIEWS,
} from '@/lib/nodomSeed';

const STORAGE_KEY = 'nodom_workspace_state_v1';

interface NodomToast {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface NodomContextValue {
  activeRole: WorkspaceRole;
  setActiveRole: (role: WorkspaceRole) => void;
  offerings: Offering[];
  professionals: Professional[];
  orders: Order[];
  quotes: Quote[];
  messages: MessageItem[];
  complaints: Complaint[];
  appointments: Appointment[];
  reviews: ReviewItem[];
  notifications: UserNotification[];
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  cartCount: number;
  cartSubtotal: number;
  cartCommission: number;
  cartTotal: number;
  privateProfile: PrivateProfile;
  toast: NodomToast | null;
  dismissToast: () => void;
  notify: (text: string, tone?: NodomToast['tone']) => void;
  addToCart: (offering: Offering) => void;
  updateCartQty: (offeringId: string, delta: number) => void;
  removeFromCart: (offeringId: string) => void;
  clearCart: () => void;
  placeOrder: (paymentMethod: PaymentMethod, city: string) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  createQuote: (payload: {
    pro: Professional;
    serviceCategory: string;
    description: string;
  }) => Promise<Quote>;
  updateQuote: (
    quoteId: string,
    patch: { status: QuoteStatus; estimatedPrice?: number }
  ) => Promise<void>;
  addOffering: (payload: {
    title: string;
    type: OfferingType;
    category: string;
    description: string;
    price: number;
    region: string;
    city: string;
    stock: number;
    imageKey: string;
  }) => Promise<void>;
  toggleOfferingActive: (offeringId: string) => Promise<void>;
  toggleProfessionalStatus: (proId: string) => Promise<void>;
  updateProfessional: (
    proId: string,
    patch: { displayName: string; specialty: string; city: string; bio: string }
  ) => Promise<void>;
  flagProfessional: (proId: string, reason: string) => Promise<void>;
  sendMessage: (payload: {
    conversationId: string;
    recipientId: string;
    recipientName: string;
    body: string;
  }) => Promise<void>;
  createComplaint: (payload: {
    subject: string;
    message: string;
    category: ComplaintCategory;
  }) => Promise<void>;
  resolveComplaint: (complaintId: string) => Promise<void>;
  addAppointment: (payload: {
    clientName: string;
    title: string;
    dateIso: string;
    timeSlot: string;
  }) => Promise<void>;
  markAllNotificationsRead: () => void;
  savePrivateProfile: (profile: PrivateProfile) => Promise<void>;
}

const NodomContext = createContext<NodomContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function nowTimeLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

function todayDateLabel(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(
    d.getMonth() + 1
  ).padStart(2, '0')}/${d.getFullYear()}`;
}

export function NodomProvider({ children }: { children: React.ReactNode }) {
  const { user, authReady, isAdmin } = useFirebase();

  const [activeRole, setActiveRole] = useState<WorkspaceRole>('client');
  const [offerings, setOfferings] = useState<Offering[]>(INITIAL_OFFERINGS);
  const [professionals, setProfessionals] = useState<Professional[]>(
    INITIAL_PROFESSIONALS
  );
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [quotes, setQuotes] = useState<Quote[]>(INITIAL_QUOTES);
  const [messages, setMessages] = useState<MessageItem[]>(INITIAL_MESSAGES);
  const [complaints, setComplaints] = useState<Complaint[]>(INITIAL_COMPLAINTS);
  const [appointments, setAppointments] = useState<Appointment[]>(
    INITIAL_APPOINTMENTS
  );
  const [reviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [notifications, setNotifications] = useState<UserNotification[]>(
    INITIAL_NOTIFICATIONS
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [privateProfile, setPrivateProfile] = useState<PrivateProfile>({
    phone: '+221 77 123 45 67',
    address: 'Dakar Plateau, Rue Félix Faure',
    region: 'Dakar',
    city: 'Dakar',
  });
  const [toast, setToast] = useState<NodomToast | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const notify = useCallback(
    (text: string, tone: NodomToast['tone'] = 'success') => {
      const id = makeId('toast');
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  // Hydrate client state from localStorage safely after mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.offerings) && parsed.offerings.length) {
            setOfferings(parsed.offerings);
          }
          if (Array.isArray(parsed.professionals) && parsed.professionals.length) {
            setProfessionals(parsed.professionals);
          }
          if (Array.isArray(parsed.orders) && parsed.orders.length) {
            setOrders(parsed.orders);
          }
          if (Array.isArray(parsed.quotes) && parsed.quotes.length) {
            setQuotes(parsed.quotes);
          }
          if (Array.isArray(parsed.messages) && parsed.messages.length) {
            setMessages(parsed.messages);
          }
          if (Array.isArray(parsed.complaints) && parsed.complaints.length) {
            setComplaints(parsed.complaints);
          }
          if (Array.isArray(parsed.appointments) && parsed.appointments.length) {
            setAppointments(parsed.appointments);
          }
          if (Array.isArray(parsed.cart)) {
            setCart(parsed.cart);
          }
          if (parsed.privateProfile) {
            setPrivateProfile(parsed.privateProfile);
          }
        }
      } catch {
        // Ignore corrupt cache
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Persist local state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          offerings,
          professionals,
          orders,
          quotes,
          messages,
          complaints,
          appointments,
          cart,
          privateProfile,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    offerings,
    professionals,
    orders,
    quotes,
    messages,
    complaints,
    appointments,
    cart,
    privateProfile,
  ]);

  // Sync bounded Firestore collections when signed in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;

    async function syncFromFirestore() {
      try {
        const offQ = query(
          collection(db, 'offerings'),
          where('active', '==', true),
          limit(30)
        );
        const offSnap = await getDocs(offQ);
        if (!cancelled && !offSnap.empty) {
          const remoteOffs = offSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Offering, 'id'>),
          }));
          setOfferings((prev) => {
            const ids = new Set(remoteOffs.map((o) => o.id));
            return [...remoteOffs, ...prev.filter((o) => !ids.has(o.id))];
          });
        }

        const proQ = query(
          collection(db, 'professionals'),
          where('available', '==', true),
          limit(20)
        );
        const proSnap = await getDocs(proQ);
        if (!cancelled && !proSnap.empty) {
          const remotePros = proSnap.docs.map((d) => ({
            id: d.id,
            distanceKm: 2,
            salesCount: 0,
            ...(d.data() as Omit<Professional, 'id' | 'distanceKm' | 'salesCount'>),
          }));
          setProfessionals((prev) => {
            const ids = new Set(remotePros.map((p) => p.id));
            return [...remotePros, ...prev.filter((p) => !ids.has(p.id))];
          });
        }

        // Load isolated private profile
        const privSnap = await getDoc(
          doc(db, 'users', uid as string, 'private', 'info')
        );
        if (!cancelled && privSnap.exists()) {
          const p = privSnap.data();
          setPrivateProfile((prev) => ({
            ...prev,
            phone: p.phone || prev.phone,
            address: p.address || prev.address,
          }));
        }

        // Scoped orders query
        const ordQ = isAdmin
          ? query(collection(db, 'orders'), limit(40))
          : query(
              collection(db, 'orders'),
              where('buyerId', '==', uid),
              limit(30)
            );
        const ordSnap = await getDocs(ordQ);
        if (!cancelled && !ordSnap.empty) {
          const remoteOrders = ordSnap.docs.map((d) => ({
            id: d.id,
            dateLabel: todayDateLabel(),
            ...(d.data() as Omit<Order, 'id' | 'dateLabel'>),
          }));
          setOrders((prev) => {
            const ids = new Set(remoteOrders.map((o) => o.id));
            return [...remoteOrders, ...prev.filter((o) => !ids.has(o.id))];
          });
        }
      } catch (err) {
        console.warn('Synchronisation Firestore partielle:', err);
      }
    }

    void syncFromFirestore();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, isAdmin]);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.offering.price * item.quantity, 0),
    [cart]
  );

  const { commission: cartCommission, total: cartTotal } = useMemo(
    () => computeCommission(cartSubtotal),
    [cartSubtotal]
  );

  const addToCart = useCallback(
    (offering: Offering) => {
      setCart((prev) => {
        const found = prev.find((i) => i.offering.id === offering.id);
        if (found) {
          return prev.map((i) =>
            i.offering.id === offering.id
              ? { ...i, quantity: i.quantity + 1 }
              : i
          );
        }
        return [...prev, { offering, quantity: 1 }];
      });
      notify(`${offering.title} ajouté au panier.`);
    },
    [notify]
  );

  const updateCartQty = useCallback((offeringId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.offering.id === offeringId
            ? { ...i, quantity: Math.max(0, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((offeringId: string) => {
    setCart((prev) => prev.filter((i) => i.offering.id !== offeringId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const placeOrder = useCallback(
    async (paymentMethod: PaymentMethod, city: string): Promise<Order | null> => {
      if (cart.length === 0) return null;
      const primary = cart[0];
      const totalQty = cart.reduce((a, b) => a + b.quantity, 0);
      const summaryTitle =
        cart.length === 1
          ? primary.offering.title
          : `${primary.offering.title} + ${cart.length - 1} autre(s)`;
      const math = computeCommission(cartSubtotal);
      const id = makeId('ord');
      const orderNumber = `NOD${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(
        Math.floor(100 + Math.random() * 899)
      )}`;

      const buyerId = user?.uid || 'demo_client_abdoul';
      const buyerName = (
        user?.displayName ||
        privateProfile.city ||
        'Abdoul Daff'
      ).slice(0, 80);

      const newOrder: Order = {
        id,
        orderNumber,
        buyerId,
        buyerName,
        sellerId: primary.offering.ownerId,
        sellerName: primary.offering.ownerName,
        itemTitle: summaryTitle.slice(0, 140),
        itemType: primary.offering.type,
        quantity: totalQty,
        unitPrice: primary.offering.price,
        subtotal: math.subtotal,
        commission: math.commission,
        total: math.total,
        paymentMethod,
        status: 'pending',
        city: city.slice(0, 60) || 'Dakar',
        dateLabel: todayDateLabel(),
        imageKey: primary.offering.imageKey,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);
      setNotifications((prev) => [
        {
          id: makeId('notif'),
          title: `Commande #${orderNumber} confirmée`,
          body: `${summaryTitle} — ${math.total.toLocaleString('fr-FR')} FCFA.`,
          timeLabel: 'À l’instant',
          read: false,
        },
        ...prev,
      ]);

      if (user?.emailVerified) {
        try {
          await setDoc(doc(db, 'orders', id), {
            orderNumber,
            buyerId: user.uid,
            buyerName: (user.displayName || 'Client NODOM').slice(0, 80),
            sellerId: primary.offering.ownerId,
            sellerName: primary.offering.ownerName.slice(0, 80),
            itemTitle: summaryTitle.slice(0, 140),
            itemType: primary.offering.type,
            quantity: totalQty,
            unitPrice: primary.offering.price,
            subtotal: math.subtotal,
            commission: math.commission,
            total: math.total,
            paymentMethod,
            status: 'pending',
            city: city.slice(0, 60) || 'Dakar',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `orders/${id}`);
        }
      }

      notify(`Commande #${orderNumber} enregistrée.`);
      return newOrder;
    },
    [cart, cartSubtotal, notify, privateProfile.city, user]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      if (user?.emailVerified && isAdmin && !orderId.startsWith('ord_0')) {
        try {
          await updateDoc(doc(db, 'orders', orderId), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      }
      notify('Statut de commande mis à jour.');
    },
    [isAdmin, notify, user]
  );

  const createQuote = useCallback(
    async (payload: {
      pro: Professional;
      serviceCategory: string;
      description: string;
    }): Promise<Quote> => {
      const id = makeId('qt');
      const quoteNumber = `DEV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(
        Math.floor(100 + Math.random() * 899)
      )}`;
      const newQuote: Quote = {
        id,
        quoteNumber,
        clientId: user?.uid || 'demo_client_abdoul',
        clientName: (user?.displayName || 'Abdoul Daff').slice(0, 80),
        proOwnerId: payload.pro.ownerId,
        proName: payload.pro.displayName,
        serviceCategory: payload.serviceCategory.slice(0, 80),
        description: payload.description.slice(0, 600),
        status: 'new',
        dateLabel: todayDateLabel(),
      };
      setQuotes((prev) => [newQuote, ...prev]);

      if (user?.emailVerified) {
        try {
          await setDoc(doc(db, 'quotes', id), {
            quoteNumber,
            clientId: user.uid,
            clientName: (user.displayName || 'Client NODOM').slice(0, 80),
            proOwnerId: payload.pro.ownerId,
            proName: payload.pro.displayName.slice(0, 80),
            serviceCategory: payload.serviceCategory.slice(0, 80),
            description: payload.description.slice(0, 600),
            status: 'new',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `quotes/${id}`);
        }
      }
      notify(`Demande de devis envoyée à ${payload.pro.displayName}.`);
      return newQuote;
    },
    [notify, user]
  );

  const updateQuote = useCallback(
    async (
      quoteId: string,
      patch: { status: QuoteStatus; estimatedPrice?: number }
    ) => {
      setQuotes((prev) =>
        prev.map((q) => (q.id === quoteId ? { ...q, ...patch } : q))
      );
      if (user?.emailVerified && isAdmin && !quoteId.startsWith('qt_0')) {
        try {
          await updateDoc(doc(db, 'quotes', quoteId), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `quotes/${quoteId}`);
        }
      }
      notify('Devis mis à jour.');
    },
    [isAdmin, notify, user]
  );

  const addOffering = useCallback(
    async (payload: {
      title: string;
      type: OfferingType;
      category: string;
      description: string;
      price: number;
      region: string;
      city: string;
      stock: number;
      imageKey: string;
    }) => {
      const id = makeId('off');
      const ownerId = user?.uid || 'demo_pro_mamadou';
      const ownerName = (user?.displayName || 'Mamadou Diop').slice(0, 80);
      const newOffering: Offering = {
        id,
        ownerId,
        ownerName,
        type: payload.type,
        category: payload.category.slice(0, 60),
        title: payload.title.slice(0, 120),
        description: payload.description.slice(0, 600),
        price: Math.max(0, Math.round(payload.price)),
        region: payload.region.slice(0, 40),
        city: payload.city.slice(0, 60),
        stock: Math.max(0, Math.round(payload.stock)),
        active: true,
        rating: 5,
        reviewsCount: 0,
        imageKey: payload.imageKey || 'faucet',
      };
      setOfferings((prev) => [newOffering, ...prev]);

      if (user?.emailVerified) {
        try {
          await setDoc(doc(db, 'offerings', id), {
            ownerId: user.uid,
            ownerName,
            type: payload.type,
            category: payload.category.slice(0, 60),
            title: payload.title.slice(0, 120),
            description: payload.description.slice(0, 600),
            price: Math.max(0, Math.round(payload.price)),
            region: payload.region.slice(0, 40),
            city: payload.city.slice(0, 60),
            stock: Math.max(0, Math.round(payload.stock)),
            active: true,
            rating: 5,
            reviewsCount: 0,
            imageKey: payload.imageKey || 'faucet',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `offerings/${id}`);
        }
      }
      notify(`Offre « ${payload.title} » publiée.`);
    },
    [notify, user]
  );

  const toggleOfferingActive = useCallback(
    async (offeringId: string) => {
      let nextActive = true;
      setOfferings((prev) =>
        prev.map((o) => {
          if (o.id === offeringId) {
            nextActive = !o.active;
            return { ...o, active: nextActive };
          }
          return o;
        })
      );
      if (user?.emailVerified && isAdmin && !offeringId.startsWith('off_')) {
        try {
          await updateDoc(doc(db, 'offerings', offeringId), {
            active: nextActive,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `offerings/${offeringId}`
          );
        }
      }
      notify(nextActive ? 'Offre activée.' : 'Offre désactivée.', 'info');
    },
    [isAdmin, notify, user]
  );

  const sendMessage = useCallback(
    async (payload: {
      conversationId: string;
      recipientId: string;
      recipientName: string;
      body: string;
    }) => {
      const trimmed = payload.body.trim();
      if (!trimmed) return;
      const id = makeId('msg');
      const senderId = user?.uid || 'demo_client_abdoul';
      const senderName = (user?.displayName || 'Abdoul Daff').slice(0, 80);
      const newMsg: MessageItem = {
        id,
        conversationId: payload.conversationId,
        senderId,
        senderName,
        recipientId: payload.recipientId,
        recipientName: payload.recipientName,
        body: trimmed.slice(0, 1000),
        read: false,
        timeLabel: nowTimeLabel(),
      };
      setMessages((prev) => [...prev, newMsg]);

      if (user?.emailVerified) {
        try {
          await setDoc(doc(db, 'messages', id), {
            conversationId: payload.conversationId.replace(/[^a-zA-Z0-9_-]/g, '_'),
            senderId: user.uid,
            senderName,
            recipientId: payload.recipientId.replace(/[^a-zA-Z0-9_-]/g, '_'),
            body: trimmed.slice(0, 1000),
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `messages/${id}`);
        }
      }
    },
    [user]
  );

  const createComplaint = useCallback(
    async (payload: {
      subject: string;
      message: string;
      category: ComplaintCategory;
    }) => {
      const id = makeId('cmp');
      const ticketNumber = `REC-2026-${Math.floor(105 + Math.random() * 890)}`;
      const newTicket: Complaint = {
        id,
        ticketNumber,
        authorId: user?.uid || 'demo_client_abdoul',
        authorName: (user?.displayName || 'Abdoul Daff').slice(0, 80),
        subject: payload.subject.slice(0, 120),
        message: payload.message.slice(0, 800),
        category: payload.category,
        status: 'open',
        dateLabel: todayDateLabel(),
      };
      setComplaints((prev) => [newTicket, ...prev]);

      if (user?.emailVerified) {
        try {
          await setDoc(doc(db, 'complaints', id), {
            ticketNumber,
            authorId: user.uid,
            authorName: (user.displayName || 'Client NODOM').slice(0, 80),
            subject: payload.subject.slice(0, 120),
            message: payload.message.slice(0, 800),
            category: payload.category,
            status: 'open',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `complaints/${id}`);
        }
      }
      notify(`Réclamation #${ticketNumber} envoyée au support.`);
    },
    [notify, user]
  );

  const resolveComplaint = useCallback(
    async (complaintId: string) => {
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === complaintId ? { ...c, status: 'resolved' } : c
        )
      );
      if (user?.emailVerified && isAdmin && !complaintId.startsWith('cmp_0')) {
        try {
          await updateDoc(doc(db, 'complaints', complaintId), {
            status: 'resolved',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `complaints/${complaintId}`
          );
        }
      }
      notify('Réclamation marquée comme résolue.');
    },
    [isAdmin, notify, user]
  );

  const addAppointment = useCallback(
    async (payload: {
      clientName: string;
      title: string;
      dateIso: string;
      timeSlot: string;
    }) => {
      const id = makeId('apt');
      const newApt: Appointment = {
        id,
        proOwnerId: user?.uid || 'demo_pro_mamadou',
        clientName: payload.clientName.slice(0, 80),
        title: payload.title.slice(0, 120),
        dateIso: payload.dateIso,
        timeSlot: payload.timeSlot.slice(0, 32),
        status: 'scheduled',
      };
      setAppointments((prev) => [...prev, newApt]);

      if (user?.emailVerified) {
        try {
          await setDoc(doc(db, 'appointments', id), {
            proOwnerId: user.uid,
            clientName: payload.clientName.slice(0, 80),
            title: payload.title.slice(0, 120),
            dateIso: payload.dateIso,
            timeSlot: payload.timeSlot.slice(0, 32),
            status: 'scheduled',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `appointments/${id}`);
        }
      }
      notify('Rendez-vous ajouté au planning.');
    },
    [notify, user]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notify('Toutes les notifications sont marquées comme lues.', 'info');
  }, [notify]);

  const savePrivateProfile = useCallback(
    async (profile: PrivateProfile) => {
      setPrivateProfile(profile);
      if (user?.emailVerified && user.email) {
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'private', 'info'),
            {
              uid: user.uid,
              email: user.email.slice(0, 160),
              phone: profile.phone.slice(0, 30),
              address: profile.address.slice(0, 200),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `users/${user.uid}/private/info`
          );
        }
      }
      notify('Informations enregistrées en toute sécurité.');
    },
    [notify, user]
  );

  const toggleProfessionalStatus = useCallback(
    async (proId: string) => {
      let nextStatus: 'active' | 'suspended' = 'active';
      let targetName = '';
      setProfessionals((prev) =>
        prev.map((p) => {
          if (p.id === proId) {
            targetName = p.displayName;
            const current = p.accountStatus || 'active';
            nextStatus = current === 'active' ? 'suspended' : 'active';
            return {
              ...p,
              accountStatus: nextStatus,
              available: nextStatus === 'active',
            };
          }
          return p;
        })
      );
      if (user?.emailVerified && isAdmin && !proId.startsWith('pro_')) {
        try {
          await updateDoc(doc(db, 'professionals', proId), {
            available: nextStatus === 'active',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `professionals/${proId}`
          );
        }
      }
      notify(
        nextStatus === 'active'
          ? `Compte de ${targetName} réactivé.`
          : `Compte de ${targetName} suspendu.`,
        nextStatus === 'active' ? 'success' : 'warning'
      );
    },
    [isAdmin, notify, user]
  );

  const updateProfessional = useCallback(
    async (
      proId: string,
      patch: { displayName: string; specialty: string; city: string; bio: string }
    ) => {
      setProfessionals((prev) =>
        prev.map((p) =>
          p.id === proId
            ? {
                ...p,
                displayName: patch.displayName.slice(0, 80),
                specialty: patch.specialty.slice(0, 80),
                city: patch.city.slice(0, 60),
                bio: patch.bio.slice(0, 500),
              }
            : p
        )
      );
      if (user?.emailVerified && isAdmin && !proId.startsWith('pro_')) {
        try {
          await updateDoc(doc(db, 'professionals', proId), {
            displayName: patch.displayName.slice(0, 80),
            specialty: patch.specialty.slice(0, 80),
            city: patch.city.slice(0, 60),
            bio: patch.bio.slice(0, 500),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `professionals/${proId}`
          );
        }
      }
      notify('Profil professionnel mis à jour.');
    },
    [isAdmin, notify, user]
  );

  const flagProfessional = useCallback(
    async (proId: string, reason: string) => {
      const target = professionals.find((p) => p.id === proId);
      const id = makeId('cmp');
      const ticketNumber = `SIG-2026-${Math.floor(100 + Math.random() * 899)}`;
      const newTicket: Complaint = {
        id,
        ticketNumber,
        authorId: user?.uid || 'admin_nodom',
        authorName: user?.displayName || 'Administration NODOM',
        subject: `Signalement : ${target?.displayName || 'Professionnel'}`,
        message: reason.trim() || 'Contrôle qualité demandé par un administrateur.',
        category: 'service',
        status: 'open',
        dateLabel: todayDateLabel(),
      };
      setComplaints((prev) => [newTicket, ...prev]);
      notify(`Signalement #${ticketNumber} enregistré.`, 'warning');
    },
    [notify, professionals, user]
  );

  return (
    <NodomContext.Provider
      value={{
        activeRole,
        setActiveRole,
        offerings,
        professionals,
        orders,
        quotes,
        messages,
        complaints,
        appointments,
        reviews,
        notifications,
        cart,
        cartOpen,
        setCartOpen,
        cartCount,
        cartSubtotal,
        cartCommission,
        cartTotal,
        privateProfile,
        toast,
        dismissToast,
        notify,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        placeOrder,
        updateOrderStatus,
        createQuote,
        updateQuote,
        addOffering,
        toggleOfferingActive,
        toggleProfessionalStatus,
        updateProfessional,
        flagProfessional,
        sendMessage,
        createComplaint,
        resolveComplaint,
        addAppointment,
        markAllNotificationsRead,
        savePrivateProfile,
      }}
    >
      {children}
    </NodomContext.Provider>
  );
}

export function useNodom() {
  const ctx = useContext(NodomContext);
  if (!ctx) throw new Error('useNodom doit être utilisé dans NodomProvider');
  return ctx;
}
