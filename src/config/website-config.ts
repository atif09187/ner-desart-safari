import { IMAGE_ASSETS } from './image-config';
import { resolvePackagePriceConfig } from './business.js';

const morningRate = resolvePackagePriceConfig('pkg-morning-safari', {
  originalPriceAed: 300,
  discountedPriceAed: 140,
  discountPercentage: 53,
});
const eveningRate = resolvePackagePriceConfig('pkg-evening-safari', {
  originalPriceAed: 250,
  discountedPriceAed: 115,
  discountPercentage: 54,
});
const vipRate = resolvePackagePriceConfig('pkg-vip-safari', {
  originalPriceAed: 320,
  discountedPriceAed: 150,
  discountPercentage: 53,
});
const privateBashingRate = resolvePackagePriceConfig('pkg-private-dune-bashing', {
  originalPriceAed: 1300,
  discountedPriceAed: 640,
  discountPercentage: 51,
});
const privateBbqRate = resolvePackagePriceConfig('pkg-private-bbq-safari', {
  originalPriceAed: 1700,
  discountedPriceAed: 830,
  discountPercentage: 51,
});
const luxuryPrivateRate = resolvePackagePriceConfig('pkg-luxury-private-safari', {
  originalPriceAed: 3000,
  discountedPriceAed: 1480,
  discountPercentage: 51,
});
const buggy2SeaterRate = resolvePackagePriceConfig('exp-dune-buggy', {
  originalPriceAed: 1300,
  discountedPriceAed: 630,
  discountPercentage: 52,
});
const eveningBuggyRate = resolvePackagePriceConfig('pkg-evening-buggy-2seater', {
  originalPriceAed: 1700,
  discountedPriceAed: 830,
  discountPercentage: 51,
});

export interface SpecialOffer {
  id: string;
  slug?: string;
  badge: string;
  title: string;
  subtitle: string;
  description?: string;
  packageId: string;
  packageSlug: string;
  discountPercentage: number;
  originalPriceAed: number;
  discountedPriceAed: number;
  expiryDate: string;
  couponCode?: string;
  offerType?: 'percentage' | 'fixed_amount' | 'bogo_adults' | 'custom';
  discountValue?: number;
  fixedDiscountAed?: number;
  discountScope?: 'single_guest' | 'booking_total';
  maxDiscountAed?: number | null;
  promoUnitPriceAed?: number;
  bogoEligibleTarget?: 'adults' | 'none';
  bogoGroupSize?: number;
  minAdults?: number;
  minGuests?: number;
  maxGuests?: number | null;
  minBookingAmountAed?: number;
  allowedPackageIds?: string[];
  excludedPackageIds?: string[];
  applicableTravelDays?: number[];
  travelDateStart?: string | null;
  travelDateEnd?: string | null;
  requirePrivateVehicle?: boolean;
  startDate?: string;
  startAt?: string | null;
  endAt?: string | null;
  countdownMode?: 'fixed_deadline' | 'evergreen_visitor';
  countdownDurationValue?: number | null;
  countdownDurationUnit?: 'seconds' | 'minutes' | 'hours' | 'days' | null;
  timerVersion?: number;
  bannerImageUrl?: string | null;
  ctaLabel?: string;
  ctaUrl?: string | null;
  displayPositions?: Array<
    'announcement_bar' | 'hero_banner' | 'offers_grid' | 'booking_auto' | 'eligibility_checker'
  >;
  status?: 'draft' | 'scheduled' | 'active' | 'paused' | 'expired' | 'archived';
  priority?: number;
  autoApply?: boolean;
  stackable?: boolean;
  maxTotalUses?: number | null;
  currentUses?: number;
  perCustomerLimit?: number;
  isActive?: boolean;
}

// Video Experiences module intentionally disabled; restore a VideoExperienceItem[] export here if re-enabled in the future.

export interface ExperienceHighlight {
  id: string;
  indexLabel: string;
  title: string;
  routePath: string;
  description: string;
  image: string;
  alt: string;
}

export interface HomepageCategoryCard {
  id: string;
  categoryParam: 'morning' | 'evening' | 'private' | 'buggy';
  eyebrow: string;
  title: string;
  timingSummary: string;
  description: string;
  highlights: string[];
  startingPriceAed: number;
  originalPriceAed?: number;
  unitLabel: string;
  packageCountLabel: string;
  routePath: string;
  exploreLabel: string;
  image: string;
  alt: string;
}

export const HOMEPAGE_CATEGORY_CARDS: HomepageCategoryCard[] = [
  {
    id: 'cat-morning-safari',
    categoryParam: 'morning',
    eyebrow: 'Morning Tours',
    title: 'Morning Safari',
    timingSummary: 'Approx. 4 Hours · Pickup 7:30 AM – 8:00 AM',
    description:
      'Lahbab Red Dunes 4x4 dune bashing, sandboarding, high dune photos, Camel Trekking, and Quad Bike morning tours.',
    highlights: [
      'Morning Desert Safari',
      'With Camel Trekking',
      'With 30-Min Quad Bike',
    ],
    startingPriceAed: morningRate.discountedPriceAed,
    originalPriceAed: morningRate.originalPriceAed,
    unitLabel: 'per person',
    packageCountLabel: '3 Packages',
    routePath: '/packages?category=morning',
    exploreLabel: 'Explore Morning Safari',
    image: IMAGE_ASSETS.morningSandboard.src,
    alt: 'Morning Desert Safari Dubai sandboarding across bright red dunes',
  },
  {
    id: 'cat-evening-safari',
    categoryParam: 'evening',
    eyebrow: 'Sunset & BBQ Camp',
    title: 'Evening Safari',
    timingSummary: '6–8 Hours · Pickup 1:00 PM – 1:30 PM',
    description:
      'Our classic Lahbab Red Dunes sunset expeditions with camel rides, BBQ dinner, live shows, VIP seating, Quad Bike, or 2-Seater Buggy.',
    highlights: [
      'Standard & VIP BBQ Safaris',
      'Quad Bike Evening Packages',
      '2-Seater Dune Buggy Safari',
    ],
    startingPriceAed: eveningRate.discountedPriceAed,
    originalPriceAed: eveningRate.originalPriceAed,
    unitLabel: 'per person',
    packageCountLabel: '5 Packages',
    routePath: '/packages?category=evening',
    exploreLabel: 'Explore Evening Safari',
    image: IMAGE_ASSETS.eveningSunset.src,
    alt: '4x4 Land Cruiser cresting sunset red sand dunes in Dubai',
  },
  {
    id: 'cat-private-safari',
    categoryParam: 'private',
    eyebrow: 'Exclusive 4x4 SUV',
    title: 'Private Safari',
    timingSummary: 'Flexible · Up to 6 Guests Per Vehicle',
    description:
      'Dedicated private Land Cruiser or Nissan Patrol for up to 6 guests—choose Private Dune Bashing, BBQ Dinner, or All-Inclusive Luxury.',
    highlights: [
      `Private Dune Bashing (AED ${privateBashingRate.discountedPriceAed.toLocaleString('en-US')})`,
      `Private Safari + BBQ (AED ${privateBbqRate.discountedPriceAed.toLocaleString('en-US')})`,
      `Luxury All-Inclusive (AED ${luxuryPrivateRate.discountedPriceAed.toLocaleString('en-US')})`,
    ],
    startingPriceAed: privateBashingRate.discountedPriceAed,
    originalPriceAed: privateBashingRate.originalPriceAed,
    unitLabel: 'per vehicle',
    packageCountLabel: '3 Packages',
    routePath: '/packages?category=private',
    exploreLabel: 'Explore Private Safari',
    image: IMAGE_ASSETS.heroDunes.src,
    alt: 'Exclusive white 4x4 safari SUV on Dubai red desert ridge',
  },
  {
    id: 'cat-dune-buggy',
    categoryParam: 'buggy',
    eyebrow: '1000cc Open-Dune Drive',
    title: 'Dune Buggy',
    timingSummary: 'Approx. 3 Hours (30-Min Drive) · 4x4 Transfer',
    description:
      'Self-drive 1000cc roll-caged desert dune buggies across tall red sand bowls with full-face helmet, harness gear, and convoy marshal.',
    highlights: [
      `2-Seater Buggy (AED ${buggy2SeaterRate.discountedPriceAed.toLocaleString('en-US')})`,
      `Evening Safari + Buggy (AED ${eveningBuggyRate.discountedPriceAed.toLocaleString('en-US')})`,
      '4x4 Hotel Transfer Included',
    ],
    startingPriceAed: buggy2SeaterRate.discountedPriceAed,
    originalPriceAed: buggy2SeaterRate.originalPriceAed,
    unitLabel: 'per buggy (2 people)',
    packageCountLabel: '2 Packages',
    routePath: '/packages?category=buggy',
    exploreLabel: 'Explore Dune Buggy',
    image: IMAGE_ASSETS.quadBuggy.src,
    alt: 'Self-drive dune buggy kicking up fine red desert sand in Dubai',
  },
];

export const EXPERIENCE_HIGHLIGHTS: ExperienceHighlight[] = [
  {
    id: 'dune-bashing',
    indexLabel: '01',
    title: 'Dune Bashing',
    routePath: '/evening-safari',
    description:
      'Controlled 4x4 Land Cruiser-class drives across sweeping Lahbab crimson ridges with licensed desert marshals.',
    image: IMAGE_ASSETS.eveningSunset.src,
    alt: IMAGE_ASSETS.eveningSunset.alt,
  },
  {
    id: 'quad-biking',
    indexLabel: '02',
    title: 'Quad Biking',
    routePath: '/quad-biking',
    description:
      'Self-drive automatic quad bike loops through open red sand corridors with full helmet, goggles, and trail guide.',
    image: IMAGE_ASSETS.quadSolo.src,
    alt: IMAGE_ASSETS.quadSolo.alt,
  },
  {
    id: 'dune-buggy',
    indexLabel: '03',
    title: 'Dune Buggy',
    routePath: '/dune-buggy',
    description:
      '1000cc roll-caged side-by-side buggies built for tall slipfaces, offered in 2-seater and 4-seater configurations.',
    image: IMAGE_ASSETS.duneBuggyHero.src,
    alt: IMAGE_ASSETS.duneBuggyHero.alt,
  },
  {
    id: 'camel-riding',
    indexLabel: '04',
    title: 'Camel Riding',
    routePath: '/camel-riding',
    description:
      'Unhurried handler-led camel caravans moving along golden ridges during soft morning or sunset light.',
    image: IMAGE_ASSETS.camelCaravan.src,
    alt: IMAGE_ASSETS.camelCaravan.alt,
  },
  {
    id: 'sandboarding',
    indexLabel: '05',
    title: 'Sandboarding',
    routePath: '/sandboarding',
    description:
      'Waxed sandboards ready for standing or seated descents down fine, silky desert slopes.',
    image: IMAGE_ASSETS.morningSandboard.src,
    alt: IMAGE_ASSETS.morningSandboard.alt,
  },
  {
    id: 'bbq-dinner',
    indexLabel: '06',
    title: 'BBQ Dinner',
    routePath: '/vip-safari',
    description:
      'Live charcoal grills serving marinated kebabs, grilled chicken, fresh salads, mezze, dates, and Arabic sweets.',
    image: IMAGE_ASSETS.bbqFeast.src,
    alt: IMAGE_ASSETS.bbqFeast.alt,
  },
  {
    id: 'desert-camp',
    indexLabel: '07',
    title: 'Desert Camp',
    routePath: '/overnight-safari',
    description:
      'Lantern-lit woven majlis lounges nestled between dunes for evening relaxation or overnight stargazing.',
    image: IMAGE_ASSETS.overnightCamp.src,
    alt: IMAGE_ASSETS.overnightCamp.alt,
  },
  {
    id: 'live-entertainment',
    indexLabel: '08',
    title: 'Live Entertainment',
    routePath: '/premium-safari',
    description:
      'Traditional Tanoura spinning performances, captivating fire showcases, and ambient evening acoustics under open skies.',
    image: IMAGE_ASSETS.tanouraShow.src,
    alt: IMAGE_ASSETS.tanouraShow.alt,
  },
];

export const WHY_CHOOSE_US = [
  {
    number: '01',
    title: 'Experienced Desert Safari Drivers',
    description:
      'Tours are led by trained, licensed off-road safari marshals familiar with Lahbab dune terrain and seasonal sand conditions.',
  },
  {
    number: '02',
    title: 'Safety-Focused Experiences',
    description:
      'Roll-cage equipped 4x4 SUVs, pre-departure tire deflation checks, seatbelts for every passenger, and dedicated activity briefings.',
  },
  {
    number: '03',
    title: 'Convenient Pickup Options',
    description:
      'Door-to-door air-conditioned pickup and drop-off from Dubai hotels, residences, and cruise terminals, or private SUV upgrades.',
  },
  {
    number: '04',
    title: 'Different Safari Packages',
    description:
      'Choose shared evening safaris, crisp morning runs, private Land Cruiser tours, VIP table service, or overnight desert camps.',
  },
  {
    number: '05',
    title: 'Professional Customer Support',
    description:
      'Direct reservation assistance via WhatsApp, email, and live concierge chat for itinerary adjustments and group requests.',
  },
  {
    number: '06',
    title: 'Memorable Desert Adventures',
    description:
      'Thoughtfully paced itineraries that balance high-dune adrenaline with quiet sunset views and authentic Arabian hospitality.',
  },
];

export const CONFIGURED_OFFERS: SpecialOffer[] = [
  {
    id: 'offer-evening-seasonal',
    badge: 'Featured Safari Rate',
    title: 'Evening Desert Safari Dubai with BBQ Dinner',
    subtitle: 'Free Dubai hotel pickup (1:00 PM – 1:30 PM), Lahbab dune bashing & BBQ buffet dinner.',
    packageId: 'pkg-evening-safari',
    packageSlug: '/evening-safari',
    discountPercentage: eveningRate.discountPercentage,
    originalPriceAed: eveningRate.originalPriceAed,
    discountedPriceAed: eveningRate.discountedPriceAed,
    expiryDate: '2026-12-31',
    offerType: 'custom',
    promoUnitPriceAed: eveningRate.discountedPriceAed,
    isActive: false,
  },
  {
    id: 'offer-vip-majlis',
    badge: 'VIP Evening Rate',
    title: 'VIP Evening Desert Safari with BBQ Dinner',
    subtitle: 'VIP sofa seating, unlimited refreshments throughout the evening & Lahbab dune bashing.',
    packageId: 'pkg-vip-safari',
    packageSlug: '/vip-safari',
    discountPercentage: vipRate.discountPercentage,
    originalPriceAed: vipRate.originalPriceAed,
    discountedPriceAed: vipRate.discountedPriceAed,
    expiryDate: '2026-12-31',
    offerType: 'custom',
    promoUnitPriceAed: vipRate.discountedPriceAed,
    isActive: false,
  },
  {
    id: 'offer-morning-explorer',
    badge: 'Morning Safari Rate',
    title: 'Morning Desert Safari',
    subtitle: '7:30–8:00 AM Dubai hotel pickup, Lahbab Red Dunes bashing, sandboarding & high dune photo stop.',
    packageId: 'pkg-morning-safari',
    packageSlug: '/morning-safari',
    discountPercentage: morningRate.discountPercentage,
    originalPriceAed: morningRate.originalPriceAed,
    discountedPriceAed: morningRate.discountedPriceAed,
    expiryDate: '2026-12-31',
    offerType: 'custom',
    promoUnitPriceAed: morningRate.discountedPriceAed,
    isActive: false,
  },
];

export const GENERAL_FAQS = [
  {
    question: 'What should I wear for a Dubai Desert Safari?',
    answer:
      'Wear breathable, comfortable clothing and open sandals or sneakers easy to shake sand out of. Between November and March, bring a light jacket or shawl for cooler evening desert temperatures.',
  },
  {
    question: 'Is hotel pickup and drop-off included?',
    answer:
      'All Safari Packages include round-trip 4x4 pickup and drop-off from hotels, residences, and cruise terminals across Dubai. Standalone quad biking can be booked with or without transfers.',
  },
  {
    question: 'Are vegetarian or vegan dinner options served at the desert camp?',
    answer:
      'Yes. Our evening BBQ buffets and VIP tableside menus feature grilled vegetables, falafel, hummus, fresh salads, flatbreads, rice dishes, and fruit alongside grilled meats.',
  },
  {
    question: 'How far in advance should we reserve?',
    answer:
      'We recommend booking at least 24 hours ahead—especially for Private 4x4 vehicles, Overnight Camps, and Sunset Dune Buggy slots during peak winter months (October–April).',
  },
  {
    question: 'Can I modify or cancel my reservation?',
    answer:
      'Free date modifications or cancellations are supported up to 24 hours prior to scheduled pickup. See our Cancellation Policy page for full terms.',
  },
  {
    question: 'What are the child ticket prices and age rules?',
    answer:
      'Children aged 1–5 years join free of charge (and count toward physical vehicle seating capacity). Guests aged 6 and above receive regular applicable safari rates. Private 4x4 vehicles and 2-seater buggies are priced per vehicle within seating capacity.',
  },
  {
    question: 'How do online bookings and confirmation work?',
    answer:
      'Select your package, travel date, and guest counts to see an instant AED price breakdown, then click Send Booking via WhatsApp to submit your complete itinerary directly to our Dubai Reservations Desk.',
  },
];
