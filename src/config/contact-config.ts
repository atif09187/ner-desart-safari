import {
  BUSINESS_CONFIG,
  buildBusinessWhatsAppUrl,
  getCleanWhatsAppNumber,
  type BusinessSocialLinks,
} from './business.js';
import { getRuntimeSiteUrl } from '../lib/site-url';

export interface ContactConfig {
  brandName: string;
  businessName: string;
  shortBrandName: string;
  tagline: string;
  websiteUrl: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  whatsappDefaultMessage: string;
  businessEmail: string;
  phoneNumber: string;
  phoneDisplay: string;
  bookingContactName: string;
  businessAddress: string;
  locationLabel: string;
  operatingHours: string;
  googleSiteVerification?: string;
  googleReviewUrl?: string;
  socialLinks: BusinessSocialLinks;
}

const envGoogleVerification =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_GOOGLE_SITE_VERIFICATION) ||
  '';

export const CONTACT_CONFIG: ContactConfig = {
  brandName: BUSINESS_CONFIG.brandName || BUSINESS_CONFIG.businessName,
  businessName: BUSINESS_CONFIG.businessName,
  shortBrandName: BUSINESS_CONFIG.shortBrandName,
  tagline: BUSINESS_CONFIG.tagline,
  websiteUrl: getRuntimeSiteUrl(BUSINESS_CONFIG.websiteUrl),
  whatsappNumber: getCleanWhatsAppNumber(BUSINESS_CONFIG.whatsappNumber),
  whatsappDisplay: BUSINESS_CONFIG.whatsappDisplay,
  whatsappDefaultMessage: BUSINESS_CONFIG.whatsappDefaultMessage,
  businessEmail: BUSINESS_CONFIG.businessEmail,
  phoneNumber: BUSINESS_CONFIG.phoneNumber,
  phoneDisplay: BUSINESS_CONFIG.phoneDisplay,
  bookingContactName: BUSINESS_CONFIG.bookingContactName,
  businessAddress: BUSINESS_CONFIG.businessAddress || BUSINESS_CONFIG.locationLabel,
  locationLabel: BUSINESS_CONFIG.locationLabel || BUSINESS_CONFIG.businessAddress,
  operatingHours: BUSINESS_CONFIG.operatingHours,
  googleSiteVerification: envGoogleVerification || BUSINESS_CONFIG.googleSiteVerification || '',
  googleReviewUrl: BUSINESS_CONFIG.googleReviewUrl || '',
  socialLinks: {
    ...BUSINESS_CONFIG.socialLinks,
  },
};

export function buildWhatsAppUrl(customMessage?: string): string {
  return buildBusinessWhatsAppUrl(customMessage);
}

export { BUSINESS_CONFIG, getCleanWhatsAppNumber };
