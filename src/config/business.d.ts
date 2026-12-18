export interface BusinessSocialLinks {
  instagram: string;
  facebook: string;
  youtube: string;
  tiktok: string;
}

export interface BusinessChildPricingConfig {
  childMinAge: number;
  childFreeMaxAge: number;
  childMaxAge: number;
  childDiscountPercentage: number;
}

export interface PackagePriceConfig {
  name?: string;
  originalPriceAed: number;
  discountedPriceAed?: number | null;
  discountPercentage: number;
  privateVehiclePrice?: number;
}

export interface ResolvedPackagePriceConfig {
  originalPriceAed: number;
  discountedPriceAed: number;
  discountPercentage: number;
  privateVehiclePrice?: number;
}

export interface BusinessConfig {
  businessName: string;
  brandName: string;
  shortBrandName: string;
  tagline: string;
  websiteUrl: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  whatsappDefaultMessage: string;
  phoneNumber: string;
  phoneDisplay: string;
  businessEmail: string;
  bookingContactName: string;
  businessAddress: string;
  locationLabel: string;
  operatingHours: string;
  googleSiteVerification?: string;
  googleReviewUrl?: string;
  socialLinks: BusinessSocialLinks;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink: string;
  childPricing: BusinessChildPricingConfig;
  packagePrices: Record<string, PackagePriceConfig>;
  addOnPrices: Record<string, number>;
}

export declare const BUSINESS_CONFIG: BusinessConfig;
export declare function getCleanWhatsAppNumber(rawNumber?: string): string;
export declare function buildBusinessWhatsAppUrl(customMessage?: string): string;
export declare function resolvePackagePriceConfig(
  pkgId: string,
  fallback?: Partial<PackagePriceConfig>
): ResolvedPackagePriceConfig;
