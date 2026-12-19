import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gift,
  Image,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Package,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { formatDubaiDateTimeLabel, getDubaiLocalInputValue } from '../lib/dubai-time';
import {
  deleteGalleryItemInFirestore,
  deleteReviewInFirestore,
  logAdminActivity,
  markAllNotificationsReadInFirestore,
  markNotificationReadInFirestore,
  markSupportMessagesSeenInFirestore,
  moderateReviewInFirestore,
  saveSiteSettingsInFirestore,
  seedFirestoreDefaultsNonDestructive,
  sendAdminSupportReplyInFirestore,
  setSupportTypingInFirestore,
  signInAdminWithFirebase,
  signOutFirebaseAdmin,
  subscribeAdminFirestoreCollections,
  updateBookingAndPaymentInFirestore,
  updateSupportConversationStatusInFirestore,
  upsertGalleryItemInFirestore,
  upsertPackageInFirestore,
  verifyCurrentUserAdmin,
} from '../services/firebase-service';
import { isSupabaseClientConfigured } from '../lib/supabase';
import { signInAdminWithSupabase, signOutSupabaseAdmin } from '../services/supabase-service';
import {
  AdminActivityLog,
  AdminAnalyticsDashboard,
  AdminNotificationRecord,
  BookingOrderStatus,
  BookingPaymentMethod,
  BookingPaymentStatus,
  BookingRecord,
  CustomerSummaryRecord,
  DynamicOffer,
  OfferDiscountType,
  OfferDisplayPosition,
  OfferStatus,
  PaymentRecord,
  PromotionSettings,
  RevenueReportSummary,
  ScratchAdminOverview,
  ScratchReward,
  ScratchSettings,
  SupportChatStatus,
  SupportConversationRecord,
  SupportInquiryRecord,
  SupportInquiryStatus,
} from '../types/offers';
import {
  CustomerReview,
  CustomerReviewStatus,
  ManagedGalleryAsset,
  ManagedSafariPackage,
  SiteSettings,
} from '../types/site';
import { OfferCardItem } from '../components/SpecialOfferCardsSection';
import { FeaturedOfferBanner } from '../components/FeaturedOfferBanner';
import { CustomSelect } from '../components/CustomSelect';
import { downloadCsvFile, downloadExcelFile } from '../utils/csv-export';
import {
  AdminActivityLogsPanel,
  AdminBookingStats,
  AdminBookingsOrdersPanel,
  AdminConsoleTab,
  AdminCustomersCrmPanel,
  AdminDashboardOverviewPanel,
  AdminGalleryPanel,
  AdminHistoricalReviewImportInput,
  AdminLiveChatPanel,
  AdminNotificationsPanel,
  AdminPackagesCatalogPanel,
  AdminRevenueReportsPanel,
  AdminReviewsModerationPanel,
  AdminSupportInboxPanel,
  AdminSupportThreadItem,
  AdminWebsiteSettingsPanel,
} from '../components/AdminOperationsPanels';

interface AdminAuthStatus {
  available?: boolean;
  mode: 'firebase';
  needsFirstRunSetup: boolean;
}

interface OfferFormState {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  discountType: OfferDiscountType;
  discountValue: string;
  maxDiscountAed: string;
  couponCode: string;
  packageId: string;
  bannerImageUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  displayPositions: OfferDisplayPosition[];
  status: OfferStatus;
  priority: string;
  autoApply: boolean;
  startAtLocal: string;
  endAtLocal: string;
  maxTotalUses: string;
  perCustomerLimit: string;
  allowedPackageIds: string[];
  excludedPackageIds: string[];
  minAdults: string;
  minGuests: string;
  maxGuests: string;
  minBookingAmountAed: string;
  applicableTravelDays: number[];
  travelDateStart: string;
  travelDateEnd: string;
  requirePrivateVehicle: boolean;
}

interface ScratchRewardFormState {
  id?: string;
  title: string;
  badge: string;
  couponCode: string;
  discountAed: string;
  weight: string;
  maxTotalUses: string;
  sortOrder: string;
  isActive: boolean;
  eligiblePackageIds: string[];
}

function createEmptyScratchRewardForm(): ScratchRewardFormState {
  return {
    title: '',
    badge: 'Desert Reward',
    couponCode: '',
    discountAed: '15',
    weight: '25',
    maxTotalUses: '',
    sortOrder: '100',
    isActive: true,
    eligiblePackageIds: [],
  };
}

function scratchRewardToFormState(reward: ScratchReward): ScratchRewardFormState {
  return {
    id: reward.id,
    title: reward.title,
    badge: reward.badge,
    couponCode: reward.couponCode,
    discountAed: String(reward.discountAed),
    weight: String(reward.weight ?? 25),
    maxTotalUses:
      reward.maxTotalUses !== null && reward.maxTotalUses !== undefined
        ? String(reward.maxTotalUses)
        : '',
    sortOrder: String(reward.sortOrder ?? 100),
    isActive: Boolean(reward.isActive),
    eligiblePackageIds: reward.eligiblePackageIds || [],
  };
}

const POSITION_OPTIONS: Array<{ id: OfferDisplayPosition; label: string }> = [
  { id: 'announcement_bar', label: 'Announcement Bar' },
  { id: 'hero_banner', label: 'Hero Featured Banner' },
  { id: 'offers_grid', label: 'Special Offers Cards' },
  { id: 'booking_auto', label: 'Booking Auto-Apply' },
  { id: 'eligibility_checker', label: 'Eligibility Checker' },
];

const WEEKDAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 7, label: 'Sun' },
];

function createEmptyForm(): OfferFormState {
  const now = new Date();
  const nextWeek = new Date(Date.now() + 7 * 86400000);
  return {
    title: '',
    subtitle: '',
    description: '',
    badge: 'Limited Desert Offer',
    discountType: 'percentage',
    discountValue: '15',
    maxDiscountAed: '',
    couponCode: '',
    packageId: 'all',
    bannerImageUrl: '',
    ctaLabel: 'Claim Offer & Book',
    ctaUrl: '',
    displayPositions: ['hero_banner', 'offers_grid', 'booking_auto', 'eligibility_checker'],
    status: 'active',
    priority: '10',
    autoApply: true,
    startAtLocal: getDubaiLocalInputValue(now),
    endAtLocal: getDubaiLocalInputValue(nextWeek),
    maxTotalUses: '',
    perCustomerLimit: '1',
    allowedPackageIds: [],
    excludedPackageIds: [],
    minAdults: '1',
    minGuests: '1',
    maxGuests: '',
    minBookingAmountAed: '0',
    applicableTravelDays: [],
    travelDateStart: '',
    travelDateEnd: '',
    requirePrivateVehicle: false,
  };
}

function offerToFormState(offer: DynamicOffer): OfferFormState {
  return {
    id: offer.id,
    title: offer.title,
    subtitle: offer.subtitle || '',
    description: offer.description || offer.subtitle || '',
    badge: offer.badge || '',
    discountType: offer.discountType || 'percentage',
    discountValue: String(offer.discountValue ?? offer.discountPercentage ?? 0),
    maxDiscountAed: offer.maxDiscountAed !== null && offer.maxDiscountAed !== undefined ? String(offer.maxDiscountAed) : '',
    couponCode: offer.couponCode || '',
    packageId: offer.packageId || 'all',
    bannerImageUrl: offer.bannerImageUrl || '',
    ctaLabel: offer.ctaLabel || 'Claim Offer & Book',
    ctaUrl: offer.ctaUrl || '',
    displayPositions: offer.displayPositions?.length ? offer.displayPositions : ['offers_grid'],
    status: offer.status || 'draft',
    priority: String(offer.priority ?? 100),
    autoApply: Boolean(offer.autoApply),
    startAtLocal: getDubaiLocalInputValue(offer.startAt),
    endAtLocal: getDubaiLocalInputValue(offer.endAt),
    maxTotalUses: offer.maxTotalUses !== null && offer.maxTotalUses !== undefined ? String(offer.maxTotalUses) : '',
    perCustomerLimit: String(offer.perCustomerLimit ?? 1),
    allowedPackageIds: offer.rules?.allowedPackageIds || [],
    excludedPackageIds: offer.rules?.excludedPackageIds || [],
    minAdults: String(offer.rules?.minAdults ?? 1),
    minGuests: String(offer.rules?.minGuests ?? 1),
    maxGuests: offer.rules?.maxGuests ? String(offer.rules.maxGuests) : '',
    minBookingAmountAed: String(offer.rules?.minBookingAmountAed ?? 0),
    applicableTravelDays: offer.rules?.applicableTravelDays || [],
    travelDateStart: offer.rules?.travelDateStart || '',
    travelDateEnd: offer.rules?.travelDateEnd || '',
    requirePrivateVehicle: Boolean(offer.rules?.requirePrivateVehicle),
  };
}

function StatusBadge({ status }: { status: OfferStatus }) {
  const styles: Record<OfferStatus, string> = {
    active: 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]',
    scheduled: 'border-[#0369A1]/30 bg-[#0369A1]/10 text-[#0369A1]',
    paused: 'border-[#B45309]/30 bg-[#FEF3C7] text-[#92400E]',
    draft: 'border-[#D2C0A4] bg-[#F2ECE1] text-[#5D554B]',
    expired: 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#991B1B]',
    archived: 'border-[#E5DAC8] bg-[#FAF7F2] text-[#78716C]',
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
        styles[status] || styles.draft
      }`}
    >
      {status}
    </span>
  );
}

export function AdminOffersPage() {
  const {
    packages,
    allGallery,
    refreshSiteData,
    refreshPublicOffers,
    refreshPublicReviews,
    refreshScratchState,
    realtimeConnected,
    firebaseConnectionState,
    recheckFirebaseConnection,
  } = useSiteData();

  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  // Keep admin token strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminIdentityEmail, setAdminIdentityEmail] = useState<string>('');
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminConsoleTab>('dashboard');
  const [reportsSubTab, setReportsSubTab] = useState<'revenue' | 'analytics'>('revenue');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [offersList, setOffersList] = useState<DynamicOffer[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsDashboard | null>(null);
  const [scratchOverview, setScratchOverview] = useState<ScratchAdminOverview | null>(null);
  const [bookingsList, setBookingsList] = useState<BookingRecord[]>([]);
  const [customersList, setCustomersList] = useState<CustomerSummaryRecord[]>([]);
  const [bookingStats, setBookingStats] = useState<AdminBookingStats | null>(null);
  const [supportInquiries, setSupportInquiries] = useState<SupportInquiryRecord[]>([]);
  const [supportConversations, setSupportConversations] = useState<AdminSupportThreadItem[]>([]);
  const [supportOnline, setSupportOnline] = useState<boolean>(true);
  const [liveChatAlert, setLiveChatAlert] = useState<{
    customerName: string;
    preview: string;
  } | null>(null);
  const [lastSeenLiveUnread, setLastSeenLiveUnread] = useState<number | null>(null);
  const [reviewsList, setReviewsList] = useState<CustomerReview[]>([]);
  const [galleryItems, setGalleryItems] = useState<ManagedGalleryAsset[]>([]);
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);
  const [syncingFirestore, setSyncingFirestore] = useState(false);
  const [adminPackages, setAdminPackages] = useState<ManagedSafariPackage[]>([]);
  const [websiteSettings, setWebsiteSettings] = useState<SiteSettings | null>(null);
  const [promotionSettingsDraft, setPromotionSettingsDraft] = useState<PromotionSettings>({
    promoSectionEnabled: true,
    featuredOfferId: null,
  });
  const [savingPromoSettings, setSavingPromoSettings] = useState(false);
  const [notificationsList, setNotificationsList] = useState<AdminNotificationRecord[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [revenueReport, setRevenueReport] = useState<RevenueReportSummary | null>(null);
  const [scratchSettingsDraft, setScratchSettingsDraft] = useState<ScratchSettings>({
    isEnabled: true,
    popupDelaySeconds: 3,
    expiryMinutes: 10,
    dailyScratchLimit: 1,
    soundEnabled: false,
  });
  const [savingScratchSettings, setSavingScratchSettings] = useState(false);
  const [scratchEditorOpen, setScratchEditorOpen] = useState(false);
  const [scratchRewardForm, setScratchRewardForm] = useState<ScratchRewardFormState>(
    createEmptyScratchRewardForm
  );
  const [savingScratchReward, setSavingScratchReward] = useState(false);
  const [confirmDeleteScratchId, setConfirmDeleteScratchId] = useState<string | null>(null);

  const [dubaiDate, setDubaiDate] = useState('');
  const [dataLoading, setDataLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OfferStatus>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [formState, setFormState] = useState<OfferFormState>(createEmptyForm);
  const [savingOffer, setSavingOffer] = useState(false);

  const [previewOffer, setPreviewOffer] = useState<DynamicOffer | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const clearWorkspaceState = useCallback(() => {
    setAdminToken(null);
    setAdminIdentityEmail('');
    setOffersList([]);
    setAnalytics(null);
    setScratchOverview(null);
    setBookingsList([]);
    setCustomersList([]);
    setBookingStats(null);
    setSupportInquiries([]);
    setSupportConversations([]);
    setReviewsList([]);
    setGalleryItems([]);
    setPaymentRecords([]);
    setActivityLogs([]);
    setAdminPackages([]);
    setWebsiteSettings(null);
    setNotificationsList([]);
    setUnreadNotificationsCount(0);
    setRevenueReport(null);
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/admin/auth/status', { cache: 'no-store' });
      if (resp.ok) {
        const data = (await resp.json()) as AdminAuthStatus;
        setAuthStatus(data);
      }
    } catch {
      // Fail gracefully without exposing system internals
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadAuthStatus();

    if (!isFirebaseConfigured) {
      setAuthChecking(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user || user.isAnonymous) {
          if (active) {
            setAdminToken(null);
            setAdminIdentityEmail('');
          }
          return;
        }
        const identity = await verifyCurrentUserAdmin(user);
        if (!identity) {
          await signOutFirebaseAdmin().catch(() => {});
          if (active) {
            setAdminToken(null);
            setAdminIdentityEmail('');
          }
          return;
        }
        const sessionResp = await fetch('/api/admin/auth/session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${identity.idToken}`,
          },
          body: JSON.stringify({ email: identity.email }),
          cache: 'no-store',
        });
        if (!sessionResp.ok) {
          await signOutFirebaseAdmin().catch(() => {});
          if (active) {
            setAdminToken(null);
            setAdminIdentityEmail('');
          }
          return;
        }
        if (active) {
          setAdminToken(identity.idToken);
          setAdminIdentityEmail(identity.email);
        }
      } catch {
        if (active) {
          setAdminToken(null);
          setAdminIdentityEmail('');
        }
      } finally {
        if (active) {
          setAuthChecking(false);
        }
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [loadAuthStatus]);

  const loadAdminWorkspace = useCallback(async (token: string) => {
    setDataLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [
        offersResp,
        analyticsResp,
        scratchResp,
        bookingsResp,
        supportResp,
        packagesResp,
        siteSettingsResp,
        promoSettingsResp,
        notificationsResp,
        revenueResp,
        reviewsResp,
        galleryResp,
        paymentsResp,
        logsResp,
        supportConvsResp,
      ] = await Promise.all([
        fetch('/api/admin/offers', { headers, cache: 'no-store' }),
        fetch('/api/admin/analytics', { headers, cache: 'no-store' }),
        fetch('/api/admin/scratch', { headers, cache: 'no-store' }),
        fetch('/api/admin/bookings', { headers, cache: 'no-store' }),
        fetch('/api/admin/support', { headers, cache: 'no-store' }),
        fetch('/api/admin/packages', { headers, cache: 'no-store' }),
        fetch('/api/admin/site-settings', { headers, cache: 'no-store' }),
        fetch('/api/admin/settings', { headers, cache: 'no-store' }),
        fetch('/api/admin/notifications', { headers, cache: 'no-store' }),
        fetch('/api/admin/reports/revenue', { headers, cache: 'no-store' }),
        fetch('/api/admin/reviews', { headers, cache: 'no-store' }),
        fetch('/api/admin/gallery', { headers, cache: 'no-store' }),
        fetch('/api/admin/payments', { headers, cache: 'no-store' }),
        fetch('/api/admin/activity-logs', { headers, cache: 'no-store' }),
        fetch('/api/admin/support-conversations', { headers, cache: 'no-store' }),
      ]);
      if (offersResp.status === 401 || offersResp.status === 403) {
        clearWorkspaceState();
        setAuthError('Your session has expired. Please sign in again.');
        return;
      }
      if (offersResp.ok) {
        const oData = (await offersResp.json()) as { offers: DynamicOffer[]; dubaiDate: string };
        setOffersList(oData.offers || []);
        setDubaiDate(oData.dubaiDate || '');
      }
      if (analyticsResp.ok) {
        const aData = (await analyticsResp.json()) as AdminAnalyticsDashboard;
        setAnalytics(aData);
      }
      if (scratchResp.ok) {
        const sData = (await scratchResp.json()) as ScratchAdminOverview;
        setScratchOverview(sData);
        if (sData.settings) {
          setScratchSettingsDraft(sData.settings);
        }
      }
      if (bookingsResp.ok) {
        const bData = (await bookingsResp.json()) as {
          bookings: BookingRecord[];
          customers: CustomerSummaryRecord[];
          stats: AdminBookingStats;
        };
        setBookingsList(bData.bookings || []);
        setCustomersList(bData.customers || []);
        setBookingStats(bData.stats || null);
      }
      if (supportResp.ok) {
        const supData = (await supportResp.json()) as {
          inquiries: SupportInquiryRecord[];
        };
        setSupportInquiries(supData.inquiries || []);
      }
      if (packagesResp.ok) {
        const pData = (await packagesResp.json()) as { packages: ManagedSafariPackage[] };
        setAdminPackages(pData.packages || []);
      }
      if (siteSettingsResp.ok) {
        const ssData = (await siteSettingsResp.json()) as { settings: SiteSettings };
        setWebsiteSettings(ssData.settings || null);
      }
      if (promoSettingsResp.ok) {
        const psData = (await promoSettingsResp.json()) as { settings: PromotionSettings };
        if (psData.settings) {
          setPromotionSettingsDraft(psData.settings);
        }
      }
      if (notificationsResp.ok) {
        const nData = (await notificationsResp.json()) as {
          notifications: AdminNotificationRecord[];
          unreadCount: number;
        };
        setNotificationsList(nData.notifications || []);
        setUnreadNotificationsCount(Number(nData.unreadCount) || 0);
      }
      if (revenueResp.ok) {
        const rData = (await revenueResp.json()) as RevenueReportSummary;
        setRevenueReport(rData);
      }
      if (reviewsResp.ok) {
        const revData = (await reviewsResp.json()) as { reviews: CustomerReview[] };
        setReviewsList(revData.reviews || []);
      }
      if (galleryResp.ok) {
        const gData = (await galleryResp.json()) as { gallery: ManagedGalleryAsset[] };
        setGalleryItems(gData.gallery || []);
      }
      if (paymentsResp.ok) {
        const pData = (await paymentsResp.json()) as { payments: PaymentRecord[] };
        setPaymentRecords(pData.payments || []);
      }
      if (logsResp.ok) {
        const lData = (await logsResp.json()) as { logs: AdminActivityLog[] };
        setActivityLogs(lData.logs || []);
      }
      if (supportConvsResp.ok) {
        const scData = (await supportConvsResp.json()) as {
          conversations: AdminSupportThreadItem[];
          supportOnline?: boolean;
          totalUnreadCount?: number;
        };
        const convs = scData.conversations || [];
        setSupportConversations(convs);
        if (typeof scData.supportOnline === 'boolean') {
          setSupportOnline(scData.supportOnline);
        }
        const totalUnread = Number(scData.totalUnreadCount) || 0;
        setLastSeenLiveUnread((prev) => {
          if (prev !== null && totalUnread > prev) {
            const newestUnread = convs.find((c) => (Number(c.unreadCount) || 0) > 0 || c.unreadByAdmin);
            if (newestUnread) {
              setLiveChatAlert({
                customerName: newestUnread.customerName,
                preview: newestUnread.lastMessageText || 'New customer support message',
              });
            }
          }
          return totalUnread;
        });
      }
    } catch {
      setActionMessage({ type: 'err', text: 'Failed to refresh workspace data from server.' });
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminToken) return;
    void loadAdminWorkspace(adminToken);

    let eventSource: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/offers/stream');
      eventSource.addEventListener('offers_updated', () => {
        void loadAdminWorkspace(adminToken);
      });
    }

    let fbUnsub: (() => void) | undefined;
    let adminListenerDisposed = false;
    if (isFirebaseConfigured && auth.currentUser) {
      void import('../lib/firebase').then(({ testConnection }) =>
        testConnection().then((conn) => {
          if (adminListenerDisposed || !conn.firestoreReachable) return;
          fbUnsub = subscribeAdminFirestoreCollections((patch) => {
            if (patch.bookings && patch.bookings.length > 0) {
              setBookingsList((prev) => {
                const byId = new Map(prev.map((b) => [b.id, b]));
                for (const b of patch.bookings!) {
                  byId.set(b.id, b);
                }
                return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              });
            }
            if (patch.inquiries && patch.inquiries.length > 0) {
              setSupportInquiries((prev) => {
                const byId = new Map(prev.map((i) => [i.id, i]));
                for (const i of patch.inquiries!) {
                  byId.set(i.id, i);
                }
                return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              });
            }
            if (patch.supportConversations && patch.supportConversations.length > 0) {
              setSupportConversations((prev) => {
                const byId = new Map(prev.map((c) => [c.id, c]));
                for (const c of patch.supportConversations!) {
                  const existing = byId.get(c.id);
                  byId.set(c.id, { ...existing, ...c, messages: existing?.messages });
                }
                return [...byId.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
              });
            }
            if (patch.gallery && patch.gallery.length > 0) {
              setGalleryItems(patch.gallery);
            }
            if (patch.paymentRecords && patch.paymentRecords.length > 0) {
              setPaymentRecords((prev) => {
                const byId = new Map(prev.map((p) => [p.id, p]));
                for (const p of patch.paymentRecords!) {
                  byId.set(p.id, p);
                }
                return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              });
            }
            if (patch.activityLogs && patch.activityLogs.length > 0) {
              setActivityLogs((prev) => {
                const byId = new Map(prev.map((l) => [l.id, l]));
                for (const l of patch.activityLogs!) {
                  byId.set(l.id, l);
                }
                return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              });
            }
          });
        })
      );
    }

    return () => {
      adminListenerDisposed = true;
      eventSource?.close();
      fbUnsub?.();
    };
  }, [adminToken, loadAdminWorkspace]);

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const normalizedEmail = authEmail.trim();
    if (!normalizedEmail || !authPassword) {
      setAuthError('Please enter your email address and password.');
      return;
    }

    setAuthLoading(true);
    try {
      const precheckResp = await fetch('/api/admin/auth/precheck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail }),
        cache: 'no-store',
      });
      if (!precheckResp.ok) {
        const precheckData = (await precheckResp.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          precheckData.error || 'Too many failed sign-in attempts. Please wait a few minutes and try again.'
        );
      }

      let identity;
      try {
        identity = isSupabaseClientConfigured()
          ? await signInAdminWithSupabase(normalizedEmail, authPassword)
          : await signInAdminWithFirebase(normalizedEmail, authPassword);
      } catch (err) {
        const diagStage =
          err && typeof err === 'object' && 'stage' in err ? String((err as { stage?: unknown }).stage || '') : '';
        const diagCode =
          err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
        const failResp = await fetch('/api/admin/auth/failure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: normalizedEmail,
            ...(diagStage ? { stage: diagStage } : {}),
            ...(diagCode ? { code: diagCode } : {}),
          }),
        }).catch(() => null);
        if (failResp?.status === 429) {
          const failData = (await failResp.json().catch(() => ({}))) as { error?: string };
          throw new Error(
            failData.error || 'Too many failed sign-in attempts. Please wait a few minutes and try again.'
          );
        }
        throw err instanceof Error ? err : new Error('Invalid email address or password.');
      }

      const sessionResp = await fetch('/api/admin/auth/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${identity.idToken}`,
        },
        body: JSON.stringify({ email: identity.email || normalizedEmail }),
        cache: 'no-store',
      });
      if (!sessionResp.ok) {
        if (isSupabaseClientConfigured()) {
          await signOutSupabaseAdmin().catch(() => {});
        } else {
          await signOutFirebaseAdmin().catch(() => {});
        }
        const sessionData = (await sessionResp.json().catch(() => ({}))) as { error?: string };
        throw new Error(sessionData.error || 'Invalid email address or password.');
      }

      setAdminToken(identity.idToken);
      setAdminIdentityEmail(identity.email || normalizedEmail);
      setAuthPassword('');
      setShowPassword(false);
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message
          ? err.message
          : 'Invalid email address or password.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    const tokenToRevoke = adminToken;
    clearWorkspaceState();
    setAuthError('');
    setAuthPassword('');
    setShowPassword(false);

    if (tokenToRevoke) {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {});
    }
    if (isSupabaseClientConfigured()) {
      await signOutSupabaseAdmin().catch(() => {});
    }
    if (isFirebaseConfigured && auth.currentUser) {
      await signOutFirebaseAdmin().catch(() => {});
    }
  };

  const handleUpdateAdminBooking = async (
    id: string,
    patch: {
      bookingStatus?: BookingOrderStatus;
      paymentStatus?: BookingPaymentStatus;
      paymentMethod?: BookingPaymentMethod;
      adminNotes?: string;
    }
  ) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/bookings/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await resp.json()) as { booking?: BookingRecord; error?: string };
      if (!resp.ok || !data.booking) {
        throw new Error(data.error || 'Could not update booking record.');
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void updateBookingAndPaymentInFirestore(data.booking, patch).catch(() => undefined);
      }
      setActionMessage({
        type: 'ok',
        text: `Booking ${data.booking.bookingReference} updated cleanly.`,
      });
      await loadAdminWorkspace(adminToken);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleUpdateAdminSupportInquiry = async (
    id: string,
    patch: { status?: SupportInquiryStatus; adminReply?: string }
  ) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/support/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await resp.json()) as { inquiry?: SupportInquiryRecord; error?: string };
      if (!resp.ok || !data.inquiry) {
        throw new Error(data.error || 'Could not update inquiry.');
      }
      setActionMessage({
        type: 'ok',
        text: `Inquiry ${data.inquiry.inquiryReference || data.inquiry.customerName} updated.`,
      });
      await loadAdminWorkspace(adminToken);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleUpdateAdminReview = async (
    id: string,
    patch: { status?: CustomerReviewStatus; isFeatured?: boolean }
  ) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await resp.json()) as { review?: CustomerReview; error?: string };
      if (!resp.ok || !data.review) {
        throw new Error(data.error || 'Could not update review.');
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void moderateReviewInFirestore(data.review, patch).catch(() => undefined);
      }
      setActionMessage({
        type: 'ok',
        text: `Review by ${data.review.customerName} updated.`,
      });
      await Promise.all([loadAdminWorkspace(adminToken), refreshPublicReviews()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleImportAdminReviews = async (
    items: AdminHistoricalReviewImportInput[]
  ): Promise<{ insertedCount: number }> => {
    if (!adminToken) throw new Error('Admin session required.');
    setActionMessage(null);
    const resp = await fetch('/api/admin/reviews/import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ reviews: items }),
    });
    const data = (await resp.json()) as {
      count?: number;
      imported?: CustomerReview[];
      error?: string;
    };
    if (!resp.ok) {
      throw new Error(data.error || 'Could not import reviews.');
    }
    const count = Number(data.count ?? data.imported?.length) || items.length;
    setActionMessage({
      type: 'ok',
      text: `Imported ${count} verified historical review(s).`,
    });
    await Promise.all([loadAdminWorkspace(adminToken), refreshPublicReviews()]);
    return { insertedCount: count };
  };

  const handleDeleteAdminReview = async (id: string) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/reviews/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Could not delete review.');
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void deleteReviewInFirestore(id).catch(() => undefined);
      }
      setActionMessage({ type: 'ok', text: 'Customer review removed.' });
      await Promise.all([loadAdminWorkspace(adminToken), refreshPublicReviews()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleSavePackageOverride = async (
    packageId: string,
    patch: {
      adultPrice: number;
      sellingPrice: number | null;
      privateVehiclePrice: number | null;
      availability: ManagedSafariPackage['availability'];
      featured: boolean;
      isPublished: boolean;
      sortOrder: number;
    }
  ) => {
    if (!adminToken) return;
    setActionMessage(null);
    const resp = await fetch(`/api/admin/packages/${packageId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    const data = (await resp.json()) as { package?: ManagedSafariPackage; error?: string };
    if (!resp.ok || !data.package) {
      throw new Error(data.error || 'Could not update package pricing.');
    }
    if (isFirebaseConfigured && auth.currentUser) {
      void upsertPackageInFirestore({
        ...patch,
        id: packageId,
        title: data.package.name,
      }).catch(() => undefined);
    }
    setActionMessage({
      type: 'ok',
      text: `Package "${data.package.name}" pricing & status synced live.`,
    });
    await Promise.all([loadAdminWorkspace(adminToken), Promise.resolve(refreshSiteData())]);
  };

  const handleSavePromotionSettings = async () => {
    if (!adminToken) return;
    setSavingPromoSettings(true);
    setActionMessage(null);
    try {
      const resp = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(promotionSettingsDraft),
      });
      if (!resp.ok) {
        const data = (await resp.json()) as { error?: string };
        throw new Error(data.error || 'Could not update storefront promotion visibility.');
      }
      setActionMessage({
        type: 'ok',
        text: 'Storefront promotion banner visibility & featured offer synced live.',
      });
      await Promise.all([loadAdminWorkspace(adminToken), refreshPublicOffers()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    } finally {
      setSavingPromoSettings(false);
    }
  };

  const handleSaveWebsiteSettings = async (patch: Partial<SiteSettings>) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = (await resp.json()) as { settings?: SiteSettings; error?: string };
      if (!resp.ok || !data.settings) {
        throw new Error(data.error || 'Could not save website settings.');
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void saveSiteSettingsInFirestore(data.settings).catch(() => undefined);
      }
      setWebsiteSettings(data.settings);
      setActionMessage({
        type: 'ok',
        text: 'Website contact details, announcement bar, and hero settings synced live.',
      });
      await Promise.all([loadAdminWorkspace(adminToken), Promise.resolve(refreshSiteData())]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleMarkNotificationRead = async (id: string, isRead: boolean) => {
    if (!adminToken) return;
    try {
      const resp = await fetch(`/api/admin/notifications/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isRead }),
      });
      if (!resp.ok) {
        const err = (await resp.json()) as { error?: string };
        throw new Error(err.error || 'Could not update alert.');
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void markNotificationReadInFirestore(id, isRead);
      }
      await loadAdminWorkspace(adminToken);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!adminToken) return;
    try {
      const resp = await fetch('/api/admin/notifications/read-all', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!resp.ok) {
        const err = (await resp.json()) as { error?: string };
        throw new Error(err.error || 'Could not mark notifications read.');
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void markAllNotificationsReadInFirestore();
      }
      await loadAdminWorkspace(adminToken);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleSaveGalleryItem = async (item: {
    id?: string;
    src: string;
    alt: string;
    caption: string;
    category: ManagedGalleryAsset['category'];
    sortOrder: number;
    isPublished: boolean;
  }) => {
    if (!adminToken) return;
    setActionMessage(null);
    const resp = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(item),
    });
    const data = (await resp.json()) as { item?: ManagedGalleryAsset; error?: string };
    if (!resp.ok || !data.item) {
      throw new Error(data.error || 'Failed to save gallery photo.');
    }
    if (isFirebaseConfigured && auth.currentUser) {
      void upsertGalleryItemInFirestore({ ...item, id: data.item.id }).catch(() => undefined);
    }
    setActionMessage({
      type: 'ok',
      text: `Gallery photo "${data.item.caption || data.item.alt}" saved.`,
    });
    await Promise.all([loadAdminWorkspace(adminToken), Promise.resolve(refreshSiteData())]);
  };

  const handleDeleteGalleryItem = async (id: string) => {
    if (!adminToken) return;
    setActionMessage(null);
    const resp = await fetch(`/api/admin/gallery/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!resp.ok) {
      const err = (await resp.json().catch(() => ({}))) as { error?: string };
      setActionMessage({ type: 'err', text: err.error || 'Could not remove gallery photo.' });
      return;
    }
    if (isFirebaseConfigured && auth.currentUser) {
      void deleteGalleryItemInFirestore(id).catch(() => undefined);
    }
    setActionMessage({ type: 'ok', text: 'Gallery item removed.' });
    await Promise.all([loadAdminWorkspace(adminToken), Promise.resolve(refreshSiteData())]);
  };

  const handleSendSupportReply = async (
    conversationId: string,
    text: string,
    status: SupportInquiryStatus | SupportChatStatus = 'open'
  ) => {
    if (!adminToken) return;
    const resp = await fetch(`/api/admin/support-conversations/${encodeURIComponent(conversationId)}/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ text, status }),
    });
    const data = (await resp.json()) as {
      conversation?: AdminSupportThreadItem;
      error?: string;
    };
    if (!resp.ok || !data.conversation) {
      throw new Error(data.error || 'Could not send live chat reply.');
    }
    setSupportConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? data.conversation! : c))
    );
    if (isFirebaseConfigured && auth.currentUser) {
      void sendAdminSupportReplyInFirestore(conversationId, text, status).catch(() => undefined);
    }
    setActionMessage({ type: 'ok', text: 'Live chat reply sent to customer.' });
  };

  const handleUpdateSupportConvStatus = async (
    conversationId: string,
    status: SupportInquiryStatus | SupportChatStatus
  ) => {
    if (!adminToken) return;
    const resp = await fetch(`/api/admin/support-conversations/${encodeURIComponent(conversationId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    const data = (await resp.json()) as { conversation?: AdminSupportThreadItem; error?: string };
    if (!resp.ok || !data.conversation) {
      throw new Error(data.error || 'Could not update conversation status.');
    }
    setSupportConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? data.conversation! : c))
    );
    if (isFirebaseConfigured && auth.currentUser) {
      void updateSupportConversationStatusInFirestore(conversationId, status).catch(() => undefined);
    }
    setActionMessage({ type: 'ok', text: `Live chat thread marked as ${status}.` });
  };

  const handleMarkLiveChatSeen = useCallback(
    async (conversationId: string) => {
      if (!adminToken) return;
      try {
        const resp = await fetch(
          `/api/admin/support-conversations/${encodeURIComponent(conversationId)}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify({ markSeen: true }),
          }
        );
        if (resp.ok) {
          const data = (await resp.json()) as { conversation?: AdminSupportThreadItem };
          if (data.conversation) {
            setSupportConversations((prev) =>
              prev.map((c) => (c.id === conversationId ? data.conversation! : c))
            );
          }
        }
        if (isFirebaseConfigured && auth.currentUser) {
          void markSupportMessagesSeenInFirestore(conversationId, 'agent');
        }
      } catch {
        // Non-fatal receipt update
      }
    },
    [adminToken]
  );

  const handleToggleSupportOnline = async (nextOnline: boolean) => {
    if (!adminToken) return;
    const resp = await fetch('/api/admin/support-status', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ supportOnline: nextOnline }),
    });
    const data = (await resp.json()) as { supportOnline?: boolean; error?: string };
    if (!resp.ok) {
      throw new Error(data.error || 'Could not update support availability.');
    }
    const resolved = data.supportOnline !== false;
    setSupportOnline(resolved);
    setWebsiteSettings((prev) => (prev ? { ...prev, supportOnline: resolved } : prev));
    if (isFirebaseConfigured && auth.currentUser) {
      void saveSiteSettingsInFirestore({ supportOnline: resolved }).catch(() => undefined);
    }
    await Promise.resolve(refreshSiteData());
    setActionMessage({
      type: 'ok',
      text: `Live Support is now ${resolved ? 'Online' : 'Offline'} on the website.`,
    });
  };

  const handleAdminChatTyping = useCallback(
    (conversationId: string, isTyping: boolean) => {
      if (!adminToken) return;
      void fetch(`/api/admin/support-conversations/${encodeURIComponent(conversationId)}/typing`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isTyping }),
      }).catch(() => undefined);
      if (isFirebaseConfigured && auth.currentUser) {
        void setSupportTypingInFirestore(conversationId, 'agent', isTyping);
      }
    },
    [adminToken]
  );

  const handleSyncFirestoreDefaults = async () => {
    setSyncingFirestore(true);
    setActionMessage(null);
    try {
      const result = await seedFirestoreDefaultsNonDestructive({
        bookings: bookingsList,
        offers: offersList,
        reviews: reviewsList,
        inquiries: supportInquiries,
        scratchSettings: scratchSettingsDraft,
        scratchRewards: scratchOverview?.rewards || [],
        promotionSettings: promotionSettingsDraft,
        siteSettings: websiteSettings,
      });
      await recheckFirebaseConnection();
      setActionMessage({
        type: 'ok',
        text: `Non-destructive Firestore sync complete: ${result.createdCount} missing documents initialized.`,
      });
      if (adminToken) await loadAdminWorkspace(adminToken);
    } catch (err) {
      setActionMessage({
        type: 'err',
        text: `Firestore sync failed: ${(err as Error).message}`,
      });
    } finally {
      setSyncingFirestore(false);
    }
  };

  const handleSaveScratchSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingScratchSettings(true);
    setActionMessage(null);
    try {
      const resp = await fetch('/api/admin/scratch/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(scratchSettingsDraft),
      });
      const data = (await resp.json()) as { settings?: ScratchSettings; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Could not update scratch settings.');
      }
      setActionMessage({ type: 'ok', text: 'Scratch & Win settings updated & synced live.' });
      await Promise.all([loadAdminWorkspace(adminToken), refreshScratchState()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    } finally {
      setSavingScratchSettings(false);
    }
  };

  const handleSaveScratchReward = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingScratchReward(true);
    setActionMessage(null);
    const payload = {
      title: scratchRewardForm.title.trim(),
      badge: scratchRewardForm.badge.trim() || 'Desert Reward',
      couponCode: scratchRewardForm.couponCode.trim().toUpperCase(),
      discountAed: Number(scratchRewardForm.discountAed) || 10,
      weight: Number(scratchRewardForm.weight) || 25,
      maxTotalUses: scratchRewardForm.maxTotalUses ? Number(scratchRewardForm.maxTotalUses) : null,
      sortOrder: Number(scratchRewardForm.sortOrder) || 100,
      isActive: scratchRewardForm.isActive,
      eligiblePackageIds: scratchRewardForm.eligiblePackageIds,
    };
    try {
      const endpoint = scratchRewardForm.id
        ? `/api/admin/scratch/rewards/${scratchRewardForm.id}`
        : '/api/admin/scratch/rewards';
      const method = scratchRewardForm.id ? 'PUT' : 'POST';
      const resp = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await resp.json()) as { reward?: ScratchReward; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Could not save scratch reward.');
      }
      setScratchEditorOpen(false);
      setActionMessage({
        type: 'ok',
        text: scratchRewardForm.id
          ? 'Scratch coupon reward updated.'
          : 'New scratch coupon reward added to pool.',
      });
      await Promise.all([loadAdminWorkspace(adminToken), refreshScratchState()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    } finally {
      setSavingScratchReward(false);
    }
  };

  const handleToggleScratchRewardActive = async (reward: ScratchReward) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/scratch/rewards/${reward.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ isActive: !reward.isActive }),
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(data.error || 'Failed to update reward status.');
      setActionMessage({
        type: 'ok',
        text: `"${reward.title}" ${reward.isActive ? 'paused' : 'activated'}.`,
      });
      await Promise.all([loadAdminWorkspace(adminToken), refreshScratchState()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleDeleteScratchReward = async (rewardId: string) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/scratch/rewards/${rewardId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(data.error || 'Delete failed.');
      setConfirmDeleteScratchId(null);
      setActionMessage({ type: 'ok', text: 'Scratch reward removed or deactivated cleanly.' });
      await Promise.all([loadAdminWorkspace(adminToken), refreshScratchState()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleSaveOffer = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingOffer(true);
    setActionMessage(null);

    const payload = {
      title: formState.title,
      subtitle: formState.subtitle,
      description: formState.description || formState.subtitle,
      badge: formState.badge,
      discountType: formState.discountType,
      discountValue: Number(formState.discountValue) || 0,
      maxDiscountAed: formState.maxDiscountAed ? Number(formState.maxDiscountAed) : null,
      couponCode: formState.couponCode.trim().toUpperCase(),
      packageId: formState.packageId,
      bannerImageUrl: formState.bannerImageUrl.trim() || null,
      ctaLabel: formState.ctaLabel.trim() || 'Claim Offer & Book',
      ctaUrl: formState.ctaUrl.trim() || null,
      displayPositions: formState.displayPositions,
      status: formState.status,
      priority: Number(formState.priority) || 100,
      autoApply: formState.autoApply,
      startAt: formState.startAtLocal || null,
      endAt: formState.endAtLocal || null,
      maxTotalUses: formState.maxTotalUses ? Number(formState.maxTotalUses) : null,
      perCustomerLimit: Number(formState.perCustomerLimit) || 1,
      rules: {
        allowedPackageIds: formState.allowedPackageIds,
        excludedPackageIds: formState.excludedPackageIds,
        minAdults: Number(formState.minAdults) || 1,
        minGuests: Number(formState.minGuests) || 1,
        maxGuests: formState.maxGuests ? Number(formState.maxGuests) : null,
        minBookingAmountAed: Number(formState.minBookingAmountAed) || 0,
        applicableTravelDays: formState.applicableTravelDays,
        travelDateStart: formState.travelDateStart || null,
        travelDateEnd: formState.travelDateEnd || null,
        requirePrivateVehicle: formState.requirePrivateVehicle,
      },
    };

    try {
      const endpoint = formState.id ? `/api/admin/offers/${formState.id}` : '/api/admin/offers';
      const method = formState.id ? 'PUT' : 'POST';
      const resp = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await resp.json()) as { offer?: DynamicOffer; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Could not save offer.');
      }
      if (isFirebaseConfigured && auth.currentUser) {
        void logAdminActivity({
          action: formState.id ? 'update_offer' : 'create_offer',
          targetCollection: 'offers',
          targetId: data.offer?.id || formState.id || null,
          summary: `${formState.id ? 'Updated' : 'Created'} offer "${payload.title}"`,
        });
      }
      setEditorOpen(false);
      setActionMessage({
        type: 'ok',
        text: formState.id ? 'Offer updated & synced live.' : 'New offer created & synced live.',
      });
      await Promise.all([loadAdminWorkspace(adminToken), refreshPublicOffers()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    } finally {
      setSavingOffer(false);
    }
  };

  const handleToggleStatus = async (offer: DynamicOffer, targetStatus: OfferStatus) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/offers/${offer.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: targetStatus }),
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(data.error || 'Status update failed.');
      setActionMessage({
        type: 'ok',
        text: `"${offer.title}" marked as ${targetStatus}.`,
      });
      await Promise.all([loadAdminWorkspace(adminToken), refreshPublicOffers()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleDuplicate = async (offerId: string) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/offers/${offerId}/duplicate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(data.error || 'Duplicate failed.');
      setActionMessage({ type: 'ok', text: 'Offer duplicated as a draft.' });
      await loadAdminWorkspace(adminToken);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const handleDeleteConfirm = async (offerId: string) => {
    if (!adminToken) return;
    setActionMessage(null);
    try {
      const resp = await fetch(`/api/admin/offers/${offerId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) throw new Error(data.error || 'Delete failed.');
      setConfirmDeleteId(null);
      setActionMessage({ type: 'ok', text: 'Offer deleted or archived cleanly.' });
      await Promise.all([loadAdminWorkspace(adminToken), refreshPublicOffers()]);
    } catch (err) {
      setActionMessage({ type: 'err', text: (err as Error).message });
    }
  };

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return offersList.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        (o.couponCode || '').toLowerCase().includes(q) ||
        o.badge.toLowerCase().includes(q)
      );
    });
  }, [offersList, searchQuery, statusFilter]);

  // --------------------------------------------------------------------------
  // Auth Check Guard (prevents dashboard flash prior to verification)
  // --------------------------------------------------------------------------
  if (authChecking) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D2C0A4] border-t-[#B8531E]" />
        <span className="sr-only">Checking session</span>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // Minimal Standalone Login
  // --------------------------------------------------------------------------
  if (!adminToken) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 py-12">
        <div className="w-full max-w-md rounded-xl border border-[#D2C0A4] bg-white p-8 shadow-sm">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#141210]">
            Welcome Back
          </h1>
          <p className="mt-1.5 text-sm text-[#5D554B]">
            Sign in to access your dashboard.
          </p>

          <form onSubmit={handleSignInSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-[#5D554B]"
              >
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#141210] focus:border-[#B8531E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#5D554B]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] py-2.5 pl-3.5 pr-11 text-sm text-[#141210] focus:border-[#B8531E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#5D554B] hover:text-[#141210] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="flex w-full items-center justify-center rounded-lg bg-[#141210] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B8531E] transition-colors cursor-pointer disabled:opacity-60"
            >
              {authLoading ? 'Signing In…' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // Standalone Full-Screen Authenticated Admin Console
  // --------------------------------------------------------------------------
  const adminNavItems: Array<{
    id: AdminConsoleTab;
    label: string;
    icon: typeof LayoutGrid;
    badge: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid, badge: 0 },
    {
      id: 'bookings',
      label: 'Bookings',
      icon: Calendar,
      badge: bookingStats?.pendingBookings ?? 0,
    },
    { id: 'customers', label: 'Customers', icon: Users, badge: 0 },
    { id: 'packages', label: 'Packages & Rates', icon: Package, badge: 0 },
    { id: 'offers', label: 'Offers Manager', icon: Tag, badge: 0 },
    { id: 'scratch', label: 'Scratch & Coupons', icon: Gift, badge: 0 },
    {
      id: 'live_chat',
      label: 'Live Chat',
      icon: MessageCircle,
      badge: supportConversations.reduce(
        (sum, c) => sum + (Number(c.unreadCount) || (c.unreadByAdmin ? 1 : 0)),
        0
      ),
    },
    {
      id: 'support',
      label: 'Inquiries',
      icon: MessageSquare,
      badge: supportInquiries.filter((i) => i.status === 'new').length,
    },
    {
      id: 'reviews',
      label: 'Customer Reviews',
      icon: Star,
      badge: reviewsList.filter((r) => (r.status || 'approved') === 'pending').length,
    },
    { id: 'gallery', label: 'Gallery Media', icon: Image, badge: 0 },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotificationsCount,
    },
    { id: 'reports', label: 'Revenue Reports', icon: BarChart3, badge: 0 },
    { id: 'logs', label: 'Activity Logs', icon: Activity, badge: 0 },
    { id: 'settings', label: 'Website Settings', icon: Settings, badge: 0 },
  ];

  const activeNavLabel =
    adminNavItems.find((item) => item.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-[#141210]">
      {/* Standalone Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[#E5DAC8] bg-white h-screen sticky top-0">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E5DAC8] px-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B8531E]">
              Management
            </p>
            <p className="font-display text-lg font-semibold text-[#141210]">
              Admin Portal
            </p>
          </div>
        </div>

        <nav
          aria-label="Admin Navigation"
          className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1"
        >
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'live_chat') setLiveChatAlert(null);
                }}
                className={`flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#141210] text-white'
                    : 'text-[#5D554B] hover:bg-[#FAF7F2] hover:text-[#141210]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="rounded-full bg-[#B8531E] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-[#E5DAC8] p-4 space-y-3 bg-[#FAF7F2]/60">
          {adminIdentityEmail && (
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5D554B]">
                Signed in
              </p>
              <p className="truncate text-xs font-semibold text-[#141210]">
                {adminIdentityEmail}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-xs font-semibold text-[#5D554B] hover:text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Standalone Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E5DAC8] bg-white/95 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#D2C0A4] bg-white p-2 text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[40px] min-w-[40px]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#141210] truncate">
                {activeNavLabel}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#5D554B]">
                {dubaiDate && <span className="tabular-nums">Dubai Date: {dubaiDate} (GST)</span>}
                {dubaiDate && <span>·</span>}
                <span>Sync: {realtimeConnected ? 'Live' : 'Standard'}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              aria-label={`Notifications (${unreadNotificationsCount} unread)`}
              className="relative inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[40px]"
            >
              <Bell className="h-4 w-4 text-[#B8531E]" aria-hidden="true" />
              <span className="hidden sm:inline">Alerts</span>
              {unreadNotificationsCount > 0 && (
                <span className="rounded-full bg-[#B8531E] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => void loadAdminWorkspace(adminToken)}
              disabled={dataLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-white px-3.5 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[40px]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFormState(createEmptyForm());
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer min-h-[40px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Offer</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex lg:hidden items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-xs font-semibold text-[#5D554B] hover:text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[40px]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {liveChatAlert && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#B8531E]/40 bg-[#B8531E]/10 px-4 py-3 text-xs font-semibold text-[#141210]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#B8531E]" aria-hidden="true" />
              <span className="truncate">
                New live message from <strong>{liveChatAlert.customerName}</strong>: &ldquo;{liveChatAlert.preview}&rdquo;
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('live_chat');
                  setLiveChatAlert(null);
                }}
                className="rounded-md bg-[#B8531E] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#943F13] cursor-pointer"
              >
                Open Live Chat
              </button>
              <button
                type="button"
                onClick={() => setLiveChatAlert(null)}
                className="p-1 text-[#5D554B] hover:text-[#141210] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {actionMessage && (
          <div
            role="status"
            className={`mt-5 flex items-center justify-between rounded-lg border px-4 py-3 text-xs font-semibold ${
              actionMessage.type === 'ok'
                ? 'border-[#116B3C]/35 bg-[#116B3C]/10 text-[#116B3C]'
                : 'border-[#B91C1C]/35 bg-[#FEF2F2] text-[#991B1B]'
            }`}
          >
            <span>{actionMessage.text}</span>
            <button
              type="button"
              onClick={() => setActionMessage(null)}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Mobile Drawer Sidebar */}
        {mobileNavOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin Navigation Drawer"
            className="fixed inset-0 z-50 flex lg:hidden bg-[#141210]/60"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-72 max-w-[85vw] flex-col bg-white border-r border-[#D2C0A4] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E5DAC8] px-5 py-4">
                <span className="font-display text-lg font-semibold text-[#141210]">
                  Admin Portal
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] p-1.5 text-[#5D554B] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <nav aria-label="Mobile Admin Navigation" className="flex-1 overflow-y-auto p-4 flex flex-col gap-1.5">
                {adminNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        if (item.id === 'live_chat') setLiveChatAlert(null);
                        setMobileNavOpen(false);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#141210] text-white'
                          : 'border border-[#E5DAC8] bg-[#FAF7F2] text-[#5D554B] hover:text-[#141210]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge > 0 && (
                        <span className="rounded-full bg-[#B8531E] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
              <div className="border-t border-[#E5DAC8] p-4 bg-[#FAF7F2]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    void handleSignOut();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D2C0A4] bg-white px-3 py-2 text-xs font-semibold text-[#5D554B] hover:text-[#141210] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div>
          <div className="min-w-0">
            {activeTab === 'dashboard' ? (
              <AdminDashboardOverviewPanel
                stats={bookingStats}
                bookings={bookingsList}
                supportInquiries={supportInquiries}
                supportConversationsCount={supportConversations.length}
                scratchOverview={scratchOverview}
                revenueReport={revenueReport}
                notifications={notificationsList}
                pendingReviewsCount={
                  reviewsList.filter((r) => (r.status || 'approved') === 'pending').length
                }
                activeOffersCount={
                  analytics?.summary.activeOffers ??
                  offersList.filter((o) => o.status === 'active').length
                }
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            ) : activeTab === 'bookings' ? (
              <AdminBookingsOrdersPanel
                bookings={bookingsList}
                onUpdateBooking={handleUpdateAdminBooking}
              />
            ) : activeTab === 'customers' ? (
              <AdminCustomersCrmPanel customers={customersList} bookings={bookingsList} />
            ) : activeTab === 'packages' ? (
              <AdminPackagesCatalogPanel
                packages={adminPackages.length > 0 ? adminPackages : packages}
                onSavePackage={handleSavePackageOverride}
              />
            ) : activeTab === 'live_chat' ? (
              <AdminLiveChatPanel
                conversations={supportConversations}
                supportOnline={supportOnline}
                onToggleOnline={handleToggleSupportOnline}
                onSendReply={handleSendSupportReply}
                onUpdateStatus={handleUpdateSupportConvStatus}
                onMarkSeen={handleMarkLiveChatSeen}
                onAdminTyping={handleAdminChatTyping}
              />
            ) : activeTab === 'support' ? (
              <AdminSupportInboxPanel
                inquiries={supportInquiries}
                onUpdateInquiry={handleUpdateAdminSupportInquiry}
                supportConversations={supportConversations}
                onSendSupportReply={handleSendSupportReply}
                onUpdateSupportConvStatus={handleUpdateSupportConvStatus}
              />
            ) : activeTab === 'reviews' ? (
              <AdminReviewsModerationPanel
                reviews={reviewsList}
                packages={adminPackages.length > 0 ? adminPackages : packages}
                onUpdateReview={handleUpdateAdminReview}
                onImportReviews={handleImportAdminReviews}
                onDeleteReview={handleDeleteAdminReview}
              />
            ) : activeTab === 'gallery' ? (
              <AdminGalleryPanel
                items={galleryItems.length > 0 ? galleryItems : allGallery}
                onSaveItem={handleSaveGalleryItem}
                onDeleteItem={handleDeleteGalleryItem}
              />
            ) : activeTab === 'logs' ? (
              <AdminActivityLogsPanel logs={activityLogs} />
            ) : activeTab === 'notifications' ? (
              <AdminNotificationsPanel
                notifications={notificationsList}
                onMarkRead={handleMarkNotificationRead}
                onMarkAllRead={handleMarkAllNotificationsRead}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            ) : activeTab === 'settings' ? (
              <AdminWebsiteSettingsPanel
                settings={websiteSettings}
                onSaveSettings={handleSaveWebsiteSettings}
                firebaseStatus={{
                  projectId: '',
                  firestoreReachable: firebaseConnectionState.firestoreReachable,
                  firestoreCode: null,
                  firestoreMessage: null,
                  hasServerServiceAccount: false,
                }}
                onTestFirebase={async () => {
                  const res = await recheckFirebaseConnection();
                  setActionMessage({
                    type: res.firestoreReachable ? 'ok' : 'err',
                    text: res.firestoreReachable
                      ? 'Cloud database connection verified.'
                      : 'Cloud database is currently on standby. Local records remain active.',
                  });
                }}
                onSyncFirestoreDefaults={handleSyncFirestoreDefaults}
                syncingFirestore={syncingFirestore}
              />
            ) : activeTab === 'offers' ? (
              <div className="space-y-5">
                {/* Storefront Promotional Display & Featured Offer Controls */}
                <div className="rounded-xl border border-[#D2C0A4] bg-white p-4 shadow-xs">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 items-end">
                      <label className="flex items-center gap-2.5 rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] px-3 py-2.5 text-xs font-semibold text-[#141210] cursor-pointer min-h-[40px]">
                        <input
                          type="checkbox"
                          checked={promotionSettingsDraft.promoSectionEnabled}
                          onChange={(e) =>
                            setPromotionSettingsDraft((p) => ({
                              ...p,
                              promoSectionEnabled: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-[#B8531E]"
                        />
                        <span>Enable Homepage Promotions Section</span>
                      </label>

                      <div>
                        <CustomSelect
                          size="sm"
                          label="Featured Hero Banner Offer"
                          value={promotionSettingsDraft.featuredOfferId || ''}
                          onChange={(val) =>
                            setPromotionSettingsDraft((p) => ({
                              ...p,
                              featuredOfferId: val || null,
                            }))
                          }
                          options={[
                            { value: '', label: 'Auto-Pick Highest Priority Live Offer' },
                            ...offersList.map((o) => ({
                              value: o.id,
                              label: `${o.title} (${o.status})`,
                            })),
                          ]}
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingPromoSettings}
                          onClick={() => void handleSavePromotionSettings()}
                          className="rounded-lg bg-[#141210] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8531E] cursor-pointer disabled:opacity-60 min-h-[38px]"
                        >
                          {savingPromoSettings ? 'Saving…' : 'Save Display Rules'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReportsSubTab('analytics');
                            setActiveTab('reports');
                          }}
                          className="rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer min-h-[38px]"
                        >
                          Offer ROI &amp; Ledger
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs">
                  {/* Filter Toolbar */}
                <div className="flex flex-col gap-3 border-b border-[#E5DAC8] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      ['all', 'active', 'scheduled', 'paused', 'draft', 'expired', 'archived'] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          statusFilter === st
                            ? 'bg-[#141210] text-white'
                            : 'bg-[#FAF7F2] text-[#5D554B] hover:bg-[#F2ECE1]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D554B]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter title, code, badge..."
                      className="w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] ps-8 pe-3 py-1.5 text-xs text-[#141210] min-h-[36px]"
                    />
                  </div>
                </div>

                {/* Offers Table */}
                {filteredOffers.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="font-display text-xl font-semibold text-[#141210]">
                      No matching offers found
                    </p>
                    <p className="mt-1 text-xs text-[#5D554B]">
                      Create a new promotional offer or adjust your status filter.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                        <tr>
                          <th className="px-4 py-3">Offer &amp; Promo Code</th>
                          <th className="px-4 py-3">Discount</th>
                          <th className="px-4 py-3">Placements</th>
                          <th className="px-4 py-3">Uses</th>
                          <th className="px-4 py-3">Dubai Schedule</th>
                          <th className="px-4 py-3">Priority</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DAC8]">
                        {filteredOffers.map((offer) => (
                          <tr key={offer.id} className="hover:bg-[#FAF7F2]/60">
                            <td className="px-4 py-3.5 align-top">
                              <p className="font-semibold text-[#141210]">{offer.title}</p>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#5D554B]">
                                {offer.badge && <span>{offer.badge}</span>}
                                {offer.couponCode && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#D2C0A4] bg-[#FAF7F2] px-1.5 py-0.5 font-mono font-semibold text-[#141210]">
                                    <Tag className="h-2.5 w-2.5 text-[#B8531E]" aria-hidden="true" />
                                    {offer.couponCode}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-3.5 align-top tabular-nums whitespace-nowrap">
                              <span className="font-bold text-[#B8531E]">
                                {offer.discountType === 'percentage'
                                  ? `${offer.discountValue}% OFF`
                                  : offer.discountType === 'fixed_amount'
                                  ? `AED ${offer.discountValue} OFF`
                                  : `AED ${offer.discountedPriceAed} rate`}
                              </span>
                              {offer.maxDiscountAed && (
                                <span className="block text-[11px] text-[#5D554B]">
                                  Max AED {offer.maxDiscountAed}
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3.5 align-top">
                              <div className="flex max-w-[180px] flex-wrap gap-1">
                                {offer.displayPositions.map((pos) => (
                                  <span
                                    key={pos}
                                    className="rounded border border-[#E5DAC8] bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] text-[#5D554B]"
                                  >
                                    {pos}
                                  </span>
                                ))}
                              </div>
                            </td>

                            <td className="px-4 py-3.5 align-top tabular-nums whitespace-nowrap">
                              <span className="font-semibold text-[#141210]">
                                {offer.currentUses}
                              </span>
                              <span className="text-[#5D554B]">
                                {' '}
                                / {offer.maxTotalUses ?? '∞'}
                              </span>
                            </td>

                            <td className="px-4 py-3.5 align-top tabular-nums text-[11px] text-[#5D554B] whitespace-nowrap">
                              <div>From: {formatDubaiDateTimeLabel(offer.startAt)}</div>
                              <div>End: {formatDubaiDateTimeLabel(offer.endAt)}</div>
                            </td>

                            <td className="px-4 py-3.5 align-top tabular-nums font-medium">
                              {offer.priority}
                            </td>

                            <td className="px-4 py-3.5 align-top">
                              <StatusBadge status={offer.status} />
                            </td>

                            <td className="px-4 py-3.5 align-top text-right">
                              <div className="inline-flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  title={offer.status === 'active' ? 'Pause Offer' : 'Publish Offer'}
                                  onClick={() =>
                                    void handleToggleStatus(
                                      offer,
                                      offer.status === 'active' ? 'paused' : 'active'
                                    )
                                  }
                                  className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                                >
                                  {offer.status === 'active' ? (
                                    <Pause className="h-3.5 w-3.5 text-[#92400E]" aria-hidden="true" />
                                  ) : (
                                    <Play className="h-3.5 w-3.5 text-[#116B3C]" aria-hidden="true" />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  title="Preview Storefront Render"
                                  onClick={() => setPreviewOffer(offer)}
                                  className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[#141210]" aria-hidden="true" />
                                </button>

                                <button
                                  type="button"
                                  title="Edit Offer"
                                  onClick={() => {
                                    setFormState(offerToFormState(offer));
                                    setEditorOpen(true);
                                  }}
                                  className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                                >
                                  <Edit3 className="h-3.5 w-3.5 text-[#141210]" aria-hidden="true" />
                                </button>

                                <button
                                  type="button"
                                  title="Duplicate Offer"
                                  onClick={() => void handleDuplicate(offer.id)}
                                  className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                                >
                                  <Copy className="h-3.5 w-3.5 text-[#5D554B]" aria-hidden="true" />
                                </button>

                                {confirmDeleteId === offer.id ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteConfirm(offer.id)}
                                    className="rounded bg-[#B91C1C] px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    title="Delete / Archive Offer"
                                    onClick={() => setConfirmDeleteId(offer.id)}
                                    className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#FEF2F2] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                </div>
              </div>
            ) : activeTab === 'scratch' ? (
              /* Scratch & Single-Guest Coupons Management Workspace */
              <div className="space-y-6">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-xl border border-[#D2C0A4] bg-white p-4">
                    <p className="text-xs font-medium text-[#5D554B]">Scratches Today (Dubai)</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#141210]">
                      {scratchOverview?.claimsCountToday ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#D2C0A4] bg-white p-4">
                    <p className="text-xs font-medium text-[#5D554B]">Active Coupon Pool</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#116B3C]">
                      {(scratchOverview?.rewards || []).filter((r) => r.isActive).length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#D2C0A4] bg-white p-4">
                    <p className="text-xs font-medium text-[#5D554B]">Coupons Redeemed</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#141210]">
                      {(scratchOverview?.redemptions || []).length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#D2C0A4] bg-white p-4">
                    <p className="text-xs font-medium text-[#5D554B]">Scratch Savings Granted</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-[#B8531E]">
                      AED{' '}
                      {(scratchOverview?.redemptions || [])
                        .reduce((sum, r) => sum + (Number(r.discountAmountAed) || 0), 0)
                        .toLocaleString('en-US')}
                    </p>
                  </div>
                </div>

                {/* Scratch Settings Panel */}
                <form
                  onSubmit={handleSaveScratchSettings}
                  className="rounded-xl border border-[#D2C0A4] bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-col gap-2 border-b border-[#E5DAC8] pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#141210]">
                        Scratch &amp; Win Configuration
                      </h2>
                      <p className="text-xs text-[#5D554B]">
                        Control single-guest AED coupon timer duration, daily visitor limit, and popup delay.
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={savingScratchSettings}
                      className="inline-flex items-center justify-center rounded-lg bg-[#141210] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B8531E] transition-colors cursor-pointer disabled:opacity-60 min-h-[38px]"
                    >
                      {savingScratchSettings ? 'Saving…' : 'Save Settings'}
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                    <label className="flex items-center gap-2.5 rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] px-3 py-2.5 font-semibold text-[#141210] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={scratchSettingsDraft.isEnabled}
                        onChange={(e) =>
                          setScratchSettingsDraft((p) => ({ ...p, isEnabled: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[#B8531E]"
                      />
                      <span>Enable Scratch Popup</span>
                    </label>

                    <div>
                      <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                        Popup Delay (sec)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={scratchSettingsDraft.popupDelaySeconds}
                        onChange={(e) =>
                          setScratchSettingsDraft((p) => ({
                            ...p,
                            popupDelaySeconds: Number(e.target.value) || 0,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                        Expiry Timer (min)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        value={scratchSettingsDraft.expiryMinutes}
                        onChange={(e) =>
                          setScratchSettingsDraft((p) => ({
                            ...p,
                            expiryMinutes: Number(e.target.value) || 10,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                        Daily Scratch Limit
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={scratchSettingsDraft.dailyScratchLimit}
                        onChange={(e) =>
                          setScratchSettingsDraft((p) => ({
                            ...p,
                            dailyScratchLimit: Number(e.target.value) || 1,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </form>

                {/* Scratch Coupon Pool Table */}
                <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
                  <div className="flex flex-col gap-3 border-b border-[#E5DAC8] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-[#141210]">
                        Single-Guest Fixed AED Coupons Pool
                      </h2>
                      <p className="text-xs text-[#5D554B]">
                        Discounts are deducted once per booking on one eligible guest fare. Additional guests remain at regular rates.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setScratchRewardForm(createEmptyScratchRewardForm());
                        setScratchEditorOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B8531E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer min-h-[38px]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add Scratch Coupon</span>
                    </button>
                  </div>

                  {(scratchOverview?.rewards || []).length === 0 ? (
                    <div className="p-10 text-center text-xs text-[#5D554B]">
                      No scratch coupons configured yet. Click &ldquo;Add Scratch Coupon&rdquo; to create one.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                          <tr>
                            <th className="px-4 py-3">Reward Title &amp; Badge</th>
                            <th className="px-4 py-3">Base Code</th>
                            <th className="px-4 py-3">1-Guest Discount</th>
                            <th className="px-4 py-3">Eligible Packages</th>
                            <th className="px-4 py-3">Weight</th>
                            <th className="px-4 py-3">Uses</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5DAC8] tabular-nums">
                          {(scratchOverview?.rewards || []).map((reward) => (
                            <tr key={reward.id} className="hover:bg-[#FAF7F2]/60">
                              <td className="px-4 py-3">
                                <p className="font-semibold text-[#141210]">{reward.title}</p>
                                <span className="text-[11px] text-[#5D554B]">{reward.badge}</span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="inline-flex items-center gap-1 rounded border border-[#D2C0A4] bg-[#FAF7F2] px-2 py-0.5 font-mono font-semibold text-[#141210]">
                                  {reward.couponCode}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-bold text-[#B8531E]">
                                AED {reward.discountAed} off 1 guest
                              </td>
                              <td className="px-4 py-3 text-[#5D554B]">
                                {reward.eligiblePackageIds.length === 0
                                  ? 'All Packages'
                                  : `${reward.eligiblePackageIds.length} Selected`}
                              </td>
                              <td className="px-4 py-3">{reward.weight}</td>
                              <td className="px-4 py-3">
                                <span className="font-semibold text-[#141210]">
                                  {reward.currentUses}
                                </span>
                                <span className="text-[#5D554B]">
                                  {' '}
                                  / {reward.maxTotalUses ?? '∞'}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                                    reward.isActive
                                      ? 'border-[#116B3C]/30 bg-[#116B3C]/10 text-[#116B3C]'
                                      : 'border-[#D2C0A4] bg-[#F2ECE1] text-[#5D554B]'
                                  }`}
                                >
                                  {reward.isActive ? 'active' : 'paused'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    title={reward.isActive ? 'Pause Reward' : 'Activate Reward'}
                                    onClick={() => void handleToggleScratchRewardActive(reward)}
                                    className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                                  >
                                    {reward.isActive ? (
                                      <Pause className="h-3.5 w-3.5 text-[#92400E]" aria-hidden="true" />
                                    ) : (
                                      <Play className="h-3.5 w-3.5 text-[#116B3C]" aria-hidden="true" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    title="Edit Reward"
                                    onClick={() => {
                                      setScratchRewardForm(scratchRewardToFormState(reward));
                                      setScratchEditorOpen(true);
                                    }}
                                    className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#F2ECE1] cursor-pointer"
                                  >
                                    <Edit3 className="h-3.5 w-3.5 text-[#141210]" aria-hidden="true" />
                                  </button>
                                  {confirmDeleteScratchId === reward.id ? (
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteScratchReward(reward.id)}
                                      className="rounded bg-[#B91C1C] px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      title="Delete Reward"
                                      onClick={() => setConfirmDeleteScratchId(reward.id)}
                                      className="rounded border border-[#E5DAC8] p-1.5 hover:bg-[#FEF2F2] cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Scratch Redemptions History Ledger */}
                <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
                  <div className="flex flex-col gap-2 border-b border-[#E5DAC8] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="font-display text-xl font-semibold text-[#141210]">
                      Scratch Coupon Redemption History
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadCsvFile(
                            `dubai-safari-scratch-redemptions-${new Date().toISOString().slice(0, 10)}.csv`,
                            [
                              'Booking Reference',
                              'Coupon Code',
                              'Reward',
                              'Customer',
                              'Package ID',
                              'Tour Date',
                              'Discount AED',
                              'Final Total AED',
                            ],
                            (scratchOverview?.redemptions || []).map((rd) => [
                              rd.bookingReference,
                              rd.couponCode,
                              rd.rewardTitle || rd.rewardId,
                              rd.customerIdentifier,
                              rd.packageId,
                              rd.travelDate,
                              rd.discountAmountAed,
                              rd.finalAmountAed,
                            ])
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadExcelFile(
                            `dubai-safari-scratch-redemptions-${new Date().toISOString().slice(0, 10)}.xlsx`,
                            'Scratch Redemptions',
                            [
                              'Booking Reference',
                              'Coupon Code',
                              'Reward',
                              'Customer',
                              'Package ID',
                              'Tour Date',
                              'Discount AED',
                              'Final Total AED',
                            ],
                            (scratchOverview?.redemptions || []).map((rd) => [
                              rd.bookingReference,
                              rd.couponCode,
                              rd.rewardTitle || rd.rewardId,
                              rd.customerIdentifier,
                              rd.packageId,
                              rd.travelDate,
                              rd.discountAmountAed,
                              rd.finalAmountAed,
                            ])
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#116B3C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0C502C] cursor-pointer"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Excel</span>
                      </button>
                    </div>
                  </div>
                  {(scratchOverview?.redemptions || []).length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#5D554B]">
                      No scratch coupons redeemed on bookings yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs tabular-nums">
                        <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                          <tr>
                            <th className="px-4 py-3">Booking Ref</th>
                            <th className="px-4 py-3">Coupon Code</th>
                            <th className="px-4 py-3">Reward</th>
                            <th className="px-4 py-3">Guest</th>
                            <th className="px-4 py-3">Package</th>
                            <th className="px-4 py-3">Tour Date</th>
                            <th className="px-4 py-3">Savings</th>
                            <th className="px-4 py-3">Final Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5DAC8]">
                          {(scratchOverview?.redemptions || []).map((rd) => (
                            <tr key={rd.id}>
                              <td className="px-4 py-3 font-mono font-semibold text-[#141210]">
                                {rd.bookingReference}
                              </td>
                              <td className="px-4 py-3 font-mono font-semibold text-[#B8531E]">
                                {rd.couponCode}
                              </td>
                              <td className="px-4 py-3">{rd.rewardTitle || rd.rewardId}</td>
                              <td className="px-4 py-3">{rd.customerIdentifier}</td>
                              <td className="px-4 py-3">{rd.packageId}</td>
                              <td className="px-4 py-3">{rd.travelDate}</td>
                              <td className="px-4 py-3 font-semibold text-[#B8531E]">
                                -AED {rd.discountAmountAed.toLocaleString('en-US')}
                              </td>
                              <td className="px-4 py-3 font-bold text-[#116B3C]">
                                AED {rd.finalAmountAed.toLocaleString('en-US')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Revenue Reports + Offer Redemption & Performance Analytics Workspace */
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D2C0A4] bg-white p-2 w-fit">
                  <button
                    type="button"
                    onClick={() => setReportsSubTab('revenue')}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      reportsSubTab === 'revenue'
                        ? 'bg-[#141210] text-white'
                        : 'text-[#5D554B] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    Revenue &amp; Channel Reports
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportsSubTab('analytics')}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      reportsSubTab === 'analytics'
                        ? 'bg-[#141210] text-white'
                        : 'text-[#5D554B] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    Offer Redemptions &amp; ROI
                  </button>
                </div>

                {reportsSubTab === 'revenue' ? (
                  <AdminRevenueReportsPanel report={revenueReport} paymentRecords={paymentRecords} />
                ) : (
                  <div className="space-y-6">
                    <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
                      <div className="border-b border-[#E5DAC8] px-5 py-4">
                        <h2 className="font-display text-xl font-semibold text-[#141210]">
                          Per-Offer Redemption Analytics
                        </h2>
                      </div>
                      <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                        <tr>
                          <th className="px-4 py-3">Offer</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Impressions</th>
                          <th className="px-4 py-3">Clicks</th>
                          <th className="px-4 py-3">Checks</th>
                          <th className="px-4 py-3">Redemptions</th>
                          <th className="px-4 py-3">Conv. %</th>
                          <th className="px-4 py-3">Discounts (AED)</th>
                          <th className="px-4 py-3">Revenue (AED)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DAC8] tabular-nums">
                        {(analytics?.offers || []).map((row) => (
                          <tr key={row.offerId}>
                            <td className="px-4 py-3 font-semibold text-[#141210]">{row.title}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={row.status} />
                            </td>
                            <td className="px-4 py-3">{row.impressions}</td>
                            <td className="px-4 py-3">{row.clicks}</td>
                            <td className="px-4 py-3">{row.eligibilityChecks}</td>
                            <td className="px-4 py-3 font-semibold">
                              {row.redemptions}
                              {row.maxTotalUses ? ` / ${row.maxTotalUses}` : ''}
                            </td>
                            <td className="px-4 py-3">{row.conversionRatePct}%</td>
                            <td className="px-4 py-3 text-[#B8531E] font-semibold">
                              AED {row.totalDiscountAed.toLocaleString('en-US')}
                            </td>
                            <td className="px-4 py-3 text-[#116B3C] font-semibold">
                              AED {row.totalRevenueAed.toLocaleString('en-US')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-[#D2C0A4] bg-white shadow-xs overflow-hidden">
                  <div className="border-b border-[#E5DAC8] px-5 py-4">
                    <h2 className="font-display text-xl font-semibold text-[#141210]">
                      Verified Redemption Ledger
                    </h2>
                  </div>
                  {(analytics?.recentRedemptions || []).length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#5D554B]">
                      No promotional redemptions recorded yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs tabular-nums">
                        <thead className="border-b border-[#E5DAC8] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-[#5D554B]">
                          <tr>
                            <th className="px-4 py-3">Booking Ref</th>
                            <th className="px-4 py-3">Offer</th>
                            <th className="px-4 py-3">Code</th>
                            <th className="px-4 py-3">Guest</th>
                            <th className="px-4 py-3">Tour Date</th>
                            <th className="px-4 py-3">Savings</th>
                            <th className="px-4 py-3">Final Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5DAC8]">
                          {(analytics?.recentRedemptions || []).map((rd) => (
                            <tr key={rd.id}>
                              <td className="px-4 py-3 font-mono font-semibold text-[#141210]">
                                {rd.bookingReference}
                              </td>
                              <td className="px-4 py-3">{rd.offerTitle || rd.offerId}</td>
                              <td className="px-4 py-3 font-mono">{rd.couponCode || 'Auto'}</td>
                              <td className="px-4 py-3">{rd.customerIdentifier}</td>
                              <td className="px-4 py-3">{rd.travelDate}</td>
                              <td className="px-4 py-3 font-semibold text-[#B8531E]">
                                -AED {rd.discountAmountAed.toLocaleString('en-US')}
                              </td>
                              <td className="px-4 py-3 font-bold text-[#116B3C]">
                                AED {rd.finalAmountAed.toLocaleString('en-US')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
          </div>
        </div>
        </main>
      </div>

      {/* Create / Edit Offer Modal */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={formState.id ? 'Edit Offer' : 'Create Offer'}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#141210]/70 p-4 sm:p-8"
        >
          <div className="w-full max-w-4xl rounded-xl border border-[#D2C0A4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5DAC8] px-6 py-4">
              <h2 className="font-display text-2xl font-semibold text-[#141210]">
                {formState.id ? 'Edit Offer Configuration' : 'Create New Dynamic Offer'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded p-1.5 text-[#5D554B] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="space-y-6 p-6 text-xs">
              {/* General Info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Offer Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Winter Sunset 20% Desert Safari Special"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Badge Tag
                  </label>
                  <input
                    type="text"
                    value={formState.badge}
                    onChange={(e) => setFormState((p) => ({ ...p, badge: e.target.value }))}
                    placeholder="e.g. Flash Deal"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
                  />
                </div>

                <div>
                  <CustomSelect
                    label="Status"
                    value={formState.status}
                    onChange={(val) =>
                      setFormState((p) => ({ ...p, status: val as OfferStatus }))
                    }
                    options={[
                      { value: 'active', label: 'Active (Live immediately within schedule)' },
                      { value: 'scheduled', label: 'Scheduled (Starts at Start Date/Time)' },
                      { value: 'paused', label: 'Paused (Hidden from storefront)' },
                      { value: 'draft', label: 'Draft' },
                    ]}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Short Subtitle
                  </label>
                  <input
                    type="text"
                    value={formState.subtitle}
                    onChange={(e) => setFormState((p) => ({ ...p, subtitle: e.target.value }))}
                    placeholder="Concise offer summary shown on cards and banner"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Full Description
                  </label>
                  <textarea
                    rows={2}
                    value={formState.description}
                    onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
                  />
                </div>
              </div>

              {/* Discount & Coupon Mechanics */}
              <div className="grid grid-cols-1 gap-4 border-t border-[#E5DAC8] pt-5 sm:grid-cols-4">
                <div>
                  <CustomSelect
                    label="Discount Type"
                    value={formState.discountType}
                    onChange={(val) =>
                      setFormState((p) => ({
                        ...p,
                        discountType: val as OfferDiscountType,
                      }))
                    }
                    options={[
                      { value: 'percentage', label: 'Percentage (%)' },
                      { value: 'fixed_amount', label: 'Fixed AED Amount' },
                      { value: 'custom', label: 'Custom Unit Price (AED)' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    {formState.discountType === 'percentage' ? 'Discount % (Max 95)' : 'Amount (AED)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={formState.discountType === 'percentage' ? 95 : undefined}
                    value={formState.discountValue}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, discountValue: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Max Cap (AED Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formState.maxDiscountAed}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, maxDiscountAed: e.target.value }))
                    }
                    placeholder="No cap"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Promo Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.couponCode}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, couponCode: e.target.value.toUpperCase() }))
                    }
                    placeholder="e.g. DUNES20"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm uppercase font-mono"
                  />
                </div>
              </div>

              {/* Placement, Target Package, Priority & Auto-Apply */}
              <div className="grid grid-cols-1 gap-4 border-t border-[#E5DAC8] pt-5 sm:grid-cols-3">
                <div>
                  <CustomSelect
                    label="Featured Target Package"
                    value={formState.packageId}
                    onChange={(val) => setFormState((p) => ({ ...p, packageId: val }))}
                    options={[
                      { value: 'all', label: 'All Packages' },
                      ...packages.map((pkg) => ({
                        value: pkg.id,
                        label: pkg.name,
                      })),
                    ]}
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Priority Order (Lower = First)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={formState.priority}
                    onChange={(e) => setFormState((p) => ({ ...p, priority: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-[#141210] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.autoApply}
                      onChange={(e) => setFormState((p) => ({ ...p, autoApply: e.target.checked }))}
                      className="h-4 w-4 accent-[#B8531E]"
                    />
                    <span>Auto-Apply on Eligible Bookings</span>
                  </label>
                </div>

                <div className="sm:col-span-3">
                  <span className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Display Positions
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {POSITION_OPTIONS.map((pos) => {
                      const activePos = formState.displayPositions.includes(pos.id);
                      return (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            setFormState((p) => ({
                              ...p,
                              displayPositions: activePos
                                ? p.displayPositions.filter((x) => x !== pos.id)
                                : [...p.displayPositions, pos.id],
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold cursor-pointer ${
                            activePos
                              ? 'border-[#141210] bg-[#141210] text-white'
                              : 'border-[#D2C0A4] bg-[#FAF7F2] text-[#5D554B]'
                          }`}
                        >
                          {activePos && <Check className="h-3 w-3 text-[#E4B36C]" aria-hidden="true" />}
                          <span>{pos.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Dubai Timezone Schedule & Usage Caps */}
              <div className="grid grid-cols-1 gap-4 border-t border-[#E5DAC8] pt-5 sm:grid-cols-4">
                <div>
                  <label className="flex items-center gap-1 font-semibold uppercase tracking-wider text-[#5D554B]">
                    <Clock className="h-3 w-3 text-[#B8531E]" aria-hidden="true" />
                    <span>Start (Dubai GST)</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={formState.startAtLocal}
                    onChange={(e) => setFormState((p) => ({ ...p, startAtLocal: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-2.5 py-2 text-xs tabular-nums"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 font-semibold uppercase tracking-wider text-[#5D554B]">
                    <Clock className="h-3 w-3 text-[#B8531E]" aria-hidden="true" />
                    <span>End (Dubai GST)</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={formState.endAtLocal}
                    onChange={(e) => setFormState((p) => ({ ...p, endAtLocal: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-2.5 py-2 text-xs tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Max Total Uses
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formState.maxTotalUses}
                    onChange={(e) => setFormState((p) => ({ ...p, maxTotalUses: e.target.value }))}
                    placeholder="Unlimited"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Per-Customer Limit
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={formState.perCustomerLimit}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, perCustomerLimit: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              {/* Banner Image URL */}
              <div className="grid grid-cols-1 gap-4 border-t border-[#E5DAC8] pt-5 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Banner Image URL (Optional)
                  </label>
                  <div className="mt-1">
                    <input
                      type="text"
                      value={formState.bannerImageUrl}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, bannerImageUrl: e.target.value }))
                      }
                      placeholder="https://... or /assets/..."
                      className="w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs text-[#141210]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={formState.ctaLabel}
                    onChange={(e) => setFormState((p) => ({ ...p, ctaLabel: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Custom CTA Path (Optional)
                  </label>
                  <input
                    type="text"
                    value={formState.ctaUrl}
                    onChange={(e) => setFormState((p) => ({ ...p, ctaUrl: e.target.value }))}
                    placeholder="/booking?package=..."
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Eligibility Rules Builder */}
              <div className="space-y-4 border-t border-[#E5DAC8] pt-5">
                <h3 className="font-display text-lg font-semibold text-[#141210]">
                  Eligibility Rules
                </h3>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                  <div>
                    <label className="block font-semibold text-[#5D554B]">Min Adults</label>
                    <input
                      type="number"
                      min={1}
                      value={formState.minAdults}
                      onChange={(e) => setFormState((p) => ({ ...p, minAdults: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#5D554B]">Min Total Guests</label>
                    <input
                      type="number"
                      min={1}
                      value={formState.minGuests}
                      onChange={(e) => setFormState((p) => ({ ...p, minGuests: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#5D554B]">Max Guests</label>
                    <input
                      type="number"
                      min={1}
                      value={formState.maxGuests}
                      onChange={(e) => setFormState((p) => ({ ...p, maxGuests: e.target.value }))}
                      placeholder="No max"
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#5D554B]">Min Fare (AED)</label>
                    <input
                      type="number"
                      min={0}
                      value={formState.minBookingAmountAed}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, minBookingAmountAed: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.requirePrivateVehicle}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, requirePrivateVehicle: e.target.checked }))
                        }
                        className="h-4 w-4 accent-[#B8531E]"
                      />
                      <span>Private 4x4 Only</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block font-semibold text-[#5D554B]">
                      Travel Date Start (Optional)
                    </label>
                    <input
                      type="date"
                      value={formState.travelDateStart}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, travelDateStart: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#5D554B]">
                      Travel Date End (Optional)
                    </label>
                    <input
                      type="date"
                      value={formState.travelDateEnd}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, travelDateEnd: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="block font-semibold text-[#5D554B]">
                      Allowed Days of Week (Empty = All)
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {WEEKDAYS.map((wd) => {
                        const activeDay = formState.applicableTravelDays.includes(wd.id);
                        return (
                          <button
                            key={wd.id}
                            type="button"
                            onClick={() =>
                              setFormState((p) => ({
                                ...p,
                                applicableTravelDays: activeDay
                                  ? p.applicableTravelDays.filter((x) => x !== wd.id)
                                  : [...p.applicableTravelDays, wd.id],
                              }))
                            }
                            className={`rounded border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              activeDay
                                ? 'border-[#B8531E] bg-[#B8531E] text-white'
                                : 'border-[#D2C0A4] bg-[#FAF7F2] text-[#5D554B]'
                            }`}
                          >
                            {wd.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="block font-semibold text-[#5D554B]">
                    Allowed Packages (Leave all unchecked to allow every package)
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3 max-h-40 overflow-y-auto rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3">
                    {packages.map((pkg) => {
                      const checked = formState.allowedPackageIds.includes(pkg.id);
                      return (
                        <label
                          key={pkg.id}
                          className="flex items-center gap-2 text-[11px] text-[#141210] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setFormState((p) => ({
                                ...p,
                                allowedPackageIds: checked
                                  ? p.allowedPackageIds.filter((id) => id !== pkg.id)
                                  : [...p.allowedPackageIds, pkg.id],
                              }))
                            }
                            className="h-3.5 w-3.5 accent-[#B8531E]"
                          />
                          <span className="truncate">{pkg.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E5DAC8] pt-5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-[#D2C0A4] px-5 py-2.5 text-xs font-semibold text-[#141210] hover:bg-[#FAF7F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOffer}
                  className="rounded-lg bg-[#B8531E] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer disabled:opacity-60"
                >
                  {savingOffer ? 'Saving Offer…' : formState.id ? 'Save Changes' : 'Publish Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Storefront Card & Hero Banner Preview Modal */}
      {previewOffer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewOffer.title}`}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#141210]/75 p-4 sm:p-8"
        >
          <div className="w-full max-w-5xl overflow-hidden rounded-xl border border-[#D2C0A4] bg-[#FAF7F2] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5DAC8] bg-white px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B8531E]">
                  Live Storefront Preview
                </p>
                <h2 className="font-display text-xl font-semibold text-[#141210]">
                  {previewOffer.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOffer(null)}
                className="rounded p-1.5 text-[#5D554B] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-8 p-6">
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#5D554B]">
                  Featured Hero Banner Render
                </p>
                <div className="overflow-hidden rounded-xl border border-[#D2C0A4]">
                  <FeaturedOfferBanner overrideOffer={previewOffer} />
                </div>
              </div>

              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#5D554B]">
                  Special Offer Card Render
                </p>
                <div className="max-w-sm">
                  <OfferCardItem offer={previewOffer} previewMode />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Scratch Coupon Reward Modal */}
      {scratchEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={scratchRewardForm.id ? 'Edit Scratch Reward' : 'Create Scratch Reward'}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#141210]/70 p-4 sm:p-8"
        >
          <div className="w-full max-w-2xl rounded-xl border border-[#D2C0A4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5DAC8] px-6 py-4">
              <h2 className="font-display text-2xl font-semibold text-[#141210]">
                {scratchRewardForm.id ? 'Edit Scratch Coupon' : 'New Scratch Coupon Reward'}
              </h2>
              <button
                type="button"
                onClick={() => setScratchEditorOpen(false)}
                className="rounded p-1.5 text-[#5D554B] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveScratchReward} className="space-y-5 p-6 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Reward Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={scratchRewardForm.title}
                    onChange={(e) =>
                      setScratchRewardForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="e.g. AED 20 Off Single Guest Safari"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={scratchRewardForm.badge}
                    onChange={(e) =>
                      setScratchRewardForm((p) => ({ ...p, badge: e.target.value }))
                    }
                    placeholder="e.g. Lahbab Bonus"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm text-[#141210]"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Base Coupon Code *
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      required
                      value={scratchRewardForm.couponCode}
                      onChange={(e) =>
                        setScratchRewardForm((p) => ({
                          ...p,
                          couponCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                        }))
                      }
                      placeholder="e.g. DUNES20"
                      className="w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm font-mono uppercase text-[#141210]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const amt = Math.max(5, Number(scratchRewardForm.discountAed) || 15);
                        const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
                        setScratchRewardForm((p) => ({
                          ...p,
                          couponCode: `SAFARI${amt}-${suffix}`,
                        }));
                      }}
                      title="Generate random promo code"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#141210] hover:bg-[#F2ECE1] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#B8531E]" aria-hidden="true" />
                      <span>Generate</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Fixed AED Discount (1 Guest) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={5000}
                    value={scratchRewardForm.discountAed}
                    onChange={(e) =>
                      setScratchRewardForm((p) => ({ ...p, discountAed: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Draw Weight (Probability)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={scratchRewardForm.weight}
                    onChange={(e) =>
                      setScratchRewardForm((p) => ({ ...p, weight: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                    Max Total Redemptions
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={scratchRewardForm.maxTotalUses}
                    onChange={(e) =>
                      setScratchRewardForm((p) => ({ ...p, maxTotalUses: e.target.value }))
                    }
                    placeholder="Unlimited"
                    className="mt-1 w-full rounded-lg border border-[#D2C0A4] bg-[#FAF7F2] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-[#141210] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={scratchRewardForm.isActive}
                      onChange={(e) =>
                        setScratchRewardForm((p) => ({ ...p, isActive: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#B8531E]"
                    />
                    <span>Active in Scratch Pool</span>
                  </label>
                </div>
              </div>

              <div className="border-t border-[#E5DAC8] pt-4">
                <span className="block font-semibold uppercase tracking-wider text-[#5D554B]">
                  Eligible Packages (Leave all unchecked for ALL safari packages)
                </span>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 max-h-40 overflow-y-auto rounded-lg border border-[#E5DAC8] bg-[#FAF7F2] p-3">
                  {packages.map((pkg) => {
                    const checked = scratchRewardForm.eligiblePackageIds.includes(pkg.id);
                    return (
                      <label
                        key={pkg.id}
                        className="flex items-center gap-2 text-[11px] text-[#141210] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setScratchRewardForm((p) => ({
                              ...p,
                              eligiblePackageIds: checked
                                ? p.eligiblePackageIds.filter((id) => id !== pkg.id)
                                : [...p.eligiblePackageIds, pkg.id],
                            }))
                          }
                          className="h-3.5 w-3.5 accent-[#B8531E]"
                        />
                        <span className="truncate">{pkg.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E5DAC8] pt-4">
                <button
                  type="button"
                  onClick={() => setScratchEditorOpen(false)}
                  className="rounded-lg border border-[#D2C0A4] px-5 py-2.5 text-xs font-semibold text-[#141210] hover:bg-[#FAF7F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingScratchReward}
                  className="rounded-lg bg-[#B8531E] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#943F13] cursor-pointer disabled:opacity-60"
                >
                  {savingScratchReward
                    ? 'Saving…'
                    : scratchRewardForm.id
                    ? 'Save Coupon'
                    : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
