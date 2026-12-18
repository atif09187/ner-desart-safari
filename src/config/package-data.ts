import { IMAGE_ASSETS } from './image-config';
import { BUSINESS_CONFIG, resolvePackagePriceConfig } from './business.js';

export interface PackageAddOn {
  id: string;
  name: string;
  description: string;
  priceAed: number;
  unitLabel: string;
}

export interface PackageFAQ {
  question: string;
  answer: string;
}

export interface SafariPackage {
  id: string;
  slug: string;
  routePath: string;
  category: 'safari' | 'experience';
  subCategory?: string;
  name: string;
  eyebrow: string;
  shortDescription: string;
  fullDescription: string;
  coverImage: string;
  coverAlt: string;
  galleryImages: { src: string; alt: string }[];
  duration: string;
  pickupTiming: string;
  pickupDetails: string;
  tourType?: string;
  location?: string;
  pricingModel?: 'per_person' | 'per_package' | 'per_vehicle';
  maxCapacity?: number;
  adultPrice: number;
  sellingPrice?: number;
  childPrice: number;
  childSellingPrice?: number;
  privateVehiclePrice?: number;
  includedPersons?: number;
  unitDisplayLabel?: string;
  discountPercentage: number;
  availability: 'Daily' | 'Morning Only' | 'Seasonal' | 'Limited';
  featured: boolean;
  cardHighlights: string[];
  includedActivities: string[];
  excludedActivities: string[];
  foodAndRefreshments: string[];
  itinerary?: { time: string; activity: string }[];
  importantInfo?: string[];
  addOns: PackageAddOn[];
  faqs: PackageFAQ[];
  seoSections?: { heading: string; body: string }[];
  seoTitle: string;
  seoDescription: string;
  pricingMode?: 'per_person' | 'fixed_package';
  fixedDiscountAed?: number;
  minGuests?: number;
  maxGuests?: number;
  requireChildAges?: boolean;
  childMinAge?: number;
  childFreeMaxAge?: number;
  childMaxAge?: number;
  childDiscountPercentage?: number;
}

export interface ChildPricingPolicyConfig {
  childMinAge?: number;
  childFreeMaxAge?: number;
  childMaxAge?: number;
  childDiscountPercentage?: number;
}

export function isFixedRatePackage(pkg: SafariPackage): boolean {
  return (
    pkg.pricingMode === 'fixed_package' ||
    pkg.pricingModel === 'per_vehicle' ||
    pkg.pricingModel === 'per_package' ||
    Boolean(pkg.includedPersons && pkg.includedPersons > 0)
  );
}

export function calculatePackagePricing(
  pkg: SafariPackage,
  globalDefaults?: ChildPricingPolicyConfig
) {
  const originalPrice = pkg.adultPrice;
  const finalPrice =
    pkg.sellingPrice !== undefined
      ? pkg.sellingPrice
      : Math.round(originalPrice * (1 - Math.max(0, Math.min(90, pkg.discountPercentage)) / 100));
  const discount =
    pkg.sellingPrice !== undefined && originalPrice > 0
      ? Math.max(0, Math.round(((originalPrice - finalPrice) / originalPrice) * 100))
      : Math.max(0, Math.min(90, pkg.discountPercentage));

  const childFreeMaxAge = Math.max(
    1,
    pkg.childFreeMaxAge ?? globalDefaults?.childFreeMaxAge ?? 5
  );
  const childMinAge = Math.max(
    1,
    pkg.childMinAge ?? globalDefaults?.childMinAge ?? 1
  );
  const childMaxAge = childFreeMaxAge;
  const childDiscountPercentage = 0;

  const isFixed = isFixedRatePackage(pkg);
  const childOriginalPrice = originalPrice;
  const childFinalPrice = finalPrice;

  const savings = Math.max(0, originalPrice - finalPrice);
  return {
    originalPrice,
    finalPrice,
    childOriginalPrice,
    childFinalPrice,
    childMinAge,
    childFreeMaxAge,
    childMaxAge,
    childDiscountPercentage,
    isFixedPackage: isFixed,
    discountPercentage: discount,
    hasDiscount: finalPrice < originalPrice && discount > 0,
    savings,
  };
}

export const SHARED_ADD_ONS: PackageAddOn[] = [
  {
    id: 'quad-30',
    name: '30-Minute Quad Bike Session',
    description: 'Guided open-dune quad ride with safety helmet and briefing.',
    priceAed: BUSINESS_CONFIG.addOnPrices?.['quad-30'] ?? 160,
    unitLabel: 'per rider',
  },
  {
    id: 'buggy-60',
    name: '60-Minute 2-Seater Dune Buggy',
    description: 'High-powered desert buggy tour with lead guide and goggles.',
    priceAed: BUSINESS_CONFIG.addOnPrices?.['buggy-60'] ?? 550,
    unitLabel: 'per buggy',
  },
  {
    id: 'vip-table',
    name: 'VIP Majlis Table Service',
    description: 'Reserved front-row lounge seating with tableside BBQ & beverage service.',
    priceAed: BUSINESS_CONFIG.addOnPrices?.['vip-table'] ?? 110,
    unitLabel: 'per guest',
  },
  {
    id: 'private-hotel-transfer',
    name: 'Luxury 4x4 Private Hotel Pickup & Drop-Off',
    description: 'Exclusive private Land Cruiser SUV pickup and return directly from your Dubai or Sharjah hotel.',
    priceAed: 180,
    unitLabel: 'per booking',
  },
  {
    id: 'private-transfer',
    name: 'Upgrade to Private 4x4 Vehicle',
    description: 'Dedicated SUV exclusively for your party (up to 6 guests).',
    priceAed: BUSINESS_CONFIG.addOnPrices?.['private-transfer'] ?? 480,
    unitLabel: 'per vehicle',
  },
];

const RAW_SAFARI_PACKAGES: SafariPackage[] = [
  {
    id: 'pkg-evening-safari',
    slug: 'evening-desert-safari',
    routePath: '/evening-safari',
    category: 'safari',
    subCategory: 'Evening Desert Safari',
    name: 'Evening Desert Safari Dubai with BBQ Dinner',
    eyebrow: 'Shared 4x4 Land Cruiser or Nissan Patrol',
    shortDescription:
      'Free Dubai hotel pickup in a shared 4x4, 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset stop, and BBQ buffet dinner with live shows.',
    fullDescription:
      'Discover the Lahbab red dunes aboard a shared 4x4 Land Cruiser or Nissan Patrol with complimentary hotel pickup anywhere in Dubai. This 7–8 hour desert excursion combines a 30-minute red dune bashing drive, sandboarding, and a sunset viewpoint stop with desert camp entry featuring a camel ride, henna painting, Arabic dress photography, shisha, chair-seated BBQ buffet dining, and live Belly Dance, Tanura, and fire shows.',
    coverImage: '/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg',
    coverAlt:
      '4x4 Land Cruiser dune bashing across Lahbab red dunes on an Evening Desert Safari Dubai with BBQ Dinner',
    galleryImages: [
      {
        src: '/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg',
        alt: 'Lahbab red sand dunes 4x4 safari drive before sunset in Dubai',
      },
      {
        src: '/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg',
        alt: 'BBQ buffet dinner with vegetarian and non-vegetarian dishes at Dubai desert camp',
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: 'Camel ride and sunset viewpoint photography stop during Evening Desert Safari Dubai',
      },
      {
        src: '/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg',
        alt: 'Evening desert camp illuminated with lanterns for Belly Dance, Tanura, and fire shows',
      },
    ],
    duration: '7–8 Hours',
    pickupTiming: 'Pickup 1:00 PM – 1:30 PM',
    pickupDetails: 'Free hotel pickup anywhere in Dubai (1:00 PM – 1:30 PM)',
    tourType: 'Shared 4x4 Land Cruiser or Nissan Patrol',
    adultPrice: 250,
    sellingPrice: 115,
    childPrice: 125,
    childSellingPrice: 58,
    privateVehiclePrice: 1150,
    discountPercentage: 54,
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      '30-Min Lahbab Red Dune Bashing',
      'Sandboarding & Sunset Camel Ride',
      'BBQ Buffet Dinner & Live Shows',
    ],
    includedActivities: [
      'Hotel pickup and drop-off in a shared 4x4 vehicle',
      '30-minute dune bashing on Lahbab red dunes',
      'Sandboarding',
      'Sunset viewpoint photography stop',
      'Camel ride at the desert camp',
      'Camp entry',
      'Henna painting',
      'Arabic dress photography',
      'Shisha at camp',
      'BBQ buffet dinner with vegetarian and non-vegetarian options',
      'Belly dance, Tanura and fire shows',
      'Dinner seating with chairs',
    ],
    excludedActivities: [
      'Quad biking and dune buggy rides (available as add-ons)',
      'Alcoholic beverages at camp',
      'Souvenir photography prints',
    ],
    foodAndRefreshments: [
      'BBQ buffet dinner with vegetarian and non-vegetarian options',
      'Dinner seating with chairs at the desert camp',
    ],
    itinerary: [
      { time: '1:00 PM – 1:30 PM', activity: 'Hotel pickup anywhere in Dubai' },
      { time: '2:30 PM', activity: 'Dune bashing and sandboarding' },
      { time: '4:00 PM', activity: 'Camel ride and sunset photo stop' },
      { time: '5:30 PM', activity: 'Desert camp arrival and camp activities' },
      { time: '7:00 PM', activity: 'BBQ buffet dinner and live entertainment' },
      { time: '9:30 PM', activity: 'Hotel drop-off (approximate)' },
    ],
    importantInfo: [
      'Dune bashing can be made gentler or skipped upon request.',
      'Pickup time may vary depending on hotel location.',
      'Guests with food allergies should inform us in advance.',
      'Light jackets are recommended during winter evenings.',
      'Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.',
    ],
    seoSections: [
      {
        heading: 'Lahbab Red Dunes Safari & 4x4 Hotel Pickup Across Dubai',
        body: 'Your Evening Desert Safari Dubai begins between 1:00 PM and 1:30 PM with complimentary shared 4x4 Land Cruiser or Nissan Patrol pickup from hotels and residences across Downtown Dubai, Dubai Marina, Palm Jumeirah, JBR, Deira, and Bur Dubai. After traveling out to the tall red dunes of Lahbab, enjoy a 30-minute dune bashing session, sandboarding, and a golden-hour sunset photography stop.',
      },
      {
        heading: 'Desert Camp Activities, BBQ Buffet Dinner & Live Shows',
        body: 'At camp, guests experience a camel ride, henna painting, traditional Arabic dress photography, and shisha before sitting down at dinner seating with chairs for a BBQ buffet dinner featuring vegetarian and non-vegetarian dishes alongside Belly Dance, Tanura, and fire shows.',
      },
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: 'What time is hotel pickup for the Evening Desert Safari Dubai with BBQ Dinner?',
        answer:
          'Free hotel pickup anywhere in Dubai takes place between 1:00 PM and 1:30 PM in a shared 4x4 Land Cruiser or Nissan Patrol, though exact pickup timing may vary depending on your hotel location.',
      },
      {
        question: 'Where does dune bashing take place and can it be made gentler?',
        answer:
          'The 30-minute dune bashing drive takes place on Lahbab red dunes. It can be made gentler or skipped upon request, and is not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.',
      },
      {
        question: 'Are vegetarian options and chair seating included with the BBQ dinner?',
        answer:
          'Yes. The desert camp provides dinner seating with chairs and a BBQ buffet dinner with both vegetarian and non-vegetarian options. Guests with food allergies should inform us in advance.',
      },
      {
        question: 'What should tourists wear for an evening Lahbab red dunes safari?',
        answer:
          'Breathable daytime clothing and comfortable sandals or trainers are ideal for sandboarding and walking on sand, while light jackets are recommended during winter evenings after sunset.',
      },
    ],
    seoTitle: 'Evening Desert Safari Dubai with BBQ Dinner – AED 115',
    seoDescription:
      'Book Evening Desert Safari Dubai with BBQ Dinner at AED 115. Enjoy Lahbab red dunes bashing, free Dubai hotel pickup, camel ride, sandboarding & live shows.',
  },
  {
    id: 'pkg-vip-safari',
    slug: 'vip-evening-desert-safari',
    routePath: '/vip-safari',
    category: 'safari',
    subCategory: 'Evening Desert Safari',
    name: 'VIP Evening Desert Safari with BBQ Dinner',
    eyebrow: 'Evening Desert Safari · Shared Land Cruiser or Nissan Patrol',
    shortDescription:
      'Includes everything in Package 1 upgraded with VIP sofa seating at the camp dinner area, unlimited refreshments throughout the evening, henna for ladies & children, and Arabic costumes.',
    fullDescription:
      'Elevate your Evening Desert Safari with VIP sofa seating at the desert camp dinner area and unlimited refreshments throughout the evening. Starting with free hotel pickup anywhere in Dubai in a shared Land Cruiser or Nissan Patrol, enjoy 30-minute Lahbab red dune bashing, sandboarding, a camel ride, and sunset photography—followed by henna painting for ladies and children, Arabic costumes for photography, a BBQ buffet dinner with vegetarian and non-vegetarian options, and live Belly Dance, Tanura, and fire shows.',
    coverImage: '/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg',
    coverAlt:
      'VIP Evening Desert Safari Dubai camp dining with BBQ dinner, Arabic coffee, and VIP sofa seating',
    galleryImages: [
      {
        src: '/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg',
        alt: 'VIP BBQ buffet dinner and Arabian refreshments at Dubai desert camp',
      },
      {
        src: '/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg',
        alt: 'VIP desert camp lounge seating area prepared for evening live shows in Dubai',
      },
      {
        src: '/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg',
        alt: '4x4 Land Cruiser crossing Lahbab red dunes before sunset on VIP Evening Safari',
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: 'Camel ride and sunset viewpoint photography during VIP Evening Desert Safari Dubai',
      },
    ],
    duration: '7–8 Hours',
    pickupTiming: 'Pickup 1:00 PM – 1:30 PM',
    pickupDetails: 'Free hotel pickup and drop-off anywhere in Dubai (1:00 PM – 1:30 PM)',
    tourType: 'Shared Land Cruiser or Nissan Patrol',
    adultPrice: 320,
    sellingPrice: 150,
    childPrice: 160,
    childSellingPrice: 75,
    privateVehiclePrice: 1450,
    discountPercentage: 53,
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      'VIP Sofa Seating at Camp Dinner Area',
      'Unlimited Refreshments Throughout Evening',
      'Includes Package 1 Dunes, BBQ & Live Shows',
    ],
    includedActivities: [
      'Everything included in Package 1 (Evening Desert Safari with BBQ Dinner)',
      'VIP sofa seating at the desert camp dinner area',
      'Henna painting for ladies and children',
      'Unlimited refreshments throughout the evening',
      'Arabic costumes for photography',
      '30-minute dune bashing on Lahbab red dunes',
      'Sandboarding',
      'Sunset viewpoint photography',
      'Camel ride',
      'BBQ buffet dinner with vegetarian and non-vegetarian options',
      'Belly dance, Tanura and fire shows',
    ],
    excludedActivities: [
      'Quad biking and dune buggy rides (available as add-ons)',
      'Alcoholic beverages at camp',
      'Souvenir photography prints',
    ],
    foodAndRefreshments: [
      'Unlimited refreshments throughout the evening',
      'BBQ buffet dinner with vegetarian and non-vegetarian options',
      'VIP sofa seating at the desert camp dinner area',
    ],
    itinerary: [
      { time: '1:00 PM – 1:30 PM', activity: 'Hotel pickup' },
      { time: '2:30 PM', activity: 'Dune bashing and sandboarding' },
      { time: '4:00 PM', activity: 'Camel ride and sunset photography' },
      {
        time: '5:30 PM',
        activity: 'Desert camp arrival, henna, Arabic costumes and refreshments',
      },
      { time: '7:00 PM', activity: 'BBQ dinner and live entertainment' },
      { time: '9:30 PM', activity: 'Hotel drop-off (approximate)' },
    ],
    importantInfo: [
      'Dune bashing can be made gentler or skipped upon request.',
      'Pickup timing may vary depending on hotel location.',
      'Inform us about food allergies before the tour.',
      'Light jackets are recommended during winter.',
      'Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.',
    ],
    seoSections: [
      {
        heading: 'VIP Desert Camp Sofa Seating & Unlimited Evening Refreshments',
        body: 'Designed for travelers seeking upgraded camp comfort on a VIP Evening Desert Safari Dubai, this tour pairs all Package 1 red dune activities with VIP sofa seating in the desert camp dinner area and unlimited refreshments throughout the evening.',
      },
      {
        heading: 'Lahbab Red Dunes Drive, Cultural Activities & VIP BBQ Dinner',
        body: 'Enjoy complimentary pickup from hotels across Dubai in a shared Land Cruiser or Nissan Patrol for 30-minute Lahbab dune bashing, sandboarding, camel ride, sunset photography, henna painting for ladies and children, Arabic costumes for photography, vegetarian and non-vegetarian BBQ dinner, and Belly Dance, Tanura, and fire shows.',
      },
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: 'How is the VIP Evening Desert Safari Dubai different from Package 1?',
        answer:
          'It includes everything in Package 1 (Evening Desert Safari Dubai with BBQ Dinner) plus VIP sofa seating at the desert camp dinner area, unlimited refreshments throughout the evening, henna painting for ladies and children, and Arabic costumes for photography.',
      },
      {
        question: 'Where does hotel pickup operate and what vehicles are used?',
        answer:
          'Free hotel pickup and drop-off anywhere in Dubai operate between 1:00 PM and 1:30 PM in a shared Land Cruiser or Nissan Patrol. Pickup timing may vary depending on hotel location.',
      },
      {
        question: 'Can dune bashing be made gentler and are food allergies accommodated?',
        answer:
          'Yes. Dune bashing can be made gentler or skipped upon request, and the BBQ buffet offers vegetarian and non-vegetarian options—please inform us about food allergies before the tour.',
      },
      {
        question: 'Are light jackets needed for the VIP desert camp evening?',
        answer:
          'Yes, desert temperatures cool down after sunset during winter months, so light jackets are recommended for evening camp shows and dining.',
      },
    ],
    seoTitle: 'VIP Evening Desert Safari Dubai & BBQ Dinner – AED 150',
    seoDescription:
      'Reserve VIP Evening Desert Safari in Dubai at AED 150. Includes VIP desert camp sofa seating, unlimited refreshments, Lahbab dune bashing & BBQ dinner shows.',
  },
  {
    id: 'pkg-evening-quad-safari',
    slug: 'evening-desert-safari-quad-bike',
    routePath: '/evening-safari-quad-bike',
    category: 'safari',
    subCategory: 'Evening Desert Safari',
    name: 'Evening Desert Safari Dubai with Quad Bike',
    eyebrow: 'Evening Desert Safari · 30-Min Self-Drive Quad Bike Included',
    shortDescription:
      'Combines all Package 1 Evening Desert Safari inclusions with a 30-minute self-drive Quad Bike session, helmet, safety briefing, Lahbab dune bashing, BBQ buffet dinner, and live shows.',
    fullDescription:
      'Pair classic evening red-dune touring with a 30-minute self-drive Quad Bike ride at the designated quad biking area. After free hotel pickup anywhere in Dubai aboard a shared Land Cruiser or Nissan Patrol, enjoy Lahbab dune bashing, sandboarding, your self-drive quad bike session with helmet and pre-ride safety briefing, camel ride, sunset photography, camp activities with refreshments, a BBQ buffet dinner (vegetarian and non-vegetarian), and live Belly Dance, Tanura, and fire shows.',
    coverImage: '/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg',
    coverAlt:
      'Self-drive ATV Quad Bike riding across red dunes during Evening Desert Safari with Quad Bike Dubai',
    galleryImages: [
      {
        src: '/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg',
        alt: 'Desert quad biking ATV adventure in Lahbab red sand dunes Dubai',
      },
      {
        src: '/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg',
        alt: '4x4 dune bashing and sandboarding sunset stop in Dubai desert',
      },
      {
        src: '/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg',
        alt: 'Evening BBQ buffet dinner with vegetarian and non-vegetarian options after quad biking',
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: 'Sunset camel ride before evening desert camp shows in Dubai',
      },
    ],
    duration: '7–8 Hours',
    pickupTiming: 'Pickup 1:00 PM – 1:30 PM',
    pickupDetails: 'Free hotel pickup and drop-off anywhere in Dubai (1:00 PM – 1:30 PM)',
    tourType: 'Shared Land Cruiser or Nissan Patrol',
    adultPrice: 460,
    sellingPrice: 220,
    childPrice: 230,
    childSellingPrice: 110,
    privateVehiclePrice: 1750,
    discountPercentage: 52,
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      '30-Min Self-Drive Quad Bike (Helmet & Briefing)',
      '30-Min Lahbab Red Dune Bashing & Sandboarding',
      'BBQ Buffet Dinner & Live Camp Shows',
    ],
    includedActivities: [
      'All inclusions from Package 1 (Evening Desert Safari with BBQ Dinner)',
      '30-minute self-drive Quad Bike session at the designated quad biking area',
      'Quad Bike helmet',
      'Safety briefing before riding',
      '30-minute dune bashing on Lahbab red dunes',
      'Sandboarding',
      'Sunset photography stop',
      'Camel ride',
      'Desert camp entry',
      'BBQ buffet dinner (vegetarian and non-vegetarian)',
      'Belly dance, Tanura and fire shows',
      'Camp activities and refreshments',
    ],
    excludedActivities: [
      'Dune buggy rides (available as add-ons)',
      'Alcoholic beverages at camp',
      'Souvenir photography prints',
    ],
    foodAndRefreshments: [
      'BBQ buffet dinner (vegetarian and non-vegetarian)',
      'Camp activities and refreshments',
    ],
    itinerary: [
      { time: '1:00 PM – 1:30 PM', activity: 'Hotel pickup' },
      { time: '2:30 PM', activity: 'Dune bashing and sandboarding' },
      {
        time: 'Quad biking',
        activity: '30-minute self-drive session at the designated meeting point',
      },
      { time: '4:00 PM', activity: 'Camel ride and sunset photo stop' },
      { time: '5:30 PM', activity: 'Desert camp arrival and activities' },
      { time: '7:00 PM', activity: 'BBQ buffet dinner and live entertainment' },
      { time: '9:30 PM', activity: 'Hotel drop-off (approximate)' },
    ],
    importantInfo: [
      'Quad biking is self-drive and takes place at the designated area.',
      'Helmet and safety instructions are provided before the quad session.',
      'Dune bashing can be made gentler or skipped upon request.',
      'Pickup time may vary depending on hotel location.',
      'Inform us about food allergies before the tour.',
      'Light jacket recommended during winter.',
      'Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.',
    ],
    seoSections: [
      {
        heading: '30-Minute Desert Quad Biking & ATV Safari Experience',
        body: 'Built for travelers looking to combine an Evening Desert Safari with Quad Bike Dubai adventure in one booking. At the designated quad biking meeting point, every rider receives a Quad Bike helmet and pre-ride safety briefing before heading out on a 30-minute self-drive ATV session.',
      },
      {
        heading: 'Full Lahbab Red Dunes Safari & Evening BBQ Camp',
        body: 'Beyond desert quad biking, your 7–8 hour itinerary includes free Dubai hotel pickup in a shared Land Cruiser or Nissan Patrol, 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset photo stop, desert camp activities, refreshments, vegetarian and non-vegetarian BBQ dinner, and live Belly Dance, Tanura, and fire shows.',
      },
    ],
    addOns: [SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: 'How does the 30-minute self-drive Quad Bike session work?',
        answer:
          'Quad biking is self-drive and takes place at the designated quad biking area/meeting point, with a Quad Bike helmet and safety briefing provided before riding.',
      },
      {
        question: 'Does this ATV safari package include the full Evening Desert Safari?',
        answer:
          'Yes. It includes all inclusions from Package 1 (Evening Desert Safari with BBQ Dinner)—including 30-minute Lahbab dune bashing, sandboarding, camel ride, sunset stop, BBQ buffet dinner, and live shows—plus the 30-minute self-drive Quad Bike session.',
      },
      {
        question: 'What are the pickup details and health or dietary advisories?',
        answer:
          'Free hotel pickup and drop-off anywhere in Dubai run from 1:00 PM – 1:30 PM in a shared Land Cruiser or Nissan Patrol. Dune bashing can be made gentler or skipped on request, and please inform us about food allergies before the tour.',
      },
      {
        question: 'Should guests bring anything extra for quad biking and evening shows?',
        answer:
          'Closed-toe shoes and comfortable clothes are ideal for riding and sandboarding, and a light jacket is recommended during winter evenings at the desert camp.',
      },
    ],
    seoTitle: 'Evening Desert Safari with Quad Bike Dubai – AED 220',
    seoDescription:
      'Book Evening Desert Safari with Quad Bike Dubai at AED 220. Includes a 30-min self-drive ATV quad ride, Lahbab dune bashing, hotel pickup, camel ride & BBQ.',
  },
  {
    id: 'pkg-vip-evening-quad-safari',
    slug: 'vip-evening-desert-safari-quad-bike',
    routePath: '/vip-evening-safari-quad-bike',
    category: 'safari',
    subCategory: 'Evening Desert Safari',
    name: 'VIP Evening Desert Safari with Quad Bike',
    eyebrow: 'Evening Desert Safari · VIP Sofa Seating & 30-Min Quad Bike',
    shortDescription:
      'Premium combination of Package 2 VIP camp seating and unlimited refreshments with a 30-minute self-drive Quad Bike adventure, Lahbab dune bashing, BBQ dinner, and live shows.',
    fullDescription:
      'Combine the comfort of VIP sofa seating at the desert camp and unlimited refreshments throughout the evening with a 30-minute self-drive Quad Bike session at the designated quad biking area. Including free hotel pickup and drop-off anywhere in Dubai in a shared Land Cruiser or Nissan Patrol, the tour covers 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset photography, henna painting, Arabic costumes for photography, BBQ buffet dinner (vegetarian and non-vegetarian), and live Belly Dance, Tanura, and fire shows.',
    coverImage: '/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg',
    coverAlt:
      'VIP Desert Safari with Quad Bike Dubai evening camp with VIP sofa seating and lantern lighting',
    galleryImages: [
      {
        src: '/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg',
        alt: 'VIP desert camp lounge seating for VIP Evening Desert Safari with Quad Bike Dubai',
      },
      {
        src: '/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg',
        alt: '30-minute self-drive quad bike ATV adventure in Dubai red dunes',
      },
      {
        src: '/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg',
        alt: 'Unlimited refreshments and BBQ buffet dinner served at VIP desert camp',
      },
      {
        src: '/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg',
        alt: 'Lahbab red dune bashing 4x4 crossing before sunset in Dubai',
      },
    ],
    duration: '7–8 Hours',
    pickupTiming: 'Pickup 1:00 PM – 1:30 PM',
    pickupDetails: 'Free hotel pickup and drop-off anywhere in Dubai (1:00 PM – 1:30 PM)',
    tourType: 'Shared Land Cruiser or Nissan Patrol',
    adultPrice: 540,
    sellingPrice: 250,
    childPrice: 270,
    childSellingPrice: 125,
    privateVehiclePrice: 1950,
    discountPercentage: 54,
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      'VIP Sofa Seating & Unlimited Refreshments',
      '30-Min Self-Drive Quad Bike (Helmet & Briefing)',
      'Lahbab Dunes, BBQ Buffet & Live Shows',
    ],
    includedActivities: [
      'All inclusions from Package 2 (VIP Evening Desert Safari with BBQ Dinner)',
      '30-minute self-drive Quad Bike session at the designated quad biking area',
      'Quad Bike helmet',
      'Safety briefing and instructions',
      'VIP sofa seating at the desert camp',
      'Unlimited refreshments throughout the evening',
      '30-minute dune bashing on Lahbab red dunes',
      'Sandboarding',
      'Sunset viewpoint photography',
      'Camel ride',
      'Henna painting',
      'Arabic costumes for photography',
      'BBQ buffet dinner (vegetarian and non-vegetarian)',
      'Belly dance, Tanura and fire shows',
    ],
    excludedActivities: [
      'Dune buggy rides (available as add-ons)',
      'Alcoholic beverages at camp',
      'Souvenir photography prints',
    ],
    foodAndRefreshments: [
      'Unlimited refreshments throughout the evening',
      'BBQ buffet dinner (vegetarian and non-vegetarian)',
      'VIP sofa seating at the desert camp',
    ],
    itinerary: [
      { time: '1:00 PM – 1:30 PM', activity: 'Hotel pickup' },
      { time: '2:30 PM', activity: 'Dune bashing and sandboarding' },
      {
        time: 'Quad biking',
        activity: '30-minute self-drive session at the designated area',
      },
      { time: '4:00 PM', activity: 'Camel ride and sunset photography' },
      {
        time: '5:30 PM',
        activity: 'VIP desert camp arrival, refreshments and activities',
      },
      { time: '7:00 PM', activity: 'BBQ buffet dinner and live shows' },
      { time: '9:30 PM', activity: 'Hotel drop-off (approximate)' },
    ],
    importantInfo: [
      'Quad biking is self-drive and available at the designated riding area.',
      'Helmet and safety instructions are provided before the ride.',
      'Dune bashing can be made gentler or skipped upon request.',
      'Pickup times may vary depending on hotel location.',
      'Inform us about food allergies before the tour.',
      'Light jackets are recommended during winter.',
      'Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.',
    ],
    seoSections: [
      {
        heading: 'VIP ATV Adventure & Luxury Camp Sofa Seating in One Tour',
        body: 'Ideal for guests comparing a VIP Desert Safari with Quad Bike Dubai experience, this package pairs the upgraded hospitality of Package 2—VIP sofa seating at the desert camp and unlimited refreshments throughout the evening—with a 30-minute self-drive Quad Bike session.',
      },
      {
        heading: 'Shared 4x4 Dubai Hotel Pickup to Lahbab Red Dunes',
        body: 'Travel from anywhere in Dubai in a shared Land Cruiser or Nissan Patrol for 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset viewpoint photography, henna painting, Arabic costumes, BBQ buffet dinner, and live evening performances.',
      },
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: 'What does the VIP Evening Desert Safari with Quad Bike combine?',
        answer:
          'It combines all inclusions from Package 2 (VIP Evening Desert Safari with BBQ Dinner—including VIP sofa seating at the desert camp and unlimited refreshments throughout the evening) with a 30-minute self-drive Quad Bike session, helmet, and safety briefing.',
      },
      {
        question: 'Where does the Quad Bike ride take place and is safety gear provided?',
        answer:
          'Quad biking is self-drive and available at the designated riding area, with a Quad Bike helmet and safety briefing and instructions provided before the ride.',
      },
      {
        question: 'What are the pickup hours, transport, and dietary options?',
        answer:
          'Free hotel pickup and drop-off anywhere in Dubai run between 1:00 PM and 1:30 PM in a shared Land Cruiser or Nissan Patrol. Vegetarian and non-vegetarian BBQ dinner options are served—please inform us about food allergies before the tour.',
      },
      {
        question: 'Can dune bashing be adjusted for guests preferring a gentler ride?',
        answer:
          'Yes. Dune bashing can be made gentler or skipped upon request. It is not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.',
      },
    ],
    seoTitle: 'VIP Evening Desert Safari with Quad Bike Dubai – AED 250',
    seoDescription:
      'Book VIP Desert Safari with Quad Bike Dubai at AED 250. Combines VIP desert camp seating, unlimited drinks, 30-min self-drive ATV quad adventure & BBQ dinner.',
  },
  {
    id: 'pkg-evening-buggy-2seater',
    slug: 'evening-desert-safari-2-seater-dune-buggy',
    routePath: '/evening-safari-dune-buggy',
    category: 'safari',
    subCategory: 'Evening Desert Safari',
    name: 'Evening Desert Safari with 2-Seater Dune Buggy',
    eyebrow: 'Evening Desert Safari · Self-Drive 2-Seater Dune Buggy (For 2 Persons)',
    shortDescription:
      'Package price for 2 persons featuring a self-drive 2-seater Dune Buggy adventure, 4x4 hotel transfer, sandboarding, camel ride, camp starters, shisha, International BBQ buffet dinner, and live shows.',
    fullDescription:
      'Experience the red dunes from the driver’s seat of a self-drive 2-seater Dune Buggy on an Evening Desert Safari priced for 2 persons. Starting with free hotel pickup and drop-off anywhere in Dubai by 4x4 transfer, enjoy your 2-seater buggy ride, sandboarding on desert dunes, and a camel ride with photography before arriving at the desert camp for starters, hubbly bubbly shisha, traditional floor seating, Arabic costumes for photography, an international BBQ buffet dinner, and live desert entertainment and shows.',
    coverImage: '/src/assets/images/evening-desert-safari-2-seater-dune-buggy-dubai.jpg',
    coverAlt:
      '2-seater self-drive desert dune buggy kicking up red sand on an Evening Desert Safari in Dubai',
    galleryImages: [
      {
        src: '/src/assets/images/evening-desert-safari-2-seater-dune-buggy-dubai.jpg',
        alt: 'Self-drive 2-seater Dune Buggy adventure for 2 persons in Dubai red dunes',
      },
      {
        src: '/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg',
        alt: '4x4 hotel transfer crossing Dubai desert dunes before evening camp arrival',
      },
      {
        src: '/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg',
        alt: 'Starters and International BBQ buffet dinner at traditional Dubai desert camp',
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: 'Camel ride and sunset photography on 2-Seater Dune Buggy Evening Safari Dubai',
      },
    ],
    duration: '6–7 Hours',
    pickupTiming: 'Pickup 1:00 PM – 1:30 PM',
    pickupDetails: 'Free hotel pickup and drop-off anywhere in Dubai (1:00 PM – 1:30 PM)',
    tourType: '4x4 hotel transfer',
    adultPrice: 1700,
    sellingPrice: 830,
    childPrice: 1700,
    childSellingPrice: 830,
    includedPersons: 2,
    maxCapacity: 2,
    maxGuests: 12,
    unitDisplayLabel: 'for 2 persons',
    discountPercentage: 51,
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      'Self-Drive 2-Seater Dune Buggy (For 2 Persons)',
      'Sandboarding, Camel Ride & Arabic Costumes',
      'Starters, Shisha, International BBQ & Live Shows',
    ],
    includedActivities: [
      'Hotel pickup and drop-off in a 4x4 vehicle',
      'Self-drive 2-seater Dune Buggy adventure',
      'Sandboarding on desert dunes',
      'Camel ride',
      'Starters at the desert camp',
      'Hubbly bubbly shisha',
      'Traditional floor seating',
      'Arabic costumes for photography',
      'International BBQ buffet dinner',
      'Live desert entertainment and shows',
    ],
    excludedActivities: [
      'Quad bike rentals (optional add-on)',
      'Alcoholic beverages at camp',
      'Souvenir photography prints',
    ],
    foodAndRefreshments: [
      'Starters at the desert camp',
      'International BBQ buffet dinner',
      'Traditional floor seating and hubbly bubbly shisha',
    ],
    itinerary: [
      { time: '1:00 PM – 1:30 PM', activity: 'Hotel pickup' },
      { time: 'Desert arrival', activity: 'Buggy adventure and desert activities' },
      { time: 'Sandboarding', activity: 'Enjoy the desert dunes' },
      { time: 'Camel ride', activity: 'Camel ride and photography' },
      {
        time: 'Desert camp arrival',
        activity: 'Starters, traditional seating and camp activities',
      },
      { time: 'Evening', activity: 'International BBQ buffet and live shows' },
      { time: 'Return', activity: 'Hotel drop-off (approximately 6–7 hours total)' },
    ],
    importantInfo: [
      'Dune Buggy is a self-drive adventure for 2 persons.',
      'Follow all safety instructions provided before driving.',
      'Hotel pickup timing may vary depending on location.',
      'Inform us about any food allergies before the tour.',
      'Light jacket recommended during winter.',
      'Desert activities may have age, safety and health restrictions; confirm before booking.',
    ],
    seoSections: [
      {
        heading: '2-Seater Self-Drive Dune Buggy Package Priced for 2 Persons',
        body: 'Built specifically for couples, friends, and pairs seeking an Evening Desert Safari with Dune Buggy Dubai experience, this tour covers both guests in one self-drive 2-seater Dune Buggy for AED 830 for 2 persons (down from AED 1,700 for 2 persons) including free 4x4 hotel pickup anywhere in Dubai.',
      },
      {
        heading: 'Sandboarding, Camel Ride & International BBQ Buffet Camp',
        body: 'After your buggy adventure across open dunes, enjoy sandboarding and a camel ride before continuing to the desert camp for starters, hubbly bubbly shisha, traditional floor seating, Arabic costumes for photography, an international BBQ buffet dinner, and live desert shows.',
      },
    ],
    addOns: [SHARED_ADD_ONS[2], SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: 'Is AED 830 per person or the total price for 2 persons?',
        answer:
          'AED 830 is the package price for 2 persons (compared to AED 1,700 for 2 persons), covering the self-drive 2-seater Dune Buggy adventure, 4x4 hotel pickup and drop-off, sandboarding, camel ride, camp starters, shisha, and international BBQ buffet dinner.',
      },
      {
        question: 'What is included at the desert camp after the 2-seater desert buggy ride?',
        answer:
          'At the desert camp you enjoy starters, hubbly bubbly shisha, traditional floor seating, Arabic costumes for photography, an international BBQ buffet dinner, and live desert entertainment and shows.',
      },
      {
        question: 'What time is hotel pickup for this Evening Desert Safari with Dune Buggy Dubai?',
        answer:
          'Free hotel pickup and drop-off anywhere in Dubai operate between 1:00 PM and 1:30 PM via 4x4 vehicle transfer (approximately 6–7 hours total duration; pickup timing may vary depending on hotel location).',
      },
      {
        question: 'Are there age, safety, or food allergy guidelines before driving?',
        answer:
          'Yes. Follow all safety instructions provided before driving, confirm age, safety, and health restrictions before booking, and inform us about any food allergies prior to the tour.',
      },
    ],
    seoTitle: 'Evening Desert Safari with 2-Seater Dune Buggy – AED 830',
    seoDescription:
      'Book Evening Desert Safari with 2-Seater Dune Buggy Dubai at AED 830 for 2 persons. Self-drive desert buggy, 4x4 hotel transfer, camel ride & BBQ buffet dinner.',
  },
  {
    id: 'pkg-morning-safari',
    slug: 'morning-desert-safari',
    routePath: '/morning-safari',
    category: 'safari',
    subCategory: 'Morning Desert Safari',
    name: 'Morning Desert Safari',
    eyebrow: 'Morning Desert Safari · Lahbab Red Dunes (7:30 AM – 12:00 PM)',
    shortDescription:
      '4-hour morning 4x4 Lahbab Red Dunes adventure with free Dubai hotel pickup (7:30–8:00 AM), 30-min dune bashing, sandboarding, high dune photography stop, and unlimited drinking water.',
    fullDescription:
      'Explore Dubai’s Lahbab Red Dunes in crisp morning light aboard a Land Cruiser or Nissan Patrol with free hotel pickup and drop-off anywhere in Dubai between 7:30 AM and 8:00 AM. Experience 30 minutes of dune bashing on Lahbab Red Dunes, sandboarding down sunlit slopes, a high dune photography stop, unlimited drinking water, and an English-speaking driver/guide before returning to your hotel around 11:00 AM–12:00 PM.',
    coverImage: IMAGE_ASSETS.morningSandboard.src,
    coverAlt:
      'Morning Desert Safari Dubai sandboarding across untouched red dunes under clear morning sky',
    galleryImages: [
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: 'Sandboarding down sunlit morning red sand dunes in Lahbab Dubai',
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: 'White 4x4 Land Cruiser parked atop bright morning red desert dunes in Dubai',
      },
    ],
    duration: 'Approximately 4 Hours',
    pickupTiming: 'Pickup 7:30 AM – 8:00 AM',
    pickupDetails:
      'Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol (return approx. 11:00 AM–12:00 PM)',
    tourType: 'Land Cruiser or Nissan Patrol · English-speaking driver/guide',
    adultPrice: 300,
    sellingPrice: 140,
    childPrice: 150,
    childSellingPrice: 70,
    privateVehiclePrice: 950,
    discountPercentage: 53,
    availability: 'Morning Only',
    featured: true,
    cardHighlights: [
      '30-minute dune bashing on Lahbab Red Dunes',
      'Sandboarding & high dune photography stop',
      'Free Dubai 4x4 hotel pickup & unlimited drinking water',
    ],
    includedActivities: [
      'Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol',
      '30-minute dune bashing on Lahbab Red Dunes',
      'Sandboarding',
      'High dune photography stop',
      'Unlimited drinking water',
      'English-speaking driver/guide',
      'Approximately 4 hours total (pickup 7:30–8:00 AM, return 11:00 AM–12:00 PM approx.)',
    ],
    excludedActivities: [
      'Camel trekking extension or self-drive quad bike session (available as separate Morning packages)',
      'Evening camp entry, BBQ dinner, or live evening shows',
      'Personal expenses and souvenir photography',
    ],
    foodAndRefreshments: ['Unlimited drinking water throughout the morning tour'],
    itinerary: [
      { time: '7:30 AM – 8:00 AM', activity: 'Hotel pickup anywhere in Dubai' },
      { time: '8:30 AM', activity: '30-minute dune bashing on Lahbab Red Dunes' },
      { time: '9:15 AM', activity: 'Sandboarding down Lahbab red dunes' },
      { time: '10:00 AM', activity: 'High dune photography stop' },
      { time: '11:00 AM – 12:00 PM', activity: 'Hotel drop-off (approximate)' },
    ],
    importantInfo: [
      'Dune bashing can be made gentler or skipped upon request.',
      'Pickup timing can vary slightly depending on hotel location.',
      'Sunscreen and sunglasses are recommended for bright morning desert light.',
      'Not recommended for pregnant guests or guests with serious back or neck injuries.',
    ],
    seoSections: [
      {
        heading: 'Morning Dune Bashing & Sandboarding on Lahbab Red Dunes',
        body: 'Designed for travelers wanting pure desert scenery in cooler morning hours, this tour features 30 minutes of dune bashing in a Land Cruiser or Nissan Patrol, sandboarding across clean wind-carved slopes, and a dedicated high dune photography stop.',
      },
      {
        heading: 'Free Dubai Hotel Transfers & Afternoon Freedom',
        body: 'Free pickup operates anywhere in Dubai between 7:30 AM and 8:00 AM with an English-speaking driver/guide and unlimited drinking water, returning to your hotel around 11:00 AM–12:00 PM so the rest of your day stays open.',
      },
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: 'What is included in the Morning Desert Safari?',
        answer:
          'This AED 140 per person package (original AED 300) includes free Dubai hotel pickup and drop-off in a Land Cruiser or Nissan Patrol, 30-minute dune bashing on Lahbab Red Dunes, sandboarding, a high dune photography stop, unlimited drinking water, and an English-speaking driver/guide.',
      },
      {
        question: 'What time do hotel pickup and return drop-off take place?',
        answer:
          'Pickup runs between 7:30 AM and 8:00 AM (timing may vary slightly by hotel location), with hotel return approximately between 11:00 AM and 12:00 PM.',
      },
      {
        question: 'Can dune bashing be adjusted and what should we bring?',
        answer:
          'Yes, dune bashing can be made gentler or skipped on request. Sunscreen and sunglasses are recommended, and dune bashing is not recommended for pregnant guests or guests with serious back or neck injuries.',
      },
    ],
    seoTitle: 'Morning Desert Safari Dubai – AED 140 | Lahbab Red Dunes',
    seoDescription:
      'Book Morning Desert Safari Dubai at AED 140 per person (was 300). Includes 30-min Lahbab dune bashing, sandboarding, high dune photos & free 4x4 hotel pickup.',
  },
  {
    id: 'pkg-morning-camel-safari',
    slug: 'morning-desert-safari-camel-trekking',
    routePath: '/morning-safari-camel-trekking',
    category: 'safari',
    subCategory: 'Morning Desert Safari',
    name: 'Morning Desert Safari with Camel Trekking',
    eyebrow: 'Morning Desert Safari · Guided Camel Trekking (7:30 AM – 12:00 PM)',
    shortDescription:
      'All standard Morning Safari inclusions plus a longer guided camel trekking experience across Lahbab Red Dunes with a handler walking alongside.',
    fullDescription:
      'Combine the classic 4-hour Morning Desert Safari with an unhurried guided camel trek across Lahbab Red Dunes. After free Dubai hotel pickup (7:30–8:00 AM) in a Land Cruiser or Nissan Patrol, enjoy 30-minute dune bashing, sandboarding, a high dune photography stop, and a longer camel trekking experience with an experienced handler walking alongside before returning around 11:00 AM–12:00 PM.',
    coverImage: IMAGE_ASSETS.camelCaravan.src,
    coverAlt:
      'Morning Desert Safari with Camel Trekking across sunlit Lahbab red sand dunes in Dubai',
    galleryImages: [
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: 'Guided morning camel trekking caravan crossing sunlit Dubai red sand ridges',
      },
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: 'Morning sandboarding down red desert slopes under clear sky in Dubai',
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: 'Land Cruiser 4x4 parked on bright morning Lahbab desert dunes',
      },
    ],
    duration: 'Approximately 4 Hours',
    pickupTiming: 'Pickup 7:30 AM – 8:00 AM',
    pickupDetails:
      'Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol (return approx. 11:00 AM–12:00 PM)',
    tourType: 'Land Cruiser or Nissan Patrol · English-speaking driver/guide',
    adultPrice: 360,
    sellingPrice: 170,
    childPrice: 180,
    childSellingPrice: 85,
    privateVehiclePrice: 1090,
    discountPercentage: 53,
    availability: 'Morning Only',
    featured: false,
    cardHighlights: [
      'Longer handler-led camel trekking experience',
      '30-minute dune bashing on Lahbab Red Dunes',
      'Sandboarding & high dune photography stop',
    ],
    includedActivities: [
      'Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol',
      '30-minute dune bashing on Lahbab Red Dunes',
      'Longer camel trekking experience with a handler walking alongside',
      'Sandboarding',
      'High dune photography stop',
      'Unlimited drinking water',
      'English-speaking driver/guide',
      'Approximately 4 hours total (pickup 7:30–8:00 AM, return 11:00 AM–12:00 PM approx.)',
    ],
    excludedActivities: [
      'Self-drive quad bike session (available in Morning Desert Safari with Quad Bike)',
      'Evening camp entry, BBQ dinner, or live evening shows',
      'Personal expenses and souvenir photography',
    ],
    foodAndRefreshments: ['Unlimited drinking water throughout the morning tour'],
    itinerary: [
      { time: '7:30 AM – 8:00 AM', activity: 'Hotel pickup anywhere in Dubai' },
      { time: '8:30 AM', activity: '30-minute dune bashing on Lahbab Red Dunes' },
      { time: '9:15 AM', activity: 'Sandboarding and longer camel trekking with handler alongside' },
      { time: '10:00 AM', activity: 'High dune photography stop' },
      { time: '11:00 AM – 12:00 PM', activity: 'Hotel drop-off (approximate)' },
    ],
    importantInfo: [
      'Dune bashing can be made gentler or skipped upon request.',
      'Pickup timing can vary slightly depending on hotel location.',
      'Sunscreen and sunglasses are recommended for bright morning desert light.',
      'Not recommended for pregnant guests or guests with serious back or neck injuries.',
    ],
    seoSections: [
      {
        heading: 'Extended Morning Camel Trek With Handler Support',
        body: 'Ideal for families, couples, and photographers who want deeper camel riding time rather than a brief loop. A dedicated handler walks alongside your camel along peaceful morning dune ridges.',
      },
      {
        heading: 'Complete Lahbab 4x4 Safari Included',
        body: 'Along with camel trekking, this package includes free hotel pickup and drop-off anywhere in Dubai in a Land Cruiser or Nissan Patrol, 30-minute dune bashing, sandboarding, a high dune photo stop, and unlimited drinking water.',
      },
    ],
    addOns: [],
    faqs: [
      {
        question: 'How is this package different from the standard Morning Desert Safari?',
        answer:
          'At AED 170 per person (original AED 360), it includes everything in the standard Morning Desert Safari plus a longer camel trekking experience with a handler walking alongside.',
      },
      {
        question: 'What are the pickup and return times for the Morning Camel Trekking tour?',
        answer:
          'Hotel pickup operates between 7:30 AM and 8:00 AM anywhere in Dubai, with return approximately between 11:00 AM and 12:00 PM.',
      },
      {
        question: 'Can we ask for gentler 4x4 driving before the camel trek?',
        answer:
          'Yes, dune bashing can be made gentler or skipped upon request. Dune bashing is not recommended for pregnant guests or guests with serious back or neck injuries.',
      },
    ],
    seoTitle: 'Morning Desert Safari with Camel Trekking Dubai – AED 170',
    seoDescription:
      'Book Morning Desert Safari with Camel Trekking Dubai at AED 170 (was 360). Extended handler-led camel trek, Lahbab dune bashing, sandboarding & 4x4 hotel pickup.',
  },
  {
    id: 'pkg-morning-quad-safari',
    slug: 'morning-desert-safari-quad-bike',
    routePath: '/morning-safari-quad-bike',
    category: 'safari',
    subCategory: 'Morning Desert Safari',
    name: 'Morning Desert Safari with Quad Bike',
    eyebrow: 'Morning Desert Safari · Lahbab Red Dunes (7:30 AM–12:00 PM)',
    shortDescription:
      'Morning Lahbab Red Dunes tour with 4x4 dune bashing, sandboarding, camel ride, and a 30-minute self-drive Quad Bike adventure with helmet and free Dubai hotel pickup.',
    fullDescription:
      "Experience Dubai's red dunes in the cool morning hours with an exciting combination of 4x4 dune bashing, sandboarding, camel riding and a 30-minute self-drive quad bike adventure. Enjoy hotel pickup, stunning desert views and a thrilling morning experience before returning to your hotel around midday.",
    coverImage: IMAGE_ASSETS.quadBuggy.src,
    coverAlt:
      'Morning Desert Safari with Quad Bike self-drive session on red sand dunes in Dubai',
    galleryImages: [
      {
        src: IMAGE_ASSETS.quadBuggy.src,
        alt: 'Self-drive morning desert quad bike riding over red sand dunes in Dubai',
      },
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: 'Morning sandboarding session on crisp Lahbab dunes in Dubai',
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: 'Land Cruiser 4x4 parked on bright morning red sand dunes in Dubai',
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: 'Camel ride experience along morning red desert ridges',
      },
    ],
    duration: 'Approximately 4 hours',
    pickupTiming: 'Pickup 7:30 AM–8:00 AM',
    pickupDetails:
      'Free hotel pickup and drop-off anywhere in Dubai (return approx. 11:00 AM–12:00 PM)',
    tourType: 'Land Cruiser or Nissan Patrol 4x4 · English-speaking driver/guide',
    adultPrice: 440,
    sellingPrice: 210,
    childPrice: 220,
    childSellingPrice: 105,
    privateVehiclePrice: 1290,
    discountPercentage: 52,
    availability: 'Morning Only',
    featured: false,
    cardHighlights: [
      '30-minute self-drive Quad Bike session & helmet',
      '30-minute dune bashing at Lahbab Red Dunes',
      'Sandboarding, camel ride & high dune photos',
    ],
    includedActivities: [
      'Free hotel pickup and drop-off anywhere in Dubai',
      'Land Cruiser or Nissan Patrol 4x4',
      '30-minute dune bashing at Lahbab Red Dunes',
      '30-minute self-drive Quad Bike session',
      'Sandboarding',
      'Camel ride',
      'High dune photography stop',
      'Quad Bike helmet and safety briefing',
      'Unlimited drinking water',
      'English-speaking driver/guide',
    ],
    excludedActivities: [
      'Evening camp entry, BBQ dinner, or live evening shows',
      'Personal expenses and souvenir photography',
    ],
    foodAndRefreshments: ['Unlimited drinking water throughout the morning tour'],
    itinerary: [
      { time: '7:30–8:00 AM', activity: 'Hotel pickup' },
      { time: '8:30 AM', activity: '4x4 dune bashing' },
      { time: '9:15 AM', activity: 'Quad Bike adventure, sandboarding and camel ride' },
      { time: '10:00 AM', activity: 'High dune photography and refreshments' },
      { time: '11:00 AM–12:00 PM', activity: 'Hotel drop-off' },
    ],
    importantInfo: [
      'Follow all Quad Bike safety briefing instructions and wear the provided helmet.',
      'Dune bashing can be made gentler or skipped upon request.',
      'Pickup timing can vary slightly depending on hotel location.',
      'Sunscreen and sunglasses are recommended for bright morning desert light.',
      'Not recommended for pregnant guests or guests with serious back or neck injuries.',
    ],
    seoSections: [
      {
        heading: '30-Minute Self-Drive Quad Bike & Lahbab Red Dunes',
        body: 'Start your morning with free Dubai hotel pickup in a Land Cruiser or Nissan Patrol, enjoy 30 minutes of dune bashing at Lahbab Red Dunes, then take the controls for a 30-minute self-drive Quad Bike session with helmet and safety briefing alongside sandboarding and a camel ride.',
      },
      {
        heading: 'Morning Departure With Midday Hotel Return',
        body: 'Picked up between 7:30 AM and 8:00 AM with an English-speaking driver/guide and unlimited drinking water, you stop at a high dune photography vantage point before returning comfortably to your Dubai hotel around 11:00 AM–12:00 PM.',
      },
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: 'What is included in Morning Desert Safari with Quad Bike?',
        answer:
          'At AED 210 per person (original AED 440, 52% OFF), this tour includes free hotel pickup and drop-off anywhere in Dubai in a Land Cruiser or Nissan Patrol 4x4, 30-minute dune bashing at Lahbab Red Dunes, a 30-minute self-drive Quad Bike session with helmet and safety briefing, sandboarding, camel ride, high dune photography stop, unlimited drinking water, and an English-speaking driver/guide.',
      },
      {
        question: 'What are the pickup and return timings for this Morning Quad Bike tour?',
        answer:
          'Hotel pickup operates between 7:30 AM and 8:00 AM anywhere in Dubai, and hotel drop-off is approximately between 11:00 AM and 12:00 PM (approximately 4 hours total).',
      },
      {
        question: 'Are Quad Bike helmets and safety briefings included?',
        answer:
          'Yes, every rider receives a Quad Bike helmet and pre-ride safety briefing before starting the 30-minute self-drive Quad Bike session.',
      },
    ],
    seoTitle: 'Morning Desert Safari with Quad Bike Dubai – AED 210',
    seoDescription:
      'Book Morning Desert Safari with Quad Bike Dubai at AED 210 (was 440). Includes 30-min self-drive Quad Bike, helmet, 4x4 dune bashing, camel ride & hotel pickup.',
  },
  {
    id: 'pkg-overnight-safari',
    slug: 'overnight-desert-safari',
    routePath: '/overnight-safari',
    category: 'safari',
    name: 'Overnight Desert Safari',
    eyebrow: 'Dusk Till Dawn Under Stars',
    shortDescription:
      'Full evening safari program followed by stargazing around a desert campfire, private sleeping tent accommodation, and freshly cooked sunrise breakfast.',
    fullDescription:
      'Stay long after the evening crowds depart. The Overnight Desert Safari includes the full afternoon dune bashing, sunset stop, camel ride, and BBQ feast—then transitions into a tranquil stargazing night in comfortable desert tents with warm bedding, followed by sunrise views and an Arabian & continental breakfast before your morning return.',
    coverImage: IMAGE_ASSETS.overnightCamp.src,
    coverAlt: IMAGE_ASSETS.overnightCamp.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.overnightCamp.src, alt: IMAGE_ASSETS.overnightCamp.alt },
      { src: IMAGE_ASSETS.bbqFeast.src, alt: IMAGE_ASSETS.bbqFeast.alt },
      { src: IMAGE_ASSETS.heroDunes.src, alt: IMAGE_ASSETS.heroDunes.alt },
    ],
    duration: '17 Hours (15:00 – 08:30 Next Day)',
    pickupTiming: 'Pickup 15:00 · Return 09:00',
    pickupDetails: '4x4 hotel pickup at 15:00; morning return drop-off around 09:00',
    adultPrice: 460,
    childPrice: 230,
    privateVehiclePrice: 2200,
    discountPercentage: 10,
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      'Evening Safari & BBQ Dinner',
      'Private Desert Tent & Campfire',
      'Sunrise Walk & Morning Breakfast',
    ],
    includedActivities: [
      'Complete Evening Desert Safari dune bashing & camp activities',
      'Private Bedouin-style sleeping tent with pillows, linens & blankets',
      'Late-evening campfire & quiet desert stargazing',
      'Sunrise dune walk before breakfast',
      'Dedicated morning 4x4 return transfer to Dubai',
    ],
    excludedActivities: [
      'Quad biking & dune buggy rides (optional add-on)',
      'Personal travel insurance',
    ],
    foodAndRefreshments: [
      'Evening Arabic coffee, dates, snacks & full BBQ dinner',
      'Morning breakfast featuring eggs, Arabic bread, cheeses, fruit, tea & coffee',
      'Unlimited water and soft drinks throughout your stay',
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: 'Are shower and restroom facilities available overnight?',
        answer:
          'Yes, clean camp washroom facilities with running water are maintained throughout the evening and morning.',
      },
      {
        question: 'Is warm bedding provided during winter nights?',
        answer:
          'Yes, desert temperatures drop between November and March, so insulated mattresses and heavy blankets are prepared for every guest.',
      },
    ],
    seoTitle: 'Overnight Desert Safari Dubai – Stargazing Camp & Sunrise Breakfast',
    seoDescription:
      'Sleep under Arabian desert stars on an Overnight Desert Safari in Dubai with dune bashing, BBQ dinner, campfire, tent accommodation, and sunrise breakfast.',
  },
  {
    id: 'pkg-private-dune-bashing',
    slug: 'private-dune-bashing',
    routePath: '/private-dune-bashing',
    category: 'safari',
    subCategory: 'Private Desert Safari',
    name: 'Private Dune Bashing',
    eyebrow: 'Private Desert Safari · Exclusive 4x4 Vehicle (Up to 6 Guests)',
    shortDescription:
      'Private 4x4 Land Cruiser or Nissan Patrol for up to 6 guests featuring 30-minute Lahbab red dune bashing, sandboarding, camel ride, and a 30-minute high dune photography stop.',
    fullDescription:
      'Reserve a dedicated Private 4x4 Land Cruiser or Nissan Patrol exclusively for your family or group (up to 6 guests per vehicle) with free hotel pickup and drop-off anywhere in Dubai. Journey to the Lahbab Red Dunes for 30 minutes of private dune bashing tailored to your comfort level by a licensed driver, followed by sandboarding, a camel ride, and a 30-minute high dune photography stop. This focused 4-hour afternoon excursion does not include desert camp entry, BBQ dinner, or evening entertainment, returning to your hotel approximately 4 hours after pickup.',
    coverImage: '/src/assets/images/private_dune_bashing_1795159992174.jpg',
    coverAlt:
      'Private 4x4 SUV dune bashing across Lahbab red sand dunes in Dubai during afternoon sun',
    galleryImages: [
      {
        src: '/src/assets/images/private_dune_bashing_1795159992174.jpg',
        alt: 'Exclusive private 4x4 SUV climbing crimson Lahbab red dunes in Dubai',
      },
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: 'Private desert sandboarding down fine red dunes in Dubai',
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: 'Camel ride experience along golden Dubai desert ridges',
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: '30-minute high dune photography stop overlooking Lahbab Red Dunes',
      },
    ],
    duration: 'Approximately 4 hours',
    pickupTiming: 'Pickup 1:30 PM – 2:00 PM',
    pickupDetails:
      'Free private hotel pickup & drop-off anywhere in Dubai (1:30 PM – 2:00 PM)',
    tourType: 'Private Land Cruiser or Nissan Patrol (Up to 6 Guests)',
    location: 'Dubai / Lahbab Red Dunes',
    pricingModel: 'per_vehicle',
    maxCapacity: 6,
    adultPrice: 1300,
    sellingPrice: 640,
    childPrice: 1300,
    childSellingPrice: 640,
    privateVehiclePrice: 640,
    unitDisplayLabel: 'per vehicle',
    discountPercentage: 51,
    availability: 'Daily',
    featured: false,
    cardHighlights: [
      'Private 4x4 Land Cruiser or Nissan Patrol (Up to 6 Guests)',
      '30-Min Private Dune Bashing, Sandboarding & Camel Ride',
      '30-Min High Dune Photography Stop (No Camp Entry)',
    ],
    includedActivities: [
      'Private 4x4 Land Cruiser or Nissan Patrol for up to 6 guests',
      '30 minutes private dune bashing with licensed driver',
      'Sandboarding',
      'Camel ride',
      '30-minute high dune photography stop',
      'Private hotel pickup and drop-off anywhere in Dubai',
    ],
    excludedActivities: [
      'Desert camp entry',
      'BBQ dinner and evening camp refreshments',
      'Evening entertainment (Belly dance, Tanura, and fire shows)',
      'Quad biking and dune buggy rides (available as optional add-ons)',
    ],
    foodAndRefreshments: [
      'Chilled complimentary bottled water inside your private 4x4 vehicle',
      'No desert camp entry or BBQ dinner included — return approx. 4 hours after pickup',
    ],
    itinerary: [
      {
        time: '1:30 PM – 2:00 PM',
        activity: 'Private hotel pickup anywhere in Dubai in your exclusive 4x4 Land Cruiser or Nissan Patrol',
      },
      {
        time: '2:45 PM',
        activity: '30 minutes private dune bashing across Lahbab Red Dunes with licensed driver',
      },
      {
        time: '3:30 PM',
        activity: 'Sandboarding and camel ride experience in the desert',
      },
      {
        time: '4:15 PM',
        activity: '30-minute high dune photography stop overlooking Lahbab Red Dunes',
      },
      {
        time: '5:30 PM – 6:00 PM',
        activity: 'Private hotel drop-off (return approximately 4 hours after pickup)',
      },
    ],
    importantInfo: [
      'Pricing is AED 640 per private vehicle for up to 6 guests, not per person.',
      'This package does not include desert camp entry, BBQ dinner, or evening entertainment. Return is approximately 4 hours after pickup.',
      'Private dune bashing pace can be tailored to your group—gentle scenic cruising or thrilling climbs—or skipped upon request.',
      'Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.',
      'Free door-to-door private hotel pickup and drop-off anywhere in Dubai.',
    ],
    seoSections: [
      {
        heading: 'Exclusive 4x4 Desert Excursion — Priced Per Vehicle for Up to 6 Guests',
        body: 'Ideal for families, couples, and private groups wanting pure red-dune adventure without an evening camp stay. Your AED 640 flat vehicle rate covers up to 6 passengers in a private Land Cruiser or Nissan Patrol with flexible, driver-guided dune pacing.',
      },
      {
        heading: '30-Min Dune Bashing, Sandboarding, Camel Ride & High Dune Photos',
        body: 'After 1:30 PM–2:00 PM private pickup in Dubai, enjoy 30 minutes of dune bashing in Lahbab Red Dunes, sandboarding, a camel ride, and an unhurried 30-minute high dune photography stop before returning approximately 4 hours after pickup.',
      },
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: 'Is AED 640 per person or per private vehicle?',
        answer:
          'AED 640 (down from AED 1,300) is the total price per private 4x4 vehicle covering 1 to 6 guests—not per person.',
      },
      {
        question: 'Does Private Dune Bashing include desert camp entry or BBQ dinner?',
        answer:
          'No. This 4-hour excursion focuses strictly on private dune bashing, sandboarding, a camel ride, and a 30-minute high dune photography stop, returning approximately 4 hours after pickup. For camp entry and BBQ dinner, choose Private Desert Safari with BBQ Dinner.',
      },
      {
        question: 'What time is pickup and which vehicles are used?',
        answer:
          'Free private hotel pickup operates anywhere in Dubai between 1:30 PM and 2:00 PM in a private 4x4 Land Cruiser or Nissan Patrol.',
      },
      {
        question: 'Can we request gentler dune driving for children or older relatives?',
        answer:
          'Yes. Because the vehicle is exclusively yours, your licensed driver tailors dune bashing intensity to your group’s comfort or can skip steep climbs upon request.',
      },
    ],
    seoTitle: 'Private Dune Bashing Dubai – AED 640 Per Vehicle (Up to 6 Guests)',
    seoDescription:
      'Book Private Dune Bashing in Dubai for AED 640 per private 4x4 vehicle (up to 6 guests). Includes Lahbab red dune bashing, sandboarding, camel ride & photo stop.',
  },
  {
    id: 'pkg-private-bbq-safari',
    slug: 'private-desert-safari-bbq-dinner',
    routePath: '/private-desert-safari-bbq-dinner',
    category: 'safari',
    subCategory: 'Private Desert Safari',
    name: 'Private Desert Safari with BBQ Dinner',
    eyebrow: 'Private Desert Safari · Exclusive 4x4 & Evening BBQ Camp (Up to 6 Guests)',
    shortDescription:
      'Private Land Cruiser or Nissan Patrol for up to 6 guests (AED 830 per vehicle, not per person) with 30-min dune bashing, sandboarding, camel ride, 30-min high dune photo stop, camp entry, live BBQ buffet & shows.',
    fullDescription:
      'Reserve a dedicated Private Land Cruiser or Nissan Patrol exclusively for your family or group of up to 6 guests at a flat rate of AED 830 per vehicle (originally AED 1,700 per vehicle—never multiplied by the number of guests). Starting with private Dubai hotel pickup between 1:00 PM and 1:30 PM, enjoy 30 minutes of dune bashing with a licensed driver across Lahbab red dunes, sandboarding, a camel ride, and a 30-minute high dune photo stop before entering the desert camp for henna, shisha, Arabic dress photography, unlimited water, tea, and soft drinks, a live vegetarian and non-vegetarian BBQ buffet, and Belly dance, Tanura, and fire shows until hotel drop-off at approximately 9:30 PM.',
    coverImage: '/src/assets/images/private_bbq_hero_1795161969241.jpg',
    coverAlt:
      'Private Nissan Patrol 4x4 parked beside sculpted Lahbab red sand dunes overlooking a lantern-lit desert BBQ camp at golden sunset',
    galleryImages: [
      {
        src: '/src/assets/images/private_bbq_hero_1795161969241.jpg',
        alt: 'Private 4x4 Nissan Patrol at sunset overlooking lantern-lit desert camp and charcoal BBQ grill',
      },
      {
        src: '/src/assets/images/private_bbq_dunes_1795161969899.jpg',
        alt: 'Private 4x4 Toyota Land Cruiser dune bashing across Lahbab red dunes in Dubai',
      },
      {
        src: '/src/assets/images/private_bbq_camel_stop_1795161969875.jpg',
        alt: 'Private camel ride, sandboarding, and 30-minute high dune sunset photo stop in Lahbab',
      },
      {
        src: '/src/assets/images/private_bbq_shows_1795161969184.jpg',
        alt: 'Live vegetarian and non-vegetarian BBQ buffet and Tanura cultural show at Dubai desert camp',
      },
    ],
    duration: '7–8 hours',
    pickupTiming: 'Pickup 1:00 PM – 1:30 PM · Return approx. 9:30 PM',
    pickupDetails:
      'Private hotel pickup 1:00 PM – 1:30 PM · Return approximately 9:30 PM',
    tourType: 'Private Land Cruiser or Nissan Patrol (Up to 6 Guests)',
    location: 'Dubai / Lahbab Red Dunes',
    pricingModel: 'per_vehicle',
    maxCapacity: 6,
    adultPrice: 1700,
    sellingPrice: 830,
    childPrice: 1700,
    childSellingPrice: 830,
    privateVehiclePrice: 830,
    unitDisplayLabel: 'per vehicle',
    discountPercentage: Math.round(((1700 - 830) / 1700) * 100),
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      'Private Land Cruiser or Nissan Patrol (Up to 6 Guests)',
      '30-Min Dune Bashing, Sandboarding, Camel Ride & Photo Stop',
      'Desert Camp, Henna, Shisha, Live BBQ Buffet & Live Shows',
    ],
    includedActivities: [
      'Private Land Cruiser or Nissan Patrol for up to 6 guests',
      'Private hotel pickup and drop-off',
      '30-minute dune bashing with licensed driver',
      'Sandboarding on Lahbab red dunes',
      'Camel ride',
      '30-minute high dune photo stop',
      'Desert camp entry',
      'Henna, shisha and Arabic dress photography',
      'Live BBQ buffet (vegetarian and non-vegetarian)',
      'Belly dance, Tanura and fire shows',
      'Unlimited water, tea and soft drinks',
    ],
    excludedActivities: [
      'Self-drive quad biking and dune buggy rides (available as optional add-ons)',
      'Alcoholic beverages at the desert camp',
      'Souvenir photography prints and personal gratuities',
    ],
    foodAndRefreshments: [
      'Live BBQ buffet (vegetarian and non-vegetarian) grilled fresh on site',
      'Unlimited water, tea and soft drinks throughout the evening',
      'Camp hospitality including henna, shisha, and Arabic dress photography',
    ],
    itinerary: [
      {
        time: '1:00–1:30 PM',
        activity: 'Private hotel pickup',
      },
      {
        time: '2:30 PM',
        activity: 'Dune bashing',
      },
      {
        time: '3:30 PM',
        activity: 'Sandboarding, camel ride and high dune photography',
      },
      {
        time: '5:30 PM',
        activity: 'Desert camp arrival and activities',
      },
      {
        time: '7:00 PM',
        activity: 'BBQ dinner and cultural shows',
      },
      {
        time: '9:30 PM',
        activity: 'Hotel drop-off',
      },
    ],
    importantInfo: [
      'Flat Vehicle Pricing: AED 830 per vehicle (original AED 1,700) covers up to 6 guests and is NOT multiplied by the number of guests.',
      'Safety Notes: 30-minute dune bashing is led by a licensed off-road driver in a roll-cage-equipped 4x4 with individual seatbelts and can be made gentler or skipped upon request. Not recommended for pregnant guests (especially first trimester) or guests with serious back, neck, or heart conditions.',
      'Pickup Flexibility: Door-to-door private hotel pickup operates between 1:00 PM and 1:30 PM across Dubai; exact arrival may vary slightly by district and traffic, with return drop-off at approximately 9:30 PM.',
      'Food Allergy Information: The live BBQ buffet features both vegetarian and non-vegetarian items. Guests with nut, dairy, gluten, seafood, or other food allergies should notify our reservations team in advance.',
      'Seasonal Clothing Recommendations: Wear breathable daytime clothing and sandals or trainers for soft red sand; between November and March, bring a light jacket or shawl for cooler desert evenings.',
    ],
    seoSections: [
      {
        heading: 'Exclusive 4x4 Vehicle Priced Per Vehicle for Up to 6 Guests',
        body: 'At AED 830 per vehicle (crossed-out original price AED 1,700), your entire party of 1 to 6 guests travels together in a Private Land Cruiser or Nissan Patrol—with no per-person multiplier. Enjoy private door-to-door Dubai hotel pickup between 1:00 PM and 1:30 PM and custom-paced 30-minute Lahbab dune bashing with a licensed driver.',
      },
      {
        heading: 'Sandboarding, High Dune Sunset Stop, Live BBQ Buffet & Evening Shows',
        body: 'After sandboarding on Lahbab red dunes, a camel ride, and a 30-minute high dune photo stop, enter the desert camp for henna, shisha, Arabic dress photography, unlimited water, tea, and soft drinks, a live vegetarian and non-vegetarian BBQ buffet, and Belly dance, Tanura, and fire shows before returning around 9:30 PM.',
      },
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: 'Is AED 830 per person or for the entire private vehicle?',
        answer:
          'AED 830 (down from the original AED 1,700 per vehicle) is a flat price per private Land Cruiser or Nissan Patrol covering up to 6 guests. It is NOT multiplied by the number of guests—whether you travel as 2, 4, or 6 guests, the vehicle fare remains AED 830.',
      },
      {
        question: 'What are the pickup, duration, and return times?',
        answer:
          'Private hotel pickup takes place between 1:00 PM and 1:30 PM anywhere in Dubai (with slight flexibility depending on your hotel or residence district), the tour lasts 7–8 hours, and hotel drop-off is at approximately 9:30 PM.',
      },
      {
        question: 'Can dune bashing be gentler for children or senior guests?',
        answer:
          'Yes. Because the 4x4 vehicle is exclusively private for your group, your licensed driver can tailor the 30-minute dune bashing intensity to a gentler scenic pace or bypass steep drops altogether upon request.',
      },
      {
        question: 'Are vegetarian dishes and food allergy accommodations available?',
        answer:
          'Yes. The live BBQ buffet offers both vegetarian and non-vegetarian dishes alongside unlimited water, tea, and soft drinks. Please inform us in advance about any food allergies so our camp team can prepare safely.',
      },
      {
        question: 'What clothing should we wear for an afternoon-to-evening desert safari?',
        answer:
          'Breathable, light clothing and comfortable sandals or sneakers are best for sandboarding and walking on warm dunes. During cooler winter months (November to March), pack a light jacket or sweater for the evening shows after sunset.',
      },
    ],
    seoTitle: 'Private Desert Safari with BBQ Dinner Dubai – AED 830 Per Vehicle',
    seoDescription:
      'Book Private Desert Safari with BBQ Dinner in Dubai for AED 830 per vehicle (was AED 1,700) for up to 6 guests. Private 4x4 pickup 1:00–1:30 PM, Lahbab dune bashing, live BBQ & shows.',
  },
  {
    id: 'pkg-luxury-private-safari',
    slug: 'luxury-private-desert-safari',
    routePath: '/luxury-private-desert-safari',
    category: 'safari',
    subCategory: 'Private Desert Safari',
    name: 'Luxury Private, All Inclusive',
    eyebrow: 'Private Desert Safari · Two 30-Min Quad Bikes, Falcon Photo & VIP Sofa Lounge (Up to 6 Guests)',
    shortDescription:
      'Standalone all-inclusive private 4x4 tour for up to 6 guests (AED 1,480 per vehicle, not per person) with two 30-min self-drive quad bikes, falcon photography, VIP sofa seating, private shisha & BBQ buffet.',
    fullDescription:
      'Reserve our flagship standalone Luxury Private, All Inclusive desert safari for up to 6 guests at AED 1,480 per vehicle (originally AED 3,000 per vehicle—never multiplied by guest count). Travel in a dedicated Private Land Cruiser or Nissan Patrol with a licensed driver and free hotel pickup and drop-off in Dubai (1:00 PM – 1:30 PM). Over 7–8 hours, enjoy 30-minute dune bashing, sandboarding, a camel ride, a 30-minute high-dune photo stop, two self-drive quad bikes (30 minutes each), falcon photography, desert camp entry, henna, Arabic dress photography, a vegetarian and non-vegetarian BBQ buffet, Belly dance, Tanura and fire shows, unlimited water, tea, soft drinks and evening refreshments, plus reserved VIP sofa seating and private shisha.',
    coverImage: '/src/assets/images/luxury_private_safari_1795159991912.jpg',
    coverAlt:
      'Luxury Private, All Inclusive desert safari VIP sofa seating with private shisha, two quad bikes, and luxury 4x4 SUV at twilight',
    galleryImages: [
      {
        src: '/src/assets/images/luxury_private_safari_1795159991912.jpg',
        alt: 'VIP sofa seating with private shisha, two quad bikes, and private 4x4 SUV at dusk',
      },
      {
        src: '/src/assets/images/luxury_private_quads_1795162413918.jpg',
        alt: 'Two self-drive quad bikes riding across Lahbab red sand dunes in Dubai',
      },
      {
        src: '/src/assets/images/private_falcon_experience_1795159992047.jpg',
        alt: 'Falcon photography experience at golden hour overlooking Lahbab dunes and VIP lounge',
      },
      {
        src: '/src/assets/images/private_safari_bbq_1795159992533.jpg',
        alt: 'Charcoal-grilled vegetarian and non-vegetarian BBQ buffet and Arabian hospitality in the desert',
      },
    ],
    duration: '7–8 hours',
    pickupTiming: 'Pickup 1:00 PM – 1:30 PM',
    pickupDetails:
      'Free hotel pickup and drop-off in Dubai (1:00 PM – 1:30 PM)',
    tourType: 'Private Land Cruiser/Nissan Patrol with licensed driver (Up to 6 Guests)',
    location: 'Dubai / Lahbab Red Dunes',
    pricingModel: 'per_vehicle',
    maxCapacity: 6,
    adultPrice: 3000,
    sellingPrice: 1480,
    childPrice: 3000,
    childSellingPrice: 1480,
    privateVehiclePrice: 1480,
    unitDisplayLabel: 'per vehicle',
    discountPercentage: Math.round(((3000 - 1480) / 3000) * 100),
    availability: 'Daily',
    featured: false,
    cardHighlights: [
      'Two Self-Drive Quad Bikes (30 Min Each) & Falcon Photography',
      'VIP Sofa Seating, Private Shisha & Unlimited Refreshments',
      'Private 4x4 (Up to 6 Guests), BBQ Buffet & Live Shows',
    ],
    includedActivities: [
      'Private Land Cruiser/Nissan Patrol with licensed driver',
      '30-minute dune bashing',
      'Sandboarding, camel ride and 30-minute high-dune photo stop',
      'Desert camp entry, henna, Arabic dress photography and BBQ buffet (vegetarian/non-vegetarian)',
      'Belly dance, Tanura and fire shows',
      'Unlimited water, tea, soft drinks and evening refreshments',
      'Two self-drive quad bikes, 30 minutes each',
      'Falcon photography',
      'VIP sofa seating and private shisha',
      'Free hotel pickup and drop-off in Dubai',
    ],
    excludedActivities: [
      'Additional quad bikes beyond the 2 included 30-minute sessions',
      'Alcoholic beverages at the desert camp',
      'Souvenir photography prints and personal gratuities',
    ],
    foodAndRefreshments: [
      'Unlimited water, tea, soft drinks and evening refreshments',
      'Private shisha served at your VIP sofa seating',
      'BBQ buffet with vegetarian and non-vegetarian dishes',
    ],
    itinerary: [
      {
        time: '1:00 PM – 1:30 PM',
        activity: 'Free hotel pickup in Dubai in your Private Land Cruiser/Nissan Patrol with licensed driver',
      },
      {
        time: '2:30 PM',
        activity: '30-minute dune bashing across Lahbab red dunes',
      },
      {
        time: '3:15 PM',
        activity: 'Two self-drive quad bikes (30 minutes each), sandboarding & camel ride',
      },
      {
        time: '4:30 PM',
        activity: '30-minute high-dune photo stop & falcon photography',
      },
      {
        time: '5:30 PM',
        activity: 'Desert camp entry, VIP sofa seating, private shisha, henna, Arabic dress photography & refreshments',
      },
      {
        time: '7:00 PM',
        activity: 'BBQ buffet (vegetarian/non-vegetarian) & Belly dance, Tanura and fire shows',
      },
      {
        time: '8:30 PM – 9:30 PM',
        activity: 'Free hotel drop-off in Dubai (7–8 hours total)',
      },
    ],
    importantInfo: [
      'Flat Vehicle Pricing: AED 1,480 per vehicle (original AED 3,000) covers up to 6 guests and is NEVER multiplied by the number of guests.',
      'Quad Bike Safety: Includes two self-drive quad bikes for 30 minutes each with helmets and a safety briefing prior to riding.',
      'Dune Bashing Flexibility: 30-minute dune bashing can be tailored to a gentler pace or skipped upon request. Not recommended for pregnant guests (especially first trimester) or guests with serious back or neck injuries.',
      'Pickup & Allergies: Free hotel pickup and drop-off in Dubai operate between 1:00 PM and 1:30 PM (timing varies slightly by district). Inform us in advance of any food allergies.',
      'Seasonal Clothing: Wear breathable daytime clothing and sandals or sneakers; bring a light jacket during cooler winter evenings (November–March).',
    ],
    seoSections: [
      {
        heading: 'All-Inclusive Private 4x4, Two Quad Bikes & Falcon Photography',
        body: 'Built as a complete standalone VIP desert experience for up to 6 guests at AED 1,480 per vehicle (original AED 3,000). Alongside your Private Land Cruiser/Nissan Patrol with licensed driver, 30-minute dune bashing, sandboarding, camel ride, and 30-minute high-dune photo stop, your group receives two self-drive quad bikes (30 minutes each) and falcon photography.',
      },
      {
        heading: 'VIP Sofa Seating, Private Shisha, BBQ Buffet & Live Shows',
        body: 'At the desert camp, enjoy reserved VIP sofa seating and private shisha, unlimited water, tea, soft drinks and evening refreshments, henna, Arabic dress photography, a vegetarian and non-vegetarian BBQ buffet, and live Belly dance, Tanura, and fire shows with free hotel pickup and drop-off in Dubai.',
      },
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: 'Is AED 1,480 per person or per private vehicle for up to 6 guests?',
        answer:
          'AED 1,480 (reduced from AED 3,000 per vehicle, 51% off) is a flat price per private vehicle covering 1 to 6 guests. It is NOT per person and is never multiplied by guest count.',
      },
      {
        question: 'How do the two self-drive quad bikes work in this package?',
        answer:
          'This standalone package includes two self-drive quad bikes with 30 minutes of riding time on each quad bike, complete with protective helmets and pre-ride safety instructions.',
      },
      {
        question: 'What VIP camp amenities are included in Luxury Private, All Inclusive?',
        answer:
          'Your group receives reserved VIP sofa seating, private shisha, unlimited water, tea, soft drinks and evening refreshments, henna, Arabic dress photography, a vegetarian/non-vegetarian BBQ buffet, falcon photography, and Belly dance, Tanura and fire shows.',
      },
      {
        question: 'What time is pickup and how long is the tour?',
        answer:
          'Free hotel pickup in Dubai runs between 1:00 PM and 1:30 PM in your Private Land Cruiser/Nissan Patrol with a licensed driver, and the complete tour lasts 7–8 hours.',
      },
    ],
    seoTitle: 'Luxury Private, All Inclusive Desert Safari Dubai – AED 1,480 Per Vehicle',
    seoDescription:
      'Book Luxury Private, All Inclusive Desert Safari in Dubai at AED 1,480 per vehicle (was AED 3,000, up to 6 guests). Private 4x4, 2 quad bikes, falcon photo, VIP sofa, private shisha & BBQ.',
  },
  {
    id: 'pkg-premium-safari',
    slug: 'premium-desert-safari',
    routePath: '/premium-safari',
    category: 'safari',
    name: 'Premium Desert Safari',
    eyebrow: 'Curated Heritage Camp & Extended Dune Route',
    shortDescription:
      'An elevated heritage desert excursion with extended Lahbab dune crossing, falcon photo encounter, artisan lounge seating, and chef-led live grill dining.',
    fullDescription:
      'Built for discerning travelers who value refined camp architecture and unhurried desert scenery. Enjoy an extended 50-minute red dune crossing in late-model 4x4 SUVs, an evening falcon encounter, shaded majlis terraces, and curated multi-course Arabian barbecue crafted fresh over glowing charcoal.',
    coverImage: IMAGE_ASSETS.camelCaravan.src,
    coverAlt: IMAGE_ASSETS.camelCaravan.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.camelCaravan.src, alt: IMAGE_ASSETS.camelCaravan.alt },
      { src: IMAGE_ASSETS.overnightCamp.src, alt: IMAGE_ASSETS.overnightCamp.alt },
      { src: IMAGE_ASSETS.bbqFeast.src, alt: IMAGE_ASSETS.bbqFeast.alt },
    ],
    duration: '7 Hours (14:30 – 21:30)',
    pickupTiming: 'Pickup 14:15 – 14:45',
    pickupDetails: 'Late-model 4x4 pickup from Dubai hotels & residences',
    adultPrice: 490,
    childPrice: 245,
    privateVehiclePrice: 2100,
    discountPercentage: 10,
    availability: 'Daily',
    featured: true,
    cardHighlights: [
      '50-Min Lahbab Dune Route',
      'Falcon Encounter & Camel Trek',
      'Chef-Led Live Grill Dining',
    ],
    includedActivities: [
      'Extended 50-minute Lahbab red dune expedition',
      'Guided sunset dune ridge walk & falcon encounter',
      'Artisan heritage camp with cushioned lounge seating',
      'Extended camel trek & sandboarding',
      'Live oud music, Tanoura & fire performance',
    ],
    excludedActivities: [
      'Quad biking & dune buggy rides (available as add-ons)',
      'Vintage convertible upgrade',
    ],
    foodAndRefreshments: [
      'Artisanal Arabic hospitality welcome with saffron Qahwa & dates',
      'Chef-led live grill dinner with lamb chops, grilled prawns, mezze & kunafa',
      'Unlimited non-alcoholic specialty mocktails, water & tea',
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: 'What makes the Premium Desert Safari distinct?',
        answer:
          'You receive a longer Lahbab dune route, smaller camp guest capacity, falcon encounter, and an upgraded multi-course grilled menu.',
      },
    ],
    seoTitle: 'Premium Desert Safari Dubai – Heritage Camp & Extended Dune Route',
    seoDescription:
      'Indulge in a Premium Desert Safari in Dubai featuring extended Lahbab dune bashing, falcon photo encounter, artisan camp seating, and gourmet BBQ.',
  },
  {
    id: 'exp-quad-biking',
    slug: 'quad-biking',
    routePath: '/quad-biking',
    category: 'experience',
    name: 'Quad Biking Dubai',
    eyebrow: 'Self-Drive Open Desert Trails',
    shortDescription:
      'Ride powerful automatic 4x4 quad bikes across open red desert trails with safety briefing, helmet, goggles, and an experienced trail marshal.',
    fullDescription:
      'Take the handlebars across dedicated open-desert riding corridors surrounded by towering Lahbab dunes. Suitable for first-time riders and seasoned enthusiasts alike, every quad bike session starts with a clear orientation, protective helmet and goggles, and paced guidance from our desert trail marshals.',
    coverImage: IMAGE_ASSETS.quadBuggy.src,
    coverAlt: IMAGE_ASSETS.quadBuggy.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.quadBuggy.src, alt: IMAGE_ASSETS.quadBuggy.alt },
      { src: IMAGE_ASSETS.eveningSunset.src, alt: IMAGE_ASSETS.eveningSunset.alt },
    ],
    duration: '60 Minutes Riding (3 Hours With Optional Transfer)',
    pickupTiming: 'Morning or Sunset Slots',
    pickupDetails: 'Direct desert trailhead arrival or hotel pickup option',
    adultPrice: 260,
    childPrice: 130,
    discountPercentage: 10,
    availability: 'Daily',
    featured: false,
    cardHighlights: [
      '60-Min Guided Open-Dune Quad',
      'Safety Helmet & Dust Goggles',
      'Trail Marshal & Recovery Support',
    ],
    includedActivities: [
      '60-minute guided open-desert quad bike ride (350cc–450cc class)',
      'Safety briefing, helmet, and dust goggles',
      'Lead trail guide & support recovery vehicle',
      'Optional dune crest photo stop',
    ],
    excludedActivities: [
      'Evening camp BBQ dinner unless combined with Evening Safari',
      'Personal accident coverage beyond standard briefing compliance',
    ],
    foodAndRefreshments: ['Chilled bottled water at the riding lounge'],
    addOns: [SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: 'Do I need a driver’s license for quad biking?',
        answer:
          'No driving license is required for guided desert quad tracks. Minimum rider age for solo quads is 16 years.',
      },
    ],
    seoTitle: 'Quad Biking Dubai – Open Red Dune Trail Adventures',
    seoDescription:
      'Ride guided 350cc–450cc quad bikes across Dubai’s red sand dunes with safety gear, trail marshals, and flexible morning or afternoon slots.',
  },
  {
    id: 'exp-dune-buggy',
    slug: 'dune-buggy',
    routePath: '/dune-buggy',
    category: 'experience',
    subCategory: 'Dune Buggy',
    name: '2-Seater Dune Buggy Dubai',
    eyebrow: 'Dune Buggy · Roll Cage, Bucket Seats & Guide Vehicle Support (2 People)',
    shortDescription:
      'Self-drive a sporty 2-seater roll-caged off-road dune buggy across Dubai’s red dunes (AED 630 per buggy for 2 people, not per person) with 4x4 Land Cruiser pickup, sandboarding, and high-dune photo stop.',
    fullDescription:
      'Take the wheel of a sporty, side-by-side 2-seater off-road dune buggy engineered with a full tubular steel roll cage, twin bolstered bucket seats, 4-point safety harnesses, and long-travel desert suspension. Priced at AED 630 per buggy for 2 people (original price AED 1,300—never multiplied per person), this approximately 3-hour Morning or Afternoon adventure includes 4x4 Land Cruiser hotel pickup and drop-off in Dubai, a 30-minute self-drive buggy session led by a professional desert guide with guide vehicle support, safety helmet, goggles, safety briefing, sandboarding on the red dunes, a high-dune photography stop, and bottled water.',
    coverImage: '/src/assets/images/buggy_2seater_hero_1795162764234.jpg',
    coverAlt:
      'Sporty 2-seater roll-caged desert dune buggy with bucket seats carving crimson Lahbab sand dunes in Dubai',
    galleryImages: [
      {
        src: '/src/assets/images/buggy_2seater_hero_1795162764234.jpg',
        alt: '2-seater roll-caged off-road dune buggy throwing red sand across Lahbab dunes in Dubai',
      },
      {
        src: '/src/assets/images/buggy_2seater_cockpit_1795162764675.jpg',
        alt: 'Tubular steel roll cage, twin racing bucket seats, 4-point harnesses, helmets, and goggles on a 2-seater dune buggy',
      },
      {
        src: '/src/assets/images/buggy_2seater_convoy_1795162765674.jpg',
        alt: 'Guided 2-seater dune buggy crossing red sand ridges with 4x4 guide vehicle support',
      },
      {
        src: '/src/assets/images/buggy_2seater_sandboard_1795162765569.jpg',
        alt: 'Sandboarding and high-dune photography stop beside a parked 2-seater desert dune buggy',
      },
    ],
    duration: 'Approximately 3 hours',
    pickupTiming: 'Morning or Afternoon',
    pickupDetails: '4x4 Land Cruiser hotel pickup and drop-off in Dubai (Morning or Afternoon)',
    tourType: '2-Seater Roll-Caged Dune Buggy + 4x4 Land Cruiser Transfer',
    location: 'Dubai / Lahbab Red Dunes',
    includedPersons: 2,
    maxCapacity: 2,
    maxGuests: 12,
    unitDisplayLabel: 'per buggy (2 people)',
    adultPrice: 1300,
    sellingPrice: 630,
    childPrice: 1300,
    childSellingPrice: 630,
    discountPercentage: Math.round(((1300 - 630) / 1300) * 100),
    availability: 'Daily',
    featured: false,
    cardHighlights: [
      '30-Min Self-Drive 2-Seater Off-Road Buggy (Roll Cage & Bucket Seats)',
      '4x4 Land Cruiser Pickup, Guide Vehicle Support & Safety Gear',
      'Sandboarding on Red Dunes, High-Dune Photo Stop & Bottled Water',
    ],
    includedActivities: [
      '4x4 Land Cruiser hotel pickup and drop-off in Dubai',
      '30-minute self-drive 2-seater off-road dune buggy experience',
      'Professional desert guide with guide vehicle support',
      'Safety helmet, goggles and safety briefing',
      'Sandboarding on the red dunes',
      'High-dune photography stop',
      'Bottled water',
    ],
    excludedActivities: [
      'Evening desert camp BBQ dinner and live camp shows',
      'Optional damage waiver upgrade at check-in',
      'Personal expenses and souvenir photography prints',
    ],
    foodAndRefreshments: ['Chilled bottled water throughout the desert session'],
    itinerary: [
      {
        time: 'Morning or Afternoon',
        activity: '4x4 Land Cruiser hotel pickup in Dubai',
      },
      {
        time: 'Desert Base Arrival',
        activity: 'Safety briefing, helmet & goggles fitting, and 2-seater buggy cockpit orientation',
      },
      {
        time: '30-Min Self-Drive',
        activity: 'Guided 2-seater off-road dune buggy drive with guide vehicle support',
      },
      {
        time: 'Dune Crest Stop',
        activity: 'Sandboarding on the red dunes, high-dune photography stop & bottled water',
      },
      {
        time: 'Approx. 3 Hours Total',
        activity: '4x4 Land Cruiser drop-off back at your Dubai hotel',
      },
    ],
    importantInfo: [
      'Per-Buggy Pricing: AED 630 per buggy (original AED 1,300) covers 2 people (driver + passenger) — NOT per person.',
      'Buggy vs. Quad Bike: Unlike straddle-style open quad bikes, a 2-seater dune buggy features a full steel roll cage, side-by-side bucket seats, steering wheel, and 4-point harnesses.',
      'Driver & Passenger Age: Drivers must meet minimum age/safety requirements (16–18+ depending on briefing); passengers ride safely strapped into the adjacent bucket seat.',
      'Recommended Attire: Wear closed-toe shoes or sneakers, comfortable clothes, and sunglasses; bring a light jacket during winter mornings or late afternoons.',
      'Health Advisory: Not recommended for pregnant guests or individuals with serious back, neck, or heart conditions.',
    ],
    seoSections: [
      {
        heading: 'True 2-Seater Roll-Caged Dune Buggy — Not a Quad Bike',
        body: 'Experience real off-road dune buggy engineering rather than a handlebar quad bike. Sit side-by-side inside a reinforced tubular steel roll cage with bolstered bucket seats, steering wheel control, 4-point harnesses, safety helmet, goggles, and dedicated guide vehicle support across Dubai’s red dunes.',
      },
      {
        heading: 'Priced Per Buggy for 2 People with 4x4 Land Cruiser Transfers',
        body: 'At AED 630 per buggy (reduced from AED 1,300, 52% off), two guests share one 2-seater dune buggy at no extra per-passenger charge. Your approximately 3-hour Morning or Afternoon tour includes 4x4 Land Cruiser Dubai hotel pickup and drop-off, sandboarding, high-dune photography, and bottled water.',
      },
    ],
    addOns: [],
    faqs: [
      {
        question: 'Is AED 630 per person or per 2-seater dune buggy?',
        answer:
          'AED 630 (originally AED 1,300, 52% off) is the total price PER BUGGY for 2 people (driver + passenger)—never per person. One or two guests sharing the buggy pay the single AED 630 buggy rate.',
      },
      {
        question: 'How is a 2-seater dune buggy different from a quad bike?',
        answer:
          'A quad bike is ridden solo astride handlebars with no enclosure. Our 2-seater dune buggy is a side-by-side off-road vehicle with a full tubular roll cage, two bucket seats, a steering wheel, foot pedals, and 4-point safety harnesses—plus a guide vehicle supporting your route.',
      },
      {
        question: 'What is included in the 3-hour Morning or Afternoon tour?',
        answer:
          'It includes 4x4 Land Cruiser hotel pickup and drop-off in Dubai, a 30-minute self-drive 2-seater off-road dune buggy experience, a professional desert guide with guide vehicle support, safety helmet, goggles and briefing, sandboarding on red dunes, a high-dune photography stop, and bottled water.',
      },
      {
        question: 'Can we choose between Morning and Afternoon departure times?',
        answer:
          'Yes. Departures operate daily in both Morning and Afternoon slots (approximately 3 hours total including round-trip 4x4 Land Cruiser hotel transfers in Dubai).',
      },
    ],
    seoTitle: '2-Seater Dune Buggy Dubai – AED 630 Per Buggy (2 People)',
    seoDescription:
      'Book 2-Seater Dune Buggy Dubai at AED 630 per buggy (was AED 1,300, 52% off) for 2 people. Includes 4x4 Land Cruiser pickup, roll-caged buggy drive, guide vehicle & sandboarding.',
  },
  {
    id: 'exp-camel-riding',
    slug: 'camel-riding',
    routePath: '/camel-riding',
    category: 'experience',
    name: 'Camel Riding Trek',
    eyebrow: 'Traditional Arabian Caravan Pace',
    shortDescription:
      'Guided 45-minute desert camel trek across tranquil golden dunes with Bedouin-style hospitality, Arabic coffee, and sunset photo opportunities.',
    fullDescription:
      'Step away from engine noise and experience the desert at its oldest, most unhurried rhythm. Led by experienced handlers, our morning and sunset camel treks follow quiet dune ridgelines where visitors can absorb sweeping horizons and pause for authentic Arabian hospitality.',
    coverImage: IMAGE_ASSETS.camelCaravan.src,
    coverAlt: IMAGE_ASSETS.camelCaravan.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.camelCaravan.src, alt: IMAGE_ASSETS.camelCaravan.alt },
      { src: IMAGE_ASSETS.overnightCamp.src, alt: IMAGE_ASSETS.overnightCamp.alt },
    ],
    duration: '3.5 Hours (45-Minute Camel Trek)',
    pickupTiming: 'Morning or Sunset Pickup',
    pickupDetails: '4x4 pickup from Dubai hotels (morning or late afternoon)',
    adultPrice: 240,
    childPrice: 120,
    discountPercentage: 0,
    availability: 'Daily',
    featured: false,
    cardHighlights: [
      '45-Min Guided Camel Caravan',
      'Round-Trip 4x4 Dubai Transfer',
      'Arabic Qahwa & Fresh Dates',
    ],
    includedActivities: [
      '45-minute guided desert camel caravan ride',
      'Round-trip 4x4 hotel transfer in Dubai',
      'Falcon viewing & ridge sunset stop (afternoon slot)',
      'Traditional Arabic headscarf photo opportunity',
    ],
    excludedActivities: ['Dune bashing (gentle desert track access)', 'Evening BBQ dinner'],
    foodAndRefreshments: ['Fresh Arabic Qahwa, dates & chilled bottled water'],
    addOns: [SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: 'Is camel riding suitable for children and older guests?',
        answer:
          'Yes, camels are calm, handler-led, and walk at a steady pace. Children under 12 may ride accompanied or on a handler-guided camel.',
      },
    ],
    seoTitle: 'Camel Riding Dubai – Guided Desert Camel Caravan Tours',
    seoDescription:
      'Enjoy a peaceful 45-minute guided camel ride across Dubai’s golden sand dunes with hotel transfers, dates, and traditional Arabic coffee.',
  },
  {
    id: 'exp-sandboarding',
    slug: 'sandboarding',
    routePath: '/sandboarding',
    category: 'experience',
    name: 'Desert Sandboarding',
    eyebrow: 'Carve Smooth Red Dune Slopes',
    shortDescription:
      'Waxed wooden sandboards, slope selection for beginners to experienced riders, morning or sunset sessions, plus 4x4 dune access.',
    fullDescription:
      'Glide down tall, silky slipfaces in the heart of Dubai’s red desert. Whether standing upright like snowboarding or seated for playful speed, our instructors select smooth dune faces suited to your comfort level and provide waxed boards and hydration.',
    coverImage: IMAGE_ASSETS.morningSandboard.src,
    coverAlt: IMAGE_ASSETS.morningSandboard.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.morningSandboard.src, alt: IMAGE_ASSETS.morningSandboard.alt },
      { src: IMAGE_ASSETS.heroDunes.src, alt: IMAGE_ASSETS.heroDunes.alt },
    ],
    duration: '3.5 Hours',
    pickupTiming: 'Morning or Sunset Pickup',
    pickupDetails: '4x4 hotel pickup in Dubai',
    adultPrice: 185,
    childPrice: 93,
    discountPercentage: 0,
    availability: 'Daily',
    featured: false,
    cardHighlights: [
      'Waxed Sandboards & Bindings',
      'Lahbab High Dune 4x4 Access',
      'Slope Guidance & Camel Stop',
    ],
    includedActivities: [
      'Waxed sandboard equipment & bindings',
      '4x4 transfer into Lahbab high dune zone',
      'Beginner posture orientation & slope selection',
      'Short scenic camel encounter',
    ],
    excludedActivities: ['Quad bike rental', 'Evening camp dinner'],
    foodAndRefreshments: ['Chilled bottled water & light refreshments'],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: 'Do I need prior snowboarding experience for sandboarding?',
        answer:
          'Not at all. Soft sand cushions falls gently, and guests can ride standing up or seated down lower-angle slopes.',
      },
    ],
    seoTitle: 'Sandboarding Dubai – Red Dune Sandboarding & 4x4 Transfers',
    seoDescription:
      'Carve smooth red dunes in Dubai with waxed sandboards, 4x4 desert access, beginner coaching, and morning or sunset departure times.',
  },
];

function applyBusinessPackagePricing(pkg: SafariPackage): SafariPackage {
  const resolved = resolvePackagePriceConfig(pkg.id, {
    originalPriceAed: pkg.adultPrice,
    discountedPriceAed: pkg.sellingPrice,
    discountPercentage: pkg.discountPercentage,
    privateVehiclePrice: pkg.privateVehiclePrice,
  });

  return {
    ...pkg,
    adultPrice: resolved.originalPriceAed,
    sellingPrice: resolved.discountedPriceAed,
    discountPercentage: resolved.discountPercentage,
    privateVehiclePrice: resolved.privateVehiclePrice,
    childPrice: resolved.originalPriceAed,
    childSellingPrice: resolved.discountedPriceAed,
  };
}

export const SAFARI_PACKAGES: SafariPackage[] = RAW_SAFARI_PACKAGES.map(
  applyBusinessPackagePricing
);

export function getPackageBySlugOrRoute(routePath: string): SafariPackage | undefined {
  const normalized = routePath.replace(/\.html$/, '').replace(/^\/pages/, '');
  return SAFARI_PACKAGES.find(
    (p) => p.routePath === normalized || `/${p.slug}` === normalized || p.id === normalized
  );
}
