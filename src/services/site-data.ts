import { BUSINESS_CONFIG, buildBusinessWhatsAppUrl } from '../config/business.js';
import { CONTACT_CONFIG } from '../config/contact-config';
import { GALLERY_LIST } from '../config/image-config';
import { SAFARI_PACKAGES } from '../config/package-data';
import { DEMONSTRATION_REVIEWS } from '../config/reviews-config';
import { CONFIGURED_OFFERS, GENERAL_FAQS } from '../config/website-config';
import {
  CustomerReview,
  ManagedFaq,
  ManagedGalleryAsset,
  ManagedOffer,
  ManagedSafariPackage,
  ReviewStats,
  SiteSettings,
  SupportConversation,
} from '../types/site';

const REVIEWS_STORAGE_KEY = 'ddst_guest_reviews_v2';
const LEGACY_REVIEWS_STORAGE_KEY = 'ddst_demo_reviews_v1';
const REVIEW_COOLDOWN_KEY = 'ddst_review_last_submit_v1';
const CONVERSATION_STORAGE_KEY = 'ddst_support_conversation_v1';

export function isValidHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidReviewPhotoSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  return isValidHttpUrl(trimmed);
}

export function computeReviewStats(reviews: CustomerReview[]): ReviewStats {
  const genuineReviews = reviews.filter((r) => !r.isDemonstration);
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of genuineReviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    counts[clamped] += 1;
    sum += clamped;
  }
  const totalCount = genuineReviews.length;
  const averageRating = totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;
  return { totalCount, averageRating, counts };
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  ...CONTACT_CONFIG,
  logoUrl: '',
  announcementEnabled: Boolean(BUSINESS_CONFIG.announcementEnabled),
  announcementText: BUSINESS_CONFIG.announcementText || '',
  announcementLink: BUSINESS_CONFIG.announcementLink || '/packages',
  heroEyebrow: '',
  heroHeadlineLine1: '',
  heroHeadlineLine2: '',
  heroSupporting: '',
  childMinAge: BUSINESS_CONFIG.childPricing?.childMinAge ?? 1,
  childFreeMaxAge: BUSINESS_CONFIG.childPricing?.childFreeMaxAge ?? 5,
  childMaxAge: BUSINESS_CONFIG.childPricing?.childMaxAge ?? 5,
  childDiscountPercentage: BUSINESS_CONFIG.childPricing?.childDiscountPercentage ?? 0,
  googleReviewUrl: BUSINESS_CONFIG.googleReviewUrl || '',
};

export const DEFAULT_MANAGED_PACKAGES: ManagedSafariPackage[] = SAFARI_PACKAGES.map(
  (pkg, index) => ({
    ...pkg,
    isPublished: true,
    sortOrder: (index + 1) * 10,
    ogImage: pkg.coverImage,
  })
);

export const DEFAULT_MANAGED_GALLERY: ManagedGalleryAsset[] = GALLERY_LIST.map((item, index) => ({
  ...item,
  sortOrder: (index + 1) * 10,
  isPublished: true,
}));

export const DEFAULT_MANAGED_OFFERS: ManagedOffer[] = CONFIGURED_OFFERS.map((offer, index) => ({
  ...offer,
  sortOrder: (index + 1) * 10,
  isPublished: true,
}));

export const DEFAULT_MANAGED_FAQS: ManagedFaq[] = GENERAL_FAQS.map((faq, index) => ({
  id: `faq-general-${index + 1}`,
  question: faq.question,
  answer: faq.answer,
  category: 'general',
  sortOrder: (index + 1) * 10,
  isPublished: true,
}));

export function buildDynamicWhatsAppUrl(
  settings?: Partial<SiteSettings>,
  customMessage?: string
): string {
  const rawNumber = settings?.whatsappNumber?.replace(/\D/g, '');
  if (rawNumber && rawNumber.length >= 7) {
    const msg =
      customMessage ||
      settings?.whatsappDefaultMessage ||
      BUSINESS_CONFIG.whatsappDefaultMessage ||
      '';
    return `https://wa.me/${rawNumber}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
  }
  return buildBusinessWhatsAppUrl(customMessage);
}

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : undefined);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export const localSiteService = {
  loadReviews(): CustomerReview[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return (parsed as CustomerReview[]).filter((r) => !r.isDemonstration);
        }
      }
      const legacyRaw = window.localStorage.getItem(LEGACY_REVIEWS_STORAGE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed)) {
          return (parsed as (CustomerReview & { status?: string })[]).filter(
            (r) => (!r.status || r.status === 'approved') && !r.isDemonstration
          );
        }
      }
      return [];
    } catch {
      return [];
    }
  },

  async submitCustomerReview(params: {
    customerName: string;
    rating: number;
    reviewText: string;
    bookingReference?: string;
    packageId?: string;
    packageName?: string;
    travelDate?: string;
    travelerType?: string;
    photoFile?: File | null;
    honeypot?: string;
  }): Promise<{ ok: boolean; review?: CustomerReview; isVerifiedBooking: boolean; error?: string }> {
    if (params.honeypot && params.honeypot.trim().length > 0) {
      return { ok: false, isVerifiedBooking: false, error: 'Submission blocked.' };
    }

    const cleanName = params.customerName.trim();
    const cleanText = params.reviewText.trim();
    const rating = Math.round(Number(params.rating));

    if (cleanName.length < 2 || cleanName.length > 80) {
      return {
        ok: false,
        isVerifiedBooking: false,
        error: 'Please enter your name (2–80 characters).',
      };
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return {
        ok: false,
        isVerifiedBooking: false,
        error: 'Please select a star rating from 1 to 5.',
      };
    }
    if (cleanText.length < 15 || cleanText.length > 2000) {
      return {
        ok: false,
        isVerifiedBooking: false,
        error: 'Please write a review between 15 and 2,000 characters.',
      };
    }
    if (/https?:\/\/|www\.|<[^>]+>/i.test(cleanText) || /<[^>]+>/.test(cleanName)) {
      return {
        ok: false,
        isVerifiedBooking: false,
        error: 'Links and HTML tags are not permitted inside customer reviews.',
      };
    }

    try {
      const lastSubmit = Number(window.localStorage.getItem(REVIEW_COOLDOWN_KEY) || 0);
      if (lastSubmit > 0 && Date.now() - lastSubmit < 30000) {
        return {
          ok: false,
          isVerifiedBooking: false,
          error: 'Please wait a moment before submitting another review.',
        };
      }
    } catch {
      // Ignore storage availability
    }

    let photoUrl: string | undefined;
    if (params.photoFile) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(params.photoFile.type)) {
        return {
          ok: false,
          isVerifiedBooking: false,
          error: 'Please upload a JPG, PNG, or WebP photo.',
        };
      }
      if (params.photoFile.size > 3 * 1024 * 1024) {
        return {
          ok: false,
          isVerifiedBooking: false,
          error: 'Photo exceeds the 3 MB size limit.',
        };
      }
      photoUrl = await readFileAsDataUrl(params.photoFile);
    }

    const cleanRef = params.bookingReference?.trim().toUpperCase() || undefined;
    const isVerifiedBooking = Boolean(cleanRef && /^DDST-[A-Z0-9-]{4,}$/.test(cleanRef));

    const cleanTravelDate = params.travelDate?.trim() || undefined;
    const cleanTravelerType = params.travelerType?.trim() || undefined;

    const record: CustomerReview = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      customerName: cleanName,
      rating,
      reviewText: cleanText,
      bookingReference: cleanRef,
      packageId: params.packageId || undefined,
      packageName: params.packageName || undefined,
      travelDate: cleanTravelDate,
      travelerType: cleanTravelerType,
      photoUrl,
      isVerifiedBooking,
      isDemonstration: false,
      createdAt: new Date().toISOString(),
    };

    try {
      const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
      const existingLocal = raw && Array.isArray(JSON.parse(raw)) ? (JSON.parse(raw) as CustomerReview[]) : [];
      window.localStorage.setItem(
        REVIEWS_STORAGE_KEY,
        JSON.stringify([record, ...existingLocal].slice(0, 50))
      );
      window.localStorage.setItem(REVIEW_COOLDOWN_KEY, String(Date.now()));
    } catch {
      // Ignore quota errors
    }

    return { ok: true, review: record, isVerifiedBooking };
  },

  loadSupportConversation(): SupportConversation | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(CONVERSATION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SupportConversation) : null;
    } catch {
      return null;
    }
  },

  saveSupportConversation(conversation: SupportConversation): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CONVERSATION_STORAGE_KEY, JSON.stringify(conversation));
    } catch {
      // Ignore storage errors
    }
  },

  clearSupportConversation(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(CONVERSATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};
