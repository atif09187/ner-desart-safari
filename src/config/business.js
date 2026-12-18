/**
 * CENTRAL BUSINESS CONFIGURATION FILE (src/config/business.js)
 * ------------------------------------------------------------
 * Update your Dubai Desert Safari contact numbers, WhatsApp number, Gmail/email,
 * social links, child pricing defaults, AND all package prices/discounts in THIS ONE FILE.
 *
 * All pages, package cards, offers, booking price calculator, headers, footers,
 * WhatsApp widgets, and SEO metadata automatically read from this single file.
 *
 * HOW TO EDIT PACKAGE PRICES:
 * - originalPriceAed   : Original price (cut hone se pehle wala rate, e.g. 250)
 * - discountedPriceAed : Final / cut selling price in AED (e.g. 115).
 *                        (Tip: Agar aap discountedPriceAed ki jagah `null` likh dein,
 *                         toh system khud originalPriceAed aur discountPercentage se
 *                         cut price calculate kar lega!)
 * - discountPercentage : Discount % badge (e.g. 54)
 * - privateVehiclePrice: Optional Private 4x4 upgrade / vehicle rate (jahan applicable ho)
 */
export const BUSINESS_CONFIG = {
  businessName: 'Dubai Desert Safari Tours',
  brandName: 'Dubai Desert Safari Tours',
  shortBrandName: 'Dubai Desert Safari',
  tagline: 'Luxury Dunes & Arabian Adventures',
  websiteUrl: 'https://dubaidesertsafaritours.com',

  // Official WhatsApp number (include country code without '+' or spaces for wa.me links)
  whatsappNumber: '971563397010',
  whatsappDisplay: '+971 56 339 7010',
  whatsappDefaultMessage:
    'Hello Dubai Desert Safari Tours, I would like information about booking a desert safari experience.',

  // Direct phone & Gmail/email contact
  phoneNumber: '+971563397010',
  phoneDisplay: '+971 56 339 7010',
  businessEmail: 'reservations@dubaidesertsafaritours.com',

  // Business contact & location details
  bookingContactName: 'Reservations Team',
  businessAddress: 'Lahbab Red Dunes & Dubai Desert Conservation Corridor, Dubai, UAE',
  locationLabel: 'Lahbab Red Dunes & Dubai Desert Conservation Corridor, Dubai, UAE',
  operatingHours: 'Daily, 06:00 – 23:00 GST',

  // Optional external verification / Google review profile link
  googleSiteVerification: '',
  googleReviewUrl: '',

  // Social media profiles
  socialLinks: {
    instagram: 'https://instagram.com/dubaidesertsafaritours',
    facebook: 'https://facebook.com/dubaidesertsafaritours',
    youtube: 'https://youtube.com/@dubaidesertsafaritours',
    tiktok: 'https://tiktok.com/@dubaidesertsafaritours',
  },

  // Global announcement bar (set announcementEnabled: true to display banner above header)
  announcementEnabled: false,
  announcementText: '',
  announcementLink: '/packages',

  // Default child pricing policy used across packages & booking calculator
  childPricing: {
    childMinAge: 1,
    childFreeMaxAge: 5,
    childMaxAge: 5,
    childDiscountPercentage: 0,
  },

  // =========================================================================
  // ALL PACKAGE PRICES & DISCOUNTS (EDIT ANY PACKAGE RATE HERE IN ONE PLACE)
  // =========================================================================
  packagePrices: {
    'pkg-evening-safari': {
      name: 'Evening Desert Safari Dubai with BBQ Dinner',
      originalPriceAed: 250,
      discountedPriceAed: 115,
      discountPercentage: 54,
      privateVehiclePrice: 1150,
    },
    'pkg-vip-safari': {
      name: 'VIP Evening Desert Safari with BBQ Dinner',
      originalPriceAed: 320,
      discountedPriceAed: 150,
      discountPercentage: 53,
      privateVehiclePrice: 1450,
    },
    'pkg-evening-quad-safari': {
      name: 'Evening Desert Safari Dubai with Quad Bike',
      originalPriceAed: 460,
      discountedPriceAed: 220,
      discountPercentage: 52,
      privateVehiclePrice: 1750,
    },
    'pkg-vip-evening-quad-safari': {
      name: 'VIP Evening Desert Safari with Quad Bike',
      originalPriceAed: 540,
      discountedPriceAed: 250,
      discountPercentage: 54,
      privateVehiclePrice: 1950,
    },
    'pkg-evening-buggy-2seater': {
      name: 'Evening Desert Safari with 2-Seater Dune Buggy',
      originalPriceAed: 1700,
      discountedPriceAed: 830,
      discountPercentage: 51,
    },
    'pkg-morning-safari': {
      name: 'Morning Desert Safari',
      originalPriceAed: 300,
      discountedPriceAed: 140,
      discountPercentage: 53,
      privateVehiclePrice: 950,
    },
    'pkg-morning-camel-safari': {
      name: 'Morning Desert Safari with Camel Trekking',
      originalPriceAed: 360,
      discountedPriceAed: 170,
      discountPercentage: 53,
      privateVehiclePrice: 1090,
    },
    'pkg-morning-quad-safari': {
      name: 'Morning Desert Safari with Quad Bike',
      originalPriceAed: 440,
      discountedPriceAed: 210,
      discountPercentage: 52,
      privateVehiclePrice: 1290,
    },
    'pkg-overnight-safari': {
      name: 'Overnight Desert Safari',
      originalPriceAed: 460,
      discountedPriceAed: 414,
      discountPercentage: 10,
      privateVehiclePrice: 2200,
    },
    'pkg-private-dune-bashing': {
      name: 'Private Dune Bashing',
      originalPriceAed: 1300,
      discountedPriceAed: 640,
      discountPercentage: 51,
      privateVehiclePrice: 640,
    },
    'pkg-private-bbq-safari': {
      name: 'Private Desert Safari with BBQ Dinner',
      originalPriceAed: 1700,
      discountedPriceAed: 830,
      discountPercentage: 51,
      privateVehiclePrice: 830,
    },
    'pkg-luxury-private-safari': {
      name: 'Luxury Private, All Inclusive',
      originalPriceAed: 3000,
      discountedPriceAed: 1480,
      discountPercentage: 51,
      privateVehiclePrice: 1480,
    },
    'pkg-premium-safari': {
      name: 'Premium Desert Safari',
      originalPriceAed: 490,
      discountedPriceAed: 441,
      discountPercentage: 10,
      privateVehiclePrice: 2100,
    },
    'exp-quad-biking': {
      name: 'Quad Biking Dubai',
      originalPriceAed: 260,
      discountedPriceAed: 234,
      discountPercentage: 10,
    },
    'exp-dune-buggy': {
      name: '2-Seater Dune Buggy Dubai',
      originalPriceAed: 1300,
      discountedPriceAed: 630,
      discountPercentage: 52,
    },
    'exp-camel-riding': {
      name: 'Camel Riding Trek',
      originalPriceAed: 240,
      discountedPriceAed: 240,
      discountPercentage: 0,
    },
    'exp-sandboarding': {
      name: 'Desert Sandboarding',
      originalPriceAed: 185,
      discountedPriceAed: 185,
      discountPercentage: 0,
    },
  },

  // Optional add-on prices in AED
  addOnPrices: {
    'quad-30': 160,
    'buggy-60': 550,
    'vip-table': 110,
    'private-transfer': 480,
  },
};

export function getCleanWhatsAppNumber(rawNumber = BUSINESS_CONFIG.whatsappNumber) {
  return String(rawNumber || '').replace(/[^\d]/g, '');
}

export function buildBusinessWhatsAppUrl(customMessage = BUSINESS_CONFIG.whatsappDefaultMessage) {
  const cleanNumber = getCleanWhatsAppNumber();
  const text = encodeURIComponent(customMessage || BUSINESS_CONFIG.whatsappDefaultMessage);
  return `https://wa.me/${cleanNumber}?text=${text}`;
}

export function resolvePackagePriceConfig(pkgId, fallback = {}) {
  const entry = BUSINESS_CONFIG.packagePrices?.[pkgId];
  if (!entry) {
    return {
      originalPriceAed: fallback.originalPriceAed ?? 0,
      discountedPriceAed: fallback.discountedPriceAed,
      discountPercentage: fallback.discountPercentage ?? 0,
      privateVehiclePrice: fallback.privateVehiclePrice,
    };
  }

  const originalPriceAed = Number(entry.originalPriceAed ?? fallback.originalPriceAed ?? 0);
  const rawDiscount = Math.max(0, Math.min(90, Number(entry.discountPercentage ?? fallback.discountPercentage ?? 0)));
  const hasExplicitCutPrice =
    entry.discountedPriceAed !== null &&
    entry.discountedPriceAed !== undefined &&
    Number.isFinite(Number(entry.discountedPriceAed));

  const discountedPriceAed = hasExplicitCutPrice
    ? Math.max(0, Number(entry.discountedPriceAed))
    : Math.round(originalPriceAed * (1 - rawDiscount / 100));

  const discountPercentage =
    hasExplicitCutPrice && originalPriceAed > 0
      ? Math.max(0, Math.round(((originalPriceAed - discountedPriceAed) / originalPriceAed) * 100))
      : rawDiscount;

  return {
    originalPriceAed,
    discountedPriceAed,
    discountPercentage,
    privateVehiclePrice:
      entry.privateVehiclePrice !== undefined ? Number(entry.privateVehiclePrice) : fallback.privateVehiclePrice,
  };
}
