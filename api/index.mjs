// src/server/vercel-entry.ts
import express from "express";

// src/config/image-config.ts
var HERO_MEDIA = {
  poster: "/src/assets/images/hero_prado_dubai_dunes_1795163664350.jpg",
  alt: "Pearl white Toyota Land Cruiser Prado 4x4 SUV parked on sunlit crimson Lahbab sand dunes in Dubai at golden hour",
  vehicleCaption: "Toyota Land Cruiser Prado & Nissan Patrol Desert Fleet \xB7 Lahbab Red Dunes"
};
var GRAD_DUNE = "linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)";
var GRAD_MORNING = "linear-gradient(135deg, #1E3A5F 0%, #C68B3C 65%, #E6C79C 100%)";
var GRAD_CAMP = "linear-gradient(135deg, #141A29 0%, #3E2B22 50%, #C68B3C 100%)";
var GRAD_SUNSET = "linear-gradient(135deg, #4A2511 0%, #B8531E 55%, #E3A857 100%)";
var GRAD_FOOD = "linear-gradient(135deg, #1A1412 0%, #6D3417 55%, #D99A4E 100%)";
var IMAGE_ASSETS = {
  heroDunes: {
    id: "hero-dunes",
    src: "/src/assets/images/hero_dubai_dunes_1795090746881.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Panoramic Dubai red sand desert dunes at sunset with white 4x4 safari vehicle",
    title: "Arabian Horizon at Dusk",
    caption: "Sweeping sunset vistas across Dubai\u2019s red sand desert corridor.",
    category: "landscapes",
    aspect: "wide"
  },
  eveningSunset: {
    id: "evening-sunset",
    src: "/src/assets/images/safari_evening_sunset_1795090725697.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "4x4 Land Cruiser cresting a steep red sand dune at sunset in Dubai",
    title: "Lahbab Red Dune Crest",
    caption: "4x4 dune bashing across sculpted crimson slopes before sunset.",
    category: "vehicles",
    aspect: "wide"
  },
  camelSilhouette: {
    id: "gal-camel-silhouette-dusk",
    src: "/src/assets/images/camel_silhouette_dusk_1795701788624.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Arabian camel caravan silhouetted along a sharp Lahbab red dune crest at sunset",
    title: "Camel Caravan Along Red Dune Ridge",
    caption: "Guided Bedouin camel caravan crossing razor-sharp crimson ridges at dusk.",
    category: "sunset",
    aspect: "wide"
  },
  overnightCamp: {
    id: "overnight-camp",
    src: "/src/assets/images/safari_overnight_camp_1795090757663.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Bedouin-inspired Arabian desert camp illuminated by brass lanterns under evening stars",
    title: "Lantern-Lit Desert Majlis",
    caption: "Evening and overnight desert camp set among quiet dunes under the stars.",
    category: "camps",
    aspect: "wide"
  },
  quadSolo: {
    id: "gal-quad-bike-solo",
    src: "/src/assets/images/quad_bike_solo_1795701637891.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Rider accelerating an automatic quad bike over tall red desert dunes in Dubai",
    title: "Self-Drive Quad Bike Adventure",
    caption: "Helmeted quad bike rides carving across open crimson sand corridors.",
    category: "activities",
    aspect: "landscape"
  },
  morningSandboard: {
    id: "morning-sandboard",
    src: "/src/assets/images/safari_morning_sandboard_1795090753747.jpg",
    fallbackGradient: GRAD_MORNING,
    alt: "Traveler sandboarding down untouched morning desert dunes in Dubai under clear blue sky",
    title: "Morning Dune Sandboarding",
    caption: "Fresh wind-carved slopes ideal for morning sandboarding descents.",
    category: "activities",
    aspect: "tall"
  },
  bbqFeast: {
    id: "bbq-feast",
    src: "/src/assets/images/safari_bbq_feast_1795090727503.jpg",
    fallbackGradient: GRAD_FOOD,
    alt: "Charcoal-grilled Arabian BBQ dinner, brass dallah coffee pot, and dates served on woven carpets",
    title: "Open-Fire Arabian BBQ Feast",
    caption: "Freshly grilled kebabs, mezze, Arabic coffee, and dates served by lantern light.",
    category: "food",
    aspect: "landscape"
  },
  quadBuggy: {
    id: "quad-buggy",
    src: "/src/assets/images/safari_quad_buggy_1795090718710.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Dune buggy and quad bike kicking up fine red desert sand in golden afternoon sun",
    title: "Open-Desert Buggy & Quad Trails",
    caption: "Guided open-desert buggy and quad bike circuits across red ridges.",
    category: "activities",
    aspect: "landscape"
  },
  duneBuggyHero: {
    id: "gal-buggy-2seater-hero",
    src: "/src/assets/images/buggy_2seater_hero_1795162764234.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "1000cc two-seater desert dune buggy climbing red sand slope in Dubai",
    title: "1000cc 2-Seater Dune Buggy",
    caption: "Roll-caged side-by-side dune buggies conquering towering Lahbab sand bowls.",
    category: "vehicles",
    aspect: "wide"
  },
  camelCaravan: {
    id: "camel-caravan",
    src: "/src/assets/images/safari_camel_caravan_1795090718569.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Camel caravan in woven traditional saddles traversing a sunlit desert dune ridge",
    title: "Golden Hour Camel Caravan",
    caption: "Traditional camel trekking along high desert ridgelines at dusk.",
    category: "sunset",
    aspect: "tall"
  },
  tanouraShow: {
    id: "gal-tanoura-dance-show",
    src: "/src/assets/images/tanoura_dance_show_1795701788760.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Tanoura folk dancer spinning with an illuminated multicolored skirt at Dubai desert camp",
    title: "Traditional Tanoura Live Performance",
    caption: "Vibrant illuminated Tanoura spinning showcase at our evening desert camp.",
    category: "camps",
    aspect: "landscape"
  },
  pradoHero: {
    id: "gal-hero-prado",
    src: "/src/assets/images/hero_prado_dubai_dunes_1795163664350.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Pearl white Toyota Land Cruiser Prado 4x4 SUV parked on sunlit crimson Lahbab dunes in Dubai",
    title: "Land Cruiser Prado Safari Flagship",
    caption: "Air-conditioned 4x4 Land Cruiser fleet ready for Lahbab red-dune excursions.",
    category: "vehicles",
    aspect: "wide"
  }
};
var ADDITIONAL_GALLERY_ITEMS = [
  // Landscapes
  {
    id: "gal-lahbab-morning-ridges",
    src: "/src/assets/images/lahbab_morning_ridges_1795701634076.jpg",
    fallbackGradient: GRAD_MORNING,
    alt: "Sweeping untouched Lahbab red sand dune ridges under clear early morning sky in Dubai",
    title: "Untouched Lahbab Morning Ridges",
    caption: "Wind-rippled crimson sand dunes freshly sculpted at first light.",
    category: "landscapes",
    aspect: "wide"
  },
  {
    id: "gal-desert-gazelle",
    src: "/src/assets/images/desert_conservation_gazelle_1795701634079.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Arabian desert gazelle standing gracefully across Dubai desert reserve dunes",
    title: "Arabian Desert Wildlife Sighting",
    caption: "Native gazelles roaming protected Dubai desert conservation corridors.",
    category: "landscapes",
    aspect: "landscape"
  },
  {
    id: "gal-starry-desert-sky",
    src: "/src/assets/images/starry_desert_sky_1795701634883.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Milky Way starry night sky stretching over tranquil Dubai desert dunes",
    title: "Milky Way Over Quiet Dunes",
    caption: "Clear dark-sky stargazing views far beyond Dubai\u2019s city glow.",
    category: "landscapes",
    aspect: "wide"
  },
  {
    id: "gal-sunrise-mist-dunes",
    src: "/src/assets/images/sunrise_mist_dunes_1795701635551.jpg",
    fallbackGradient: GRAD_MORNING,
    alt: "Golden dawn mist drifting softly between Dubai desert valleys at sunrise",
    title: "Dawn Mist Between Red Dunes",
    caption: "Cool winter morning mist settling gently over Arabian desert valleys.",
    category: "landscapes",
    aspect: "landscape"
  },
  {
    id: "gal-aerial-dune-patterns",
    src: "/src/assets/images/aerial_dune_patterns_1795701635558.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Aerial perspective of geometric wind-carved sand dunes in Lahbab Dubai",
    title: "Geometric Dune Crest Patterns",
    caption: "Natural S-curve sand ridges glowing in late afternoon side-light.",
    category: "landscapes",
    aspect: "landscape"
  },
  {
    id: "gal-golden-footprints",
    src: "/src/assets/images/golden_dune_footprints_1795701641377.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Barefoot footprints leading along the sunlit ridge of a golden Dubai sand dune",
    title: "Footsteps on Golden Sand",
    caption: "Warm amber evening shadows along peaceful high-dune ridges.",
    category: "landscapes",
    aspect: "landscape"
  },
  // Vehicles
  {
    id: "gal-nissan-patrol-dunes",
    src: "/src/assets/images/nissan_patrol_dunes_1795701635925.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "White Nissan Patrol 4x4 SUV climbing steep Lahbab desert dunes in Dubai",
    title: "Nissan Patrol Red-Dune Ascent",
    caption: "High-clearance Nissan Patrol 4x4 navigating tall desert slipfaces.",
    category: "vehicles",
    aspect: "landscape"
  },
  {
    id: "gal-land-cruiser-convoy",
    src: "/src/assets/images/land_cruiser_convoy_1795701636277.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Convoy of white Toyota Land Cruiser 4x4 safari SUVs crossing golden dunes",
    title: "4x4 Safari Convoy Formation",
    caption: "Coordinated convoy departure led by licensed desert safari marshals.",
    category: "vehicles",
    aspect: "wide"
  },
  {
    id: "gal-tire-deflation-stop",
    src: "/src/assets/images/tire_deflation_stop_1795701637027.jpg",
    fallbackGradient: GRAD_MORNING,
    alt: "Desert safari driver deflating 4x4 tires at Lahbab staging point before dune bashing",
    title: "Pre-Dune Tire Pressure Check",
    caption: "Standard safety stop reducing tire pressure for maximum sand traction.",
    category: "vehicles",
    aspect: "landscape"
  },
  {
    id: "gal-luxury-interior-suv",
    src: "/src/assets/images/luxury_interior_suv_1795701637061.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Air-conditioned leather interior and roll-cage safety cabin inside a 4x4 safari SUV",
    title: "Private 4x4 Comfort Cabin",
    caption: "Plush air-conditioned seating and roll-cage safety for Dubai hotel transfers.",
    category: "vehicles",
    aspect: "landscape"
  },
  {
    id: "gal-private-dune-bashing",
    src: "/src/assets/images/private_dune_bashing_1795159992174.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Private 4x4 safari SUV sending a spray of red sand while turning along dune ridge",
    title: "Private 4x4 Dune Bashing",
    caption: "Tailored private dune driving paced to your family or group comfort.",
    category: "vehicles",
    aspect: "landscape"
  },
  {
    id: "gal-private-bbq-hero",
    src: "/src/assets/images/private_bbq_hero_1795161969241.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Dedicated 4x4 safari SUV overlooking expansive red desert horizons in Dubai",
    title: "Exclusive Desert Horizon Stop",
    caption: "Private charter vehicle parked beside panoramic Lahbab dunes.",
    category: "vehicles",
    aspect: "wide"
  },
  {
    id: "gal-buggy-cockpit",
    src: "/src/assets/images/buggy_2seater_cockpit_1795162764675.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Roll-caged 1000cc dune buggy cockpit with 4-point safety harnesses and helmets",
    title: "Buggy Safety Cockpit & Harnesses",
    caption: "Equipped with 4-point racing harnesses, roll cage, and full-face helmets.",
    category: "vehicles",
    aspect: "landscape"
  },
  {
    id: "gal-buggy-convoy",
    src: "/src/assets/images/buggy_2seater_convoy_1795162765674.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Convoy of desert dune buggies speeding across golden sand dunes in Dubai",
    title: "Guided Dune Buggy Convoy",
    caption: "Lead-marshal buggy convoy pacing riders safely across deep red bowls.",
    category: "vehicles",
    aspect: "wide"
  },
  {
    id: "gal-four-seater-buggy",
    src: "/src/assets/images/four_seater_buggy_1795701638011.jpg",
    fallbackGradient: GRAD_DUNE,
    alt: "Four-seater family off-road dune buggy tackling Lahbab red desert dunes",
    title: "4-Seater Family Dune Buggy",
    caption: "Spacious 4-seater off-road buggy built for families and small groups.",
    category: "vehicles",
    aspect: "landscape"
  },
  // Activities
  {
    id: "gal-luxury-private-quads",
    src: "/src/assets/images/luxury_private_quads_1795162413918.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Lineup of desert quad bikes ready for private guided rides in Dubai",
    title: "Private Quad Bike Fleet Lineup",
    caption: "Serviced automatic ATVs prepared with helmets and safety briefings.",
    category: "activities",
    aspect: "landscape"
  },
  {
    id: "gal-buggy-sandboard",
    src: "/src/assets/images/buggy_2seater_sandboard_1795162765569.jpg",
    fallbackGradient: GRAD_MORNING,
    alt: "Guest sandboarding down tall crimson desert dunes next to dune buggy trail",
    title: "Steep Slope Sandboarding",
    caption: "Carve silky red dune faces on waxed wooden sandboards.",
    category: "activities",
    aspect: "landscape"
  },
  {
    id: "gal-family-sandboarding",
    src: "/src/assets/images/family_sandboarding_fun_1795701788062.jpg",
    fallbackGradient: GRAD_MORNING,
    alt: "Smiling family carrying sandboards together on sunlit Dubai desert dunes",
    title: "Family Sandboarding Moments",
    caption: "Beginner-friendly morning and afternoon slopes for guests of all ages.",
    category: "activities",
    aspect: "landscape"
  },
  {
    id: "gal-arabic-costume",
    src: "/src/assets/images/arabic_costume_photo_1795701787833.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Tourists dressed in traditional Emirati kandura and abaya beside a decorated camel",
    title: "Traditional Emirati Attire Photos",
    caption: "Complimentary traditional Arabic dress photography beside our camel caravan.",
    category: "activities",
    aspect: "landscape"
  },
  {
    id: "gal-henna-painting",
    src: "/src/assets/images/henna_hand_painting_1795701639472.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Artisan applying intricate traditional botanical henna artwork on a guest hand at camp",
    title: "Traditional Desert Henna Art",
    caption: "Handcrafted natural henna designs by camp artists during evening hospitality.",
    category: "activities",
    aspect: "landscape"
  },
  {
    id: "gal-morning-camel-trek",
    src: "/src/assets/images/morning_camel_trek_1795701728133.jpg",
    fallbackGradient: GRAD_MORNING,
    alt: "Handled camel trek walking across bright morning red sand dunes in Dubai",
    title: "Morning Camel Trekking",
    caption: "Unhurried 45-minute morning camel trekking across cool desert sand.",
    category: "activities",
    aspect: "landscape"
  },
  {
    id: "gal-private-falcon",
    src: "/src/assets/images/private_falcon_experience_1795159992047.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Guest admiring an Arabian falcon on handler leather gauntlet in Dubai desert",
    title: "Arabian Falcon Photography",
    caption: "Close-up photography encounter with UAE\u2019s national heritage bird.",
    category: "activities",
    aspect: "landscape"
  },
  // Sunset
  {
    id: "gal-couple-sunset",
    src: "/src/assets/images/couple_sunset_viewpoint_1795701641190.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Couple enjoying amber desert sunset panorama from the top of a Lahbab red dune",
    title: "High Dune Sunset Viewpoint",
    caption: "Dedicated photo pause atop Lahbab\u2019s highest dunes during golden hour.",
    category: "sunset",
    aspect: "wide"
  },
  {
    id: "gal-falcon-sunset-perch",
    src: "/src/assets/images/falcon_sunset_perch_1795701788220.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Peregrine falcon perched on leather gauntlet against glowing terracotta Dubai sunset",
    title: "Falcon Silhouette at Sunset",
    caption: "Emirati falconry heritage captured against glowing amber desert skies.",
    category: "sunset",
    aspect: "landscape"
  },
  {
    id: "gal-private-bbq-dunes",
    src: "/src/assets/images/private_bbq_dunes_1795161969899.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Golden sunlight brushing steep red desert ridges in late afternoon Dubai",
    title: "Amber Evening Dune Ridges",
    caption: "Warm terracotta shadows stretching across quiet desert basins before dusk.",
    category: "sunset",
    aspect: "landscape"
  },
  {
    id: "gal-private-bbq-camel",
    src: "/src/assets/images/private_bbq_camel_stop_1795161969875.jpg",
    fallbackGradient: GRAD_SUNSET,
    alt: "Camel resting along glowing late-afternoon desert slope near sunset",
    title: "Sunset Camel Ridge Stop",
    caption: "Relaxed camel ride and golden-hour portraits en route to the evening camp.",
    category: "sunset",
    aspect: "landscape"
  },
  // Camps & Entertainment
  {
    id: "gal-fire-show-performer",
    src: "/src/assets/images/fire_show_performer_1795701728517.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Fire show performer spinning glowing flames on desert camp stage at night",
    title: "Evening Fire Show Finale",
    caption: "Thrilling choreographed fire performance closing the evening desert camp shows.",
    category: "camps",
    aspect: "landscape"
  },
  {
    id: "gal-camp-shisha-lounge",
    src: "/src/assets/images/camp_shisha_lounge_1795701727444.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Traditional carpeted shisha lounge with brass lanterns inside Dubai desert camp",
    title: "Bedouin-Style Shisha Lounge",
    caption: "Relaxed carpet seating with hubbly-bubbly shisha and glowing lanterns.",
    category: "camps",
    aspect: "landscape"
  },
  {
    id: "gal-vip-majlis-sofas",
    src: "/src/assets/images/vip_majlis_sofas_1795701789118.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Luxury VIP outdoor sofa majlis seating with brass coffee tables and Persian rugs at twilight",
    title: "VIP Majlis Sofa Lounge",
    caption: "Reserved VIP sofa lounge with tableside dinner service and clear stage views.",
    category: "camps",
    aspect: "landscape"
  },
  {
    id: "gal-luxury-private-camp",
    src: "/src/assets/images/luxury_private_safari_1795159991912.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Candlelit private luxury Arabian camp seating set directly on evening desert sand",
    title: "Private Luxury Desert Camp",
    caption: "Bespoke evening dining setup crafted for private group safaris.",
    category: "camps",
    aspect: "landscape"
  },
  {
    id: "gal-private-bbq-shows",
    src: "/src/assets/images/private_bbq_shows_1795161969184.jpg",
    fallbackGradient: GRAD_CAMP,
    alt: "Traditional live dance performance inside warm lantern-lit Arabian desert camp",
    title: "Live Cultural Camp Entertainment",
    caption: "Belly dance, Tanura, and fire performances under open desert stars.",
    category: "camps",
    aspect: "landscape"
  },
  // Dining & Hospitality
  {
    id: "gal-desert-buffet-spread",
    src: "/src/assets/images/desert_buffet_spread_1795701727425.jpg",
    fallbackGradient: GRAD_FOOD,
    alt: "International Arabian BBQ buffet spread with hummus, salads, kebabs, and rice in camp",
    title: "International & Arabian Dinner Buffet",
    caption: "Freshly prepared vegetarian and non-vegetarian buffet courses every evening.",
    category: "food",
    aspect: "landscape"
  },
  {
    id: "gal-live-bbq-skewers",
    src: "/src/assets/images/live_bbq_skewers_1795701789521.jpg",
    fallbackGradient: GRAD_FOOD,
    alt: "Desert camp chef grilling spiced lamb kebabs and chicken skewers over charcoal embers",
    title: "Charcoal-Grilled Live BBQ Station",
    caption: "Hot off the charcoal grill: marinated chicken tawook, lamb kofta, and flatbread.",
    category: "food",
    aspect: "landscape"
  },
  {
    id: "gal-arabic-coffee-dates",
    src: "/src/assets/images/arabic_coffee_dates_1795701790349.jpg",
    fallbackGradient: GRAD_FOOD,
    alt: "Brass Arabian dallah pot pouring saffron coffee into finjan cup beside Medjool dates",
    title: "Arabic Qahwa Coffee & Dates Welcome",
    caption: "Warm saffron Arabic coffee and local Emirati dates served upon camp arrival.",
    category: "food",
    aspect: "landscape"
  },
  {
    id: "gal-sunrise-camp-breakfast",
    src: "/src/assets/images/sunrise_camp_breakfast_1795701790509.jpg",
    fallbackGradient: GRAD_FOOD,
    alt: "Morning overnight camp breakfast with flatbread, labneh, honey, figs, and karak tea",
    title: "Overnight Safari Sunrise Breakfast",
    caption: "Fresh flatbread, labneh, seasonal fruit, and hot tea served at dawn.",
    category: "food",
    aspect: "landscape"
  },
  {
    id: "gal-private-safari-bbq",
    src: "/src/assets/images/private_safari_bbq_1795159992533.jpg",
    fallbackGradient: GRAD_FOOD,
    alt: "Tableside Arabian mezze and BBQ platter served at private camp lounge",
    title: "VIP Tableside BBQ Service",
    caption: "Dedicated waiter service delivering hot grills and drinks straight to your sofa.",
    category: "food",
    aspect: "landscape"
  }
];
var GALLERY_LIST = [
  IMAGE_ASSETS.heroDunes,
  IMAGE_ASSETS.eveningSunset,
  IMAGE_ASSETS.camelSilhouette,
  IMAGE_ASSETS.overnightCamp,
  IMAGE_ASSETS.quadSolo,
  IMAGE_ASSETS.morningSandboard,
  IMAGE_ASSETS.bbqFeast,
  IMAGE_ASSETS.pradoHero,
  IMAGE_ASSETS.quadBuggy,
  IMAGE_ASSETS.duneBuggyHero,
  IMAGE_ASSETS.camelCaravan,
  IMAGE_ASSETS.tanouraShow,
  ...ADDITIONAL_GALLERY_ITEMS
];

// src/config/business.js
var BUSINESS_CONFIG = {
  businessName: "Dubai Desert Safari Tours",
  brandName: "Dubai Desert Safari Tours",
  shortBrandName: "Dubai Desert Safari",
  tagline: "Luxury Dunes & Arabian Adventures",
  websiteUrl: "",
  // Official WhatsApp number (include country code without '+' or spaces for wa.me links)
  whatsappNumber: "971563397010",
  whatsappDisplay: "+971 56 339 7010",
  whatsappDefaultMessage: "Hello Dubai Desert Safari Tours, I would like information about booking a desert safari experience.",
  // Direct phone & Gmail/email contact
  phoneNumber: "+971563397010",
  phoneDisplay: "+971 56 339 7010",
  businessEmail: "reservations@dubaidesertsafaritours.com",
  // Business contact & location details
  bookingContactName: "Reservations Team",
  businessAddress: "Lahbab Red Dunes & Dubai Desert Conservation Corridor, Dubai, UAE",
  locationLabel: "Lahbab Red Dunes & Dubai Desert Conservation Corridor, Dubai, UAE",
  operatingHours: "Daily, 06:00 \u2013 23:00 GST",
  // Optional external verification / Google review profile link
  googleSiteVerification: "",
  googleReviewUrl: "",
  // Social media profiles
  socialLinks: {
    instagram: "https://instagram.com/dubaidesertsafaritours",
    facebook: "https://facebook.com/dubaidesertsafaritours",
    youtube: "https://youtube.com/@dubaidesertsafaritours",
    tiktok: "https://tiktok.com/@dubaidesertsafaritours"
  },
  // Global announcement bar (set announcementEnabled: true to display banner above header)
  announcementEnabled: false,
  announcementText: "",
  announcementLink: "/packages",
  // Default child pricing policy used across packages & booking calculator
  childPricing: {
    childMinAge: 1,
    childFreeMaxAge: 5,
    childMaxAge: 5,
    childDiscountPercentage: 0
  },
  // =========================================================================
  // ALL PACKAGE PRICES & DISCOUNTS (EDIT ANY PACKAGE RATE HERE IN ONE PLACE)
  // =========================================================================
  packagePrices: {
    "pkg-evening-safari": {
      name: "Evening Desert Safari Dubai with BBQ Dinner",
      originalPriceAed: 250,
      discountedPriceAed: 115,
      discountPercentage: 54,
      privateVehiclePrice: 1150
    },
    "pkg-vip-safari": {
      name: "VIP Evening Desert Safari with BBQ Dinner",
      originalPriceAed: 320,
      discountedPriceAed: 150,
      discountPercentage: 53,
      privateVehiclePrice: 1450
    },
    "pkg-evening-quad-safari": {
      name: "Evening Desert Safari Dubai with Quad Bike",
      originalPriceAed: 460,
      discountedPriceAed: 220,
      discountPercentage: 52,
      privateVehiclePrice: 1750
    },
    "pkg-vip-evening-quad-safari": {
      name: "VIP Evening Desert Safari with Quad Bike",
      originalPriceAed: 540,
      discountedPriceAed: 250,
      discountPercentage: 54,
      privateVehiclePrice: 1950
    },
    "pkg-evening-buggy-2seater": {
      name: "Evening Desert Safari with 2-Seater Dune Buggy",
      originalPriceAed: 1700,
      discountedPriceAed: 830,
      discountPercentage: 51
    },
    "pkg-morning-safari": {
      name: "Morning Desert Safari",
      originalPriceAed: 300,
      discountedPriceAed: 140,
      discountPercentage: 53,
      privateVehiclePrice: 950
    },
    "pkg-morning-camel-safari": {
      name: "Morning Desert Safari with Camel Trekking",
      originalPriceAed: 360,
      discountedPriceAed: 170,
      discountPercentage: 53,
      privateVehiclePrice: 1090
    },
    "pkg-morning-quad-safari": {
      name: "Morning Desert Safari with Quad Bike",
      originalPriceAed: 440,
      discountedPriceAed: 210,
      discountPercentage: 52,
      privateVehiclePrice: 1290
    },
    "pkg-overnight-safari": {
      name: "Overnight Desert Safari",
      originalPriceAed: 460,
      discountedPriceAed: 414,
      discountPercentage: 10,
      privateVehiclePrice: 2200
    },
    "pkg-private-dune-bashing": {
      name: "Private Dune Bashing",
      originalPriceAed: 1300,
      discountedPriceAed: 640,
      discountPercentage: 51,
      privateVehiclePrice: 640
    },
    "pkg-private-bbq-safari": {
      name: "Private Desert Safari with BBQ Dinner",
      originalPriceAed: 1700,
      discountedPriceAed: 830,
      discountPercentage: 51,
      privateVehiclePrice: 830
    },
    "pkg-luxury-private-safari": {
      name: "Luxury Private, All Inclusive",
      originalPriceAed: 3e3,
      discountedPriceAed: 1480,
      discountPercentage: 51,
      privateVehiclePrice: 1480
    },
    "pkg-premium-safari": {
      name: "Premium Desert Safari",
      originalPriceAed: 490,
      discountedPriceAed: 441,
      discountPercentage: 10,
      privateVehiclePrice: 2100
    },
    "exp-quad-biking": {
      name: "Quad Biking Dubai",
      originalPriceAed: 260,
      discountedPriceAed: 234,
      discountPercentage: 10
    },
    "exp-dune-buggy": {
      name: "2-Seater Dune Buggy Dubai",
      originalPriceAed: 1300,
      discountedPriceAed: 630,
      discountPercentage: 52
    },
    "exp-camel-riding": {
      name: "Camel Riding Trek",
      originalPriceAed: 240,
      discountedPriceAed: 240,
      discountPercentage: 0
    },
    "exp-sandboarding": {
      name: "Desert Sandboarding",
      originalPriceAed: 185,
      discountedPriceAed: 185,
      discountPercentage: 0
    }
  },
  // Optional add-on prices in AED
  addOnPrices: {
    "quad-30": 160,
    "buggy-60": 550,
    "vip-table": 110,
    "private-transfer": 480
  }
};
function getCleanWhatsAppNumber(rawNumber = BUSINESS_CONFIG.whatsappNumber) {
  return String(rawNumber || "").replace(/[^\d]/g, "");
}
function resolvePackagePriceConfig(pkgId, fallback = {}) {
  const entry = BUSINESS_CONFIG.packagePrices?.[pkgId];
  if (!entry) {
    return {
      originalPriceAed: fallback.originalPriceAed ?? 0,
      discountedPriceAed: fallback.discountedPriceAed,
      discountPercentage: fallback.discountPercentage ?? 0,
      privateVehiclePrice: fallback.privateVehiclePrice
    };
  }
  const originalPriceAed = Number(entry.originalPriceAed ?? fallback.originalPriceAed ?? 0);
  const rawDiscount = Math.max(0, Math.min(90, Number(entry.discountPercentage ?? fallback.discountPercentage ?? 0)));
  const hasExplicitCutPrice = entry.discountedPriceAed !== null && entry.discountedPriceAed !== void 0 && Number.isFinite(Number(entry.discountedPriceAed));
  const discountedPriceAed = hasExplicitCutPrice ? Math.max(0, Number(entry.discountedPriceAed)) : Math.round(originalPriceAed * (1 - rawDiscount / 100));
  const discountPercentage = hasExplicitCutPrice && originalPriceAed > 0 ? Math.max(0, Math.round((originalPriceAed - discountedPriceAed) / originalPriceAed * 100)) : rawDiscount;
  return {
    originalPriceAed,
    discountedPriceAed,
    discountPercentage,
    privateVehiclePrice: entry.privateVehiclePrice !== void 0 ? Number(entry.privateVehiclePrice) : fallback.privateVehiclePrice
  };
}

// src/config/package-data.ts
function isFixedRatePackage(pkg) {
  return pkg.pricingMode === "fixed_package" || pkg.pricingModel === "per_vehicle" || pkg.pricingModel === "per_package" || Boolean(pkg.includedPersons && pkg.includedPersons > 0);
}
function calculatePackagePricing(pkg, globalDefaults) {
  const originalPrice = pkg.adultPrice;
  const finalPrice = pkg.sellingPrice !== void 0 ? pkg.sellingPrice : Math.round(originalPrice * (1 - Math.max(0, Math.min(90, pkg.discountPercentage)) / 100));
  const discount = pkg.sellingPrice !== void 0 && originalPrice > 0 ? Math.max(0, Math.round((originalPrice - finalPrice) / originalPrice * 100)) : Math.max(0, Math.min(90, pkg.discountPercentage));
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
    savings
  };
}
var SHARED_ADD_ONS = [
  {
    id: "quad-30",
    name: "30-Minute Quad Bike Session",
    description: "Guided open-dune quad ride with safety helmet and briefing.",
    priceAed: BUSINESS_CONFIG.addOnPrices?.["quad-30"] ?? 160,
    unitLabel: "per rider"
  },
  {
    id: "buggy-60",
    name: "60-Minute 2-Seater Dune Buggy",
    description: "High-powered desert buggy tour with lead guide and goggles.",
    priceAed: BUSINESS_CONFIG.addOnPrices?.["buggy-60"] ?? 550,
    unitLabel: "per buggy"
  },
  {
    id: "vip-table",
    name: "VIP Majlis Table Service",
    description: "Reserved front-row lounge seating with tableside BBQ & beverage service.",
    priceAed: BUSINESS_CONFIG.addOnPrices?.["vip-table"] ?? 110,
    unitLabel: "per guest"
  },
  {
    id: "private-hotel-transfer",
    name: "Luxury 4x4 Private Hotel Pickup & Drop-Off",
    description: "Exclusive private Land Cruiser SUV pickup and return directly from your Dubai or Sharjah hotel.",
    priceAed: 180,
    unitLabel: "per booking"
  },
  {
    id: "private-transfer",
    name: "Upgrade to Private 4x4 Vehicle",
    description: "Dedicated SUV exclusively for your party (up to 6 guests).",
    priceAed: BUSINESS_CONFIG.addOnPrices?.["private-transfer"] ?? 480,
    unitLabel: "per vehicle"
  }
];
var RAW_SAFARI_PACKAGES = [
  {
    id: "pkg-evening-safari",
    slug: "evening-desert-safari",
    routePath: "/evening-safari",
    category: "safari",
    subCategory: "Evening Desert Safari",
    name: "Evening Desert Safari Dubai with BBQ Dinner",
    eyebrow: "Shared 4x4 Land Cruiser or Nissan Patrol",
    shortDescription: "Free Dubai hotel pickup in a shared 4x4, 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset stop, and BBQ buffet dinner with live shows.",
    fullDescription: "Discover the Lahbab red dunes aboard a shared 4x4 Land Cruiser or Nissan Patrol with complimentary hotel pickup anywhere in Dubai. This 7\u20138 hour desert excursion combines a 30-minute red dune bashing drive, sandboarding, and a sunset viewpoint stop with desert camp entry featuring a camel ride, henna painting, Arabic dress photography, shisha, chair-seated BBQ buffet dining, and live Belly Dance, Tanura, and fire shows.",
    coverImage: "/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg",
    coverAlt: "4x4 Land Cruiser dune bashing across Lahbab red dunes on an Evening Desert Safari Dubai with BBQ Dinner",
    galleryImages: [
      {
        src: "/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg",
        alt: "Lahbab red sand dunes 4x4 safari drive before sunset in Dubai"
      },
      {
        src: "/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg",
        alt: "BBQ buffet dinner with vegetarian and non-vegetarian dishes at Dubai desert camp"
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: "Camel ride and sunset viewpoint photography stop during Evening Desert Safari Dubai"
      },
      {
        src: "/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg",
        alt: "Evening desert camp illuminated with lanterns for Belly Dance, Tanura, and fire shows"
      }
    ],
    duration: "7\u20138 Hours",
    pickupTiming: "Pickup 1:00 PM \u2013 1:30 PM",
    pickupDetails: "Free hotel pickup anywhere in Dubai (1:00 PM \u2013 1:30 PM)",
    tourType: "Shared 4x4 Land Cruiser or Nissan Patrol",
    adultPrice: 250,
    sellingPrice: 115,
    childPrice: 125,
    childSellingPrice: 58,
    privateVehiclePrice: 1150,
    discountPercentage: 54,
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "30-Min Lahbab Red Dune Bashing",
      "Sandboarding & Sunset Camel Ride",
      "BBQ Buffet Dinner & Live Shows"
    ],
    includedActivities: [
      "Hotel pickup and drop-off in a shared 4x4 vehicle",
      "30-minute dune bashing on Lahbab red dunes",
      "Sandboarding",
      "Sunset viewpoint photography stop",
      "Camel ride at the desert camp",
      "Camp entry",
      "Henna painting",
      "Arabic dress photography",
      "Shisha at camp",
      "BBQ buffet dinner with vegetarian and non-vegetarian options",
      "Belly dance, Tanura and fire shows",
      "Dinner seating with chairs"
    ],
    excludedActivities: [
      "Quad biking and dune buggy rides (available as add-ons)",
      "Alcoholic beverages at camp",
      "Souvenir photography prints"
    ],
    foodAndRefreshments: [
      "BBQ buffet dinner with vegetarian and non-vegetarian options",
      "Dinner seating with chairs at the desert camp"
    ],
    itinerary: [
      { time: "1:00 PM \u2013 1:30 PM", activity: "Hotel pickup anywhere in Dubai" },
      { time: "2:30 PM", activity: "Dune bashing and sandboarding" },
      { time: "4:00 PM", activity: "Camel ride and sunset photo stop" },
      { time: "5:30 PM", activity: "Desert camp arrival and camp activities" },
      { time: "7:00 PM", activity: "BBQ buffet dinner and live entertainment" },
      { time: "9:30 PM", activity: "Hotel drop-off (approximate)" }
    ],
    importantInfo: [
      "Dune bashing can be made gentler or skipped upon request.",
      "Pickup time may vary depending on hotel location.",
      "Guests with food allergies should inform us in advance.",
      "Light jackets are recommended during winter evenings.",
      "Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries."
    ],
    seoSections: [
      {
        heading: "Lahbab Red Dunes Safari & 4x4 Hotel Pickup Across Dubai",
        body: "Your Evening Desert Safari Dubai begins between 1:00 PM and 1:30 PM with complimentary shared 4x4 Land Cruiser or Nissan Patrol pickup from hotels and residences across Downtown Dubai, Dubai Marina, Palm Jumeirah, JBR, Deira, and Bur Dubai. After traveling out to the tall red dunes of Lahbab, enjoy a 30-minute dune bashing session, sandboarding, and a golden-hour sunset photography stop."
      },
      {
        heading: "Desert Camp Activities, BBQ Buffet Dinner & Live Shows",
        body: "At camp, guests experience a camel ride, henna painting, traditional Arabic dress photography, and shisha before sitting down at dinner seating with chairs for a BBQ buffet dinner featuring vegetarian and non-vegetarian dishes alongside Belly Dance, Tanura, and fire shows."
      }
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: "What time is hotel pickup for the Evening Desert Safari Dubai with BBQ Dinner?",
        answer: "Free hotel pickup anywhere in Dubai takes place between 1:00 PM and 1:30 PM in a shared 4x4 Land Cruiser or Nissan Patrol, though exact pickup timing may vary depending on your hotel location."
      },
      {
        question: "Where does dune bashing take place and can it be made gentler?",
        answer: "The 30-minute dune bashing drive takes place on Lahbab red dunes. It can be made gentler or skipped upon request, and is not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries."
      },
      {
        question: "Are vegetarian options and chair seating included with the BBQ dinner?",
        answer: "Yes. The desert camp provides dinner seating with chairs and a BBQ buffet dinner with both vegetarian and non-vegetarian options. Guests with food allergies should inform us in advance."
      },
      {
        question: "What should tourists wear for an evening Lahbab red dunes safari?",
        answer: "Breathable daytime clothing and comfortable sandals or trainers are ideal for sandboarding and walking on sand, while light jackets are recommended during winter evenings after sunset."
      }
    ],
    seoTitle: "Evening Desert Safari Dubai with BBQ Dinner \u2013 AED 115",
    seoDescription: "Book Evening Desert Safari Dubai with BBQ Dinner at AED 115. Enjoy Lahbab red dunes bashing, free Dubai hotel pickup, camel ride, sandboarding & live shows."
  },
  {
    id: "pkg-vip-safari",
    slug: "vip-evening-desert-safari",
    routePath: "/vip-safari",
    category: "safari",
    subCategory: "Evening Desert Safari",
    name: "VIP Evening Desert Safari with BBQ Dinner",
    eyebrow: "Evening Desert Safari \xB7 Shared Land Cruiser or Nissan Patrol",
    shortDescription: "Includes everything in Package 1 upgraded with VIP sofa seating at the camp dinner area, unlimited refreshments throughout the evening, henna for ladies & children, and Arabic costumes.",
    fullDescription: "Elevate your Evening Desert Safari with VIP sofa seating at the desert camp dinner area and unlimited refreshments throughout the evening. Starting with free hotel pickup anywhere in Dubai in a shared Land Cruiser or Nissan Patrol, enjoy 30-minute Lahbab red dune bashing, sandboarding, a camel ride, and sunset photography\u2014followed by henna painting for ladies and children, Arabic costumes for photography, a BBQ buffet dinner with vegetarian and non-vegetarian options, and live Belly Dance, Tanura, and fire shows.",
    coverImage: "/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg",
    coverAlt: "VIP Evening Desert Safari Dubai camp dining with BBQ dinner, Arabic coffee, and VIP sofa seating",
    galleryImages: [
      {
        src: "/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg",
        alt: "VIP BBQ buffet dinner and Arabian refreshments at Dubai desert camp"
      },
      {
        src: "/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg",
        alt: "VIP desert camp lounge seating area prepared for evening live shows in Dubai"
      },
      {
        src: "/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg",
        alt: "4x4 Land Cruiser crossing Lahbab red dunes before sunset on VIP Evening Safari"
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: "Camel ride and sunset viewpoint photography during VIP Evening Desert Safari Dubai"
      }
    ],
    duration: "7\u20138 Hours",
    pickupTiming: "Pickup 1:00 PM \u2013 1:30 PM",
    pickupDetails: "Free hotel pickup and drop-off anywhere in Dubai (1:00 PM \u2013 1:30 PM)",
    tourType: "Shared Land Cruiser or Nissan Patrol",
    adultPrice: 320,
    sellingPrice: 150,
    childPrice: 160,
    childSellingPrice: 75,
    privateVehiclePrice: 1450,
    discountPercentage: 53,
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "VIP Sofa Seating at Camp Dinner Area",
      "Unlimited Refreshments Throughout Evening",
      "Includes Package 1 Dunes, BBQ & Live Shows"
    ],
    includedActivities: [
      "Everything included in Package 1 (Evening Desert Safari with BBQ Dinner)",
      "VIP sofa seating at the desert camp dinner area",
      "Henna painting for ladies and children",
      "Unlimited refreshments throughout the evening",
      "Arabic costumes for photography",
      "30-minute dune bashing on Lahbab red dunes",
      "Sandboarding",
      "Sunset viewpoint photography",
      "Camel ride",
      "BBQ buffet dinner with vegetarian and non-vegetarian options",
      "Belly dance, Tanura and fire shows"
    ],
    excludedActivities: [
      "Quad biking and dune buggy rides (available as add-ons)",
      "Alcoholic beverages at camp",
      "Souvenir photography prints"
    ],
    foodAndRefreshments: [
      "Unlimited refreshments throughout the evening",
      "BBQ buffet dinner with vegetarian and non-vegetarian options",
      "VIP sofa seating at the desert camp dinner area"
    ],
    itinerary: [
      { time: "1:00 PM \u2013 1:30 PM", activity: "Hotel pickup" },
      { time: "2:30 PM", activity: "Dune bashing and sandboarding" },
      { time: "4:00 PM", activity: "Camel ride and sunset photography" },
      {
        time: "5:30 PM",
        activity: "Desert camp arrival, henna, Arabic costumes and refreshments"
      },
      { time: "7:00 PM", activity: "BBQ dinner and live entertainment" },
      { time: "9:30 PM", activity: "Hotel drop-off (approximate)" }
    ],
    importantInfo: [
      "Dune bashing can be made gentler or skipped upon request.",
      "Pickup timing may vary depending on hotel location.",
      "Inform us about food allergies before the tour.",
      "Light jackets are recommended during winter.",
      "Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries."
    ],
    seoSections: [
      {
        heading: "VIP Desert Camp Sofa Seating & Unlimited Evening Refreshments",
        body: "Designed for travelers seeking upgraded camp comfort on a VIP Evening Desert Safari Dubai, this tour pairs all Package 1 red dune activities with VIP sofa seating in the desert camp dinner area and unlimited refreshments throughout the evening."
      },
      {
        heading: "Lahbab Red Dunes Drive, Cultural Activities & VIP BBQ Dinner",
        body: "Enjoy complimentary pickup from hotels across Dubai in a shared Land Cruiser or Nissan Patrol for 30-minute Lahbab dune bashing, sandboarding, camel ride, sunset photography, henna painting for ladies and children, Arabic costumes for photography, vegetarian and non-vegetarian BBQ dinner, and Belly Dance, Tanura, and fire shows."
      }
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: "How is the VIP Evening Desert Safari Dubai different from Package 1?",
        answer: "It includes everything in Package 1 (Evening Desert Safari Dubai with BBQ Dinner) plus VIP sofa seating at the desert camp dinner area, unlimited refreshments throughout the evening, henna painting for ladies and children, and Arabic costumes for photography."
      },
      {
        question: "Where does hotel pickup operate and what vehicles are used?",
        answer: "Free hotel pickup and drop-off anywhere in Dubai operate between 1:00 PM and 1:30 PM in a shared Land Cruiser or Nissan Patrol. Pickup timing may vary depending on hotel location."
      },
      {
        question: "Can dune bashing be made gentler and are food allergies accommodated?",
        answer: "Yes. Dune bashing can be made gentler or skipped upon request, and the BBQ buffet offers vegetarian and non-vegetarian options\u2014please inform us about food allergies before the tour."
      },
      {
        question: "Are light jackets needed for the VIP desert camp evening?",
        answer: "Yes, desert temperatures cool down after sunset during winter months, so light jackets are recommended for evening camp shows and dining."
      }
    ],
    seoTitle: "VIP Evening Desert Safari Dubai & BBQ Dinner \u2013 AED 150",
    seoDescription: "Reserve VIP Evening Desert Safari in Dubai at AED 150. Includes VIP desert camp sofa seating, unlimited refreshments, Lahbab dune bashing & BBQ dinner shows."
  },
  {
    id: "pkg-evening-quad-safari",
    slug: "evening-desert-safari-quad-bike",
    routePath: "/evening-safari-quad-bike",
    category: "safari",
    subCategory: "Evening Desert Safari",
    name: "Evening Desert Safari Dubai with Quad Bike",
    eyebrow: "Evening Desert Safari \xB7 30-Min Self-Drive Quad Bike Included",
    shortDescription: "Combines all Package 1 Evening Desert Safari inclusions with a 30-minute self-drive Quad Bike session, helmet, safety briefing, Lahbab dune bashing, BBQ buffet dinner, and live shows.",
    fullDescription: "Pair classic evening red-dune touring with a 30-minute self-drive Quad Bike ride at the designated quad biking area. After free hotel pickup anywhere in Dubai aboard a shared Land Cruiser or Nissan Patrol, enjoy Lahbab dune bashing, sandboarding, your self-drive quad bike session with helmet and pre-ride safety briefing, camel ride, sunset photography, camp activities with refreshments, a BBQ buffet dinner (vegetarian and non-vegetarian), and live Belly Dance, Tanura, and fire shows.",
    coverImage: "/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg",
    coverAlt: "Self-drive ATV Quad Bike riding across red dunes during Evening Desert Safari with Quad Bike Dubai",
    galleryImages: [
      {
        src: "/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg",
        alt: "Desert quad biking ATV adventure in Lahbab red sand dunes Dubai"
      },
      {
        src: "/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg",
        alt: "4x4 dune bashing and sandboarding sunset stop in Dubai desert"
      },
      {
        src: "/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg",
        alt: "Evening BBQ buffet dinner with vegetarian and non-vegetarian options after quad biking"
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: "Sunset camel ride before evening desert camp shows in Dubai"
      }
    ],
    duration: "7\u20138 Hours",
    pickupTiming: "Pickup 1:00 PM \u2013 1:30 PM",
    pickupDetails: "Free hotel pickup and drop-off anywhere in Dubai (1:00 PM \u2013 1:30 PM)",
    tourType: "Shared Land Cruiser or Nissan Patrol",
    adultPrice: 460,
    sellingPrice: 220,
    childPrice: 230,
    childSellingPrice: 110,
    privateVehiclePrice: 1750,
    discountPercentage: 52,
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "30-Min Self-Drive Quad Bike (Helmet & Briefing)",
      "30-Min Lahbab Red Dune Bashing & Sandboarding",
      "BBQ Buffet Dinner & Live Camp Shows"
    ],
    includedActivities: [
      "All inclusions from Package 1 (Evening Desert Safari with BBQ Dinner)",
      "30-minute self-drive Quad Bike session at the designated quad biking area",
      "Quad Bike helmet",
      "Safety briefing before riding",
      "30-minute dune bashing on Lahbab red dunes",
      "Sandboarding",
      "Sunset photography stop",
      "Camel ride",
      "Desert camp entry",
      "BBQ buffet dinner (vegetarian and non-vegetarian)",
      "Belly dance, Tanura and fire shows",
      "Camp activities and refreshments"
    ],
    excludedActivities: [
      "Dune buggy rides (available as add-ons)",
      "Alcoholic beverages at camp",
      "Souvenir photography prints"
    ],
    foodAndRefreshments: [
      "BBQ buffet dinner (vegetarian and non-vegetarian)",
      "Camp activities and refreshments"
    ],
    itinerary: [
      { time: "1:00 PM \u2013 1:30 PM", activity: "Hotel pickup" },
      { time: "2:30 PM", activity: "Dune bashing and sandboarding" },
      {
        time: "Quad biking",
        activity: "30-minute self-drive session at the designated meeting point"
      },
      { time: "4:00 PM", activity: "Camel ride and sunset photo stop" },
      { time: "5:30 PM", activity: "Desert camp arrival and activities" },
      { time: "7:00 PM", activity: "BBQ buffet dinner and live entertainment" },
      { time: "9:30 PM", activity: "Hotel drop-off (approximate)" }
    ],
    importantInfo: [
      "Quad biking is self-drive and takes place at the designated area.",
      "Helmet and safety instructions are provided before the quad session.",
      "Dune bashing can be made gentler or skipped upon request.",
      "Pickup time may vary depending on hotel location.",
      "Inform us about food allergies before the tour.",
      "Light jacket recommended during winter.",
      "Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries."
    ],
    seoSections: [
      {
        heading: "30-Minute Desert Quad Biking & ATV Safari Experience",
        body: "Built for travelers looking to combine an Evening Desert Safari with Quad Bike Dubai adventure in one booking. At the designated quad biking meeting point, every rider receives a Quad Bike helmet and pre-ride safety briefing before heading out on a 30-minute self-drive ATV session."
      },
      {
        heading: "Full Lahbab Red Dunes Safari & Evening BBQ Camp",
        body: "Beyond desert quad biking, your 7\u20138 hour itinerary includes free Dubai hotel pickup in a shared Land Cruiser or Nissan Patrol, 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset photo stop, desert camp activities, refreshments, vegetarian and non-vegetarian BBQ dinner, and live Belly Dance, Tanura, and fire shows."
      }
    ],
    addOns: [SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: "How does the 30-minute self-drive Quad Bike session work?",
        answer: "Quad biking is self-drive and takes place at the designated quad biking area/meeting point, with a Quad Bike helmet and safety briefing provided before riding."
      },
      {
        question: "Does this ATV safari package include the full Evening Desert Safari?",
        answer: "Yes. It includes all inclusions from Package 1 (Evening Desert Safari with BBQ Dinner)\u2014including 30-minute Lahbab dune bashing, sandboarding, camel ride, sunset stop, BBQ buffet dinner, and live shows\u2014plus the 30-minute self-drive Quad Bike session."
      },
      {
        question: "What are the pickup details and health or dietary advisories?",
        answer: "Free hotel pickup and drop-off anywhere in Dubai run from 1:00 PM \u2013 1:30 PM in a shared Land Cruiser or Nissan Patrol. Dune bashing can be made gentler or skipped on request, and please inform us about food allergies before the tour."
      },
      {
        question: "Should guests bring anything extra for quad biking and evening shows?",
        answer: "Closed-toe shoes and comfortable clothes are ideal for riding and sandboarding, and a light jacket is recommended during winter evenings at the desert camp."
      }
    ],
    seoTitle: "Evening Desert Safari with Quad Bike Dubai \u2013 AED 220",
    seoDescription: "Book Evening Desert Safari with Quad Bike Dubai at AED 220. Includes a 30-min self-drive ATV quad ride, Lahbab dune bashing, hotel pickup, camel ride & BBQ."
  },
  {
    id: "pkg-vip-evening-quad-safari",
    slug: "vip-evening-desert-safari-quad-bike",
    routePath: "/vip-evening-safari-quad-bike",
    category: "safari",
    subCategory: "Evening Desert Safari",
    name: "VIP Evening Desert Safari with Quad Bike",
    eyebrow: "Evening Desert Safari \xB7 VIP Sofa Seating & 30-Min Quad Bike",
    shortDescription: "Premium combination of Package 2 VIP camp seating and unlimited refreshments with a 30-minute self-drive Quad Bike adventure, Lahbab dune bashing, BBQ dinner, and live shows.",
    fullDescription: "Combine the comfort of VIP sofa seating at the desert camp and unlimited refreshments throughout the evening with a 30-minute self-drive Quad Bike session at the designated quad biking area. Including free hotel pickup and drop-off anywhere in Dubai in a shared Land Cruiser or Nissan Patrol, the tour covers 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset photography, henna painting, Arabic costumes for photography, BBQ buffet dinner (vegetarian and non-vegetarian), and live Belly Dance, Tanura, and fire shows.",
    coverImage: "/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg",
    coverAlt: "VIP Desert Safari with Quad Bike Dubai evening camp with VIP sofa seating and lantern lighting",
    galleryImages: [
      {
        src: "/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg",
        alt: "VIP desert camp lounge seating for VIP Evening Desert Safari with Quad Bike Dubai"
      },
      {
        src: "/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg",
        alt: "30-minute self-drive quad bike ATV adventure in Dubai red dunes"
      },
      {
        src: "/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg",
        alt: "Unlimited refreshments and BBQ buffet dinner served at VIP desert camp"
      },
      {
        src: "/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg",
        alt: "Lahbab red dune bashing 4x4 crossing before sunset in Dubai"
      }
    ],
    duration: "7\u20138 Hours",
    pickupTiming: "Pickup 1:00 PM \u2013 1:30 PM",
    pickupDetails: "Free hotel pickup and drop-off anywhere in Dubai (1:00 PM \u2013 1:30 PM)",
    tourType: "Shared Land Cruiser or Nissan Patrol",
    adultPrice: 540,
    sellingPrice: 250,
    childPrice: 270,
    childSellingPrice: 125,
    privateVehiclePrice: 1950,
    discountPercentage: 54,
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "VIP Sofa Seating & Unlimited Refreshments",
      "30-Min Self-Drive Quad Bike (Helmet & Briefing)",
      "Lahbab Dunes, BBQ Buffet & Live Shows"
    ],
    includedActivities: [
      "All inclusions from Package 2 (VIP Evening Desert Safari with BBQ Dinner)",
      "30-minute self-drive Quad Bike session at the designated quad biking area",
      "Quad Bike helmet",
      "Safety briefing and instructions",
      "VIP sofa seating at the desert camp",
      "Unlimited refreshments throughout the evening",
      "30-minute dune bashing on Lahbab red dunes",
      "Sandboarding",
      "Sunset viewpoint photography",
      "Camel ride",
      "Henna painting",
      "Arabic costumes for photography",
      "BBQ buffet dinner (vegetarian and non-vegetarian)",
      "Belly dance, Tanura and fire shows"
    ],
    excludedActivities: [
      "Dune buggy rides (available as add-ons)",
      "Alcoholic beverages at camp",
      "Souvenir photography prints"
    ],
    foodAndRefreshments: [
      "Unlimited refreshments throughout the evening",
      "BBQ buffet dinner (vegetarian and non-vegetarian)",
      "VIP sofa seating at the desert camp"
    ],
    itinerary: [
      { time: "1:00 PM \u2013 1:30 PM", activity: "Hotel pickup" },
      { time: "2:30 PM", activity: "Dune bashing and sandboarding" },
      {
        time: "Quad biking",
        activity: "30-minute self-drive session at the designated area"
      },
      { time: "4:00 PM", activity: "Camel ride and sunset photography" },
      {
        time: "5:30 PM",
        activity: "VIP desert camp arrival, refreshments and activities"
      },
      { time: "7:00 PM", activity: "BBQ buffet dinner and live shows" },
      { time: "9:30 PM", activity: "Hotel drop-off (approximate)" }
    ],
    importantInfo: [
      "Quad biking is self-drive and available at the designated riding area.",
      "Helmet and safety instructions are provided before the ride.",
      "Dune bashing can be made gentler or skipped upon request.",
      "Pickup times may vary depending on hotel location.",
      "Inform us about food allergies before the tour.",
      "Light jackets are recommended during winter.",
      "Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries."
    ],
    seoSections: [
      {
        heading: "VIP ATV Adventure & Luxury Camp Sofa Seating in One Tour",
        body: "Ideal for guests comparing a VIP Desert Safari with Quad Bike Dubai experience, this package pairs the upgraded hospitality of Package 2\u2014VIP sofa seating at the desert camp and unlimited refreshments throughout the evening\u2014with a 30-minute self-drive Quad Bike session."
      },
      {
        heading: "Shared 4x4 Dubai Hotel Pickup to Lahbab Red Dunes",
        body: "Travel from anywhere in Dubai in a shared Land Cruiser or Nissan Patrol for 30-minute Lahbab red dune bashing, sandboarding, camel ride, sunset viewpoint photography, henna painting, Arabic costumes, BBQ buffet dinner, and live evening performances."
      }
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: "What does the VIP Evening Desert Safari with Quad Bike combine?",
        answer: "It combines all inclusions from Package 2 (VIP Evening Desert Safari with BBQ Dinner\u2014including VIP sofa seating at the desert camp and unlimited refreshments throughout the evening) with a 30-minute self-drive Quad Bike session, helmet, and safety briefing."
      },
      {
        question: "Where does the Quad Bike ride take place and is safety gear provided?",
        answer: "Quad biking is self-drive and available at the designated riding area, with a Quad Bike helmet and safety briefing and instructions provided before the ride."
      },
      {
        question: "What are the pickup hours, transport, and dietary options?",
        answer: "Free hotel pickup and drop-off anywhere in Dubai run between 1:00 PM and 1:30 PM in a shared Land Cruiser or Nissan Patrol. Vegetarian and non-vegetarian BBQ dinner options are served\u2014please inform us about food allergies before the tour."
      },
      {
        question: "Can dune bashing be adjusted for guests preferring a gentler ride?",
        answer: "Yes. Dune bashing can be made gentler or skipped upon request. It is not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries."
      }
    ],
    seoTitle: "VIP Evening Desert Safari with Quad Bike Dubai \u2013 AED 250",
    seoDescription: "Book VIP Desert Safari with Quad Bike Dubai at AED 250. Combines VIP desert camp seating, unlimited drinks, 30-min self-drive ATV quad adventure & BBQ dinner."
  },
  {
    id: "pkg-evening-buggy-2seater",
    slug: "evening-desert-safari-2-seater-dune-buggy",
    routePath: "/evening-safari-dune-buggy",
    category: "safari",
    subCategory: "Evening Desert Safari",
    name: "Evening Desert Safari with 2-Seater Dune Buggy",
    eyebrow: "Evening Desert Safari \xB7 Self-Drive 2-Seater Dune Buggy (For 2 Persons)",
    shortDescription: "Package price for 2 persons featuring a self-drive 2-seater Dune Buggy adventure, 4x4 hotel transfer, sandboarding, camel ride, camp starters, shisha, International BBQ buffet dinner, and live shows.",
    fullDescription: "Experience the red dunes from the driver\u2019s seat of a self-drive 2-seater Dune Buggy on an Evening Desert Safari priced for 2 persons. Starting with free hotel pickup and drop-off anywhere in Dubai by 4x4 transfer, enjoy your 2-seater buggy ride, sandboarding on desert dunes, and a camel ride with photography before arriving at the desert camp for starters, hubbly bubbly shisha, traditional floor seating, Arabic costumes for photography, an international BBQ buffet dinner, and live desert entertainment and shows.",
    coverImage: "/src/assets/images/evening-desert-safari-2-seater-dune-buggy-dubai.jpg",
    coverAlt: "2-seater self-drive desert dune buggy kicking up red sand on an Evening Desert Safari in Dubai",
    galleryImages: [
      {
        src: "/src/assets/images/evening-desert-safari-2-seater-dune-buggy-dubai.jpg",
        alt: "Self-drive 2-seater Dune Buggy adventure for 2 persons in Dubai red dunes"
      },
      {
        src: "/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg",
        alt: "4x4 hotel transfer crossing Dubai desert dunes before evening camp arrival"
      },
      {
        src: "/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg",
        alt: "Starters and International BBQ buffet dinner at traditional Dubai desert camp"
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: "Camel ride and sunset photography on 2-Seater Dune Buggy Evening Safari Dubai"
      }
    ],
    duration: "6\u20137 Hours",
    pickupTiming: "Pickup 1:00 PM \u2013 1:30 PM",
    pickupDetails: "Free hotel pickup and drop-off anywhere in Dubai (1:00 PM \u2013 1:30 PM)",
    tourType: "4x4 hotel transfer",
    adultPrice: 1700,
    sellingPrice: 830,
    childPrice: 1700,
    childSellingPrice: 830,
    includedPersons: 2,
    maxCapacity: 2,
    maxGuests: 12,
    unitDisplayLabel: "for 2 persons",
    discountPercentage: 51,
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "Self-Drive 2-Seater Dune Buggy (For 2 Persons)",
      "Sandboarding, Camel Ride & Arabic Costumes",
      "Starters, Shisha, International BBQ & Live Shows"
    ],
    includedActivities: [
      "Hotel pickup and drop-off in a 4x4 vehicle",
      "Self-drive 2-seater Dune Buggy adventure",
      "Sandboarding on desert dunes",
      "Camel ride",
      "Starters at the desert camp",
      "Hubbly bubbly shisha",
      "Traditional floor seating",
      "Arabic costumes for photography",
      "International BBQ buffet dinner",
      "Live desert entertainment and shows"
    ],
    excludedActivities: [
      "Quad bike rentals (optional add-on)",
      "Alcoholic beverages at camp",
      "Souvenir photography prints"
    ],
    foodAndRefreshments: [
      "Starters at the desert camp",
      "International BBQ buffet dinner",
      "Traditional floor seating and hubbly bubbly shisha"
    ],
    itinerary: [
      { time: "1:00 PM \u2013 1:30 PM", activity: "Hotel pickup" },
      { time: "Desert arrival", activity: "Buggy adventure and desert activities" },
      { time: "Sandboarding", activity: "Enjoy the desert dunes" },
      { time: "Camel ride", activity: "Camel ride and photography" },
      {
        time: "Desert camp arrival",
        activity: "Starters, traditional seating and camp activities"
      },
      { time: "Evening", activity: "International BBQ buffet and live shows" },
      { time: "Return", activity: "Hotel drop-off (approximately 6\u20137 hours total)" }
    ],
    importantInfo: [
      "Dune Buggy is a self-drive adventure for 2 persons.",
      "Follow all safety instructions provided before driving.",
      "Hotel pickup timing may vary depending on location.",
      "Inform us about any food allergies before the tour.",
      "Light jacket recommended during winter.",
      "Desert activities may have age, safety and health restrictions; confirm before booking."
    ],
    seoSections: [
      {
        heading: "2-Seater Self-Drive Dune Buggy Package Priced for 2 Persons",
        body: "Built specifically for couples, friends, and pairs seeking an Evening Desert Safari with Dune Buggy Dubai experience, this tour covers both guests in one self-drive 2-seater Dune Buggy for AED 830 for 2 persons (down from AED 1,700 for 2 persons) including free 4x4 hotel pickup anywhere in Dubai."
      },
      {
        heading: "Sandboarding, Camel Ride & International BBQ Buffet Camp",
        body: "After your buggy adventure across open dunes, enjoy sandboarding and a camel ride before continuing to the desert camp for starters, hubbly bubbly shisha, traditional floor seating, Arabic costumes for photography, an international BBQ buffet dinner, and live desert shows."
      }
    ],
    addOns: [SHARED_ADD_ONS[2], SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: "Is AED 830 per person or the total price for 2 persons?",
        answer: "AED 830 is the package price for 2 persons (compared to AED 1,700 for 2 persons), covering the self-drive 2-seater Dune Buggy adventure, 4x4 hotel pickup and drop-off, sandboarding, camel ride, camp starters, shisha, and international BBQ buffet dinner."
      },
      {
        question: "What is included at the desert camp after the 2-seater desert buggy ride?",
        answer: "At the desert camp you enjoy starters, hubbly bubbly shisha, traditional floor seating, Arabic costumes for photography, an international BBQ buffet dinner, and live desert entertainment and shows."
      },
      {
        question: "What time is hotel pickup for this Evening Desert Safari with Dune Buggy Dubai?",
        answer: "Free hotel pickup and drop-off anywhere in Dubai operate between 1:00 PM and 1:30 PM via 4x4 vehicle transfer (approximately 6\u20137 hours total duration; pickup timing may vary depending on hotel location)."
      },
      {
        question: "Are there age, safety, or food allergy guidelines before driving?",
        answer: "Yes. Follow all safety instructions provided before driving, confirm age, safety, and health restrictions before booking, and inform us about any food allergies prior to the tour."
      }
    ],
    seoTitle: "Evening Desert Safari with 2-Seater Dune Buggy \u2013 AED 830",
    seoDescription: "Book Evening Desert Safari with 2-Seater Dune Buggy Dubai at AED 830 for 2 persons. Self-drive desert buggy, 4x4 hotel transfer, camel ride & BBQ buffet dinner."
  },
  {
    id: "pkg-morning-safari",
    slug: "morning-desert-safari",
    routePath: "/morning-safari",
    category: "safari",
    subCategory: "Morning Desert Safari",
    name: "Morning Desert Safari",
    eyebrow: "Morning Desert Safari \xB7 Lahbab Red Dunes (7:30 AM \u2013 12:00 PM)",
    shortDescription: "4-hour morning 4x4 Lahbab Red Dunes adventure with free Dubai hotel pickup (7:30\u20138:00 AM), 30-min dune bashing, sandboarding, high dune photography stop, and unlimited drinking water.",
    fullDescription: "Explore Dubai\u2019s Lahbab Red Dunes in crisp morning light aboard a Land Cruiser or Nissan Patrol with free hotel pickup and drop-off anywhere in Dubai between 7:30 AM and 8:00 AM. Experience 30 minutes of dune bashing on Lahbab Red Dunes, sandboarding down sunlit slopes, a high dune photography stop, unlimited drinking water, and an English-speaking driver/guide before returning to your hotel around 11:00 AM\u201312:00 PM.",
    coverImage: IMAGE_ASSETS.morningSandboard.src,
    coverAlt: "Morning Desert Safari Dubai sandboarding across untouched red dunes under clear morning sky",
    galleryImages: [
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: "Sandboarding down sunlit morning red sand dunes in Lahbab Dubai"
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: "White 4x4 Land Cruiser parked atop bright morning red desert dunes in Dubai"
      }
    ],
    duration: "Approximately 4 Hours",
    pickupTiming: "Pickup 7:30 AM \u2013 8:00 AM",
    pickupDetails: "Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol (return approx. 11:00 AM\u201312:00 PM)",
    tourType: "Land Cruiser or Nissan Patrol \xB7 English-speaking driver/guide",
    adultPrice: 300,
    sellingPrice: 140,
    childPrice: 150,
    childSellingPrice: 70,
    privateVehiclePrice: 950,
    discountPercentage: 53,
    availability: "Morning Only",
    featured: true,
    cardHighlights: [
      "30-minute dune bashing on Lahbab Red Dunes",
      "Sandboarding & high dune photography stop",
      "Free Dubai 4x4 hotel pickup & unlimited drinking water"
    ],
    includedActivities: [
      "Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol",
      "30-minute dune bashing on Lahbab Red Dunes",
      "Sandboarding",
      "High dune photography stop",
      "Unlimited drinking water",
      "English-speaking driver/guide",
      "Approximately 4 hours total (pickup 7:30\u20138:00 AM, return 11:00 AM\u201312:00 PM approx.)"
    ],
    excludedActivities: [
      "Camel trekking extension or self-drive quad bike session (available as separate Morning packages)",
      "Evening camp entry, BBQ dinner, or live evening shows",
      "Personal expenses and souvenir photography"
    ],
    foodAndRefreshments: ["Unlimited drinking water throughout the morning tour"],
    itinerary: [
      { time: "7:30 AM \u2013 8:00 AM", activity: "Hotel pickup anywhere in Dubai" },
      { time: "8:30 AM", activity: "30-minute dune bashing on Lahbab Red Dunes" },
      { time: "9:15 AM", activity: "Sandboarding down Lahbab red dunes" },
      { time: "10:00 AM", activity: "High dune photography stop" },
      { time: "11:00 AM \u2013 12:00 PM", activity: "Hotel drop-off (approximate)" }
    ],
    importantInfo: [
      "Dune bashing can be made gentler or skipped upon request.",
      "Pickup timing can vary slightly depending on hotel location.",
      "Sunscreen and sunglasses are recommended for bright morning desert light.",
      "Not recommended for pregnant guests or guests with serious back or neck injuries."
    ],
    seoSections: [
      {
        heading: "Morning Dune Bashing & Sandboarding on Lahbab Red Dunes",
        body: "Designed for travelers wanting pure desert scenery in cooler morning hours, this tour features 30 minutes of dune bashing in a Land Cruiser or Nissan Patrol, sandboarding across clean wind-carved slopes, and a dedicated high dune photography stop."
      },
      {
        heading: "Free Dubai Hotel Transfers & Afternoon Freedom",
        body: "Free pickup operates anywhere in Dubai between 7:30 AM and 8:00 AM with an English-speaking driver/guide and unlimited drinking water, returning to your hotel around 11:00 AM\u201312:00 PM so the rest of your day stays open."
      }
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: "What is included in the Morning Desert Safari?",
        answer: "This AED 140 per person package (original AED 300) includes free Dubai hotel pickup and drop-off in a Land Cruiser or Nissan Patrol, 30-minute dune bashing on Lahbab Red Dunes, sandboarding, a high dune photography stop, unlimited drinking water, and an English-speaking driver/guide."
      },
      {
        question: "What time do hotel pickup and return drop-off take place?",
        answer: "Pickup runs between 7:30 AM and 8:00 AM (timing may vary slightly by hotel location), with hotel return approximately between 11:00 AM and 12:00 PM."
      },
      {
        question: "Can dune bashing be adjusted and what should we bring?",
        answer: "Yes, dune bashing can be made gentler or skipped on request. Sunscreen and sunglasses are recommended, and dune bashing is not recommended for pregnant guests or guests with serious back or neck injuries."
      }
    ],
    seoTitle: "Morning Desert Safari Dubai \u2013 AED 140 | Lahbab Red Dunes",
    seoDescription: "Book Morning Desert Safari Dubai at AED 140 per person (was 300). Includes 30-min Lahbab dune bashing, sandboarding, high dune photos & free 4x4 hotel pickup."
  },
  {
    id: "pkg-morning-camel-safari",
    slug: "morning-desert-safari-camel-trekking",
    routePath: "/morning-safari-camel-trekking",
    category: "safari",
    subCategory: "Morning Desert Safari",
    name: "Morning Desert Safari with Camel Trekking",
    eyebrow: "Morning Desert Safari \xB7 Guided Camel Trekking (7:30 AM \u2013 12:00 PM)",
    shortDescription: "All standard Morning Safari inclusions plus a longer guided camel trekking experience across Lahbab Red Dunes with a handler walking alongside.",
    fullDescription: "Combine the classic 4-hour Morning Desert Safari with an unhurried guided camel trek across Lahbab Red Dunes. After free Dubai hotel pickup (7:30\u20138:00 AM) in a Land Cruiser or Nissan Patrol, enjoy 30-minute dune bashing, sandboarding, a high dune photography stop, and a longer camel trekking experience with an experienced handler walking alongside before returning around 11:00 AM\u201312:00 PM.",
    coverImage: IMAGE_ASSETS.camelCaravan.src,
    coverAlt: "Morning Desert Safari with Camel Trekking across sunlit Lahbab red sand dunes in Dubai",
    galleryImages: [
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: "Guided morning camel trekking caravan crossing sunlit Dubai red sand ridges"
      },
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: "Morning sandboarding down red desert slopes under clear sky in Dubai"
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: "Land Cruiser 4x4 parked on bright morning Lahbab desert dunes"
      }
    ],
    duration: "Approximately 4 Hours",
    pickupTiming: "Pickup 7:30 AM \u2013 8:00 AM",
    pickupDetails: "Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol (return approx. 11:00 AM\u201312:00 PM)",
    tourType: "Land Cruiser or Nissan Patrol \xB7 English-speaking driver/guide",
    adultPrice: 360,
    sellingPrice: 170,
    childPrice: 180,
    childSellingPrice: 85,
    privateVehiclePrice: 1090,
    discountPercentage: 53,
    availability: "Morning Only",
    featured: false,
    cardHighlights: [
      "Longer handler-led camel trekking experience",
      "30-minute dune bashing on Lahbab Red Dunes",
      "Sandboarding & high dune photography stop"
    ],
    includedActivities: [
      "Free Dubai hotel pickup and drop-off in Land Cruiser or Nissan Patrol",
      "30-minute dune bashing on Lahbab Red Dunes",
      "Longer camel trekking experience with a handler walking alongside",
      "Sandboarding",
      "High dune photography stop",
      "Unlimited drinking water",
      "English-speaking driver/guide",
      "Approximately 4 hours total (pickup 7:30\u20138:00 AM, return 11:00 AM\u201312:00 PM approx.)"
    ],
    excludedActivities: [
      "Self-drive quad bike session (available in Morning Desert Safari with Quad Bike)",
      "Evening camp entry, BBQ dinner, or live evening shows",
      "Personal expenses and souvenir photography"
    ],
    foodAndRefreshments: ["Unlimited drinking water throughout the morning tour"],
    itinerary: [
      { time: "7:30 AM \u2013 8:00 AM", activity: "Hotel pickup anywhere in Dubai" },
      { time: "8:30 AM", activity: "30-minute dune bashing on Lahbab Red Dunes" },
      { time: "9:15 AM", activity: "Sandboarding and longer camel trekking with handler alongside" },
      { time: "10:00 AM", activity: "High dune photography stop" },
      { time: "11:00 AM \u2013 12:00 PM", activity: "Hotel drop-off (approximate)" }
    ],
    importantInfo: [
      "Dune bashing can be made gentler or skipped upon request.",
      "Pickup timing can vary slightly depending on hotel location.",
      "Sunscreen and sunglasses are recommended for bright morning desert light.",
      "Not recommended for pregnant guests or guests with serious back or neck injuries."
    ],
    seoSections: [
      {
        heading: "Extended Morning Camel Trek With Handler Support",
        body: "Ideal for families, couples, and photographers who want deeper camel riding time rather than a brief loop. A dedicated handler walks alongside your camel along peaceful morning dune ridges."
      },
      {
        heading: "Complete Lahbab 4x4 Safari Included",
        body: "Along with camel trekking, this package includes free hotel pickup and drop-off anywhere in Dubai in a Land Cruiser or Nissan Patrol, 30-minute dune bashing, sandboarding, a high dune photo stop, and unlimited drinking water."
      }
    ],
    addOns: [],
    faqs: [
      {
        question: "How is this package different from the standard Morning Desert Safari?",
        answer: "At AED 170 per person (original AED 360), it includes everything in the standard Morning Desert Safari plus a longer camel trekking experience with a handler walking alongside."
      },
      {
        question: "What are the pickup and return times for the Morning Camel Trekking tour?",
        answer: "Hotel pickup operates between 7:30 AM and 8:00 AM anywhere in Dubai, with return approximately between 11:00 AM and 12:00 PM."
      },
      {
        question: "Can we ask for gentler 4x4 driving before the camel trek?",
        answer: "Yes, dune bashing can be made gentler or skipped upon request. Dune bashing is not recommended for pregnant guests or guests with serious back or neck injuries."
      }
    ],
    seoTitle: "Morning Desert Safari with Camel Trekking Dubai \u2013 AED 170",
    seoDescription: "Book Morning Desert Safari with Camel Trekking Dubai at AED 170 (was 360). Extended handler-led camel trek, Lahbab dune bashing, sandboarding & 4x4 hotel pickup."
  },
  {
    id: "pkg-morning-quad-safari",
    slug: "morning-desert-safari-quad-bike",
    routePath: "/morning-safari-quad-bike",
    category: "safari",
    subCategory: "Morning Desert Safari",
    name: "Morning Desert Safari with Quad Bike",
    eyebrow: "Morning Desert Safari \xB7 Lahbab Red Dunes (7:30 AM\u201312:00 PM)",
    shortDescription: "Morning Lahbab Red Dunes tour with 4x4 dune bashing, sandboarding, camel ride, and a 30-minute self-drive Quad Bike adventure with helmet and free Dubai hotel pickup.",
    fullDescription: "Experience Dubai's red dunes in the cool morning hours with an exciting combination of 4x4 dune bashing, sandboarding, camel riding and a 30-minute self-drive quad bike adventure. Enjoy hotel pickup, stunning desert views and a thrilling morning experience before returning to your hotel around midday.",
    coverImage: IMAGE_ASSETS.quadBuggy.src,
    coverAlt: "Morning Desert Safari with Quad Bike self-drive session on red sand dunes in Dubai",
    galleryImages: [
      {
        src: IMAGE_ASSETS.quadBuggy.src,
        alt: "Self-drive morning desert quad bike riding over red sand dunes in Dubai"
      },
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: "Morning sandboarding session on crisp Lahbab dunes in Dubai"
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: "Land Cruiser 4x4 parked on bright morning red sand dunes in Dubai"
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: "Camel ride experience along morning red desert ridges"
      }
    ],
    duration: "Approximately 4 hours",
    pickupTiming: "Pickup 7:30 AM\u20138:00 AM",
    pickupDetails: "Free hotel pickup and drop-off anywhere in Dubai (return approx. 11:00 AM\u201312:00 PM)",
    tourType: "Land Cruiser or Nissan Patrol 4x4 \xB7 English-speaking driver/guide",
    adultPrice: 440,
    sellingPrice: 210,
    childPrice: 220,
    childSellingPrice: 105,
    privateVehiclePrice: 1290,
    discountPercentage: 52,
    availability: "Morning Only",
    featured: false,
    cardHighlights: [
      "30-minute self-drive Quad Bike session & helmet",
      "30-minute dune bashing at Lahbab Red Dunes",
      "Sandboarding, camel ride & high dune photos"
    ],
    includedActivities: [
      "Free hotel pickup and drop-off anywhere in Dubai",
      "Land Cruiser or Nissan Patrol 4x4",
      "30-minute dune bashing at Lahbab Red Dunes",
      "30-minute self-drive Quad Bike session",
      "Sandboarding",
      "Camel ride",
      "High dune photography stop",
      "Quad Bike helmet and safety briefing",
      "Unlimited drinking water",
      "English-speaking driver/guide"
    ],
    excludedActivities: [
      "Evening camp entry, BBQ dinner, or live evening shows",
      "Personal expenses and souvenir photography"
    ],
    foodAndRefreshments: ["Unlimited drinking water throughout the morning tour"],
    itinerary: [
      { time: "7:30\u20138:00 AM", activity: "Hotel pickup" },
      { time: "8:30 AM", activity: "4x4 dune bashing" },
      { time: "9:15 AM", activity: "Quad Bike adventure, sandboarding and camel ride" },
      { time: "10:00 AM", activity: "High dune photography and refreshments" },
      { time: "11:00 AM\u201312:00 PM", activity: "Hotel drop-off" }
    ],
    importantInfo: [
      "Follow all Quad Bike safety briefing instructions and wear the provided helmet.",
      "Dune bashing can be made gentler or skipped upon request.",
      "Pickup timing can vary slightly depending on hotel location.",
      "Sunscreen and sunglasses are recommended for bright morning desert light.",
      "Not recommended for pregnant guests or guests with serious back or neck injuries."
    ],
    seoSections: [
      {
        heading: "30-Minute Self-Drive Quad Bike & Lahbab Red Dunes",
        body: "Start your morning with free Dubai hotel pickup in a Land Cruiser or Nissan Patrol, enjoy 30 minutes of dune bashing at Lahbab Red Dunes, then take the controls for a 30-minute self-drive Quad Bike session with helmet and safety briefing alongside sandboarding and a camel ride."
      },
      {
        heading: "Morning Departure With Midday Hotel Return",
        body: "Picked up between 7:30 AM and 8:00 AM with an English-speaking driver/guide and unlimited drinking water, you stop at a high dune photography vantage point before returning comfortably to your Dubai hotel around 11:00 AM\u201312:00 PM."
      }
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: "What is included in Morning Desert Safari with Quad Bike?",
        answer: "At AED 210 per person (original AED 440, 52% OFF), this tour includes free hotel pickup and drop-off anywhere in Dubai in a Land Cruiser or Nissan Patrol 4x4, 30-minute dune bashing at Lahbab Red Dunes, a 30-minute self-drive Quad Bike session with helmet and safety briefing, sandboarding, camel ride, high dune photography stop, unlimited drinking water, and an English-speaking driver/guide."
      },
      {
        question: "What are the pickup and return timings for this Morning Quad Bike tour?",
        answer: "Hotel pickup operates between 7:30 AM and 8:00 AM anywhere in Dubai, and hotel drop-off is approximately between 11:00 AM and 12:00 PM (approximately 4 hours total)."
      },
      {
        question: "Are Quad Bike helmets and safety briefings included?",
        answer: "Yes, every rider receives a Quad Bike helmet and pre-ride safety briefing before starting the 30-minute self-drive Quad Bike session."
      }
    ],
    seoTitle: "Morning Desert Safari with Quad Bike Dubai \u2013 AED 210",
    seoDescription: "Book Morning Desert Safari with Quad Bike Dubai at AED 210 (was 440). Includes 30-min self-drive Quad Bike, helmet, 4x4 dune bashing, camel ride & hotel pickup."
  },
  {
    id: "pkg-overnight-safari",
    slug: "overnight-desert-safari",
    routePath: "/overnight-safari",
    category: "safari",
    name: "Overnight Desert Safari",
    eyebrow: "Dusk Till Dawn Under Stars",
    shortDescription: "Full evening safari program followed by stargazing around a desert campfire, private sleeping tent accommodation, and freshly cooked sunrise breakfast.",
    fullDescription: "Stay long after the evening crowds depart. The Overnight Desert Safari includes the full afternoon dune bashing, sunset stop, camel ride, and BBQ feast\u2014then transitions into a tranquil stargazing night in comfortable desert tents with warm bedding, followed by sunrise views and an Arabian & continental breakfast before your morning return.",
    coverImage: IMAGE_ASSETS.overnightCamp.src,
    coverAlt: IMAGE_ASSETS.overnightCamp.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.overnightCamp.src, alt: IMAGE_ASSETS.overnightCamp.alt },
      { src: IMAGE_ASSETS.bbqFeast.src, alt: IMAGE_ASSETS.bbqFeast.alt },
      { src: IMAGE_ASSETS.heroDunes.src, alt: IMAGE_ASSETS.heroDunes.alt }
    ],
    duration: "17 Hours (15:00 \u2013 08:30 Next Day)",
    pickupTiming: "Pickup 15:00 \xB7 Return 09:00",
    pickupDetails: "4x4 hotel pickup at 15:00; morning return drop-off around 09:00",
    adultPrice: 460,
    childPrice: 230,
    privateVehiclePrice: 2200,
    discountPercentage: 10,
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "Evening Safari & BBQ Dinner",
      "Private Desert Tent & Campfire",
      "Sunrise Walk & Morning Breakfast"
    ],
    includedActivities: [
      "Complete Evening Desert Safari dune bashing & camp activities",
      "Private Bedouin-style sleeping tent with pillows, linens & blankets",
      "Late-evening campfire & quiet desert stargazing",
      "Sunrise dune walk before breakfast",
      "Dedicated morning 4x4 return transfer to Dubai"
    ],
    excludedActivities: [
      "Quad biking & dune buggy rides (optional add-on)",
      "Personal travel insurance"
    ],
    foodAndRefreshments: [
      "Evening Arabic coffee, dates, snacks & full BBQ dinner",
      "Morning breakfast featuring eggs, Arabic bread, cheeses, fruit, tea & coffee",
      "Unlimited water and soft drinks throughout your stay"
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: "Are shower and restroom facilities available overnight?",
        answer: "Yes, clean camp washroom facilities with running water are maintained throughout the evening and morning."
      },
      {
        question: "Is warm bedding provided during winter nights?",
        answer: "Yes, desert temperatures drop between November and March, so insulated mattresses and heavy blankets are prepared for every guest."
      }
    ],
    seoTitle: "Overnight Desert Safari Dubai \u2013 Stargazing Camp & Sunrise Breakfast",
    seoDescription: "Sleep under Arabian desert stars on an Overnight Desert Safari in Dubai with dune bashing, BBQ dinner, campfire, tent accommodation, and sunrise breakfast."
  },
  {
    id: "pkg-private-dune-bashing",
    slug: "private-dune-bashing",
    routePath: "/private-dune-bashing",
    category: "safari",
    subCategory: "Private Desert Safari",
    name: "Private Dune Bashing",
    eyebrow: "Private Desert Safari \xB7 Exclusive 4x4 Vehicle (Up to 6 Guests)",
    shortDescription: "Private 4x4 Land Cruiser or Nissan Patrol for up to 6 guests featuring 30-minute Lahbab red dune bashing, sandboarding, camel ride, and a 30-minute high dune photography stop.",
    fullDescription: "Reserve a dedicated Private 4x4 Land Cruiser or Nissan Patrol exclusively for your family or group (up to 6 guests per vehicle) with free hotel pickup and drop-off anywhere in Dubai. Journey to the Lahbab Red Dunes for 30 minutes of private dune bashing tailored to your comfort level by a licensed driver, followed by sandboarding, a camel ride, and a 30-minute high dune photography stop. This focused 4-hour afternoon excursion does not include desert camp entry, BBQ dinner, or evening entertainment, returning to your hotel approximately 4 hours after pickup.",
    coverImage: "/src/assets/images/private_dune_bashing_1795159992174.jpg",
    coverAlt: "Private 4x4 SUV dune bashing across Lahbab red sand dunes in Dubai during afternoon sun",
    galleryImages: [
      {
        src: "/src/assets/images/private_dune_bashing_1795159992174.jpg",
        alt: "Exclusive private 4x4 SUV climbing crimson Lahbab red dunes in Dubai"
      },
      {
        src: IMAGE_ASSETS.morningSandboard.src,
        alt: "Private desert sandboarding down fine red dunes in Dubai"
      },
      {
        src: IMAGE_ASSETS.camelCaravan.src,
        alt: "Camel ride experience along golden Dubai desert ridges"
      },
      {
        src: IMAGE_ASSETS.heroDunes.src,
        alt: "30-minute high dune photography stop overlooking Lahbab Red Dunes"
      }
    ],
    duration: "Approximately 4 hours",
    pickupTiming: "Pickup 1:30 PM \u2013 2:00 PM",
    pickupDetails: "Free private hotel pickup & drop-off anywhere in Dubai (1:30 PM \u2013 2:00 PM)",
    tourType: "Private Land Cruiser or Nissan Patrol (Up to 6 Guests)",
    location: "Dubai / Lahbab Red Dunes",
    pricingModel: "per_vehicle",
    maxCapacity: 6,
    adultPrice: 1300,
    sellingPrice: 640,
    childPrice: 1300,
    childSellingPrice: 640,
    privateVehiclePrice: 640,
    unitDisplayLabel: "per vehicle",
    discountPercentage: 51,
    availability: "Daily",
    featured: false,
    cardHighlights: [
      "Private 4x4 Land Cruiser or Nissan Patrol (Up to 6 Guests)",
      "30-Min Private Dune Bashing, Sandboarding & Camel Ride",
      "30-Min High Dune Photography Stop (No Camp Entry)"
    ],
    includedActivities: [
      "Private 4x4 Land Cruiser or Nissan Patrol for up to 6 guests",
      "30 minutes private dune bashing with licensed driver",
      "Sandboarding",
      "Camel ride",
      "30-minute high dune photography stop",
      "Private hotel pickup and drop-off anywhere in Dubai"
    ],
    excludedActivities: [
      "Desert camp entry",
      "BBQ dinner and evening camp refreshments",
      "Evening entertainment (Belly dance, Tanura, and fire shows)",
      "Quad biking and dune buggy rides (available as optional add-ons)"
    ],
    foodAndRefreshments: [
      "Chilled complimentary bottled water inside your private 4x4 vehicle",
      "No desert camp entry or BBQ dinner included \u2014 return approx. 4 hours after pickup"
    ],
    itinerary: [
      {
        time: "1:30 PM \u2013 2:00 PM",
        activity: "Private hotel pickup anywhere in Dubai in your exclusive 4x4 Land Cruiser or Nissan Patrol"
      },
      {
        time: "2:45 PM",
        activity: "30 minutes private dune bashing across Lahbab Red Dunes with licensed driver"
      },
      {
        time: "3:30 PM",
        activity: "Sandboarding and camel ride experience in the desert"
      },
      {
        time: "4:15 PM",
        activity: "30-minute high dune photography stop overlooking Lahbab Red Dunes"
      },
      {
        time: "5:30 PM \u2013 6:00 PM",
        activity: "Private hotel drop-off (return approximately 4 hours after pickup)"
      }
    ],
    importantInfo: [
      "Pricing is AED 640 per private vehicle for up to 6 guests, not per person.",
      "This package does not include desert camp entry, BBQ dinner, or evening entertainment. Return is approximately 4 hours after pickup.",
      "Private dune bashing pace can be tailored to your group\u2014gentle scenic cruising or thrilling climbs\u2014or skipped upon request.",
      "Not recommended for guests in the first trimester of pregnancy or with serious back or neck injuries.",
      "Free door-to-door private hotel pickup and drop-off anywhere in Dubai."
    ],
    seoSections: [
      {
        heading: "Exclusive 4x4 Desert Excursion \u2014 Priced Per Vehicle for Up to 6 Guests",
        body: "Ideal for families, couples, and private groups wanting pure red-dune adventure without an evening camp stay. Your AED 640 flat vehicle rate covers up to 6 passengers in a private Land Cruiser or Nissan Patrol with flexible, driver-guided dune pacing."
      },
      {
        heading: "30-Min Dune Bashing, Sandboarding, Camel Ride & High Dune Photos",
        body: "After 1:30 PM\u20132:00 PM private pickup in Dubai, enjoy 30 minutes of dune bashing in Lahbab Red Dunes, sandboarding, a camel ride, and an unhurried 30-minute high dune photography stop before returning approximately 4 hours after pickup."
      }
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: "Is AED 640 per person or per private vehicle?",
        answer: "AED 640 (down from AED 1,300) is the total price per private 4x4 vehicle covering 1 to 6 guests\u2014not per person."
      },
      {
        question: "Does Private Dune Bashing include desert camp entry or BBQ dinner?",
        answer: "No. This 4-hour excursion focuses strictly on private dune bashing, sandboarding, a camel ride, and a 30-minute high dune photography stop, returning approximately 4 hours after pickup. For camp entry and BBQ dinner, choose Private Desert Safari with BBQ Dinner."
      },
      {
        question: "What time is pickup and which vehicles are used?",
        answer: "Free private hotel pickup operates anywhere in Dubai between 1:30 PM and 2:00 PM in a private 4x4 Land Cruiser or Nissan Patrol."
      },
      {
        question: "Can we request gentler dune driving for children or older relatives?",
        answer: "Yes. Because the vehicle is exclusively yours, your licensed driver tailors dune bashing intensity to your group\u2019s comfort or can skip steep climbs upon request."
      }
    ],
    seoTitle: "Private Dune Bashing Dubai \u2013 AED 640 Per Vehicle (Up to 6 Guests)",
    seoDescription: "Book Private Dune Bashing in Dubai for AED 640 per private 4x4 vehicle (up to 6 guests). Includes Lahbab red dune bashing, sandboarding, camel ride & photo stop."
  },
  {
    id: "pkg-private-bbq-safari",
    slug: "private-desert-safari-bbq-dinner",
    routePath: "/private-desert-safari-bbq-dinner",
    category: "safari",
    subCategory: "Private Desert Safari",
    name: "Private Desert Safari with BBQ Dinner",
    eyebrow: "Private Desert Safari \xB7 Exclusive 4x4 & Evening BBQ Camp (Up to 6 Guests)",
    shortDescription: "Private Land Cruiser or Nissan Patrol for up to 6 guests (AED 830 per vehicle, not per person) with 30-min dune bashing, sandboarding, camel ride, 30-min high dune photo stop, camp entry, live BBQ buffet & shows.",
    fullDescription: "Reserve a dedicated Private Land Cruiser or Nissan Patrol exclusively for your family or group of up to 6 guests at a flat rate of AED 830 per vehicle (originally AED 1,700 per vehicle\u2014never multiplied by the number of guests). Starting with private Dubai hotel pickup between 1:00 PM and 1:30 PM, enjoy 30 minutes of dune bashing with a licensed driver across Lahbab red dunes, sandboarding, a camel ride, and a 30-minute high dune photo stop before entering the desert camp for henna, shisha, Arabic dress photography, unlimited water, tea, and soft drinks, a live vegetarian and non-vegetarian BBQ buffet, and Belly dance, Tanura, and fire shows until hotel drop-off at approximately 9:30 PM.",
    coverImage: "/src/assets/images/private_bbq_hero_1795161969241.jpg",
    coverAlt: "Private Nissan Patrol 4x4 parked beside sculpted Lahbab red sand dunes overlooking a lantern-lit desert BBQ camp at golden sunset",
    galleryImages: [
      {
        src: "/src/assets/images/private_bbq_hero_1795161969241.jpg",
        alt: "Private 4x4 Nissan Patrol at sunset overlooking lantern-lit desert camp and charcoal BBQ grill"
      },
      {
        src: "/src/assets/images/private_bbq_dunes_1795161969899.jpg",
        alt: "Private 4x4 Toyota Land Cruiser dune bashing across Lahbab red dunes in Dubai"
      },
      {
        src: "/src/assets/images/private_bbq_camel_stop_1795161969875.jpg",
        alt: "Private camel ride, sandboarding, and 30-minute high dune sunset photo stop in Lahbab"
      },
      {
        src: "/src/assets/images/private_bbq_shows_1795161969184.jpg",
        alt: "Live vegetarian and non-vegetarian BBQ buffet and Tanura cultural show at Dubai desert camp"
      }
    ],
    duration: "7\u20138 hours",
    pickupTiming: "Pickup 1:00 PM \u2013 1:30 PM \xB7 Return approx. 9:30 PM",
    pickupDetails: "Private hotel pickup 1:00 PM \u2013 1:30 PM \xB7 Return approximately 9:30 PM",
    tourType: "Private Land Cruiser or Nissan Patrol (Up to 6 Guests)",
    location: "Dubai / Lahbab Red Dunes",
    pricingModel: "per_vehicle",
    maxCapacity: 6,
    adultPrice: 1700,
    sellingPrice: 830,
    childPrice: 1700,
    childSellingPrice: 830,
    privateVehiclePrice: 830,
    unitDisplayLabel: "per vehicle",
    discountPercentage: Math.round((1700 - 830) / 1700 * 100),
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "Private Land Cruiser or Nissan Patrol (Up to 6 Guests)",
      "30-Min Dune Bashing, Sandboarding, Camel Ride & Photo Stop",
      "Desert Camp, Henna, Shisha, Live BBQ Buffet & Live Shows"
    ],
    includedActivities: [
      "Private Land Cruiser or Nissan Patrol for up to 6 guests",
      "Private hotel pickup and drop-off",
      "30-minute dune bashing with licensed driver",
      "Sandboarding on Lahbab red dunes",
      "Camel ride",
      "30-minute high dune photo stop",
      "Desert camp entry",
      "Henna, shisha and Arabic dress photography",
      "Live BBQ buffet (vegetarian and non-vegetarian)",
      "Belly dance, Tanura and fire shows",
      "Unlimited water, tea and soft drinks"
    ],
    excludedActivities: [
      "Self-drive quad biking and dune buggy rides (available as optional add-ons)",
      "Alcoholic beverages at the desert camp",
      "Souvenir photography prints and personal gratuities"
    ],
    foodAndRefreshments: [
      "Live BBQ buffet (vegetarian and non-vegetarian) grilled fresh on site",
      "Unlimited water, tea and soft drinks throughout the evening",
      "Camp hospitality including henna, shisha, and Arabic dress photography"
    ],
    itinerary: [
      {
        time: "1:00\u20131:30 PM",
        activity: "Private hotel pickup"
      },
      {
        time: "2:30 PM",
        activity: "Dune bashing"
      },
      {
        time: "3:30 PM",
        activity: "Sandboarding, camel ride and high dune photography"
      },
      {
        time: "5:30 PM",
        activity: "Desert camp arrival and activities"
      },
      {
        time: "7:00 PM",
        activity: "BBQ dinner and cultural shows"
      },
      {
        time: "9:30 PM",
        activity: "Hotel drop-off"
      }
    ],
    importantInfo: [
      "Flat Vehicle Pricing: AED 830 per vehicle (original AED 1,700) covers up to 6 guests and is NOT multiplied by the number of guests.",
      "Safety Notes: 30-minute dune bashing is led by a licensed off-road driver in a roll-cage-equipped 4x4 with individual seatbelts and can be made gentler or skipped upon request. Not recommended for pregnant guests (especially first trimester) or guests with serious back, neck, or heart conditions.",
      "Pickup Flexibility: Door-to-door private hotel pickup operates between 1:00 PM and 1:30 PM across Dubai; exact arrival may vary slightly by district and traffic, with return drop-off at approximately 9:30 PM.",
      "Food Allergy Information: The live BBQ buffet features both vegetarian and non-vegetarian items. Guests with nut, dairy, gluten, seafood, or other food allergies should notify our reservations team in advance.",
      "Seasonal Clothing Recommendations: Wear breathable daytime clothing and sandals or trainers for soft red sand; between November and March, bring a light jacket or shawl for cooler desert evenings."
    ],
    seoSections: [
      {
        heading: "Exclusive 4x4 Vehicle Priced Per Vehicle for Up to 6 Guests",
        body: "At AED 830 per vehicle (crossed-out original price AED 1,700), your entire party of 1 to 6 guests travels together in a Private Land Cruiser or Nissan Patrol\u2014with no per-person multiplier. Enjoy private door-to-door Dubai hotel pickup between 1:00 PM and 1:30 PM and custom-paced 30-minute Lahbab dune bashing with a licensed driver."
      },
      {
        heading: "Sandboarding, High Dune Sunset Stop, Live BBQ Buffet & Evening Shows",
        body: "After sandboarding on Lahbab red dunes, a camel ride, and a 30-minute high dune photo stop, enter the desert camp for henna, shisha, Arabic dress photography, unlimited water, tea, and soft drinks, a live vegetarian and non-vegetarian BBQ buffet, and Belly dance, Tanura, and fire shows before returning around 9:30 PM."
      }
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1], SHARED_ADD_ONS[2]],
    faqs: [
      {
        question: "Is AED 830 per person or for the entire private vehicle?",
        answer: "AED 830 (down from the original AED 1,700 per vehicle) is a flat price per private Land Cruiser or Nissan Patrol covering up to 6 guests. It is NOT multiplied by the number of guests\u2014whether you travel as 2, 4, or 6 guests, the vehicle fare remains AED 830."
      },
      {
        question: "What are the pickup, duration, and return times?",
        answer: "Private hotel pickup takes place between 1:00 PM and 1:30 PM anywhere in Dubai (with slight flexibility depending on your hotel or residence district), the tour lasts 7\u20138 hours, and hotel drop-off is at approximately 9:30 PM."
      },
      {
        question: "Can dune bashing be gentler for children or senior guests?",
        answer: "Yes. Because the 4x4 vehicle is exclusively private for your group, your licensed driver can tailor the 30-minute dune bashing intensity to a gentler scenic pace or bypass steep drops altogether upon request."
      },
      {
        question: "Are vegetarian dishes and food allergy accommodations available?",
        answer: "Yes. The live BBQ buffet offers both vegetarian and non-vegetarian dishes alongside unlimited water, tea, and soft drinks. Please inform us in advance about any food allergies so our camp team can prepare safely."
      },
      {
        question: "What clothing should we wear for an afternoon-to-evening desert safari?",
        answer: "Breathable, light clothing and comfortable sandals or sneakers are best for sandboarding and walking on warm dunes. During cooler winter months (November to March), pack a light jacket or sweater for the evening shows after sunset."
      }
    ],
    seoTitle: "Private Desert Safari with BBQ Dinner Dubai \u2013 AED 830 Per Vehicle",
    seoDescription: "Book Private Desert Safari with BBQ Dinner in Dubai for AED 830 per vehicle (was AED 1,700) for up to 6 guests. Private 4x4 pickup 1:00\u20131:30 PM, Lahbab dune bashing, live BBQ & shows."
  },
  {
    id: "pkg-luxury-private-safari",
    slug: "luxury-private-desert-safari",
    routePath: "/luxury-private-desert-safari",
    category: "safari",
    subCategory: "Private Desert Safari",
    name: "Luxury Private, All Inclusive",
    eyebrow: "Private Desert Safari \xB7 Two 30-Min Quad Bikes, Falcon Photo & VIP Sofa Lounge (Up to 6 Guests)",
    shortDescription: "Standalone all-inclusive private 4x4 tour for up to 6 guests (AED 1,480 per vehicle, not per person) with two 30-min self-drive quad bikes, falcon photography, VIP sofa seating, private shisha & BBQ buffet.",
    fullDescription: "Reserve our flagship standalone Luxury Private, All Inclusive desert safari for up to 6 guests at AED 1,480 per vehicle (originally AED 3,000 per vehicle\u2014never multiplied by guest count). Travel in a dedicated Private Land Cruiser or Nissan Patrol with a licensed driver and free hotel pickup and drop-off in Dubai (1:00 PM \u2013 1:30 PM). Over 7\u20138 hours, enjoy 30-minute dune bashing, sandboarding, a camel ride, a 30-minute high-dune photo stop, two self-drive quad bikes (30 minutes each), falcon photography, desert camp entry, henna, Arabic dress photography, a vegetarian and non-vegetarian BBQ buffet, Belly dance, Tanura and fire shows, unlimited water, tea, soft drinks and evening refreshments, plus reserved VIP sofa seating and private shisha.",
    coverImage: "/src/assets/images/luxury_private_safari_1795159991912.jpg",
    coverAlt: "Luxury Private, All Inclusive desert safari VIP sofa seating with private shisha, two quad bikes, and luxury 4x4 SUV at twilight",
    galleryImages: [
      {
        src: "/src/assets/images/luxury_private_safari_1795159991912.jpg",
        alt: "VIP sofa seating with private shisha, two quad bikes, and private 4x4 SUV at dusk"
      },
      {
        src: "/src/assets/images/luxury_private_quads_1795162413918.jpg",
        alt: "Two self-drive quad bikes riding across Lahbab red sand dunes in Dubai"
      },
      {
        src: "/src/assets/images/private_falcon_experience_1795159992047.jpg",
        alt: "Falcon photography experience at golden hour overlooking Lahbab dunes and VIP lounge"
      },
      {
        src: "/src/assets/images/private_safari_bbq_1795159992533.jpg",
        alt: "Charcoal-grilled vegetarian and non-vegetarian BBQ buffet and Arabian hospitality in the desert"
      }
    ],
    duration: "7\u20138 hours",
    pickupTiming: "Pickup 1:00 PM \u2013 1:30 PM",
    pickupDetails: "Free hotel pickup and drop-off in Dubai (1:00 PM \u2013 1:30 PM)",
    tourType: "Private Land Cruiser/Nissan Patrol with licensed driver (Up to 6 Guests)",
    location: "Dubai / Lahbab Red Dunes",
    pricingModel: "per_vehicle",
    maxCapacity: 6,
    adultPrice: 3e3,
    sellingPrice: 1480,
    childPrice: 3e3,
    childSellingPrice: 1480,
    privateVehiclePrice: 1480,
    unitDisplayLabel: "per vehicle",
    discountPercentage: Math.round((3e3 - 1480) / 3e3 * 100),
    availability: "Daily",
    featured: false,
    cardHighlights: [
      "Two Self-Drive Quad Bikes (30 Min Each) & Falcon Photography",
      "VIP Sofa Seating, Private Shisha & Unlimited Refreshments",
      "Private 4x4 (Up to 6 Guests), BBQ Buffet & Live Shows"
    ],
    includedActivities: [
      "Private Land Cruiser/Nissan Patrol with licensed driver",
      "30-minute dune bashing",
      "Sandboarding, camel ride and 30-minute high-dune photo stop",
      "Desert camp entry, henna, Arabic dress photography and BBQ buffet (vegetarian/non-vegetarian)",
      "Belly dance, Tanura and fire shows",
      "Unlimited water, tea, soft drinks and evening refreshments",
      "Two self-drive quad bikes, 30 minutes each",
      "Falcon photography",
      "VIP sofa seating and private shisha",
      "Free hotel pickup and drop-off in Dubai"
    ],
    excludedActivities: [
      "Additional quad bikes beyond the 2 included 30-minute sessions",
      "Alcoholic beverages at the desert camp",
      "Souvenir photography prints and personal gratuities"
    ],
    foodAndRefreshments: [
      "Unlimited water, tea, soft drinks and evening refreshments",
      "Private shisha served at your VIP sofa seating",
      "BBQ buffet with vegetarian and non-vegetarian dishes"
    ],
    itinerary: [
      {
        time: "1:00 PM \u2013 1:30 PM",
        activity: "Free hotel pickup in Dubai in your Private Land Cruiser/Nissan Patrol with licensed driver"
      },
      {
        time: "2:30 PM",
        activity: "30-minute dune bashing across Lahbab red dunes"
      },
      {
        time: "3:15 PM",
        activity: "Two self-drive quad bikes (30 minutes each), sandboarding & camel ride"
      },
      {
        time: "4:30 PM",
        activity: "30-minute high-dune photo stop & falcon photography"
      },
      {
        time: "5:30 PM",
        activity: "Desert camp entry, VIP sofa seating, private shisha, henna, Arabic dress photography & refreshments"
      },
      {
        time: "7:00 PM",
        activity: "BBQ buffet (vegetarian/non-vegetarian) & Belly dance, Tanura and fire shows"
      },
      {
        time: "8:30 PM \u2013 9:30 PM",
        activity: "Free hotel drop-off in Dubai (7\u20138 hours total)"
      }
    ],
    importantInfo: [
      "Flat Vehicle Pricing: AED 1,480 per vehicle (original AED 3,000) covers up to 6 guests and is NEVER multiplied by the number of guests.",
      "Quad Bike Safety: Includes two self-drive quad bikes for 30 minutes each with helmets and a safety briefing prior to riding.",
      "Dune Bashing Flexibility: 30-minute dune bashing can be tailored to a gentler pace or skipped upon request. Not recommended for pregnant guests (especially first trimester) or guests with serious back or neck injuries.",
      "Pickup & Allergies: Free hotel pickup and drop-off in Dubai operate between 1:00 PM and 1:30 PM (timing varies slightly by district). Inform us in advance of any food allergies.",
      "Seasonal Clothing: Wear breathable daytime clothing and sandals or sneakers; bring a light jacket during cooler winter evenings (November\u2013March)."
    ],
    seoSections: [
      {
        heading: "All-Inclusive Private 4x4, Two Quad Bikes & Falcon Photography",
        body: "Built as a complete standalone VIP desert experience for up to 6 guests at AED 1,480 per vehicle (original AED 3,000). Alongside your Private Land Cruiser/Nissan Patrol with licensed driver, 30-minute dune bashing, sandboarding, camel ride, and 30-minute high-dune photo stop, your group receives two self-drive quad bikes (30 minutes each) and falcon photography."
      },
      {
        heading: "VIP Sofa Seating, Private Shisha, BBQ Buffet & Live Shows",
        body: "At the desert camp, enjoy reserved VIP sofa seating and private shisha, unlimited water, tea, soft drinks and evening refreshments, henna, Arabic dress photography, a vegetarian and non-vegetarian BBQ buffet, and live Belly dance, Tanura, and fire shows with free hotel pickup and drop-off in Dubai."
      }
    ],
    addOns: [SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: "Is AED 1,480 per person or per private vehicle for up to 6 guests?",
        answer: "AED 1,480 (reduced from AED 3,000 per vehicle, 51% off) is a flat price per private vehicle covering 1 to 6 guests. It is NOT per person and is never multiplied by guest count."
      },
      {
        question: "How do the two self-drive quad bikes work in this package?",
        answer: "This standalone package includes two self-drive quad bikes with 30 minutes of riding time on each quad bike, complete with protective helmets and pre-ride safety instructions."
      },
      {
        question: "What VIP camp amenities are included in Luxury Private, All Inclusive?",
        answer: "Your group receives reserved VIP sofa seating, private shisha, unlimited water, tea, soft drinks and evening refreshments, henna, Arabic dress photography, a vegetarian/non-vegetarian BBQ buffet, falcon photography, and Belly dance, Tanura and fire shows."
      },
      {
        question: "What time is pickup and how long is the tour?",
        answer: "Free hotel pickup in Dubai runs between 1:00 PM and 1:30 PM in your Private Land Cruiser/Nissan Patrol with a licensed driver, and the complete tour lasts 7\u20138 hours."
      }
    ],
    seoTitle: "Luxury Private, All Inclusive Desert Safari Dubai \u2013 AED 1,480 Per Vehicle",
    seoDescription: "Book Luxury Private, All Inclusive Desert Safari in Dubai at AED 1,480 per vehicle (was AED 3,000, up to 6 guests). Private 4x4, 2 quad bikes, falcon photo, VIP sofa, private shisha & BBQ."
  },
  {
    id: "pkg-premium-safari",
    slug: "premium-desert-safari",
    routePath: "/premium-safari",
    category: "safari",
    name: "Premium Desert Safari",
    eyebrow: "Curated Heritage Camp & Extended Dune Route",
    shortDescription: "An elevated heritage desert excursion with extended Lahbab dune crossing, falcon photo encounter, artisan lounge seating, and chef-led live grill dining.",
    fullDescription: "Built for discerning travelers who value refined camp architecture and unhurried desert scenery. Enjoy an extended 50-minute red dune crossing in late-model 4x4 SUVs, an evening falcon encounter, shaded majlis terraces, and curated multi-course Arabian barbecue crafted fresh over glowing charcoal.",
    coverImage: IMAGE_ASSETS.camelCaravan.src,
    coverAlt: IMAGE_ASSETS.camelCaravan.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.camelCaravan.src, alt: IMAGE_ASSETS.camelCaravan.alt },
      { src: IMAGE_ASSETS.overnightCamp.src, alt: IMAGE_ASSETS.overnightCamp.alt },
      { src: IMAGE_ASSETS.bbqFeast.src, alt: IMAGE_ASSETS.bbqFeast.alt }
    ],
    duration: "7 Hours (14:30 \u2013 21:30)",
    pickupTiming: "Pickup 14:15 \u2013 14:45",
    pickupDetails: "Late-model 4x4 pickup from Dubai hotels & residences",
    adultPrice: 490,
    childPrice: 245,
    privateVehiclePrice: 2100,
    discountPercentage: 10,
    availability: "Daily",
    featured: true,
    cardHighlights: [
      "50-Min Lahbab Dune Route",
      "Falcon Encounter & Camel Trek",
      "Chef-Led Live Grill Dining"
    ],
    includedActivities: [
      "Extended 50-minute Lahbab red dune expedition",
      "Guided sunset dune ridge walk & falcon encounter",
      "Artisan heritage camp with cushioned lounge seating",
      "Extended camel trek & sandboarding",
      "Live oud music, Tanoura & fire performance"
    ],
    excludedActivities: [
      "Quad biking & dune buggy rides (available as add-ons)",
      "Vintage convertible upgrade"
    ],
    foodAndRefreshments: [
      "Artisanal Arabic hospitality welcome with saffron Qahwa & dates",
      "Chef-led live grill dinner with lamb chops, grilled prawns, mezze & kunafa",
      "Unlimited non-alcoholic specialty mocktails, water & tea"
    ],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[1]],
    faqs: [
      {
        question: "What makes the Premium Desert Safari distinct?",
        answer: "You receive a longer Lahbab dune route, smaller camp guest capacity, falcon encounter, and an upgraded multi-course grilled menu."
      }
    ],
    seoTitle: "Premium Desert Safari Dubai \u2013 Heritage Camp & Extended Dune Route",
    seoDescription: "Indulge in a Premium Desert Safari in Dubai featuring extended Lahbab dune bashing, falcon photo encounter, artisan camp seating, and gourmet BBQ."
  },
  {
    id: "exp-quad-biking",
    slug: "quad-biking",
    routePath: "/quad-biking",
    category: "experience",
    name: "Quad Biking Dubai",
    eyebrow: "Self-Drive Open Desert Trails",
    shortDescription: "Ride powerful automatic 4x4 quad bikes across open red desert trails with safety briefing, helmet, goggles, and an experienced trail marshal.",
    fullDescription: "Take the handlebars across dedicated open-desert riding corridors surrounded by towering Lahbab dunes. Suitable for first-time riders and seasoned enthusiasts alike, every quad bike session starts with a clear orientation, protective helmet and goggles, and paced guidance from our desert trail marshals.",
    coverImage: IMAGE_ASSETS.quadBuggy.src,
    coverAlt: IMAGE_ASSETS.quadBuggy.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.quadBuggy.src, alt: IMAGE_ASSETS.quadBuggy.alt },
      { src: IMAGE_ASSETS.eveningSunset.src, alt: IMAGE_ASSETS.eveningSunset.alt }
    ],
    duration: "60 Minutes Riding (3 Hours With Optional Transfer)",
    pickupTiming: "Morning or Sunset Slots",
    pickupDetails: "Direct desert trailhead arrival or hotel pickup option",
    adultPrice: 260,
    childPrice: 130,
    discountPercentage: 10,
    availability: "Daily",
    featured: false,
    cardHighlights: [
      "60-Min Guided Open-Dune Quad",
      "Safety Helmet & Dust Goggles",
      "Trail Marshal & Recovery Support"
    ],
    includedActivities: [
      "60-minute guided open-desert quad bike ride (350cc\u2013450cc class)",
      "Safety briefing, helmet, and dust goggles",
      "Lead trail guide & support recovery vehicle",
      "Optional dune crest photo stop"
    ],
    excludedActivities: [
      "Evening camp BBQ dinner unless combined with Evening Safari",
      "Personal accident coverage beyond standard briefing compliance"
    ],
    foodAndRefreshments: ["Chilled bottled water at the riding lounge"],
    addOns: [SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: "Do I need a driver\u2019s license for quad biking?",
        answer: "No driving license is required for guided desert quad tracks. Minimum rider age for solo quads is 16 years."
      }
    ],
    seoTitle: "Quad Biking Dubai \u2013 Open Red Dune Trail Adventures",
    seoDescription: "Ride guided 350cc\u2013450cc quad bikes across Dubai\u2019s red sand dunes with safety gear, trail marshals, and flexible morning or afternoon slots."
  },
  {
    id: "exp-dune-buggy",
    slug: "dune-buggy",
    routePath: "/dune-buggy",
    category: "experience",
    subCategory: "Dune Buggy",
    name: "2-Seater Dune Buggy Dubai",
    eyebrow: "Dune Buggy \xB7 Roll Cage, Bucket Seats & Guide Vehicle Support (2 People)",
    shortDescription: "Self-drive a sporty 2-seater roll-caged off-road dune buggy across Dubai\u2019s red dunes (AED 630 per buggy for 2 people, not per person) with 4x4 Land Cruiser pickup, sandboarding, and high-dune photo stop.",
    fullDescription: "Take the wheel of a sporty, side-by-side 2-seater off-road dune buggy engineered with a full tubular steel roll cage, twin bolstered bucket seats, 4-point safety harnesses, and long-travel desert suspension. Priced at AED 630 per buggy for 2 people (original price AED 1,300\u2014never multiplied per person), this approximately 3-hour Morning or Afternoon adventure includes 4x4 Land Cruiser hotel pickup and drop-off in Dubai, a 30-minute self-drive buggy session led by a professional desert guide with guide vehicle support, safety helmet, goggles, safety briefing, sandboarding on the red dunes, a high-dune photography stop, and bottled water.",
    coverImage: "/src/assets/images/buggy_2seater_hero_1795162764234.jpg",
    coverAlt: "Sporty 2-seater roll-caged desert dune buggy with bucket seats carving crimson Lahbab sand dunes in Dubai",
    galleryImages: [
      {
        src: "/src/assets/images/buggy_2seater_hero_1795162764234.jpg",
        alt: "2-seater roll-caged off-road dune buggy throwing red sand across Lahbab dunes in Dubai"
      },
      {
        src: "/src/assets/images/buggy_2seater_cockpit_1795162764675.jpg",
        alt: "Tubular steel roll cage, twin racing bucket seats, 4-point harnesses, helmets, and goggles on a 2-seater dune buggy"
      },
      {
        src: "/src/assets/images/buggy_2seater_convoy_1795162765674.jpg",
        alt: "Guided 2-seater dune buggy crossing red sand ridges with 4x4 guide vehicle support"
      },
      {
        src: "/src/assets/images/buggy_2seater_sandboard_1795162765569.jpg",
        alt: "Sandboarding and high-dune photography stop beside a parked 2-seater desert dune buggy"
      }
    ],
    duration: "Approximately 3 hours",
    pickupTiming: "Morning or Afternoon",
    pickupDetails: "4x4 Land Cruiser hotel pickup and drop-off in Dubai (Morning or Afternoon)",
    tourType: "2-Seater Roll-Caged Dune Buggy + 4x4 Land Cruiser Transfer",
    location: "Dubai / Lahbab Red Dunes",
    includedPersons: 2,
    maxCapacity: 2,
    maxGuests: 12,
    unitDisplayLabel: "per buggy (2 people)",
    adultPrice: 1300,
    sellingPrice: 630,
    childPrice: 1300,
    childSellingPrice: 630,
    discountPercentage: Math.round((1300 - 630) / 1300 * 100),
    availability: "Daily",
    featured: false,
    cardHighlights: [
      "30-Min Self-Drive 2-Seater Off-Road Buggy (Roll Cage & Bucket Seats)",
      "4x4 Land Cruiser Pickup, Guide Vehicle Support & Safety Gear",
      "Sandboarding on Red Dunes, High-Dune Photo Stop & Bottled Water"
    ],
    includedActivities: [
      "4x4 Land Cruiser hotel pickup and drop-off in Dubai",
      "30-minute self-drive 2-seater off-road dune buggy experience",
      "Professional desert guide with guide vehicle support",
      "Safety helmet, goggles and safety briefing",
      "Sandboarding on the red dunes",
      "High-dune photography stop",
      "Bottled water"
    ],
    excludedActivities: [
      "Evening desert camp BBQ dinner and live camp shows",
      "Optional damage waiver upgrade at check-in",
      "Personal expenses and souvenir photography prints"
    ],
    foodAndRefreshments: ["Chilled bottled water throughout the desert session"],
    itinerary: [
      {
        time: "Morning or Afternoon",
        activity: "4x4 Land Cruiser hotel pickup in Dubai"
      },
      {
        time: "Desert Base Arrival",
        activity: "Safety briefing, helmet & goggles fitting, and 2-seater buggy cockpit orientation"
      },
      {
        time: "30-Min Self-Drive",
        activity: "Guided 2-seater off-road dune buggy drive with guide vehicle support"
      },
      {
        time: "Dune Crest Stop",
        activity: "Sandboarding on the red dunes, high-dune photography stop & bottled water"
      },
      {
        time: "Approx. 3 Hours Total",
        activity: "4x4 Land Cruiser drop-off back at your Dubai hotel"
      }
    ],
    importantInfo: [
      "Per-Buggy Pricing: AED 630 per buggy (original AED 1,300) covers 2 people (driver + passenger) \u2014 NOT per person.",
      "Buggy vs. Quad Bike: Unlike straddle-style open quad bikes, a 2-seater dune buggy features a full steel roll cage, side-by-side bucket seats, steering wheel, and 4-point harnesses.",
      "Driver & Passenger Age: Drivers must meet minimum age/safety requirements (16\u201318+ depending on briefing); passengers ride safely strapped into the adjacent bucket seat.",
      "Recommended Attire: Wear closed-toe shoes or sneakers, comfortable clothes, and sunglasses; bring a light jacket during winter mornings or late afternoons.",
      "Health Advisory: Not recommended for pregnant guests or individuals with serious back, neck, or heart conditions."
    ],
    seoSections: [
      {
        heading: "True 2-Seater Roll-Caged Dune Buggy \u2014 Not a Quad Bike",
        body: "Experience real off-road dune buggy engineering rather than a handlebar quad bike. Sit side-by-side inside a reinforced tubular steel roll cage with bolstered bucket seats, steering wheel control, 4-point harnesses, safety helmet, goggles, and dedicated guide vehicle support across Dubai\u2019s red dunes."
      },
      {
        heading: "Priced Per Buggy for 2 People with 4x4 Land Cruiser Transfers",
        body: "At AED 630 per buggy (reduced from AED 1,300, 52% off), two guests share one 2-seater dune buggy at no extra per-passenger charge. Your approximately 3-hour Morning or Afternoon tour includes 4x4 Land Cruiser Dubai hotel pickup and drop-off, sandboarding, high-dune photography, and bottled water."
      }
    ],
    addOns: [],
    faqs: [
      {
        question: "Is AED 630 per person or per 2-seater dune buggy?",
        answer: "AED 630 (originally AED 1,300, 52% off) is the total price PER BUGGY for 2 people (driver + passenger)\u2014never per person. One or two guests sharing the buggy pay the single AED 630 buggy rate."
      },
      {
        question: "How is a 2-seater dune buggy different from a quad bike?",
        answer: "A quad bike is ridden solo astride handlebars with no enclosure. Our 2-seater dune buggy is a side-by-side off-road vehicle with a full tubular roll cage, two bucket seats, a steering wheel, foot pedals, and 4-point safety harnesses\u2014plus a guide vehicle supporting your route."
      },
      {
        question: "What is included in the 3-hour Morning or Afternoon tour?",
        answer: "It includes 4x4 Land Cruiser hotel pickup and drop-off in Dubai, a 30-minute self-drive 2-seater off-road dune buggy experience, a professional desert guide with guide vehicle support, safety helmet, goggles and briefing, sandboarding on red dunes, a high-dune photography stop, and bottled water."
      },
      {
        question: "Can we choose between Morning and Afternoon departure times?",
        answer: "Yes. Departures operate daily in both Morning and Afternoon slots (approximately 3 hours total including round-trip 4x4 Land Cruiser hotel transfers in Dubai)."
      }
    ],
    seoTitle: "2-Seater Dune Buggy Dubai \u2013 AED 630 Per Buggy (2 People)",
    seoDescription: "Book 2-Seater Dune Buggy Dubai at AED 630 per buggy (was AED 1,300, 52% off) for 2 people. Includes 4x4 Land Cruiser pickup, roll-caged buggy drive, guide vehicle & sandboarding."
  },
  {
    id: "exp-camel-riding",
    slug: "camel-riding",
    routePath: "/camel-riding",
    category: "experience",
    name: "Camel Riding Trek",
    eyebrow: "Traditional Arabian Caravan Pace",
    shortDescription: "Guided 45-minute desert camel trek across tranquil golden dunes with Bedouin-style hospitality, Arabic coffee, and sunset photo opportunities.",
    fullDescription: "Step away from engine noise and experience the desert at its oldest, most unhurried rhythm. Led by experienced handlers, our morning and sunset camel treks follow quiet dune ridgelines where visitors can absorb sweeping horizons and pause for authentic Arabian hospitality.",
    coverImage: IMAGE_ASSETS.camelCaravan.src,
    coverAlt: IMAGE_ASSETS.camelCaravan.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.camelCaravan.src, alt: IMAGE_ASSETS.camelCaravan.alt },
      { src: IMAGE_ASSETS.overnightCamp.src, alt: IMAGE_ASSETS.overnightCamp.alt }
    ],
    duration: "3.5 Hours (45-Minute Camel Trek)",
    pickupTiming: "Morning or Sunset Pickup",
    pickupDetails: "4x4 pickup from Dubai hotels (morning or late afternoon)",
    adultPrice: 240,
    childPrice: 120,
    discountPercentage: 0,
    availability: "Daily",
    featured: false,
    cardHighlights: [
      "45-Min Guided Camel Caravan",
      "Round-Trip 4x4 Dubai Transfer",
      "Arabic Qahwa & Fresh Dates"
    ],
    includedActivities: [
      "45-minute guided desert camel caravan ride",
      "Round-trip 4x4 hotel transfer in Dubai",
      "Falcon viewing & ridge sunset stop (afternoon slot)",
      "Traditional Arabic headscarf photo opportunity"
    ],
    excludedActivities: ["Dune bashing (gentle desert track access)", "Evening BBQ dinner"],
    foodAndRefreshments: ["Fresh Arabic Qahwa, dates & chilled bottled water"],
    addOns: [SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: "Is camel riding suitable for children and older guests?",
        answer: "Yes, camels are calm, handler-led, and walk at a steady pace. Children under 12 may ride accompanied or on a handler-guided camel."
      }
    ],
    seoTitle: "Camel Riding Dubai \u2013 Guided Desert Camel Caravan Tours",
    seoDescription: "Enjoy a peaceful 45-minute guided camel ride across Dubai\u2019s golden sand dunes with hotel transfers, dates, and traditional Arabic coffee."
  },
  {
    id: "exp-sandboarding",
    slug: "sandboarding",
    routePath: "/sandboarding",
    category: "experience",
    name: "Desert Sandboarding",
    eyebrow: "Carve Smooth Red Dune Slopes",
    shortDescription: "Waxed wooden sandboards, slope selection for beginners to experienced riders, morning or sunset sessions, plus 4x4 dune access.",
    fullDescription: "Glide down tall, silky slipfaces in the heart of Dubai\u2019s red desert. Whether standing upright like snowboarding or seated for playful speed, our instructors select smooth dune faces suited to your comfort level and provide waxed boards and hydration.",
    coverImage: IMAGE_ASSETS.morningSandboard.src,
    coverAlt: IMAGE_ASSETS.morningSandboard.alt,
    galleryImages: [
      { src: IMAGE_ASSETS.morningSandboard.src, alt: IMAGE_ASSETS.morningSandboard.alt },
      { src: IMAGE_ASSETS.heroDunes.src, alt: IMAGE_ASSETS.heroDunes.alt }
    ],
    duration: "3.5 Hours",
    pickupTiming: "Morning or Sunset Pickup",
    pickupDetails: "4x4 hotel pickup in Dubai",
    adultPrice: 185,
    childPrice: 93,
    discountPercentage: 0,
    availability: "Daily",
    featured: false,
    cardHighlights: [
      "Waxed Sandboards & Bindings",
      "Lahbab High Dune 4x4 Access",
      "Slope Guidance & Camel Stop"
    ],
    includedActivities: [
      "Waxed sandboard equipment & bindings",
      "4x4 transfer into Lahbab high dune zone",
      "Beginner posture orientation & slope selection",
      "Short scenic camel encounter"
    ],
    excludedActivities: ["Quad bike rental", "Evening camp dinner"],
    foodAndRefreshments: ["Chilled bottled water & light refreshments"],
    addOns: [SHARED_ADD_ONS[0], SHARED_ADD_ONS[3]],
    faqs: [
      {
        question: "Do I need prior snowboarding experience for sandboarding?",
        answer: "Not at all. Soft sand cushions falls gently, and guests can ride standing up or seated down lower-angle slopes."
      }
    ],
    seoTitle: "Sandboarding Dubai \u2013 Red Dune Sandboarding & 4x4 Transfers",
    seoDescription: "Carve smooth red dunes in Dubai with waxed sandboards, 4x4 desert access, beginner coaching, and morning or sunset departure times."
  }
];
function applyBusinessPackagePricing(pkg) {
  const resolved = resolvePackagePriceConfig(pkg.id, {
    originalPriceAed: pkg.adultPrice,
    discountedPriceAed: pkg.sellingPrice,
    discountPercentage: pkg.discountPercentage,
    privateVehiclePrice: pkg.privateVehiclePrice
  });
  return {
    ...pkg,
    adultPrice: resolved.originalPriceAed,
    sellingPrice: resolved.discountedPriceAed,
    discountPercentage: resolved.discountPercentage,
    privateVehiclePrice: resolved.privateVehiclePrice,
    childPrice: resolved.originalPriceAed,
    childSellingPrice: resolved.discountedPriceAed
  };
}
var SAFARI_PACKAGES = RAW_SAFARI_PACKAGES.map(
  applyBusinessPackagePricing
);

// src/lib/site-url.ts
function normalizeOrigin(raw) {
  const trimmed = String(raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.origin;
  } catch {
    return "";
  }
}
function isValidRequestHost(host) {
  const trimmed = host.trim();
  if (!trimmed || trimmed.length > 255) return false;
  if (trimmed.includes("..") || trimmed.startsWith(".") || trimmed.startsWith("-")) return false;
  return /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)(?::\d{1,5})?$/.test(
    trimmed
  );
}
function getRuntimeSiteUrl(explicitUrl) {
  if (typeof window !== "undefined" && window.location?.origin) {
    return normalizeOrigin(window.location.origin);
  }
  const envViteSite = typeof import.meta !== "undefined" ? import.meta.env?.VITE_SITE_URL : void 0;
  const envNodeSite = typeof process !== "undefined" ? process.env?.SITE_URL || process.env?.VITE_SITE_URL : void 0;
  const vercelPreviewUrl = typeof process !== "undefined" && process.env?.VERCEL_URL ? `https://${process.env.VERCEL_URL.replace(/^https?:\/\//i, "")}` : void 0;
  const vercelProdUrl = typeof process !== "undefined" && process.env?.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//i, "")}` : void 0;
  return normalizeOrigin(explicitUrl) || normalizeOrigin(envViteSite) || normalizeOrigin(envNodeSite) || normalizeOrigin(vercelPreviewUrl) || normalizeOrigin(vercelProdUrl) || "";
}
function isSecureRequest(req) {
  const forwardedProto = req.headers?.["x-forwarded-proto"];
  const protoRaw = Array.isArray(forwardedProto) ? forwardedProto[0] : typeof forwardedProto === "string" ? forwardedProto.split(",")[0] : void 0;
  if (protoRaw) {
    return protoRaw.trim().toLowerCase() === "https";
  }
  if (typeof req.secure === "boolean") {
    return req.secure;
  }
  return String(req.protocol || "").toLowerCase() === "https";
}
function getRequestOrigin(req) {
  const configured = typeof process !== "undefined" ? normalizeOrigin(process.env.SITE_URL || process.env.VITE_SITE_URL) : "";
  if (configured) return configured;
  const proto = isSecureRequest(req) ? "https" : "http";
  const forwardedHost = req.headers?.["x-forwarded-host"];
  const hostRaw = Array.isArray(forwardedHost) ? forwardedHost[0] : typeof forwardedHost === "string" ? forwardedHost.split(",")[0] : req.get?.("host") || req.headers?.host;
  const host = (Array.isArray(hostRaw) ? hostRaw[0] : hostRaw || "").trim();
  if (isValidRequestHost(host)) {
    return `${proto}://${host}`;
  }
  return getRuntimeSiteUrl();
}

// src/seo/categories.seo.ts
var CATEGORIES_SEO_REGISTRY = [
  {
    categoryId: "cat-morning",
    filterParam: "morning",
    routePath: "/packages?category=morning",
    title: "Morning Desert Safari Dubai \u2013 Red Dunes & Quad Tours",
    description: "Compare Morning Desert Safari Dubai tours with Lahbab red dune bashing, sandboarding, camel trekking, or quad biking and early hotel pickup from 7:30 AM.",
    primaryKeyword: "Morning Desert Safari Dubai",
    secondaryKeywords: [
      "Red Dunes Safari Dubai",
      "Morning Dune Bashing Dubai",
      "Morning Quad Biking Dubai",
      "Camel Trekking Dubai"
    ],
    longTailKeywords: [
      "best morning desert safari Dubai with hotel pickup",
      "4 hour morning desert safari Lahbab red dunes",
      "morning desert safari with camel ride or quad bike"
    ],
    ogImage: IMAGE_ASSETS.morningSandboard.src,
    ogImageAlt: IMAGE_ASSETS.morningSandboard.alt,
    canonicalPath: "/packages?category=morning",
    robots: "index, follow",
    breadcrumbName: "Morning Safari",
    includeInSitemap: true,
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    categoryId: "cat-evening",
    filterParam: "evening",
    routePath: "/packages?category=evening",
    title: "Evening Desert Safari Dubai \u2013 BBQ Dinner & Live Shows",
    description: "Explore Evening Desert Safari Dubai packages featuring Lahbab sunset dune bashing, camel rides, BBQ buffet dinner, live shows, VIP seating, and quad upgrades.",
    primaryKeyword: "Evening Desert Safari Dubai",
    secondaryKeywords: [
      "Evening Desert Safari with BBQ Dinner",
      "VIP Desert Safari Dubai",
      "Red Dunes Safari Dubai",
      "Dubai Desert Safari Deals"
    ],
    longTailKeywords: [
      "evening desert safari Dubai with BBQ dinner and live shows",
      "sunset 4x4 dune bashing in Lahbab Dubai with pickup",
      "VIP evening desert safari Dubai sofa seating and drinks"
    ],
    ogImage: IMAGE_ASSETS.eveningSunset.src,
    ogImageAlt: IMAGE_ASSETS.eveningSunset.alt,
    canonicalPath: "/packages?category=evening",
    robots: "index, follow",
    breadcrumbName: "Evening Safari",
    includeInSitemap: true,
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    categoryId: "cat-private",
    filterParam: "private",
    routePath: "/packages?category=private",
    title: "Private Desert Safari Dubai \u2013 Exclusive 4x4 Tours",
    description: "Book a Private Desert Safari Dubai in a dedicated 4x4 SUV for up to 6 guests. Choose Private Dune Bashing, BBQ Dinner camp access, or all-inclusive luxury.",
    primaryKeyword: "Private Desert Safari Dubai",
    secondaryKeywords: [
      "Luxury Desert Safari Dubai",
      "Dubai Desert Safari for Couples",
      "Dubai Family Desert Safari",
      "Private 4x4 Dune Bashing"
    ],
    longTailKeywords: [
      "private 4x4 desert safari Dubai for families up to 6 guests",
      "private desert safari Dubai with BBQ dinner and hotel pickup",
      "all inclusive luxury private desert safari Dubai for couples"
    ],
    ogImage: IMAGE_ASSETS.heroDunes.src,
    ogImageAlt: IMAGE_ASSETS.heroDunes.alt,
    canonicalPath: "/packages?category=private",
    robots: "index, follow",
    breadcrumbName: "Private Safari",
    includeInSitemap: true,
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    categoryId: "cat-buggy",
    filterParam: "buggy",
    routePath: "/packages?category=buggy",
    title: "Dubai Dune Buggy Tours \u2013 2-Seater Self-Drive Rides",
    description: "Drive a roll-caged 2-seater dune buggy across Dubai\u2019s Lahbab red dunes with hotel transfers, sandboarding, guide support, and optional evening BBQ dinner.",
    primaryKeyword: "Dubai Dune Buggy Adventure",
    secondaryKeywords: [
      "2-Seater Dune Buggy Dubai",
      "Self-Drive Buggy Dubai",
      "Red Dunes Buggy Tour"
    ],
    longTailKeywords: [
      "2 seater dune buggy tour Lahbab red dunes Dubai",
      "evening desert safari with 2 seater dune buggy Dubai",
      "guided dune buggy ride Dubai with hotel pickup"
    ],
    ogImage: IMAGE_ASSETS.duneBuggyHero.src,
    ogImageAlt: IMAGE_ASSETS.duneBuggyHero.alt,
    canonicalPath: "/packages?category=buggy",
    robots: "index, follow",
    breadcrumbName: "Dune Buggy",
    includeInSitemap: true,
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    categoryId: "cat-experience",
    filterParam: "experience",
    routePath: "/packages?category=experience",
    title: "Dubai Desert Activities \u2013 Quad, Buggy, Camel & Sand",
    description: "Browse standalone desert adventures in Dubai: open-dune quad biking, 2-seater dune buggies, guided camel riding treks, and morning or sunset sandboarding.",
    primaryKeyword: "Desert Activities Dubai",
    secondaryKeywords: [
      "Quad Biking Dubai",
      "Dubai Dune Buggy Adventure",
      "Camel Riding Dubai",
      "Sandboarding Dubai"
    ],
    longTailKeywords: [
      "standalone desert activities in Dubai with hotel transfer",
      "quad biking and dune buggy rides Lahbab desert Dubai"
    ],
    ogImage: IMAGE_ASSETS.quadSolo.src,
    ogImageAlt: IMAGE_ASSETS.quadSolo.alt,
    canonicalPath: "/packages?category=experience",
    robots: "index, follow",
    breadcrumbName: "Desert Experiences",
    includeInSitemap: true,
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  }
];
var CATEGORIES_SEO_BY_PARAM = Object.fromEntries(CATEGORIES_SEO_REGISTRY.map((entry) => [entry.filterParam, entry]));

// src/seo/packages.seo.ts
var PACKAGES_SEO_REGISTRY = [
  {
    packageId: "pkg-evening-safari",
    slug: "evening-desert-safari",
    routePath: "/evening-safari",
    categoryId: "cat-evening",
    title: "Evening Desert Safari Dubai & BBQ Dinner \u2013 AED {price}",
    description: "Book Evening Desert Safari Dubai at AED {price}. Enjoy Lahbab red dune bashing, free hotel pickup, camel ride, sandboarding, BBQ buffet dinner & live shows.",
    primaryKeyword: "Evening Desert Safari with BBQ Dinner",
    secondaryKeywords: [
      "Evening Desert Safari Dubai",
      "Red Dunes Safari Dubai",
      "Dubai Desert Safari with Hotel Pickup",
      "Desert Safari Dubai"
    ],
    longTailKeywords: [
      "evening desert safari Dubai Lahbab red dunes BBQ buffet",
      "shared 4x4 evening desert safari with belly dance and fire show",
      "evening desert safari Dubai free hotel pickup and camel ride"
    ],
    ogImage: "/src/assets/images/evening-desert-safari-dubai-lahbab-red-dunes-bbq.jpg",
    ogImageAlt: "4x4 Land Cruiser dune bashing across Lahbab red dunes on an Evening Desert Safari Dubai with BBQ Dinner",
    canonicalPath: "/evening-safari",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-vip-safari",
    slug: "vip-evening-desert-safari",
    routePath: "/vip-safari",
    categoryId: "cat-evening",
    title: "VIP Evening Desert Safari Dubai \u2013 AED {price}",
    description: "Reserve VIP Evening Desert Safari Dubai at AED {price}. Includes VIP camp sofa seating, unlimited drinks, Lahbab dune bashing, camel ride & BBQ dinner shows.",
    primaryKeyword: "VIP Desert Safari Dubai",
    secondaryKeywords: [
      "Evening Desert Safari Dubai",
      "Evening Desert Safari with BBQ Dinner",
      "Luxury Desert Safari Dubai",
      "Dubai Desert Safari Booking"
    ],
    longTailKeywords: [
      "VIP evening desert safari Dubai sofa seating and BBQ buffet",
      "VIP desert safari Dubai unlimited drinks and live entertainment",
      "red dunes VIP desert safari Dubai with hotel pickup"
    ],
    ogImage: "/src/assets/images/vip-evening-desert-safari-dubai-camp-bbq-dinner.jpg",
    ogImageAlt: "VIP evening desert safari camp BBQ dinner and sofa seating in Dubai",
    canonicalPath: "/vip-safari",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-evening-quad-safari",
    slug: "evening-desert-safari-quad-bike",
    routePath: "/evening-safari-quad-bike",
    categoryId: "cat-evening",
    title: "Evening Desert Safari with Quad Bike \u2013 AED {price}",
    description: "Book Evening Desert Safari with Quad Bike Dubai at AED {price}. Includes 30-min self-drive ATV ride, Lahbab dune bashing, hotel pickup, camel ride & BBQ.",
    primaryKeyword: "Evening Desert Safari with Quad Bike Dubai",
    secondaryKeywords: [
      "Quad Biking Dubai",
      "Evening Desert Safari Dubai",
      "Red Dunes Safari Dubai",
      "Dubai Desert Safari Deals"
    ],
    longTailKeywords: [
      "evening desert safari Dubai with 30 minute quad bike ride",
      "Lahbab red dunes BBQ dinner and ATV quad bike tour Dubai",
      "Dubai desert safari quad bike combo with hotel pickup"
    ],
    ogImage: "/src/assets/images/evening-desert-safari-dubai-quad-bike-atv-dunes.jpg",
    ogImageAlt: "Self-drive quad bike ATV adventure on Dubai red dunes during evening desert safari",
    canonicalPath: "/evening-safari-quad-bike",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-vip-evening-quad-safari",
    slug: "vip-evening-desert-safari-quad-bike",
    routePath: "/vip-evening-safari-quad-bike",
    categoryId: "cat-evening",
    title: "VIP Evening Safari with Quad Bike Dubai \u2013 AED {price}",
    description: "Book VIP Evening Safari with Quad Bike Dubai at AED {price}. Combines VIP camp sofa seating, unlimited drinks, 30-min self-drive quad ride & BBQ dinner.",
    primaryKeyword: "VIP Desert Safari with Quad Bike Dubai",
    secondaryKeywords: [
      "VIP Desert Safari Dubai",
      "Quad Biking Dubai",
      "Evening Desert Safari with BBQ Dinner",
      "Luxury Desert Safari Dubai"
    ],
    longTailKeywords: [
      "VIP evening desert safari Dubai with 30 minute quad bike",
      "VIP desert camp sofa seating plus ATV quad ride Dubai",
      "Dubai evening quad bike VIP safari with BBQ and live shows"
    ],
    ogImage: "/src/assets/images/vip-evening-desert-safari-quad-bike-luxury-camp.jpg",
    ogImageAlt: "VIP evening desert safari camp in Dubai with quad bike adventure experience",
    canonicalPath: "/vip-evening-safari-quad-bike",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-evening-buggy-2seater",
    slug: "evening-desert-safari-dune-buggy",
    routePath: "/evening-safari-dune-buggy",
    categoryId: "cat-buggy",
    title: "Evening Safari & 2-Seater Dune Buggy \u2013 AED {price}",
    description: "Book Evening Safari with 2-Seater Dune Buggy Dubai at AED {price} for 2 guests. Includes self-drive buggy, 4x4 hotel pickup, camel ride & BBQ dinner.",
    primaryKeyword: "Evening Desert Safari with Dune Buggy Dubai",
    secondaryKeywords: [
      "Dubai Dune Buggy Adventure",
      "Dubai Desert Safari for Couples",
      "Evening Desert Safari Dubai",
      "Red Dunes Safari Dubai"
    ],
    longTailKeywords: [
      "2 seater dune buggy evening desert safari Dubai with BBQ",
      "couples dune buggy adventure Lahbab red dunes Dubai",
      "self drive dune buggy safari Dubai with hotel pickup"
    ],
    ogImage: "/src/assets/images/evening-desert-safari-2-seater-dune-buggy-dubai.jpg",
    ogImageAlt: "2-seater dune buggy adventure on an evening desert safari in Dubai with BBQ dinner",
    canonicalPath: "/evening-safari-dune-buggy",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-morning-safari",
    slug: "morning-desert-safari",
    routePath: "/morning-safari",
    categoryId: "cat-morning",
    title: "Morning Desert Safari Dubai \u2013 AED {price} | Red Dunes",
    description: "Book Morning Desert Safari Dubai at AED {price} (was {originalPrice}). Includes 30-min Lahbab dune bashing, sandboarding, high dune photos & 4x4 hotel pickup.",
    primaryKeyword: "Morning Desert Safari Dubai",
    secondaryKeywords: [
      "Red Dunes Safari Dubai",
      "Dubai Desert Safari with Hotel Pickup",
      "Dubai Family Desert Safari",
      "Desert Safari Dubai"
    ],
    longTailKeywords: [
      "morning desert safari Lahbab red dunes 4 hours Dubai",
      "morning 4x4 dune bashing and sandboarding Dubai pickup",
      "best morning desert safari Dubai for short stays"
    ],
    ogImage: "/src/assets/images/lahbab_morning_ridges_1795701634076.jpg",
    ogImageAlt: "Sweeping untouched Lahbab red sand dune ridges on a Morning Desert Safari in Dubai",
    canonicalPath: "/morning-safari",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-morning-camel-safari",
    slug: "morning-desert-safari-camel-trekking",
    routePath: "/morning-safari-camel-trekking",
    categoryId: "cat-morning",
    title: "Morning Safari & Camel Trekking Dubai \u2013 AED {price}",
    description: "Book Morning Desert Safari with Camel Trekking Dubai at AED {price}. Enjoy a guided camel trek, Lahbab 4x4 dune bashing, sandboarding & hotel pickup.",
    primaryKeyword: "Morning Desert Safari with Camel Trekking Dubai",
    secondaryKeywords: [
      "Morning Desert Safari Dubai",
      "Dubai Family Desert Safari",
      "Red Dunes Safari Dubai",
      "Camel Trekking Dubai"
    ],
    longTailKeywords: [
      "morning desert safari Dubai with extended camel trekking",
      "family morning camel ride and dune bashing Lahbab Dubai"
    ],
    ogImage: "/src/assets/images/morning_camel_trek_1795701728133.jpg",
    ogImageAlt: "Morning camel trekking caravan crossing sunlit Dubai desert dunes",
    canonicalPath: "/morning-safari-camel-trekking",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-morning-quad-safari",
    slug: "morning-desert-safari-quad-bike",
    routePath: "/morning-safari-quad-bike",
    categoryId: "cat-morning",
    title: "Morning Safari with Quad Bike Dubai \u2013 AED {price}",
    description: "Book Morning Desert Safari with Quad Bike Dubai at AED {price}. Includes 30-min self-drive ATV ride, safety helmet, 4x4 dune bashing, camel ride & pickup.",
    primaryKeyword: "Morning Desert Safari with Quad Bike Dubai",
    secondaryKeywords: [
      "Morning Desert Safari Dubai",
      "Quad Biking Dubai",
      "Red Dunes Safari Dubai",
      "Dubai Desert Safari Booking"
    ],
    longTailKeywords: [
      "morning desert safari Dubai with 30 minute quad bike ride",
      "self drive ATV quad biking morning Lahbab dunes Dubai"
    ],
    ogImage: "/src/assets/images/quad_bike_solo_1795701637891.jpg",
    ogImageAlt: "Rider on a self-drive quad bike across red desert dunes during morning safari in Dubai",
    canonicalPath: "/morning-safari-quad-bike",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-overnight-safari",
    slug: "overnight-desert-safari",
    routePath: "/overnight-safari",
    categoryId: "cat-evening",
    title: "Overnight Desert Safari Dubai & Camp \u2013 AED {price}",
    description: "Book an Overnight Desert Safari in Dubai from AED {price}. Includes dune bashing, BBQ dinner, campfire, tent stay under desert stars & sunrise breakfast.",
    primaryKeyword: "Overnight Desert Safari Dubai",
    secondaryKeywords: [
      "Dubai Desert Safari for Couples",
      "Evening Desert Safari with BBQ Dinner",
      "Desert Camping Dubai",
      "Dubai Desert Safari Tours"
    ],
    longTailKeywords: [
      "overnight desert safari Dubai tent camp and sunrise breakfast",
      "stargazing overnight desert camp with BBQ dinner Dubai"
    ],
    ogImage: "/src/assets/images/safari_overnight_camp_1795090757663.jpg",
    ogImageAlt: "Bedouin-inspired overnight desert camp in Dubai lit by lanterns under stars",
    canonicalPath: "/overnight-safari",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-private-dune-bashing",
    slug: "private-dune-bashing",
    routePath: "/private-dune-bashing",
    categoryId: "cat-private",
    title: "Private Dune Bashing Dubai \u2013 AED {price} (Up to 6)",
    description: "Book Private Dune Bashing Dubai at AED {price} per 4x4 vehicle (up to 6 guests). Includes Lahbab red dunes, sandboarding, camel ride & sunset photo stop.",
    primaryKeyword: "Private Dune Bashing Dubai",
    secondaryKeywords: [
      "Private Desert Safari Dubai",
      "Dubai Family Desert Safari",
      "Dubai Desert Safari for Couples",
      "Red Dunes Safari Dubai"
    ],
    longTailKeywords: [
      "private 4x4 dune bashing Dubai up to 6 guests per vehicle",
      "4 hour private Lahbab red dunes tour with hotel pickup"
    ],
    ogImage: "/src/assets/images/private_dune_bashing_1795159992174.jpg",
    ogImageAlt: "Private 4x4 SUV dune bashing across Lahbab red sand dunes in Dubai",
    canonicalPath: "/private-dune-bashing",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-private-bbq-safari",
    slug: "private-desert-safari-bbq-dinner",
    routePath: "/private-desert-safari-bbq-dinner",
    categoryId: "cat-private",
    title: "Private Desert Safari & BBQ Dinner \u2013 AED {price}",
    description: "Book Private Desert Safari with BBQ Dinner Dubai at AED {price} per vehicle (up to 6 guests). Private 4x4 pickup, Lahbab dune bashing, live BBQ & shows.",
    primaryKeyword: "Private Desert Safari with BBQ Dinner Dubai",
    secondaryKeywords: [
      "Private Desert Safari Dubai",
      "Evening Desert Safari with BBQ Dinner",
      "Dubai Family Desert Safari",
      "Dubai Desert Safari for Couples"
    ],
    longTailKeywords: [
      "private 4x4 evening desert safari Dubai with BBQ dinner",
      "private desert safari for families up to 6 guests Dubai"
    ],
    ogImage: "/src/assets/images/private_bbq_hero_1795161969241.jpg",
    ogImageAlt: "Private Nissan Patrol 4x4 at Lahbab red dunes overlooking a lantern-lit desert BBQ camp",
    canonicalPath: "/private-desert-safari-bbq-dinner",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-luxury-private-safari",
    slug: "luxury-private-desert-safari",
    routePath: "/luxury-private-desert-safari",
    categoryId: "cat-private",
    title: "Luxury Private Desert Safari Dubai \u2013 AED {price}",
    description: "Book Luxury Private All-Inclusive Desert Safari Dubai at AED {price} per vehicle (up to 6 guests): 2 quad bikes, falcon photo, VIP sofa, shisha & BBQ.",
    primaryKeyword: "Luxury Desert Safari Dubai",
    secondaryKeywords: [
      "Private Desert Safari Dubai",
      "VIP Desert Safari Dubai",
      "Dubai Desert Safari for Couples",
      "Dubai Desert Safari with Hotel Pickup"
    ],
    longTailKeywords: [
      "all inclusive luxury private desert safari Dubai up to 6 guests",
      "private luxury safari with 2 quad bikes falcon photo and VIP sofa"
    ],
    ogImage: "/src/assets/images/luxury_private_safari_1795159991912.jpg",
    ogImageAlt: "Luxury private all-inclusive desert safari VIP sofa seating and 4x4 SUV at twilight in Dubai",
    canonicalPath: "/luxury-private-desert-safari",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "pkg-premium-safari",
    slug: "premium-desert-safari",
    routePath: "/premium-safari",
    categoryId: "cat-evening",
    title: "Premium Desert Safari Dubai & Heritage Camp \u2013 AED {price}",
    description: "Reserve Premium Desert Safari Dubai at AED {price} with extended Lahbab dune bashing, falcon photo encounter, artisan camp seating & gourmet BBQ dinner.",
    primaryKeyword: "Premium Desert Safari Dubai",
    secondaryKeywords: [
      "Luxury Desert Safari Dubai",
      "Evening Desert Safari with BBQ Dinner",
      "Red Dunes Safari Dubai",
      "Dubai Desert Safari Tours"
    ],
    longTailKeywords: [
      "premium heritage camp desert safari Dubai with falcon encounter",
      "extended Lahbab red dune bashing and gourmet BBQ Dubai"
    ],
    ogImage: "/src/assets/images/falcon_sunset_perch_1795701788220.jpg",
    ogImageAlt: "Arabian falcon perched against golden sunset dunes during Premium Desert Safari Dubai",
    canonicalPath: "/premium-safari",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "exp-quad-biking",
    slug: "quad-biking",
    routePath: "/quad-biking",
    categoryId: "cat-experience",
    title: "Quad Biking Dubai \u2013 Red Dune Tours | AED {price}",
    description: "Ride guided 350cc\u2013450cc quad bikes across Dubai\u2019s red sand dunes from AED {price}. Includes safety gear, trail marshals & morning or afternoon slots.",
    primaryKeyword: "Quad Biking Dubai",
    secondaryKeywords: [
      "Red Dunes Quad Bike Dubai",
      "Desert ATV Tour Dubai",
      "Dubai Desert Safari Booking"
    ],
    longTailKeywords: [
      "60 minute guided quad biking across Lahbab red dunes Dubai",
      "350cc 450cc desert quad bike ride Dubai with safety gear"
    ],
    ogImage: "/src/assets/images/safari_quad_buggy_1795090718710.jpg",
    ogImageAlt: "Quad bike kicking up fine red desert sand in Dubai afternoon sun",
    canonicalPath: "/quad-biking",
    robots: "index, follow",
    schemaTypes: ["Service", "Product"],
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "exp-dune-buggy",
    slug: "dune-buggy",
    routePath: "/dune-buggy",
    categoryId: "cat-buggy",
    title: "2-Seater Dune Buggy Dubai \u2013 AED {price} (2 Guests)",
    description: "Book 2-Seater Dune Buggy Dubai at AED {price} per buggy (2 people). Includes 4x4 hotel pickup, roll-caged buggy drive, lead guide vehicle & sandboarding.",
    primaryKeyword: "Dubai Dune Buggy Adventure",
    secondaryKeywords: [
      "2-Seater Dune Buggy Dubai",
      "Red Dunes Safari Dubai",
      "Dubai Desert Safari for Couples"
    ],
    longTailKeywords: [
      "2 seater roll caged dune buggy ride Dubai for two people",
      "Lahbab red dunes dune buggy tour with 4x4 hotel pickup"
    ],
    ogImage: "/src/assets/images/buggy_2seater_hero_1795162764234.jpg",
    ogImageAlt: "Sporty 2-seater roll-caged desert dune buggy carving crimson Lahbab dunes in Dubai",
    canonicalPath: "/dune-buggy",
    robots: "index, follow",
    schemaTypes: ["Service", "TouristTrip", "Product"],
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "exp-camel-riding",
    slug: "camel-riding",
    routePath: "/camel-riding",
    categoryId: "cat-experience",
    title: "Camel Riding Dubai \u2013 45-Min Desert Trek | AED {price}",
    description: "Enjoy a peaceful 45-minute guided camel ride across Dubai\u2019s desert dunes at AED {price} with hotel transfers, dates & traditional Arabic coffee.",
    primaryKeyword: "Camel Riding Dubai",
    secondaryKeywords: [
      "Desert Camel Trek Dubai",
      "Dubai Family Desert Safari",
      "Dubai Desert Safari Tours"
    ],
    longTailKeywords: [
      "45 minute guided camel caravan trek Dubai with hotel pickup",
      "desert camel ride with Arabic coffee and dates Dubai"
    ],
    ogImage: "/src/assets/images/safari_camel_caravan_1795090718569.jpg",
    ogImageAlt: "Guided camel caravan trekking along a sunlit desert dune ridge in Dubai",
    canonicalPath: "/camel-riding",
    robots: "index, follow",
    schemaTypes: ["Service", "Product"],
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    packageId: "exp-sandboarding",
    slug: "sandboarding",
    routePath: "/sandboarding",
    categoryId: "cat-experience",
    title: "Sandboarding Dubai \u2013 Red Dune Session | AED {price}",
    description: "Carve smooth red dunes in Dubai from AED {price} with waxed sandboards, 4x4 desert access, beginner coaching & morning or sunset departure slots.",
    primaryKeyword: "Sandboarding Dubai",
    secondaryKeywords: [
      "Red Dunes Sandboarding Dubai",
      "Dubai Family Desert Safari",
      "Morning Desert Safari Dubai"
    ],
    longTailKeywords: [
      "red dune sandboarding Dubai with beginner coaching and transfer",
      "morning or sunset sandboarding experience in Dubai desert"
    ],
    ogImage: "/src/assets/images/safari_morning_sandboard_1795090753747.jpg",
    ogImageAlt: "Traveler sandboarding down untouched red morning desert dunes in Dubai",
    canonicalPath: "/sandboarding",
    robots: "index, follow",
    schemaTypes: ["Service", "Product"],
    sitemapPriority: "0.85",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  }
];
var PACKAGES_SEO_BY_ID = Object.fromEntries(
  PACKAGES_SEO_REGISTRY.map((entry) => [entry.packageId, entry])
);
var PACKAGES_SEO_BY_PATH = Object.fromEntries(
  PACKAGES_SEO_REGISTRY.map((entry) => [entry.routePath, entry])
);

// src/seo/pages.seo.ts
var PAGES_SEO_REGISTRY = [
  {
    pageId: "page-home",
    routePath: "/",
    title: "Dubai Desert Safari Tours \u2013 Red Dunes & BBQ Camp",
    description: "Book Lahbab red dune bashing, morning & evening desert safaris, quad bikes, dune buggies, and VIP BBQ camps in Dubai with free hotel pickup since 2017.",
    primaryKeyword: "Desert Safari Dubai",
    secondaryKeywords: [
      "Dubai Desert Safari Tours",
      "Red Dunes Safari Dubai",
      "Evening Desert Safari Dubai",
      "Dubai Desert Safari with Hotel Pickup"
    ],
    longTailKeywords: [
      "best Lahbab red dunes desert safari in Dubai",
      "Dubai desert safari tours with BBQ dinner and pickup",
      "family friendly desert safari Dubai booking online",
      "morning and evening desert safari packages Dubai"
    ],
    ogTitle: "Dubai Desert Safari Tours \u2013 Red Dunes & BBQ Camp",
    ogDescription: "Explore Lahbab red dunes, 4x4 dune bashing, camel trekking, sandboarding, quad biking, and lantern-lit desert BBQ camps in Dubai.",
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: "/",
    robots: "index, follow",
    schemaType: "WebPage",
    breadcrumbName: "Home",
    includeInSitemap: true,
    sitemapPriority: "1.0",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-packages",
    routePath: "/packages",
    title: "Dubai Desert Safari Packages \u2013 Morning, Evening & VIP",
    description: "Compare Dubai desert safari packages in AED: Evening BBQ from AED {eveningAed}, Morning Red Dunes from AED {morningAed}, Private 4x4 tours, and Dune Buggies.",
    primaryKeyword: "Dubai Desert Safari Packages",
    secondaryKeywords: [
      "Dubai Desert Safari Deals",
      "Evening Desert Safari Dubai",
      "Morning Desert Safari Dubai",
      "Private Desert Safari Dubai",
      "Luxury Desert Safari Dubai"
    ],
    longTailKeywords: [
      "compare Dubai desert safari prices in AED",
      "best Dubai desert safari packages for families and couples",
      "Dubai desert safari packages with quad bike and buggy"
    ],
    ogTitle: "Compare Dubai Desert Safari Packages & Prices in AED",
    ogDescription: "Browse Morning, Evening, VIP, Overnight, Private 4x4, Quad Bike, and 2-Seater Dune Buggy desert tours across Dubai\u2019s Lahbab red dunes.",
    ogImage: IMAGE_ASSETS.eveningSunset.src,
    ogImageAlt: IMAGE_ASSETS.eveningSunset.alt,
    canonicalPath: "/packages",
    robots: "index, follow",
    schemaType: "CollectionPage",
    breadcrumbName: "Safari Packages",
    includeInSitemap: true,
    sitemapPriority: "0.95",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-about",
    routePath: "/about",
    title: "About Us \u2013 Licensed Dubai Desert Safari Operators",
    description: "Operating in Dubai since 2017 with licensed 4x4 off-road drivers, roll-cage vehicle safety checks, reliable hotel pickups, and Arabian camp hospitality.",
    primaryKeyword: "Dubai Desert Safari Operators",
    secondaryKeywords: [
      "Dubai Desert Safari Tours",
      "Licensed 4x4 Safari Drivers Dubai",
      "Lahbab Desert Safety Standards"
    ],
    longTailKeywords: [
      "licensed desert safari tour operator in Dubai since 2017",
      "safe family friendly 4x4 desert safari fleet Dubai"
    ],
    ogImage: IMAGE_ASSETS.landCruiserConvoy?.src || "/src/assets/images/land_cruiser_convoy_1795701636277.jpg",
    ogImageAlt: "Convoy of white Toyota Land Cruiser 4x4 safari SUVs crossing golden Dubai desert dunes",
    canonicalPath: "/about",
    robots: "index, follow",
    schemaType: "AboutPage",
    breadcrumbName: "About Us",
    includeInSitemap: true,
    sitemapPriority: "0.8",
    changefreq: "monthly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-gallery",
    routePath: "/gallery",
    title: "Dubai Desert Safari Gallery \u2013 Dunes, 4x4s & Camps",
    description: "Browse photos of Lahbab red dunes, sunset 4x4 dune bashing, camel caravans, quad bike trails, sandboarding slopes, and lantern-lit Arabian desert camps.",
    primaryKeyword: "Dubai Desert Safari Photos",
    secondaryKeywords: [
      "Lahbab Red Dunes Gallery",
      "Dubai Desert Camp Photos",
      "Red Dunes Safari Dubai"
    ],
    longTailKeywords: [
      "real sunset photos of Dubai red dune desert safari",
      "Arabian desert camp BBQ and Tanura show photos Dubai"
    ],
    ogImage: IMAGE_ASSETS.camelSilhouette.src,
    ogImageAlt: IMAGE_ASSETS.camelSilhouette.alt,
    canonicalPath: "/gallery",
    robots: "index, follow",
    schemaType: "CollectionPage",
    breadcrumbName: "Gallery",
    includeInSitemap: true,
    sitemapPriority: "0.8",
    changefreq: "monthly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-reviews",
    routePath: "/reviews",
    title: "Guest Reviews \u2013 Dubai Desert Safari Tours",
    description: "Read guest reviews and trip feedback for our Morning, Evening, Private 4x4, Dune Buggy, and Overnight Dubai desert safari experiences, or share your own.",
    primaryKeyword: "Dubai Desert Safari Reviews",
    secondaryKeywords: [
      "Dubai Desert Safari Guest Feedback",
      "Evening Desert Safari Reviews Dubai",
      "Private Desert Safari Feedback"
    ],
    longTailKeywords: [
      "guest feedback for Lahbab red dunes desert safari Dubai",
      "real traveler stories Dubai desert safari BBQ camp"
    ],
    ogImage: IMAGE_ASSETS.bbqFeast.src,
    ogImageAlt: IMAGE_ASSETS.bbqFeast.alt,
    canonicalPath: "/reviews",
    robots: "index, follow",
    schemaType: "CollectionPage",
    breadcrumbName: "Reviews",
    includeInSitemap: true,
    sitemapPriority: "0.75",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-faq",
    routePath: "/faq",
    title: "Dubai Desert Safari FAQ \u2013 Pickup, Dress Code & Safety",
    description: "Find answers on Dubai hotel pickup windows, what to wear, vegetarian BBQ dinner options, quad bike age limits, health rules, and 24-hour free rescheduling.",
    primaryKeyword: "Dubai Desert Safari FAQ",
    secondaryKeywords: [
      "Desert Safari Dubai Pickup Time",
      "Desert Safari Dress Code Dubai",
      "Quad Bike Age Limit Dubai"
    ],
    longTailKeywords: [
      "what to wear for evening desert safari in Dubai",
      "does Dubai desert safari include vegetarian BBQ food",
      "can pregnant guests or infants join dune bashing Dubai"
    ],
    ogImage: IMAGE_ASSETS.heroDunes.src,
    ogImageAlt: IMAGE_ASSETS.heroDunes.alt,
    canonicalPath: "/faq",
    robots: "index, follow",
    schemaType: "FAQPage",
    breadcrumbName: "FAQ",
    includeInSitemap: true,
    sitemapPriority: "0.8",
    changefreq: "monthly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-contact",
    routePath: "/contact",
    title: "Contact Dubai Desert Safari Tours \u2013 WhatsApp & Email",
    description: "Reach our Dubai reservations team by WhatsApp, phone, or email for private 4x4 charters, group safari bookings, dietary requests, and hotel pickup timing.",
    primaryKeyword: "Contact Dubai Desert Safari",
    secondaryKeywords: [
      "Dubai Desert Safari WhatsApp Booking",
      "Dubai Safari Reservations Team",
      "Private 4x4 Charter Dubai"
    ],
    longTailKeywords: [
      "Dubai desert safari group booking contact WhatsApp",
      "ask about hotel pickup window for Dubai desert safari"
    ],
    ogImage: IMAGE_ASSETS.pradoHero.src,
    ogImageAlt: IMAGE_ASSETS.pradoHero.alt,
    canonicalPath: "/contact",
    robots: "index, follow",
    schemaType: "ContactPage",
    breadcrumbName: "Contact Us",
    includeInSitemap: true,
    sitemapPriority: "0.8",
    changefreq: "monthly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-support",
    routePath: "/support",
    title: "Live Support \u2013 Dubai Desert Safari Tours",
    description: "Chat with our Dubai desert safari support desk for help choosing a tour package, confirming hotel pickup locations, dietary notes, or booking questions.",
    primaryKeyword: "Dubai Desert Safari Support",
    secondaryKeywords: [
      "Dubai Safari Live Help",
      "Desert Safari Pickup Assistance"
    ],
    longTailKeywords: [
      "live chat help for Dubai desert safari reservation"
    ],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: "/support",
    robots: "index, follow",
    schemaType: "ContactPage",
    breadcrumbName: "Support",
    includeInSitemap: true,
    sitemapPriority: "0.7",
    changefreq: "monthly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-booking",
    routePath: "/booking",
    title: "Book Dubai Desert Safari Online \u2013 Instant AED Pricing",
    description: "Reserve your Dubai desert safari in simple guided steps: select your tour package, travel date, guest count, and pickup location with transparent AED pricing.",
    primaryKeyword: "Dubai Desert Safari Booking",
    secondaryKeywords: [
      "Book Desert Safari Dubai Online",
      "Dubai Desert Safari with Hotel Pickup",
      "Desert Safari AED Calculator"
    ],
    longTailKeywords: [
      "reserve Lahbab red dunes safari Dubai with WhatsApp confirmation",
      "instant AED price estimate for Dubai desert safari"
    ],
    ogImage: IMAGE_ASSETS.eveningSunset.src,
    ogImageAlt: IMAGE_ASSETS.eveningSunset.alt,
    canonicalPath: "/booking",
    robots: "index, follow",
    schemaType: "WebPage",
    breadcrumbName: "Booking",
    includeInSitemap: true,
    sitemapPriority: "0.9",
    changefreq: "weekly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-privacy",
    routePath: "/privacy-policy",
    title: "Privacy Policy \u2013 Dubai Desert Safari Tours",
    description: "Learn how {brand} collects, secures, and uses guest contact and pickup details strictly for desert safari bookings and support.",
    primaryKeyword: "Dubai Desert Safari Privacy Policy",
    secondaryKeywords: ["Guest Data Privacy", "Safari Booking Privacy"],
    longTailKeywords: ["how Dubai Desert Safari Tours protects booking data"],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: "/privacy-policy",
    robots: "index, follow",
    schemaType: "WebPage",
    breadcrumbName: "Privacy Policy",
    includeInSitemap: true,
    sitemapPriority: "0.4",
    changefreq: "yearly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-terms",
    routePath: "/terms",
    title: "Terms & Conditions \u2013 Dubai Desert Safari Tours",
    description: "Review booking terms, health and safety guidelines, shared 4x4 pickup windows, and age rules for quad bikes and dune buggies on our Dubai desert safaris.",
    primaryKeyword: "Dubai Desert Safari Terms",
    secondaryKeywords: ["Safari Safety Rules Dubai", "Quad Bike Rules Dubai"],
    longTailKeywords: ["Dubai desert safari terms and health advisories"],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: "/terms",
    robots: "index, follow",
    schemaType: "WebPage",
    breadcrumbName: "Terms & Conditions",
    includeInSitemap: true,
    sitemapPriority: "0.4",
    changefreq: "yearly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-cancellation",
    routePath: "/cancellation-policy",
    title: "Cancellation Policy \u2013 Dubai Desert Safari Tours",
    description: "Understand our 24-hour free cancellation and rescheduling policy, weather safety adjustments, and departure rules for all Dubai desert safari bookings.",
    primaryKeyword: "Dubai Desert Safari Cancellation Policy",
    secondaryKeywords: ["Free Rescheduling Dubai Safari", "Safari Refund Guidelines"],
    longTailKeywords: ["24 hour cancellation and rescheduling for Dubai desert safari"],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: "/cancellation-policy",
    robots: "index, follow",
    schemaType: "WebPage",
    breadcrumbName: "Cancellation Policy",
    includeInSitemap: true,
    sitemapPriority: "0.4",
    changefreq: "yearly",
    lastModified: "2026-12-24"
  },
  {
    pageId: "page-admin",
    routePath: "/admin",
    title: "Admin Portal \u2013 Dubai Desert Safari Tours",
    description: "Restricted administration portal.",
    primaryKeyword: "admin",
    secondaryKeywords: [],
    longTailKeywords: [],
    ogImage: HERO_MEDIA.poster,
    ogImageAlt: HERO_MEDIA.alt,
    canonicalPath: "/admin",
    robots: "noindex, nofollow",
    schemaType: "WebPage",
    breadcrumbName: "Admin",
    includeInSitemap: false,
    sitemapPriority: "0.0",
    changefreq: "never",
    lastModified: "2026-12-24"
  }
];
var PAGES_SEO_BY_PATH = Object.fromEntries(
  PAGES_SEO_REGISTRY.map((entry) => [entry.routePath, entry])
);

// src/config/contact-config.ts
var envGoogleVerification = typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_SITE_VERIFICATION || "";
var CONTACT_CONFIG = {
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
  googleSiteVerification: envGoogleVerification || BUSINESS_CONFIG.googleSiteVerification || "",
  googleReviewUrl: BUSINESS_CONFIG.googleReviewUrl || "",
  socialLinks: {
    ...BUSINESS_CONFIG.socialLinks
  }
};

// src/seo/seo.config.ts
var SEO_CONFIG = {
  officialDomain: "https://www.red-desertsarai.com",
  siteName: CONTACT_CONFIG.brandName,
  ogLocale: "en_AE",
  language: "en",
  defaultOgImage: HERO_MEDIA.poster,
  defaultOgImageAlt: HERO_MEDIA.alt,
  targetMarkets: [
    "Dubai, UAE",
    "United Arab Emirates",
    "United Kingdom",
    "United States",
    "Europe",
    "GCC Countries"
  ],
  excludedRoutePrefixes: ["/admin", "/api"],
  sensitiveQueryParams: [
    "ref",
    "booking",
    "bookingref",
    "booking_ref",
    "confirmation",
    "receipt",
    "order",
    "token",
    "session"
  ],
  trackingQueryParams: [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "utm_id",
    "fbclid",
    "gclid",
    "gbraid",
    "wbraid",
    "msclkid",
    "ttclid",
    "ref_src"
  ],
  indexablePackageCategoryParams: ["morning", "evening", "private", "buggy", "experience"],
  titleMaxLength: 60,
  descriptionMinLength: 120,
  descriptionMaxLength: 160,
  defaultLastModified: "2026-12-24",
  robotsDisallowPaths: ["/admin", "/admin/", "/api/admin/", "/api/"]
};
function resolveCanonicalOrigin(explicitOrigin) {
  const candidate = normalizeOrigin(explicitOrigin);
  if (candidate && candidate.startsWith("https://")) {
    try {
      const host = new URL(candidate).hostname.toLowerCase();
      const isLocalOrPreview = host === "localhost" || host === "127.0.0.1" || host.endsWith(".vercel.app") || host.endsWith(".local");
      if (!isLocalOrPreview) {
        return candidate;
      }
    } catch {
    }
  }
  return SEO_CONFIG.officialDomain;
}

// src/seo/seo.utils.ts
function escapeXml(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&apos;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function parseRouteAndSearch(rawPathname, rawSearch) {
  const [pathPart, inlineQuery] = String(rawPathname || "/").split("?");
  const combinedQuery = rawSearch ? rawSearch.replace(/^\?/, "") : inlineQuery || "";
  const searchParams = new URLSearchParams(combinedQuery);
  let normalized = (pathPart || "/").trim().toLowerCase();
  if (!normalized.startsWith("/")) normalized = `/${normalized}`;
  if (normalized === "/" || normalized === "/index.html") {
    return { cleanPath: "/", searchParams, categoryParam: null };
  }
  normalized = normalized.replace(/\/+$/, "").replace(/\.html$/, "").replace(/^\/pages(?=\/|$)/, "");
  if (!normalized) normalized = "/";
  if (normalized === "/2-seater-dune-buggy") {
    normalized = "/dune-buggy";
  } else if (normalized === "/private-safari") {
    normalized = "/packages";
    if (!searchParams.get("category")) {
      searchParams.set("category", "private");
    }
  }
  const rawCategory = (searchParams.get("category") || "").trim().toLowerCase();
  const categoryParam = normalized === "/packages" && SEO_CONFIG.indexablePackageCategoryParams.includes(rawCategory) ? rawCategory : null;
  return { cleanPath: normalized, searchParams, categoryParam };
}
function isSensitiveRouteOrQuery(cleanPath, searchParams) {
  if (SEO_CONFIG.excludedRoutePrefixes.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
  )) {
    return true;
  }
  if (!searchParams) return false;
  for (const key of searchParams.keys()) {
    const normalizedKey = key.toLowerCase();
    if (SEO_CONFIG.sensitiveQueryParams.includes(normalizedKey)) {
      return true;
    }
  }
  return false;
}
function normalizeCanonicalUrl(routePath, origin, categoryParam) {
  const safeOrigin = resolveCanonicalOrigin(origin);
  const { cleanPath } = parseRouteAndSearch(routePath);
  if (cleanPath === "/packages" && categoryParam && CATEGORIES_SEO_BY_PARAM[categoryParam]) {
    return `${safeOrigin}/packages?category=${encodeURIComponent(categoryParam)}`;
  }
  return `${safeOrigin}${cleanPath === "/" ? "/" : cleanPath}`;
}
function isPackageIndexable(pkg) {
  if (!pkg) return false;
  if (pkg.isPublished === false) return false;
  if (!pkg.routePath && !pkg.slug) return false;
  const { cleanPath } = parseRouteAndSearch(pkg.routePath || `/${pkg.slug}`);
  if (isSensitiveRouteOrQuery(cleanPath)) return false;
  return cleanPath !== "/";
}
function buildSitemapEntries(origin, packages = SAFARI_PACKAGES) {
  const safeOrigin = resolveCanonicalOrigin(origin);
  const seenLocs = /* @__PURE__ */ new Set();
  const entries = [];
  const pushEntry = (path2, priority, changefreq, lastmod) => {
    const loc = path2.includes("?category=") ? `${safeOrigin}${path2}` : normalizeCanonicalUrl(path2, safeOrigin);
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    entries.push({ loc, path: path2, lastmod, changefreq, priority });
  };
  for (const page of PAGES_SEO_REGISTRY) {
    if (!page.includeInSitemap || page.robots !== "index, follow") continue;
    pushEntry(page.canonicalPath, page.sitemapPriority, page.changefreq, page.lastModified);
  }
  for (const category of CATEGORIES_SEO_REGISTRY) {
    if (!category.includeInSitemap || category.robots !== "index, follow") continue;
    pushEntry(
      category.canonicalPath,
      category.sitemapPriority,
      category.changefreq,
      category.lastModified
    );
  }
  for (const pkg of packages) {
    if (!isPackageIndexable(pkg)) continue;
    const manual = PACKAGES_SEO_BY_ID[pkg.id] || PACKAGES_SEO_BY_PATH[pkg.routePath];
    const path2 = manual?.canonicalPath || parseRouteAndSearch(pkg.routePath || `/${pkg.slug}`).cleanPath;
    const priority = manual?.sitemapPriority || (pkg.category === "safari" ? "0.9" : "0.85");
    const changefreq = manual?.changefreq || "weekly";
    const lastmod = manual?.lastModified || (pkg.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(pkg.updatedAt) ? pkg.updatedAt.slice(0, 10) : SEO_CONFIG.defaultLastModified);
    pushEntry(path2, priority, changefreq, lastmod);
  }
  return entries;
}
function buildSitemapXml(origin, packages = SAFARI_PACKAGES) {
  const entries = buildSitemapEntries(origin, packages);
  const urlNodes = entries.map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${escapeXml(entry.changefreq)}</changefreq>
    <priority>${escapeXml(entry.priority)}</priority>
  </url>`
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;
}
function buildRobotsTxt(origin) {
  const safeOrigin = resolveCanonicalOrigin(origin);
  const disallowLines = SEO_CONFIG.robotsDisallowPaths.map((path2) => `Disallow: ${path2}`).join("\n");
  return `User-agent: *
Allow: /
${disallowLines}

Sitemap: ${safeOrigin}/sitemap.xml
`;
}

// src/server/firebase-admin.ts
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
var AUTH_APP_NAME = "ddst-auth-verify";
var FIRESTORE_APP_NAME = "ddst-firestore-admin";
var diagnostics = {
  projectIdConfigured: false,
  databaseId: "(default)",
  credentialSource: "none",
  credentialsPresent: false,
  firestoreReady: false,
  authReady: false,
  lastErrorCode: null,
  lastErrorMessage: null
};
function recordAdminError(code, message) {
  diagnostics.lastErrorCode = code;
  diagnostics.lastErrorMessage = message;
  console.error(
    `[FirebaseAdmin] errorCode=${code} message=${message} source=${diagnostics.credentialSource} db=${diagnostics.databaseId}`
  );
}
function getFirebaseProjectId() {
  return (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || "").trim();
}
function getFirebaseDatabaseId() {
  const raw = (process.env.FIREBASE_DATABASE_ID || process.env.VITE_FIREBASE_DATABASE_ID || "").trim();
  if (!raw || raw === "(default)") return void 0;
  return raw;
}
function getConfiguredAdminEmail() {
  return (process.env.FIREBASE_ADMIN_EMAIL || "").trim().toLowerCase();
}
function stripSurroundingQuotes(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"') || trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}
function normalizePrivateKey(raw) {
  let key = stripSurroundingQuotes(raw);
  key = key.replace(/\\\\r\\\\n/g, "\n").replace(/\\\\n/g, "\n");
  key = key.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
  key = key.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return key.trim();
}
function isValidPemPrivateKey(key) {
  return key.includes("-----BEGIN") && key.includes("PRIVATE KEY-----") && key.includes("-----END");
}
function tryParseJsonServiceAccount(rawJson) {
  const candidates = [];
  const trimmed = stripSurroundingQuotes(rawJson);
  candidates.push(trimmed);
  if (!trimmed.startsWith("{") && /^[A-Za-z0-9+/=_\-\s]+$/.test(trimmed) && trimmed.length > 64) {
    try {
      const decoded = Buffer.from(trimmed.replace(/\s+/g, ""), "base64").toString("utf8").trim();
      if (decoded.startsWith("{")) {
        candidates.push(decoded);
      }
    } catch {
    }
  }
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      try {
        const fixed = candidate.replace(/\r?\n/g, "\\n");
        return JSON.parse(fixed);
      } catch {
      }
    }
  }
  return null;
}
function parseServiceAccountFromEnv() {
  diagnostics.projectIdConfigured = Boolean(getFirebaseProjectId());
  diagnostics.databaseId = getFirebaseDatabaseId() || "(default)";
  const clientProject = (process.env.VITE_FIREBASE_PROJECT_ID || "").trim();
  const serverProject = (process.env.FIREBASE_PROJECT_ID || "").trim();
  const clientDb = (process.env.VITE_FIREBASE_DATABASE_ID || "").trim() || "(default)";
  const serverDb = (process.env.FIREBASE_DATABASE_ID || "").trim() || clientDb;
  if (clientProject && serverProject && clientProject !== serverProject || process.env.VITE_FIREBASE_DATABASE_ID && clientDb !== serverDb) {
    recordAdminError("firebase_config_mismatch", "Firebase client and server must use the same project and database.");
    return null;
  }
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (rawJson) {
    diagnostics.credentialSource = "service_account_json";
    const parsed = tryParseJsonServiceAccount(rawJson);
    if (!parsed) {
      diagnostics.credentialsPresent = true;
      recordAdminError(
        "invalid_service_account_json",
        "FIREBASE_SERVICE_ACCOUNT_JSON could not be parsed as valid JSON (or base64 JSON)."
      );
      return null;
    }
    const projectId2 = String(parsed.project_id || parsed.projectId || getFirebaseProjectId() || "").trim();
    const clientEmail2 = String(parsed.client_email || parsed.clientEmail || "").trim();
    const privateKeyRaw2 = String(parsed.private_key || parsed.privateKey || "").trim();
    const privateKey = normalizePrivateKey(privateKeyRaw2);
    if (!projectId2 || !clientEmail2 || !privateKey) {
      diagnostics.credentialsPresent = true;
      recordAdminError(
        "incomplete_service_account_json",
        "FIREBASE_SERVICE_ACCOUNT_JSON is missing project_id, client_email, or private_key."
      );
      return null;
    }
    if (!isValidPemPrivateKey(privateKey)) {
      diagnostics.credentialsPresent = true;
      recordAdminError(
        "invalid_private_key_pem",
        "FIREBASE_SERVICE_ACCOUNT_JSON private_key is not a valid PEM private key."
      );
      return null;
    }
    diagnostics.projectIdConfigured = true;
    diagnostics.credentialsPresent = true;
    const configuredProject = getFirebaseProjectId();
    if (configuredProject && configuredProject !== projectId2) {
      recordAdminError("project_id_mismatch", "Firebase service account and configured project IDs must match.");
      return null;
    }
    return { projectId: projectId2, clientEmail: clientEmail2, privateKey };
  }
  const projectId = getFirebaseProjectId();
  const clientEmail = stripSurroundingQuotes(process.env.FIREBASE_CLIENT_EMAIL || "");
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY || "";
  if (clientEmail || privateKeyRaw.trim()) {
    diagnostics.credentialSource = "separate_env_vars";
    diagnostics.credentialsPresent = true;
    if (!projectId || !clientEmail || !privateKeyRaw.trim()) {
      recordAdminError(
        "incomplete_separate_env_vars",
        "FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY must all be set together."
      );
      return null;
    }
    const privateKey = normalizePrivateKey(privateKeyRaw);
    if (!isValidPemPrivateKey(privateKey)) {
      recordAdminError(
        "invalid_private_key_pem",
        "FIREBASE_PRIVATE_KEY is not a valid PEM private key (check \\n escapes and full BEGIN/END lines)."
      );
      return null;
    }
    return { projectId, clientEmail, privateKey };
  }
  diagnostics.credentialSource = "none";
  diagnostics.credentialsPresent = false;
  diagnostics.lastErrorCode = "missing_credentials";
  diagnostics.lastErrorMessage = "Set FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY).";
  return null;
}
function getFirebaseAdminDiagnostics() {
  const sa = parseServiceAccountFromEnv();
  return {
    ...diagnostics,
    projectIdConfigured: Boolean(getFirebaseProjectId() || sa?.projectId),
    databaseId: getFirebaseDatabaseId() || "(default)"
  };
}
function hasFirebaseServerCredentials() {
  return Boolean(parseServiceAccountFromEnv());
}
function isFirebaseTokenVerificationConfigured() {
  return Boolean(getFirebaseProjectId() || parseServiceAccountFromEnv());
}
var cachedAuthApp = null;
var cachedAuthClient = null;
function getVerificationAuth() {
  const serviceAccount = parseServiceAccountFromEnv();
  const projectId = serviceAccount?.projectId || "";
  if (!projectId || !serviceAccount) return null;
  if (cachedAuthClient) return cachedAuthClient;
  try {
    const existing = getApps().find((a) => a.name === AUTH_APP_NAME);
    if (existing) {
      cachedAuthApp = existing;
    } else {
      cachedAuthApp = initializeApp({ projectId, credential: cert(serviceAccount) }, AUTH_APP_NAME);
    }
    cachedAuthClient = getAuth(cachedAuthApp);
    diagnostics.authReady = true;
    return cachedAuthClient;
  } catch (err) {
    diagnostics.authReady = false;
    recordAdminError(
      "auth_init_failed",
      err instanceof Error ? err.message : "Unable to initialize Firebase Auth verifier."
    );
    return null;
  }
}
var cachedFirestoreApp = null;
var cachedFirestoreClient = null;
var cachedFirestoreKey = "";
function getFirebaseAdminFirestore() {
  const sa = parseServiceAccountFromEnv();
  if (!sa) {
    diagnostics.firestoreReady = false;
    return null;
  }
  const dbId = getFirebaseDatabaseId();
  const key = `${sa.projectId}::${sa.clientEmail}::${dbId || "(default)"}`;
  if (cachedFirestoreClient && cachedFirestoreKey === key) {
    return cachedFirestoreClient;
  }
  try {
    const existing = getApps().find((a) => a.name === FIRESTORE_APP_NAME);
    if (existing) {
      cachedFirestoreApp = existing;
    } else {
      cachedFirestoreApp = initializeApp(
        {
          credential: cert(sa),
          projectId: sa.projectId
        },
        FIRESTORE_APP_NAME
      );
    }
    cachedFirestoreClient = dbId ? getFirestore(cachedFirestoreApp, dbId) : getFirestore(cachedFirestoreApp);
    cachedFirestoreKey = key;
    diagnostics.firestoreReady = false;
    diagnostics.lastErrorCode = null;
    diagnostics.lastErrorMessage = null;
    return cachedFirestoreClient;
  } catch (err) {
    cachedFirestoreClient = null;
    cachedFirestoreKey = "";
    diagnostics.firestoreReady = false;
    recordAdminError(
      "firestore_init_failed",
      err instanceof Error ? err.message : "Failed to initialize Firebase Admin Firestore."
    );
    return null;
  }
}
async function probeFirebaseFirestore() {
  const db = getFirebaseAdminFirestore();
  if (!db) {
    diagnostics.firestoreReady = false;
    return getFirebaseAdminDiagnostics();
  }
  try {
    await db.collection("test").doc("connection").get();
    diagnostics.firestoreReady = true;
    diagnostics.lastErrorCode = null;
    diagnostics.lastErrorMessage = null;
  } catch (err) {
    diagnostics.firestoreReady = false;
    const code = err?.code;
    recordAdminError(String(code || "firestore_probe_failed"), "Cloud Firestore probe failed.");
  }
  return getFirebaseAdminDiagnostics();
}
var VALID_ROLES = /* @__PURE__ */ new Set([
  "super_admin",
  "offer_admin",
  "analyst"
]);
async function verifyFirebaseAdminToken(idToken, onUnavailable) {
  if (!idToken || idToken.split(".").length !== 3) {
    return null;
  }
  const auth = getVerificationAuth();
  if (!auth) return null;
  try {
    const decoded = await auth.verifyIdToken(idToken, true);
    const email = String(decoded.email || "").trim().toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    if (!email || !emailVerified) {
      return null;
    }
    const db = getFirebaseAdminFirestore();
    const configuredAdminEmail = getConfiguredAdminEmail();
    if (!db) return null;
    const adminRef = db.collection("admins").doc(decoded.uid);
    let snap = await adminRef.get();
    if (!snap.exists && configuredAdminEmail && email === configuredAdminEmail) {
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      try {
        await adminRef.create({ email, role: "super_admin", isActive: true, createdAt: nowIso, updatedAt: nowIso });
      } catch {
      }
      snap = await adminRef.get();
    }
    if (!snap.exists) return null;
    const data = snap.data();
    if (!data || data.isActive !== true || data.email && data.email.trim().toLowerCase() !== email) return null;
    const role = String(data.role || "").trim();
    if (!VALID_ROLES.has(role)) return null;
    return { uid: decoded.uid, email, role, emailVerified: true };
  } catch (err) {
    const code = String(err?.code ?? "");
    if (["8", "14", "4", "RESOURCE_EXHAUSTED", "UNAVAILABLE"].includes(code)) onUnavailable?.();
    console.warn(
      "[FirebaseAdmin] verifyIdToken failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return null;
  }
}
function getMediaApp() {
  return getFirebaseAdminFirestore() ? cachedFirestoreApp : null;
}

// src/server/offers-service.ts
import crypto2 from "crypto";

// src/server/admin-media.ts
import { randomUUID } from "node:crypto";
import { getStorage } from "firebase-admin/storage";
function configuredBucket() {
  const project = process.env.FIREBASE_PROJECT_ID?.trim();
  const bucket = process.env.FIREBASE_STORAGE_BUCKET?.trim();
  if (process.env.MEDIA_UPLOADS_ENABLED !== "true" || !project || !bucket) return null;
  return [project + ".firebasestorage.app", project + ".appspot.com"].includes(bucket) ? bucket : null;
}
function uploadsConfigured() {
  return Boolean(configuredBucket());
}
async function uploadAdminImage(req, res) {
  const name = configuredBucket();
  if (!name) return res.status(503).json({ error: "Storage is not enabled. Use a hosted image URL." });
  const { folder, image } = req.body ?? {};
  if (!["gallery", "offers", "banners"].includes(folder) || typeof image !== "string" || !/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return res.status(400).json({ error: "Expected an optimized WebP image." });
  }
  const bytes = Buffer.from(image.split(",")[1], "base64");
  if (bytes.length < 30 || bytes.length > 7e5 || bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.readUInt32LE(4) !== bytes.length - 8 || bytes.toString("ascii", 8, 12) !== "WEBP" || !["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii", 12, 16))) {
    return res.status(400).json({ error: "Invalid WebP or image larger than 700 KB." });
  }
  try {
    const app = getMediaApp();
    if (!app) throw new Error("Storage configuration missing");
    const file = getStorage(app).bucket(name).file(folder + "/" + randomUUID() + ".webp");
    const token = randomUUID();
    await file.save(bytes, {
      resumable: false,
      preconditionOpts: { ifGenerationMatch: 0 },
      metadata: {
        contentType: "image/webp",
        cacheControl: "public,max-age=31536000,immutable",
        metadata: { firebaseStorageDownloadTokens: token }
      }
    });
    const url = "https://firebasestorage.googleapis.com/v0/b/" + name + "/o/" + encodeURIComponent(file.name) + "?alt=media&token=" + token;
    return res.status(201).json({ url });
  } catch {
    return res.status(503).json({ error: "Upload failed. Check bucket access or use a hosted image URL." });
  }
}

// src/server/offers-service.ts
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "fs";
import path from "path";

// src/config/website-config.ts
var morningRate = resolvePackagePriceConfig("pkg-morning-safari", {
  originalPriceAed: 300,
  discountedPriceAed: 140,
  discountPercentage: 53
});
var eveningRate = resolvePackagePriceConfig("pkg-evening-safari", {
  originalPriceAed: 250,
  discountedPriceAed: 115,
  discountPercentage: 54
});
var vipRate = resolvePackagePriceConfig("pkg-vip-safari", {
  originalPriceAed: 320,
  discountedPriceAed: 150,
  discountPercentage: 53
});
var privateBashingRate = resolvePackagePriceConfig("pkg-private-dune-bashing", {
  originalPriceAed: 1300,
  discountedPriceAed: 640,
  discountPercentage: 51
});
var privateBbqRate = resolvePackagePriceConfig("pkg-private-bbq-safari", {
  originalPriceAed: 1700,
  discountedPriceAed: 830,
  discountPercentage: 51
});
var luxuryPrivateRate = resolvePackagePriceConfig("pkg-luxury-private-safari", {
  originalPriceAed: 3e3,
  discountedPriceAed: 1480,
  discountPercentage: 51
});
var buggy2SeaterRate = resolvePackagePriceConfig("exp-dune-buggy", {
  originalPriceAed: 1300,
  discountedPriceAed: 630,
  discountPercentage: 52
});
var eveningBuggyRate = resolvePackagePriceConfig("pkg-evening-buggy-2seater", {
  originalPriceAed: 1700,
  discountedPriceAed: 830,
  discountPercentage: 51
});
var HOMEPAGE_CATEGORY_CARDS = [
  {
    id: "cat-morning-safari",
    categoryParam: "morning",
    eyebrow: "Morning Tours",
    title: "Morning Safari",
    timingSummary: "Approx. 4 Hours \xB7 Pickup 7:30 AM \u2013 8:00 AM",
    description: "Lahbab Red Dunes 4x4 dune bashing, sandboarding, high dune photos, Camel Trekking, and Quad Bike morning tours.",
    highlights: [
      "Morning Desert Safari",
      "With Camel Trekking",
      "With 30-Min Quad Bike"
    ],
    startingPriceAed: morningRate.discountedPriceAed,
    originalPriceAed: morningRate.originalPriceAed,
    unitLabel: "per person",
    packageCountLabel: "3 Packages",
    routePath: "/packages?category=morning",
    exploreLabel: "Explore Morning Safari",
    image: IMAGE_ASSETS.morningSandboard.src,
    alt: "Morning Desert Safari Dubai sandboarding across bright red dunes"
  },
  {
    id: "cat-evening-safari",
    categoryParam: "evening",
    eyebrow: "Sunset & BBQ Camp",
    title: "Evening Safari",
    timingSummary: "6\u20138 Hours \xB7 Pickup 1:00 PM \u2013 1:30 PM",
    description: "Our classic Lahbab Red Dunes sunset expeditions with camel rides, BBQ dinner, live shows, VIP seating, Quad Bike, or 2-Seater Buggy.",
    highlights: [
      "Standard & VIP BBQ Safaris",
      "Quad Bike Evening Packages",
      "2-Seater Dune Buggy Safari"
    ],
    startingPriceAed: eveningRate.discountedPriceAed,
    originalPriceAed: eveningRate.originalPriceAed,
    unitLabel: "per person",
    packageCountLabel: "5 Packages",
    routePath: "/packages?category=evening",
    exploreLabel: "Explore Evening Safari",
    image: IMAGE_ASSETS.eveningSunset.src,
    alt: "4x4 Land Cruiser cresting sunset red sand dunes in Dubai"
  },
  {
    id: "cat-private-safari",
    categoryParam: "private",
    eyebrow: "Exclusive 4x4 SUV",
    title: "Private Safari",
    timingSummary: "Flexible \xB7 Up to 6 Guests Per Vehicle",
    description: "Dedicated private Land Cruiser or Nissan Patrol for up to 6 guests\u2014choose Private Dune Bashing, BBQ Dinner, or All-Inclusive Luxury.",
    highlights: [
      `Private Dune Bashing (AED ${privateBashingRate.discountedPriceAed.toLocaleString("en-US")})`,
      `Private Safari + BBQ (AED ${privateBbqRate.discountedPriceAed.toLocaleString("en-US")})`,
      `Luxury All-Inclusive (AED ${luxuryPrivateRate.discountedPriceAed.toLocaleString("en-US")})`
    ],
    startingPriceAed: privateBashingRate.discountedPriceAed,
    originalPriceAed: privateBashingRate.originalPriceAed,
    unitLabel: "per vehicle",
    packageCountLabel: "3 Packages",
    routePath: "/packages?category=private",
    exploreLabel: "Explore Private Safari",
    image: IMAGE_ASSETS.heroDunes.src,
    alt: "Exclusive white 4x4 safari SUV on Dubai red desert ridge"
  },
  {
    id: "cat-dune-buggy",
    categoryParam: "buggy",
    eyebrow: "1000cc Open-Dune Drive",
    title: "Dune Buggy",
    timingSummary: "Approx. 3 Hours (30-Min Drive) \xB7 4x4 Transfer",
    description: "Self-drive 1000cc roll-caged desert dune buggies across tall red sand bowls with full-face helmet, harness gear, and convoy marshal.",
    highlights: [
      `2-Seater Buggy (AED ${buggy2SeaterRate.discountedPriceAed.toLocaleString("en-US")})`,
      `Evening Safari + Buggy (AED ${eveningBuggyRate.discountedPriceAed.toLocaleString("en-US")})`,
      "4x4 Hotel Transfer Included"
    ],
    startingPriceAed: buggy2SeaterRate.discountedPriceAed,
    originalPriceAed: buggy2SeaterRate.originalPriceAed,
    unitLabel: "per buggy (2 people)",
    packageCountLabel: "2 Packages",
    routePath: "/packages?category=buggy",
    exploreLabel: "Explore Dune Buggy",
    image: IMAGE_ASSETS.quadBuggy.src,
    alt: "Self-drive dune buggy kicking up fine red desert sand in Dubai"
  }
];
var EXPERIENCE_HIGHLIGHTS = [
  {
    id: "dune-bashing",
    indexLabel: "01",
    title: "Dune Bashing",
    routePath: "/evening-safari",
    description: "Controlled 4x4 Land Cruiser-class drives across sweeping Lahbab crimson ridges with licensed desert marshals.",
    image: IMAGE_ASSETS.eveningSunset.src,
    alt: IMAGE_ASSETS.eveningSunset.alt
  },
  {
    id: "quad-biking",
    indexLabel: "02",
    title: "Quad Biking",
    routePath: "/quad-biking",
    description: "Self-drive automatic quad bike loops through open red sand corridors with full helmet, goggles, and trail guide.",
    image: IMAGE_ASSETS.quadSolo.src,
    alt: IMAGE_ASSETS.quadSolo.alt
  },
  {
    id: "dune-buggy",
    indexLabel: "03",
    title: "Dune Buggy",
    routePath: "/dune-buggy",
    description: "1000cc roll-caged side-by-side buggies built for tall slipfaces, offered in 2-seater and 4-seater configurations.",
    image: IMAGE_ASSETS.duneBuggyHero.src,
    alt: IMAGE_ASSETS.duneBuggyHero.alt
  },
  {
    id: "camel-riding",
    indexLabel: "04",
    title: "Camel Riding",
    routePath: "/camel-riding",
    description: "Unhurried handler-led camel caravans moving along golden ridges during soft morning or sunset light.",
    image: IMAGE_ASSETS.camelCaravan.src,
    alt: IMAGE_ASSETS.camelCaravan.alt
  },
  {
    id: "sandboarding",
    indexLabel: "05",
    title: "Sandboarding",
    routePath: "/sandboarding",
    description: "Waxed sandboards ready for standing or seated descents down fine, silky desert slopes.",
    image: IMAGE_ASSETS.morningSandboard.src,
    alt: IMAGE_ASSETS.morningSandboard.alt
  },
  {
    id: "bbq-dinner",
    indexLabel: "06",
    title: "BBQ Dinner",
    routePath: "/vip-safari",
    description: "Live charcoal grills serving marinated kebabs, grilled chicken, fresh salads, mezze, dates, and Arabic sweets.",
    image: IMAGE_ASSETS.bbqFeast.src,
    alt: IMAGE_ASSETS.bbqFeast.alt
  },
  {
    id: "desert-camp",
    indexLabel: "07",
    title: "Desert Camp",
    routePath: "/overnight-safari",
    description: "Lantern-lit woven majlis lounges nestled between dunes for evening relaxation or overnight stargazing.",
    image: IMAGE_ASSETS.overnightCamp.src,
    alt: IMAGE_ASSETS.overnightCamp.alt
  },
  {
    id: "live-entertainment",
    indexLabel: "08",
    title: "Live Entertainment",
    routePath: "/premium-safari",
    description: "Traditional Tanoura spinning performances, captivating fire showcases, and ambient evening acoustics under open skies.",
    image: IMAGE_ASSETS.tanouraShow.src,
    alt: IMAGE_ASSETS.tanouraShow.alt
  }
];
var CONFIGURED_OFFERS = [
  {
    id: "offer-evening-seasonal",
    badge: "Featured Safari Rate",
    title: "Evening Desert Safari Dubai with BBQ Dinner",
    subtitle: "Free Dubai hotel pickup (1:00 PM \u2013 1:30 PM), Lahbab dune bashing & BBQ buffet dinner.",
    packageId: "pkg-evening-safari",
    packageSlug: "/evening-safari",
    discountPercentage: eveningRate.discountPercentage,
    originalPriceAed: eveningRate.originalPriceAed,
    discountedPriceAed: eveningRate.discountedPriceAed,
    expiryDate: "2026-12-31",
    offerType: "custom",
    promoUnitPriceAed: eveningRate.discountedPriceAed,
    isActive: false
  },
  {
    id: "offer-vip-majlis",
    badge: "VIP Evening Rate",
    title: "VIP Evening Desert Safari with BBQ Dinner",
    subtitle: "VIP sofa seating, unlimited refreshments throughout the evening & Lahbab dune bashing.",
    packageId: "pkg-vip-safari",
    packageSlug: "/vip-safari",
    discountPercentage: vipRate.discountPercentage,
    originalPriceAed: vipRate.originalPriceAed,
    discountedPriceAed: vipRate.discountedPriceAed,
    expiryDate: "2026-12-31",
    offerType: "custom",
    promoUnitPriceAed: vipRate.discountedPriceAed,
    isActive: false
  },
  {
    id: "offer-morning-explorer",
    badge: "Morning Safari Rate",
    title: "Morning Desert Safari",
    subtitle: "7:30\u20138:00 AM Dubai hotel pickup, Lahbab Red Dunes bashing, sandboarding & high dune photo stop.",
    packageId: "pkg-morning-safari",
    packageSlug: "/morning-safari",
    discountPercentage: morningRate.discountPercentage,
    originalPriceAed: morningRate.originalPriceAed,
    discountedPriceAed: morningRate.discountedPriceAed,
    expiryDate: "2026-12-31",
    offerType: "custom",
    promoUnitPriceAed: morningRate.discountedPriceAed,
    isActive: false
  }
];

// src/server/firestore-scratch.ts
import crypto from "crypto";

// src/lib/dubai-time.ts
var DUBAI_TIMEZONE = "Asia/Dubai";
function getDubaiDateIso(date = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DUBAI_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}
function parseDubaiTimestampMs(value, boundary = "start") {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const timeSuffix = boundary === "end" ? "23:59:59.999+04:00" : "00:00:00.000+04:00";
    const ms2 = Date.parse(`${trimmed}T${timeSuffix}`);
    return Number.isNaN(ms2) ? null : ms2;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const normalized = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
    const ms2 = Date.parse(`${normalized}+04:00`);
    return Number.isNaN(ms2) ? null : ms2;
  }
  const ms = Date.parse(trimmed);
  return Number.isNaN(ms) ? null : ms;
}
function getDubaiIsoWeekday(isoDate) {
  const ms = parseDubaiTimestampMs(isoDate, "start");
  if (ms === null) return 1;
  const shifted = new Date(ms + 4 * 60 * 60 * 1e3);
  const utcDay = shifted.getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}
function durationToMs(value, unit) {
  const numeric = Math.max(0, Number(value) || 0);
  if (numeric <= 0) return 0;
  switch (unit) {
    case "seconds":
      return numeric * 1e3;
    case "minutes":
      return numeric * 60 * 1e3;
    case "hours":
      return numeric * 60 * 60 * 1e3;
    case "days":
      return numeric * 24 * 60 * 60 * 1e3;
    default:
      return 0;
  }
}

// src/server/firestore-scratch.ts
var ScratchServiceError = class extends Error {
  constructor(message, statusCode = 500, code = "scratch_error") {
    super(message);
    this.name = "ScratchServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
};
function safeToIsoString(value, fallbackIso) {
  if (typeof value === "string") {
    const ms = Date.parse(value);
    if (!Number.isNaN(ms)) return new Date(ms).toISOString();
    return fallbackIso;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const ms = value > 1e12 ? value : value * 1e3;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
    return fallbackIso;
  }
  if (value && typeof value === "object") {
    const maybeTs = value;
    if (typeof maybeTs.toDate === "function") {
      try {
        const d = maybeTs.toDate();
        if (d instanceof Date && !Number.isNaN(d.getTime())) return d.toISOString();
      } catch {
        return fallbackIso;
      }
    }
    const secs = typeof maybeTs._seconds === "number" ? maybeTs._seconds : typeof maybeTs.seconds === "number" ? maybeTs.seconds : null;
    if (secs !== null && Number.isFinite(secs)) {
      const d = new Date(secs * 1e3);
      if (!Number.isNaN(d.getTime())) return d.toISOString();
    }
  }
  return fallbackIso;
}
function safeParseMs(value) {
  if (typeof value === "string") {
    const ms2 = Date.parse(value);
    return Number.isNaN(ms2) ? 0 : ms2;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value > 1e12 ? value : value * 1e3;
  }
  const iso = safeToIsoString(value, "");
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}
function clampInt(raw, min, max, fallback) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}
function normalizeScratchSettings(raw, defaults) {
  const src = raw && typeof raw === "object" ? raw : {};
  const fallbackIso = defaults.updatedAt || (/* @__PURE__ */ new Date()).toISOString();
  return {
    isEnabled: typeof src.isEnabled === "boolean" ? src.isEnabled : defaults.isEnabled !== false,
    popupDelaySeconds: clampInt(
      src.popupDelaySeconds,
      0,
      60,
      clampInt(defaults.popupDelaySeconds, 0, 60, 3)
    ),
    expiryMinutes: clampInt(
      src.expiryMinutes,
      1,
      1440,
      clampInt(defaults.expiryMinutes, 1, 1440, 10)
    ),
    dailyScratchLimit: clampInt(
      src.dailyScratchLimit,
      1,
      20,
      clampInt(defaults.dailyScratchLimit, 1, 20, 1)
    ),
    soundEnabled: typeof src.soundEnabled === "boolean" ? src.soundEnabled : defaults.soundEnabled !== false,
    updatedAt: safeToIsoString(src.updatedAt, fallbackIso)
  };
}
function normalizeScratchReward(id, raw) {
  if (!raw || typeof raw !== "object") return null;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const title = typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : "";
  const couponCode = typeof raw.couponCode === "string" ? raw.couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") : "";
  const discountAed = clampInt(raw.discountAed, 0, 5e3, 0);
  if (!title || !couponCode || discountAed < 1) {
    return null;
  }
  const maxUsesRaw = raw.maxTotalUses;
  const maxTotalUses = maxUsesRaw === null || maxUsesRaw === void 0 || maxUsesRaw === "" ? null : clampInt(maxUsesRaw, 1, 1e6, 1);
  return {
    id,
    title: title.slice(0, 120),
    badge: typeof raw.badge === "string" && raw.badge.trim() ? raw.badge.trim().slice(0, 60) : "Desert Reward",
    couponCode,
    discountAed,
    weight: clampInt(raw.weight, 1, 1e3, 25),
    eligiblePackageIds: Array.isArray(raw.eligiblePackageIds) ? raw.eligiblePackageIds.map(String).filter(Boolean) : [],
    isActive: raw.isActive !== false,
    maxTotalUses,
    currentUses: clampInt(raw.currentUses, 0, 1e7, 0),
    sortOrder: clampInt(raw.sortOrder, 0, 1e5, 100),
    createdAt: safeToIsoString(raw.createdAt, nowIso),
    updatedAt: safeToIsoString(raw.updatedAt, nowIso)
  };
}
function normalizeScratchClaim(id, raw) {
  if (!raw || typeof raw !== "object") return null;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const statusRaw = String(raw.status || "active");
  const status = statusRaw === "redeemed" || statusRaw === "expired" ? statusRaw : "active";
  const revealedAt = safeToIsoString(raw.revealedAt, nowIso);
  const expiresAt = safeToIsoString(raw.expiresAt, revealedAt);
  const redeemedAt = raw.redeemedAt ? safeToIsoString(raw.redeemedAt, revealedAt) : null;
  return {
    id,
    visitorKey: String(raw.visitorKey || ""),
    rewardId: String(raw.rewardId || ""),
    title: String(raw.title || "Desert Reward"),
    badge: String(raw.badge || "Desert Reward"),
    baseCouponCode: String(raw.baseCouponCode || "").toUpperCase(),
    uniqueCode: String(raw.uniqueCode || "").toUpperCase(),
    discountAed: clampInt(raw.discountAed, 0, 5e3, 0),
    eligiblePackageIds: Array.isArray(raw.eligiblePackageIds) ? raw.eligiblePackageIds.map(String).filter(Boolean) : [],
    dubaiDate: typeof raw.dubaiDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.dubaiDate) ? raw.dubaiDate : getDubaiDateIso(new Date(safeParseMs(revealedAt) || Date.now())),
    revealedAt,
    expiresAt,
    status,
    bookingReference: raw.bookingReference ? String(raw.bookingReference) : null,
    redeemedAt
  };
}
function normalizeScratchRedemption(id, raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id,
    claimId: src.claimId ? String(src.claimId) : null,
    rewardId: String(src.rewardId || ""),
    rewardTitle: String(src.rewardTitle || ""),
    couponCode: String(src.couponCode || "").toUpperCase(),
    bookingReference: String(src.bookingReference || ""),
    customerIdentifier: String(src.customerIdentifier || ""),
    customerEmail: src.customerEmail ? String(src.customerEmail) : null,
    packageId: String(src.packageId || ""),
    travelDate: String(src.travelDate || ""),
    adults: clampInt(src.adults, 1, 500, 1),
    children: clampInt(src.children, 0, 500, 0),
    originalAmountAed: Number(src.originalAmountAed) || 0,
    discountAmountAed: Number(src.discountAmountAed) || 0,
    finalAmountAed: Number(src.finalAmountAed) || 0,
    status: src.status === "cancelled" || src.status === "reversed" ? src.status : "applied",
    redeemedAt: safeToIsoString(src.redeemedAt, nowIso)
  };
}
var initializedDbKeys = /* @__PURE__ */ new WeakSet();
var initializingDbPromises = /* @__PURE__ */ new WeakMap();
async function ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards) {
  if (initializedDbKeys.has(db)) return;
  const existingPromise = initializingDbPromises.get(db);
  if (existingPromise) {
    return existingPromise;
  }
  const run = (async () => {
    const settingsRef = db.collection("scratch_settings").doc("default");
    const rewardsCol = db.collection("scratch_rewards");
    await db.runTransaction(async (tx) => {
      const [settingsSnap, rewardsProbeSnap] = await Promise.all([
        tx.get(settingsRef),
        tx.get(rewardsCol.limit(1))
      ]);
      if (settingsSnap.exists) return;
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      tx.create(settingsRef, {
        isEnabled: defaultSettings.isEnabled !== false,
        popupDelaySeconds: clampInt(defaultSettings.popupDelaySeconds, 0, 60, 3),
        expiryMinutes: clampInt(defaultSettings.expiryMinutes, 1, 1440, 10),
        dailyScratchLimit: clampInt(defaultSettings.dailyScratchLimit, 1, 20, 1),
        soundEnabled: defaultSettings.soundEnabled !== false,
        updatedAt: nowIso
      });
      if (rewardsProbeSnap.empty) {
        for (const reward of defaultRewards) {
          tx.create(rewardsCol.doc(reward.id), {
            ...reward,
            eligiblePackageIds: reward.eligiblePackageIds || [],
            createdAt: reward.createdAt || nowIso,
            updatedAt: reward.updatedAt || nowIso
          });
        }
      }
    });
    initializedDbKeys.add(db);
  })();
  initializingDbPromises.set(db, run);
  try {
    await run;
  } finally {
    initializingDbPromises.delete(db);
  }
}
async function updateScratchSettingsInFirestore(db, payload, defaultSettings, defaultRewards) {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const settingsRef = db.collection("scratch_settings").doc("default");
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(settingsRef);
    const current = normalizeScratchSettings(
      snap.exists ? snap.data() : null,
      defaultSettings
    );
    const next = {
      isEnabled: typeof payload.isEnabled === "boolean" ? payload.isEnabled : current.isEnabled,
      popupDelaySeconds: payload.popupDelaySeconds !== void 0 ? clampInt(payload.popupDelaySeconds, 0, 60, current.popupDelaySeconds) : current.popupDelaySeconds,
      expiryMinutes: payload.expiryMinutes !== void 0 ? clampInt(payload.expiryMinutes, 1, 1440, current.expiryMinutes) : current.expiryMinutes,
      dailyScratchLimit: payload.dailyScratchLimit !== void 0 ? clampInt(payload.dailyScratchLimit, 1, 20, current.dailyScratchLimit) : current.dailyScratchLimit,
      soundEnabled: typeof payload.soundEnabled === "boolean" ? payload.soundEnabled : current.soundEnabled,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    tx.set(settingsRef, next, { merge: true });
    return next;
  });
}
async function getScratchRewardsFromFirestore(db, defaultSettings, defaultRewards) {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const snap = await db.collection("scratch_rewards").get();
  const rewards = [];
  for (const docSnap of snap.docs) {
    const normalized = normalizeScratchReward(docSnap.id, docSnap.data());
    if (normalized) rewards.push(normalized);
  }
  return rewards.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}
async function upsertScratchRewardInFirestore(db, validated, existingId) {
  return db.runTransaction(async (tx) => {
    const rewardsCol = db.collection("scratch_rewards");
    const allSnap = await tx.get(rewardsCol);
    const targetRef = rewardsCol.doc(existingId || validated.id);
    const existingDoc = allSnap.docs.find((d) => d.id === (existingId || validated.id));
    if (existingId && !existingDoc) {
      throw new ScratchServiceError("Scratch reward not found.", 404, "reward_not_found");
    }
    const collision = allSnap.docs.find((d) => {
      if (d.id === targetRef.id) return false;
      const code = String(d.data().couponCode || "").trim().toUpperCase();
      return code === validated.couponCode.toUpperCase();
    });
    if (collision) {
      const colTitle = String(collision.data().title || "another reward");
      throw new ScratchServiceError(
        `Coupon code "${validated.couponCode}" is already used by "${colTitle}".`,
        409,
        "coupon_code_collision"
      );
    }
    const existingData = existingDoc ? normalizeScratchReward(existingDoc.id, existingDoc.data()) : null;
    const record = {
      ...validated,
      id: targetRef.id,
      currentUses: existingData ? existingData.currentUses : validated.currentUses ?? 0,
      createdAt: existingData ? existingData.createdAt : validated.createdAt,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    tx.set(targetRef, record, { merge: false });
    return record;
  });
}
async function deleteScratchRewardInFirestore(db, rewardId) {
  const redemptionsSnap = await db.collection("scratch_redemptions").where("rewardId", "==", rewardId).limit(1).get();
  const rewardRef = db.collection("scratch_rewards").doc(rewardId);
  if (!redemptionsSnap.empty) {
    await rewardRef.set(
      { isActive: false, updatedAt: (/* @__PURE__ */ new Date()).toISOString() },
      { merge: true }
    );
  } else {
    await rewardRef.delete();
  }
}
async function getScratchPublicStateFromFirestore(db, visitorKey, defaultSettings, defaultRewards) {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const nowMs = Date.now();
  const dubaiDate = getDubaiDateIso(new Date(nowMs));
  const [settingsSnap, rewardsSnap, claimsSnap] = await Promise.all([
    db.collection("scratch_settings").doc("default").get(),
    db.collection("scratch_rewards").get(),
    db.collection("scratch_claims").where("visitorKey", "==", visitorKey).get()
  ]);
  const settings = normalizeScratchSettings(
    settingsSnap.exists ? settingsSnap.data() : null,
    defaultSettings
  );
  let hasActiveReward = false;
  for (const docSnap of rewardsSnap.docs) {
    const reward = normalizeScratchReward(docSnap.id, docSnap.data());
    if (reward && reward.isActive && (reward.maxTotalUses === null || reward.currentUses < reward.maxTotalUses)) {
      hasActiveReward = true;
      break;
    }
  }
  let activeClaim = null;
  let scratchesToday = 0;
  for (const docSnap of claimsSnap.docs) {
    const claim = normalizeScratchClaim(docSnap.id, docSnap.data());
    if (!claim) continue;
    if (claim.dubaiDate === dubaiDate) {
      scratchesToday += 1;
    }
    if (claim.status === "active" && safeParseMs(claim.expiresAt) > nowMs) {
      if (!activeClaim || safeParseMs(claim.revealedAt) > safeParseMs(activeClaim.revealedAt)) {
        activeClaim = claim;
      }
    }
  }
  const remainingScratchesToday = Math.max(0, settings.dailyScratchLimit - scratchesToday);
  return {
    settings,
    activeClaim,
    scratchesToday,
    remainingScratchesToday,
    canScratch: Boolean(
      settings.isEnabled && !activeClaim && remainingScratchesToday > 0 && hasActiveReward
    ),
    serverNowMs: nowMs,
    dubaiDate
  };
}
async function revealScratchRewardInFirestore(db, visitorKey, defaultSettings, defaultRewards) {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const settingsRef = db.collection("scratch_settings").doc("default");
  const rewardsCol = db.collection("scratch_rewards");
  const claimsCol = db.collection("scratch_claims");
  return db.runTransaction(async (tx) => {
    const nowMs = Date.now();
    const dubaiDate = getDubaiDateIso(new Date(nowMs));
    const [settingsSnap, rewardsSnap, claimsSnap] = await Promise.all([
      tx.get(settingsRef),
      tx.get(rewardsCol),
      tx.get(claimsCol.where("visitorKey", "==", visitorKey))
    ]);
    const settings = normalizeScratchSettings(
      settingsSnap.exists ? settingsSnap.data() : null,
      defaultSettings
    );
    if (!settings.isEnabled) {
      throw new ScratchServiceError(
        "Scratch & Win rewards are currently paused.",
        409,
        "scratch_disabled"
      );
    }
    const pool = [];
    for (const docSnap of rewardsSnap.docs) {
      const reward = normalizeScratchReward(docSnap.id, docSnap.data());
      if (reward && reward.isActive && (reward.maxTotalUses === null || reward.currentUses < reward.maxTotalUses)) {
        pool.push(reward);
      }
    }
    const expiredClaimRefs = [];
    let existingActive = null;
    let scratchesToday = 0;
    for (const docSnap of claimsSnap.docs) {
      const claim = normalizeScratchClaim(docSnap.id, docSnap.data());
      if (!claim) continue;
      if (claim.dubaiDate === dubaiDate) {
        scratchesToday += 1;
      }
      if (claim.status === "active") {
        const expMs = safeParseMs(claim.expiresAt);
        if (expMs <= nowMs) {
          expiredClaimRefs.push({ ref: docSnap.ref });
        } else if (!existingActive || safeParseMs(claim.revealedAt) > safeParseMs(existingActive.revealedAt)) {
          existingActive = claim;
        }
      }
    }
    for (const item of expiredClaimRefs) {
      tx.update(item.ref, { status: "expired" });
    }
    if (existingActive) {
      const remainingScratchesToday = Math.max(0, settings.dailyScratchLimit - scratchesToday);
      return {
        settings,
        activeClaim: existingActive,
        scratchesToday,
        remainingScratchesToday,
        canScratch: false,
        serverNowMs: nowMs,
        dubaiDate
      };
    }
    if (scratchesToday >= settings.dailyScratchLimit) {
      throw new ScratchServiceError(
        `Daily scratch limit (${settings.dailyScratchLimit}) reached for today. Come back tomorrow!`,
        429,
        "daily_limit_reached"
      );
    }
    if (pool.length === 0) {
      throw new ScratchServiceError(
        "No active scratch rewards are available right now.",
        409,
        "no_active_rewards"
      );
    }
    const totalWeight = pool.reduce((sum, r) => sum + Math.max(1, Math.round(r.weight || 1)), 0);
    let pick = crypto.randomInt(1, Math.max(1, totalWeight) + 1);
    let chosen = pool[0];
    for (const candidate of pool) {
      pick -= Math.max(1, Math.round(candidate.weight || 1));
      if (pick <= 0) {
        chosen = candidate;
        break;
      }
    }
    const uniqueSuffix = crypto.randomBytes(8).toString("hex").toUpperCase();
    const uniqueCode = `${chosen.couponCode.toUpperCase()}-${uniqueSuffix}`;
    const revealedAt = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + settings.expiryMinutes * 6e4).toISOString();
    const claimId = crypto.randomUUID();
    const newClaim = {
      id: claimId,
      visitorKey,
      rewardId: chosen.id,
      title: chosen.title,
      badge: chosen.badge,
      baseCouponCode: chosen.couponCode.toUpperCase(),
      uniqueCode,
      discountAed: chosen.discountAed,
      eligiblePackageIds: Array.isArray(chosen.eligiblePackageIds) ? [...chosen.eligiblePackageIds] : [],
      dubaiDate,
      revealedAt,
      expiresAt,
      status: "active",
      bookingReference: null,
      redeemedAt: null
    };
    tx.create(claimsCol.doc(claimId), newClaim);
    const nextScratchesToday = scratchesToday + 1;
    return {
      settings,
      activeClaim: newClaim,
      scratchesToday: nextScratchesToday,
      remainingScratchesToday: Math.max(0, settings.dailyScratchLimit - nextScratchesToday),
      canScratch: false,
      serverNowMs: nowMs,
      dubaiDate
    };
  });
}
async function findScratchCouponInFirestore(db, cleanCoupon, visitorKey) {
  if (!cleanCoupon) {
    return { claim: null, reward: null, errorReason: null };
  }
  const nowMs = Date.now();
  const claimSnap = await db.collection("scratch_claims").where("uniqueCode", "==", cleanCoupon).limit(1).get();
  if (!claimSnap.empty) {
    const docSnap = claimSnap.docs[0];
    const claim = normalizeScratchClaim(docSnap.id, docSnap.data());
    if (!claim) {
      return { claim: null, reward: null, errorReason: "Invalid scratch coupon record." };
    }
    if (!visitorKey || claim.visitorKey !== visitorKey) {
      return { claim: null, reward: null, errorReason: "This scratch coupon belongs to another visitor session." };
    }
    if (claim.status === "redeemed") {
      return {
        claim,
        reward: null,
        errorReason: "This scratch coupon has already been redeemed."
      };
    }
    if (claim.status === "expired" || safeParseMs(claim.expiresAt) <= nowMs) {
      return {
        claim,
        reward: null,
        errorReason: "Your scratch coupon has expired and can no longer be applied."
      };
    }
    const rewardSnap2 = await db.collection("scratch_rewards").doc(claim.rewardId).get();
    const reward = rewardSnap2.exists ? normalizeScratchReward(rewardSnap2.id, rewardSnap2.data()) : null;
    if (!reward || !reward.isActive) {
      return {
        claim,
        reward,
        errorReason: "This scratch coupon is currently disabled by the operator."
      };
    }
    if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
      return {
        claim,
        reward,
        errorReason: "This scratch coupon has reached its maximum total redemptions."
      };
    }
    return { claim, reward, errorReason: null };
  }
  const rewardSnap = await db.collection("scratch_rewards").where("couponCode", "==", cleanCoupon).limit(1).get();
  if (!rewardSnap.empty) {
    const docSnap = rewardSnap.docs[0];
    const reward = normalizeScratchReward(docSnap.id, docSnap.data());
    if (!reward) {
      return { claim: null, reward: null, errorReason: null };
    }
    if (!reward.isActive) {
      return {
        claim: null,
        reward,
        errorReason: `Coupon "${cleanCoupon}" is currently inactive.`
      };
    }
    if (reward.maxTotalUses !== null && reward.currentUses >= reward.maxTotalUses) {
      return {
        claim: null,
        reward,
        errorReason: `Coupon "${cleanCoupon}" has reached its redemption cap.`
      };
    }
    let activeClaim = null;
    if (visitorKey) {
      const vcSnap = await db.collection("scratch_claims").where("visitorKey", "==", visitorKey).get();
      for (const cDoc of vcSnap.docs) {
        const c = normalizeScratchClaim(cDoc.id, cDoc.data());
        if (c && c.rewardId === reward.id && c.status === "active" && safeParseMs(c.expiresAt) > nowMs) {
          activeClaim = c;
          break;
        }
      }
    }
    return activeClaim ? { claim: activeClaim, reward, errorReason: null } : { claim: null, reward: null, errorReason: "Reveal your scratch reward before using this coupon." };
  }
  return { claim: null, reward: null, errorReason: null };
}
async function redeemScratchCouponInFirestore(db, params, existingTransaction) {
  const redemptionsCol = db.collection("scratch_redemptions");
  const rewardRef = db.collection("scratch_rewards").doc(params.rewardId);
  const claimRef = params.claimId ? db.collection("scratch_claims").doc(params.claimId) : null;
  const notifRef = db.collection("notifications").doc(`ntf_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`);
  const redeem = async (tx) => {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const reads = [
      tx.get(rewardRef),
      tx.get(redemptionsCol.where("bookingReference", "==", params.bookingReference)),
      tx.get(redemptionsCol.where("rewardId", "==", params.rewardId))
    ];
    if (claimRef) {
      reads.push(tx.get(claimRef));
    }
    const results = await Promise.all(reads);
    const rewardSnap = results[0];
    const bookingRedSnap = results[1];
    const rewardRedSnap = results[2];
    const claimSnap = claimRef ? results[3] : null;
    for (const d of bookingRedSnap.docs) {
      if (d.data().status === "applied") {
        throw new ScratchServiceError(
          `Duplicate coupon redemption rejected for booking reference ${params.bookingReference}.`,
          409,
          "duplicate_booking_redemption"
        );
      }
    }
    for (const d of rewardRedSnap.docs) {
      const rData = d.data();
      if (rData.status === "applied" && rData.customerIdentifier === params.customerIdentifier) {
        throw new ScratchServiceError(
          "This promotional coupon has already been redeemed for your contact details.",
          409,
          "duplicate_customer_redemption"
        );
      }
    }
    if (!rewardSnap.exists) {
      throw new ScratchServiceError("Scratch reward not found.", 404, "reward_not_found");
    }
    const currentReward = normalizeScratchReward(
      rewardSnap.id,
      rewardSnap.data()
    );
    if (!currentReward || !currentReward.isActive) {
      throw new ScratchServiceError(
        "This scratch coupon is no longer active.",
        409,
        "reward_inactive"
      );
    }
    if (currentReward.maxTotalUses !== null && currentReward.currentUses >= currentReward.maxTotalUses) {
      throw new ScratchServiceError(
        "This scratch coupon has reached its maximum redemption limit.",
        409,
        "reward_cap_reached"
      );
    }
    if (!claimRef || !claimSnap) throw new ScratchServiceError("Scratch claim required.", 409, "claim_missing");
    if (currentReward.discountAed !== params.expectedRewardDiscountAed || currentReward.eligiblePackageIds.length && !currentReward.eligiblePackageIds.includes("all") && !currentReward.eligiblePackageIds.includes(params.packageId)) {
      throw new ScratchServiceError("Scratch reward changed. Please refresh the booking.", 409, "reward_changed");
    }
    if (claimRef && claimSnap) {
      if (!claimSnap.exists) {
        throw new ScratchServiceError("Scratch coupon claim not found.", 404, "claim_not_found");
      }
      const currentClaim = normalizeScratchClaim(
        claimSnap.id,
        claimSnap.data()
      );
      if (!currentClaim || currentClaim.status !== "active" || currentClaim.visitorKey !== params.visitorKey || currentClaim.rewardId !== params.rewardId || currentClaim.uniqueCode !== params.couponCode) {
        throw new ScratchServiceError(
          "This scratch coupon has already been redeemed or expired.",
          409,
          "claim_not_active"
        );
      }
      if (safeParseMs(currentClaim.expiresAt) <= nowMs) {
        throw new ScratchServiceError(
          "Your scratch coupon has expired.",
          409,
          "claim_expired"
        );
      }
      tx.update(claimRef, {
        status: "redeemed",
        bookingReference: params.bookingReference,
        redeemedAt: nowIso
      });
    }
    const recordId = params.idempotencyKey || crypto.randomUUID();
    const record = {
      id: recordId,
      claimId: params.claimId || null,
      rewardId: currentReward.id,
      rewardTitle: currentReward.title,
      couponCode: params.couponCode || currentReward.couponCode,
      bookingReference: params.bookingReference,
      customerIdentifier: params.customerIdentifier,
      customerEmail: params.customerEmail,
      packageId: params.packageId,
      travelDate: params.travelDate,
      adults: Math.max(1, Math.floor(params.adults)),
      children: Math.max(0, Math.floor(params.children || 0)),
      originalAmountAed: params.originalAmountAed,
      discountAmountAed: params.discountAmountAed,
      finalAmountAed: params.finalAmountAed,
      status: "applied",
      redeemedAt: nowIso
    };
    tx.update(rewardRef, {
      currentUses: currentReward.currentUses + 1,
      updatedAt: nowIso
    });
    tx.set(redemptionsCol.doc(recordId), record, { merge: false });
    tx.set(notifRef, {
      id: notifRef.id,
      type: "coupon",
      title: `Coupon ${record.couponCode} redeemed`,
      message: `Booking ${params.bookingReference} applied -AED ${record.discountAmountAed} (${currentReward.title}).`,
      relatedId: params.bookingReference,
      isRead: false,
      createdAt: nowIso
    });
    return record;
  };
  return existingTransaction ? redeem(existingTransaction) : db.runTransaction(redeem);
}
async function getScratchAdminOverviewFromFirestore(db, defaultSettings, defaultRewards, maskIdentifier2) {
  await ensureScratchDefaultsInFirestore(db, defaultSettings, defaultRewards);
  const dubaiDate = getDubaiDateIso();
  const [settingsSnap, rewardsSnap, redemptionsSnap, claimsTodaySnap] = await Promise.all([
    db.collection("scratch_settings").doc("default").get(),
    db.collection("scratch_rewards").get(),
    db.collection("scratch_redemptions").orderBy("redeemedAt", "desc").limit(100).get(),
    db.collection("scratch_claims").where("dubaiDate", "==", dubaiDate).count().get()
  ]);
  const settings = normalizeScratchSettings(
    settingsSnap.exists ? settingsSnap.data() : null,
    defaultSettings
  );
  const rewards = [];
  for (const d of rewardsSnap.docs) {
    const r = normalizeScratchReward(d.id, d.data());
    if (r) rewards.push(r);
  }
  rewards.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
  const redemptions = redemptionsSnap.docs.map((d) => normalizeScratchRedemption(d.id, d.data())).sort((a, b) => safeParseMs(b.redeemedAt) - safeParseMs(a.redeemedAt)).map((r) => ({
    ...r,
    customerIdentifier: maskIdentifier2(r.customerIdentifier),
    customerEmail: r.customerEmail ? maskIdentifier2(r.customerEmail) : null
  }));
  return {
    settings,
    rewards,
    redemptions,
    claimsCountToday: claimsTodaySnap.data().count,
    dubaiDate
  };
}

// src/server/firestore-store.ts
import { createHash, randomUUID as randomUUID2 } from "node:crypto";
var FirestorePersistenceError = class extends Error {
  constructor(message = "Unable to save changes to Cloud Firestore. Please try again.") {
    super(message);
    this.name = "FirestorePersistenceError";
    this.statusCode = 503;
  }
};
function sanitizeDocId(raw) {
  const cleaned = String(raw || "").trim().replace(/[^a-zA-Z0-9_-]/g, "_");
  return cleaned.slice(0, 120) || "doc_invalid";
}
function stableJson(value) {
  return JSON.stringify(value ?? null);
}
function stripDataUrl(val) {
  if (!val || typeof val !== "string") return null;
  return val.trim().startsWith("data:") ? null : val.trim();
}
function removeUndefinedDeep(value) {
  if (Array.isArray(value)) {
    return value.map(removeUndefinedDeep);
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== void 0) {
        out[k] = removeUndefinedDeep(v);
      }
    }
    return out;
  }
  return value;
}
function diffCollectionDocs(collectionPath, prevDocs, nextDocs) {
  const prevMap = /* @__PURE__ */ new Map();
  for (const item of prevDocs) {
    prevMap.set(item.id, stableJson(item.data));
  }
  const upserts = [];
  const nextIds = /* @__PURE__ */ new Set();
  for (const item of nextDocs) {
    nextIds.add(item.id);
    if (prevMap.get(item.id) !== stableJson(item.data)) {
      upserts.push({ id: item.id, data: removeUndefinedDeep(item.data) });
    }
  }
  const deletes = [];
  for (const prevId of prevMap.keys()) {
    if (!nextIds.has(prevId)) {
      deletes.push(prevId);
    }
  }
  if (upserts.length === 0 && deletes.length === 0) return null;
  return { path: collectionPath, upserts, deletes };
}
function splitReview(r) {
  const id = sanitizeDocId(r.id);
  const publicDoc = removeUndefinedDeep({
    id,
    customerName: r.customerName,
    customerLocation: r.customerLocation || null,
    source: r.source === "google" ? "google" : "company",
    status: r.status || "pending",
    isFeatured: Boolean(r.isFeatured),
    rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
    reviewText: r.reviewText,
    packageId: r.packageId || null,
    packageName: r.packageName || null,
    travelDate: r.travelDate || null,
    travelerType: r.travelerType || null,
    photoUrl: stripDataUrl(r.photoUrl),
    isVerifiedBooking: Boolean(r.isVerifiedBooking),
    importedByAdmin: Boolean(r.importedByAdmin),
    submittedAt: r.submittedAt || r.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
    createdAt: r.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: r.updatedAt || r.createdAt || (/* @__PURE__ */ new Date()).toISOString()
  });
  const verificationDoc = r.bookingReference || r.clientRequestId ? removeUndefinedDeep({
    reviewId: id,
    bookingReference: r.bookingReference || null,
    clientRequestId: r.clientRequestId || null,
    updatedAt: r.updatedAt || r.createdAt || (/* @__PURE__ */ new Date()).toISOString()
  }) : null;
  return { id, publicDoc, verificationDoc };
}
function mapGalleryItem(g) {
  const safeSrc = stripDataUrl(typeof g.src === "string" ? g.src : "");
  if (!safeSrc) return null;
  const id = sanitizeDocId(g.id);
  return {
    id,
    data: removeUndefinedDeep({
      id,
      src: safeSrc,
      alt: String(g.alt || ""),
      caption: String(g.caption || g.title || ""),
      title: String(g.title || g.caption || ""),
      category: String(g.category || "landscapes"),
      aspect: String(g.aspect || "landscape"),
      fallbackGradient: String(
        g.fallbackGradient || "linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)"
      ),
      sortOrder: Number(g.sortOrder) || 100,
      isPublished: g.isPublished !== false,
      createdAt: typeof g.createdAt === "string" ? g.createdAt : (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: typeof g.updatedAt === "string" ? g.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
    })
  };
}
function mapConversationHeader(c) {
  const id = sanitizeDocId(c.id);
  return {
    id,
    data: removeUndefinedDeep({
      id,
      ownerUid: c.ownerUid || null,
      visitorKey: c.visitorKey || "",
      customerName: c.customerName || "Guest",
      customerEmail: c.customerEmail || "",
      customerWhatsapp: c.customerWhatsapp || "",
      topic: c.topic || "Support",
      status: c.status || "open",
      lastMessageText: c.lastMessageText || "",
      lastSender: c.lastSender === "agent" ? "agent" : "customer",
      unreadByAdmin: Boolean(c.unreadByAdmin),
      unreadCount: Math.max(0, Number(c.unreadCount) || 0),
      ackSent: Boolean(c.ackSent),
      customerTypingAt: c.customerTypingAt || null,
      agentTypingAt: c.agentTypingAt || null,
      customerLastSeenAt: c.customerLastSeenAt || null,
      adminLastSeenAt: c.adminLastSeenAt || null,
      createdAt: c.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: c.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
    })
  };
}
function computeStoreFirestoreDiff(prev, next, deriveCustomers) {
  const ops = [];
  const push = (op) => {
    if (op) ops.push(op);
  };
  if (stableJson(prev.siteSettings) !== stableJson(next.siteSettings)) {
    ops.push({
      path: "site_settings",
      upserts: [
        {
          id: "default",
          data: removeUndefinedDeep({
            data: next.siteSettings || {},
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          })
        }
      ],
      deletes: []
    });
  }
  if (stableJson(prev.promotionSettings) !== stableJson(next.promotionSettings)) {
    ops.push({
      path: "promotion_settings",
      upserts: [
        {
          id: "default",
          data: removeUndefinedDeep({
            promoSectionEnabled: next.promotionSettings.promoSectionEnabled !== false,
            featuredOfferId: next.promotionSettings.featuredOfferId ?? null,
            updatedAt: next.promotionSettings.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
          })
        }
      ],
      deletes: []
    });
  }
  if (stableJson(prev.scratchSettings) !== stableJson(next.scratchSettings)) {
    ops.push({
      path: "scratch_settings",
      upserts: [
        {
          id: "default",
          data: removeUndefinedDeep({
            isEnabled: next.scratchSettings.isEnabled !== false,
            popupDelaySeconds: Number(next.scratchSettings.popupDelaySeconds ?? 3),
            expiryMinutes: Number(next.scratchSettings.expiryMinutes ?? 10),
            dailyScratchLimit: Number(next.scratchSettings.dailyScratchLimit ?? 1),
            soundEnabled: next.scratchSettings.soundEnabled !== false,
            updatedAt: next.scratchSettings.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
          })
        }
      ],
      deletes: []
    });
  }
  push(
    diffCollectionDocs(
      "packages",
      prev.packageOverrides.map((p) => ({
        id: sanitizeDocId(p.id),
        data: { ...p, id: sanitizeDocId(p.id) }
      })),
      next.packageOverrides.map((p) => ({
        id: sanitizeDocId(p.id),
        data: { ...p, id: sanitizeDocId(p.id) }
      }))
    )
  );
  push(
    diffCollectionDocs(
      "gallery",
      prev.galleryItems.map(mapGalleryItem).filter(Boolean),
      next.galleryItems.map(mapGalleryItem).filter(Boolean)
    )
  );
  push(
    diffCollectionDocs(
      "testimonials",
      prev.testimonials.map((t) => ({ id: sanitizeDocId(t.id), data: { ...t, id: sanitizeDocId(t.id) } })),
      next.testimonials.map((t) => ({ id: sanitizeDocId(t.id), data: { ...t, id: sanitizeDocId(t.id) } }))
    )
  );
  push(
    diffCollectionDocs(
      "offers",
      prev.offers.map((o) => ({ id: sanitizeDocId(o.id), data: { ...o, id: sanitizeDocId(o.id) } })),
      next.offers.map((o) => ({ id: sanitizeDocId(o.id), data: { ...o, id: sanitizeDocId(o.id) } }))
    )
  );
  push(
    diffCollectionDocs(
      "offer_redemptions",
      prev.redemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } })),
      next.redemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } }))
    )
  );
  const mapTimer = (t) => ({
    id: createHash("sha256").update(JSON.stringify([t.visitorKey, t.offerId, t.timerVersion])).digest("hex"),
    data: t
  });
  push(diffCollectionDocs("visitor_offer_timers", prev.visitorTimers.map(mapTimer), next.visitorTimers.map(mapTimer)));
  const mapEvent = (e) => ({ id: sanitizeDocId(e.id), data: e });
  push(diffCollectionDocs("offer_analytics", prev.analyticsEvents.map(mapEvent), next.analyticsEvents.map(mapEvent)));
  push(
    diffCollectionDocs(
      "scratch_rewards",
      prev.scratchRewards.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } })),
      next.scratchRewards.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } }))
    )
  );
  push(
    diffCollectionDocs(
      "scratch_claims",
      prev.scratchClaims.map((c) => ({ id: sanitizeDocId(c.id), data: { ...c, id: sanitizeDocId(c.id) } })),
      next.scratchClaims.map((c) => ({ id: sanitizeDocId(c.id), data: { ...c, id: sanitizeDocId(c.id) } }))
    )
  );
  push(
    diffCollectionDocs(
      "scratch_redemptions",
      prev.scratchRedemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } })),
      next.scratchRedemptions.map((r) => ({ id: sanitizeDocId(r.id), data: { ...r, id: sanitizeDocId(r.id) } }))
    )
  );
  const prevCustomers = deriveCustomers(prev.bookings);
  const nextCustomers = deriveCustomers(next.bookings);
  push(
    diffCollectionDocs(
      "customers",
      prevCustomers.map((c) => ({ id: sanitizeDocId(c.key), data: { ...c, customerKey: sanitizeDocId(c.key) } })),
      nextCustomers.map((c) => ({ id: sanitizeDocId(c.key), data: { ...c, customerKey: sanitizeDocId(c.key) } }))
    )
  );
  push(
    diffCollectionDocs(
      "bookings",
      prev.bookings.map((b) => ({ id: sanitizeDocId(b.id), data: { ...b, id: sanitizeDocId(b.id) } })),
      next.bookings.map((b) => ({ id: sanitizeDocId(b.id), data: { ...b, id: sanitizeDocId(b.id) } }))
    )
  );
  push(
    diffCollectionDocs(
      "payment_records",
      prev.paymentRecords.map((p) => ({ id: sanitizeDocId(p.id), data: { ...p, id: sanitizeDocId(p.id) } })),
      next.paymentRecords.map((p) => ({ id: sanitizeDocId(p.id), data: { ...p, id: sanitizeDocId(p.id) } }))
    )
  );
  push(
    diffCollectionDocs(
      "contact_inquiries",
      prev.supportInquiries.map((i) => ({ id: sanitizeDocId(i.id), data: { ...i, id: sanitizeDocId(i.id) } })),
      next.supportInquiries.map((i) => ({ id: sanitizeDocId(i.id), data: { ...i, id: sanitizeDocId(i.id) } }))
    )
  );
  const prevRevSplit = prev.reviews.map(splitReview);
  const nextRevSplit = next.reviews.map(splitReview);
  push(
    diffCollectionDocs(
      "reviews",
      prevRevSplit.map((s) => ({ id: s.id, data: s.publicDoc })),
      nextRevSplit.map((s) => ({ id: s.id, data: s.publicDoc }))
    )
  );
  push(
    diffCollectionDocs(
      "review_verifications",
      prevRevSplit.filter((s) => s.verificationDoc).map((s) => ({ id: s.id, data: s.verificationDoc })),
      nextRevSplit.filter((s) => s.verificationDoc).map((s) => ({ id: s.id, data: s.verificationDoc }))
    )
  );
  push(
    diffCollectionDocs(
      "support_conversations",
      prev.supportConversations.map(mapConversationHeader),
      next.supportConversations.map(mapConversationHeader)
    )
  );
  const prevConvMap = new Map(prev.supportConversations.map((c) => [sanitizeDocId(c.id), c]));
  const nextConvMap = new Map(next.supportConversations.map((c) => [sanitizeDocId(c.id), c]));
  const allConvIds = /* @__PURE__ */ new Set([...prevConvMap.keys(), ...nextConvMap.keys()]);
  for (const convId of allConvIds) {
    const prevMsgs = (prevConvMap.get(convId)?.messages || []).map((m) => ({
      id: sanitizeDocId(m.id),
      data: removeUndefinedDeep({ ...m, id: sanitizeDocId(m.id), conversationId: convId })
    }));
    const nextMsgs = (nextConvMap.get(convId)?.messages || []).map((m) => ({
      id: sanitizeDocId(m.id),
      data: removeUndefinedDeep({ ...m, id: sanitizeDocId(m.id), conversationId: convId })
    }));
    push(diffCollectionDocs(`support_conversations/${convId}/messages`, prevMsgs, nextMsgs));
  }
  push(
    diffCollectionDocs(
      "notifications",
      prev.notifications.map((n) => ({ id: sanitizeDocId(n.id), data: { ...n, id: sanitizeDocId(n.id) } })),
      next.notifications.map((n) => ({ id: sanitizeDocId(n.id), data: { ...n, id: sanitizeDocId(n.id) } }))
    )
  );
  push(
    diffCollectionDocs(
      "admin_activity_logs",
      prev.activityLogs.map((l) => ({ id: sanitizeDocId(l.id), data: { ...l, id: sanitizeDocId(l.id) } })),
      next.activityLogs.map((l) => ({ id: sanitizeDocId(l.id), data: { ...l, id: sanitizeDocId(l.id) } }))
    )
  );
  return ops;
}
async function readStoreRevision(db) {
  const snap = await db.collection("server_state").doc("store").get();
  return typeof snap.data()?.revision === "string" ? snap.data().revision : null;
}
var FirestoreStoreConflictError = class extends FirestorePersistenceError {
  constructor() {
    super("Data changed during this request. Please retry.");
    this.statusCode = 409;
  }
};
async function commitFirestoreOps(db, ops, expectedRevision, additionalWrites) {
  if (ops.length === 0 && !additionalWrites) return expectedRevision;
  const count = ops.reduce((n, op) => n + op.upserts.length + op.deletes.length, 0);
  if (count > 450) throw new FirestorePersistenceError("Too many changes for one operation. Please use smaller batches.");
  const ref = db.collection("server_state").doc("store");
  const revision = randomUUID2();
  await db.runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data()?.revision ?? null;
    if (current !== expectedRevision) throw new FirestoreStoreConflictError();
    if (additionalWrites) await additionalWrites(tx);
    for (const op of ops) {
      for (const item of op.upserts) tx.set(db.collection(op.path).doc(item.id), removeUndefinedDeep(item.data), { merge: false });
      for (const id of op.deletes) tx.delete(db.collection(op.path).doc(id));
    }
    tx.set(ref, { revision, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
  });
  return revision;
}
function isAlreadyExistsError(err) {
  if (!err || typeof err !== "object") return false;
  const code = err.code;
  if (code === 6 || code === "6" || code === "already-exists" || code === "ALREADY_EXISTS") {
    return true;
  }
  const msg = String(err.message || "");
  return /already.?exists/i.test(msg);
}
async function ensureFirestoreDefaults(db, missing, defaults) {
  const docsToCreate = [];
  const initializedCollections = /* @__PURE__ */ new Set();
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (missing.connectionProbe) {
    docsToCreate.push({
      collection: "test",
      id: "connection",
      data: { ok: true, initializedAt: nowIso }
    });
    initializedCollections.add("test");
  }
  if (missing.siteSettings) {
    docsToCreate.push({
      collection: "site_settings",
      id: "default",
      data: removeUndefinedDeep({
        data: defaults.siteSettings || {},
        updatedAt: nowIso
      })
    });
    initializedCollections.add("site_settings");
  }
  if (missing.promotionSettings) {
    docsToCreate.push({
      collection: "promotion_settings",
      id: "default",
      data: removeUndefinedDeep({
        promoSectionEnabled: defaults.promotionSettings.promoSectionEnabled !== false,
        featuredOfferId: defaults.promotionSettings.featuredOfferId ?? null,
        updatedAt: defaults.promotionSettings.updatedAt || nowIso
      })
    });
    initializedCollections.add("promotion_settings");
  }
  if (missing.scratchSettings) {
    docsToCreate.push({
      collection: "scratch_settings",
      id: "default",
      data: removeUndefinedDeep({
        isEnabled: defaults.scratchSettings.isEnabled !== false,
        popupDelaySeconds: Number(defaults.scratchSettings.popupDelaySeconds ?? 3),
        expiryMinutes: Number(defaults.scratchSettings.expiryMinutes ?? 10),
        dailyScratchLimit: Number(defaults.scratchSettings.dailyScratchLimit ?? 1),
        soundEnabled: defaults.scratchSettings.soundEnabled !== false,
        updatedAt: defaults.scratchSettings.updatedAt || nowIso
      })
    });
    initializedCollections.add("scratch_settings");
  }
  if (missing.offers && defaults.offers.length > 0) {
    for (const offer of defaults.offers) {
      const id = sanitizeDocId(offer.id);
      docsToCreate.push({
        collection: "offers",
        id,
        data: removeUndefinedDeep({ ...offer, id })
      });
    }
    initializedCollections.add("offers");
  }
  if (missing.scratchRewards && defaults.scratchRewards.length > 0) {
    for (const reward of defaults.scratchRewards) {
      const id = sanitizeDocId(reward.id);
      docsToCreate.push({
        collection: "scratch_rewards",
        id,
        data: removeUndefinedDeep({ ...reward, id })
      });
    }
    initializedCollections.add("scratch_rewards");
  }
  if (missing.gallery && defaults.galleryItems.length > 0) {
    for (const item of defaults.galleryItems) {
      const mapped = mapGalleryItem(item);
      if (mapped) {
        docsToCreate.push({
          collection: "gallery",
          id: mapped.id,
          data: mapped.data
        });
      }
    }
    if (docsToCreate.some((d) => d.collection === "gallery")) {
      initializedCollections.add("gallery");
    }
  }
  if (docsToCreate.length === 0) {
    return { createdCount: 0, initializedCollections: [] };
  }
  let createdCount = 0;
  try {
    const batch = db.batch();
    for (const entry of docsToCreate) {
      batch.create(db.collection(entry.collection).doc(entry.id), entry.data);
    }
    await batch.commit();
    createdCount = docsToCreate.length;
  } catch (err) {
    if (!isAlreadyExistsError(err)) {
      throw err;
    }
    for (const entry of docsToCreate) {
      try {
        await db.collection(entry.collection).doc(entry.id).create(entry.data);
        createdCount += 1;
      } catch (singleErr) {
        if (!isAlreadyExistsError(singleErr)) {
          throw singleErr;
        }
      }
    }
  }
  return {
    createdCount,
    initializedCollections: Array.from(initializedCollections)
  };
}
function normalizeFirestoreValue(value) {
  if (Array.isArray(value)) return value.map(normalizeFirestoreValue);
  if (value && typeof value === "object") {
    const item = value;
    if (typeof item.toDate === "function") return item.toDate().toISOString();
    if (value instanceof Date) return value.toISOString();
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalizeFirestoreValue(v)]));
  }
  return value;
}
async function hydrateStoreFromFirestore(db, defaults, publicOnly = false) {
  const fetchCollection = async (name) => {
    if (name === "scratch_claims" || name === "scratch_redemptions") return [];
    if (publicOnly && !["packages", "gallery", "testimonials", "offers", "reviews"].includes(name)) return [];
    const snap = await db.collection(name).get();
    return snap.docs.map((d) => ({ ...normalizeFirestoreValue(d.data()), id: d.id }));
  };
  const [
    connectionProbeSnap,
    siteSettingsSnap,
    promoSnap,
    scratchSettingsSnap,
    packagesRows,
    galleryRows,
    testimonialRows,
    offerRows,
    redemptionRows,
    scratchRewardRows,
    scratchClaimRows,
    scratchRedemptionRows,
    bookingRows,
    paymentRows,
    inquiryRows,
    reviewRows,
    reviewVerRows,
    convRows,
    notificationRows,
    activityLogRows,
    analyticsRows,
    visitorTimerRows
  ] = await Promise.all([
    db.collection("test").doc("connection").get(),
    db.collection("site_settings").doc("default").get(),
    db.collection("promotion_settings").doc("default").get(),
    db.collection("scratch_settings").doc("default").get(),
    fetchCollection("packages"),
    fetchCollection("gallery"),
    fetchCollection("testimonials"),
    fetchCollection("offers"),
    fetchCollection("offer_redemptions"),
    fetchCollection("scratch_rewards"),
    fetchCollection("scratch_claims"),
    fetchCollection("scratch_redemptions"),
    fetchCollection("bookings"),
    fetchCollection("payment_records"),
    fetchCollection("contact_inquiries"),
    fetchCollection("reviews"),
    fetchCollection("review_verifications"),
    fetchCollection("support_conversations"),
    fetchCollection("notifications"),
    fetchCollection("admin_activity_logs"),
    fetchCollection("offer_analytics"),
    fetchCollection("visitor_offer_timers")
  ]);
  const verById = /* @__PURE__ */ new Map();
  for (const v of reviewVerRows) {
    verById.set(String(v.reviewId || v.id), v);
  }
  const supportConversations = await Promise.all(
    convRows.map(async (c) => {
      const msgSnap = await db.collection("support_conversations").doc(String(c.id)).collection("messages").orderBy("timestamp", "asc").get();
      const messages = msgSnap ? msgSnap.docs.map((d) => ({ ...normalizeFirestoreValue(d.data()), id: d.id })) : [];
      return {
        ...c,
        id: String(c.id),
        messages
      };
    })
  );
  const siteData = siteSettingsSnap.exists ? normalizeFirestoreValue(siteSettingsSnap.data())?.data || defaults.siteSettings : defaults.siteSettings;
  const promoData = promoSnap.exists ? normalizeFirestoreValue(promoSnap.data()) : defaults.promotionSettings;
  const scratchData = scratchSettingsSnap.exists ? normalizeFirestoreValue(scratchSettingsSnap.data()) : defaults.scratchSettings;
  const missingDefaults = {
    connectionProbe: !connectionProbeSnap.exists,
    siteSettings: !siteSettingsSnap.exists,
    promotionSettings: !promoSnap.exists,
    scratchSettings: !scratchSettingsSnap.exists,
    offers: !connectionProbeSnap.exists && offerRows.length === 0,
    scratchRewards: !connectionProbeSnap.exists && scratchRewardRows.length === 0,
    gallery: !connectionProbeSnap.exists && galleryRows.length === 0
  };
  return {
    state: {
      offers: missingDefaults.offers ? defaults.offers : offerRows,
      redemptions: redemptionRows,
      analyticsEvents: analyticsRows.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))),
      promotionSettings: {
        promoSectionEnabled: promoData.promoSectionEnabled !== false,
        featuredOfferId: promoData.featuredOfferId ?? null,
        updatedAt: promoData.updatedAt
      },
      visitorTimers: visitorTimerRows.sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt))),
      testimonials: testimonialRows,
      reviews: reviewRows.map((r) => {
        const priv = verById.get(String(r.id));
        return {
          ...r,
          ...priv?.bookingReference ? { bookingReference: String(priv.bookingReference) } : {},
          ...priv?.clientRequestId ? { clientRequestId: String(priv.clientRequestId) } : {}
        };
      }),
      scratchSettings: {
        isEnabled: scratchData.isEnabled !== false,
        popupDelaySeconds: Number(scratchData.popupDelaySeconds ?? 3),
        expiryMinutes: Number(scratchData.expiryMinutes ?? 10),
        dailyScratchLimit: Number(scratchData.dailyScratchLimit ?? 1),
        soundEnabled: scratchData.soundEnabled !== false,
        updatedAt: scratchData.updatedAt
      },
      scratchRewards: missingDefaults.scratchRewards ? defaults.scratchRewards : scratchRewardRows,
      scratchClaims: scratchClaimRows,
      scratchRedemptions: scratchRedemptionRows,
      bookings: bookingRows,
      supportInquiries: inquiryRows,
      packageOverrides: packagesRows,
      siteSettings: siteData,
      notifications: notificationRows,
      paymentRecords: paymentRows,
      galleryItems: missingDefaults.gallery ? defaults.galleryItems : galleryRows,
      activityLogs: activityLogRows,
      supportConversations
    },
    missingDefaults
  };
}

// src/utils/pricing-engine.ts
function getTodayIsoDate(date = /* @__PURE__ */ new Date()) {
  return getDubaiDateIso(date);
}
function isOfferCurrentlyLiveInDubai(offer, nowMs = Date.now(), visitorExpiries) {
  if (offer.isActive === false) return false;
  if ("isPublished" in offer && offer.isPublished === false) {
    return false;
  }
  if (offer.status && !["active", "scheduled"].includes(offer.status)) {
    return false;
  }
  if (typeof offer.maxTotalUses === "number" && offer.maxTotalUses >= 1 && (offer.currentUses ?? 0) >= offer.maxTotalUses) {
    return false;
  }
  const startMs = parseDubaiTimestampMs(offer.startAt || offer.startDate || null, "start");
  if (startMs !== null && nowMs < startMs) {
    return false;
  }
  const endMs = parseDubaiTimestampMs(offer.endAt || offer.expiryDate || null, "end");
  if (endMs !== null && nowMs >= endMs) {
    return false;
  }
  if (offer.countdownMode === "evergreen_visitor" && visitorExpiries) {
    const visitorExp = visitorExpiries[offer.id];
    if (visitorExp) {
      const visitorExpMs = Date.parse(visitorExp);
      if (!Number.isNaN(visitorExpMs) && nowMs >= visitorExpMs) {
        return false;
      }
    }
  }
  return true;
}
function diagnoseOfferEligibility(offer, options) {
  const {
    packageId,
    adults,
    children,
    travelDateIso,
    baselineAmountAed,
    privateVehicle = false,
    nowMs = Date.now(),
    visitorExpiries
  } = options;
  if (!isOfferCurrentlyLiveInDubai(offer, nowMs, visitorExpiries)) {
    return { eligible: false, reason: "Offer is inactive, scheduled for later, expired, or fully redeemed." };
  }
  const allowedList = offer.allowedPackageIds && offer.allowedPackageIds.length > 0 ? offer.allowedPackageIds : offer.packageId && offer.packageId !== "all" ? [offer.packageId] : [];
  if (allowedList.length > 0 && !allowedList.includes("all") && !allowedList.includes(packageId)) {
    return { eligible: false, reason: "This offer applies only to selected safari packages." };
  }
  if (offer.excludedPackageIds && offer.excludedPackageIds.includes(packageId)) {
    return { eligible: false, reason: "Selected package is excluded from this promotion." };
  }
  const totalGuests = adults + children;
  if (offer.minAdults && adults < offer.minAdults) {
    return { eligible: false, reason: `Requires at least ${offer.minAdults} adult(s).` };
  }
  if (offer.minGuests && totalGuests < offer.minGuests) {
    return { eligible: false, reason: `Requires at least ${offer.minGuests} total guest(s).` };
  }
  if (typeof offer.maxGuests === "number" && offer.maxGuests > 0 && totalGuests > offer.maxGuests) {
    return { eligible: false, reason: `Valid for groups up to ${offer.maxGuests} guest(s).` };
  }
  if (typeof offer.minBookingAmountAed === "number" && offer.minBookingAmountAed > 0 && typeof baselineAmountAed === "number" && baselineAmountAed < offer.minBookingAmountAed) {
    return {
      eligible: false,
      reason: `Minimum booking value of AED ${offer.minBookingAmountAed.toLocaleString("en-US")} required.`
    };
  }
  if (offer.requirePrivateVehicle && !privateVehicle) {
    return { eligible: false, reason: "Requires a Private 4x4 vehicle upgrade or charter." };
  }
  if (offer.travelDateStart && travelDateIso < offer.travelDateStart) {
    return { eligible: false, reason: `Valid for tour dates starting ${offer.travelDateStart}.` };
  }
  if (offer.travelDateEnd && travelDateIso > offer.travelDateEnd) {
    return { eligible: false, reason: `Valid for tour dates up to ${offer.travelDateEnd}.` };
  }
  if (offer.applicableTravelDays && offer.applicableTravelDays.length > 0) {
    const isoDay = getDubaiIsoWeekday(travelDateIso);
    if (!offer.applicableTravelDays.includes(isoDay)) {
      return { eligible: false, reason: "Not valid on the selected day of the week." };
    }
  }
  return { eligible: true, reason: "Eligible for your selected tour details." };
}
function isOfferEligibleForPackage(offer, packageId, adults, children, travelDateIso, baselineAmountAed, privateVehicle, visitorExpiries) {
  return diagnoseOfferEligibility(offer, {
    packageId,
    adults,
    children,
    travelDateIso,
    baselineAmountAed,
    privateVehicle,
    visitorExpiries
  }).eligible;
}
function getOfferSortPriority(offer) {
  if (typeof offer.priority === "number") {
    return offer.priority;
  }
  switch (offer.offerType) {
    case "bogo_adults":
      return 1;
    case "fixed_amount":
      return 2;
    case "percentage":
      return 3;
    default:
      return 4;
  }
}
function applyOfferDiscountAmount(offer, baselineAdultTotal, baselineChildTotal, ctx) {
  const { isFixedPackage, units, effectiveAdults, discountedChildrenCount, adultSale, childSale } = ctx;
  const offerType = offer.offerType || "percentage";
  const baselineSum = baselineAdultTotal + baselineChildTotal;
  const maxCap = typeof offer.maxDiscountAed === "number" && offer.maxDiscountAed > 0 ? offer.maxDiscountAed : Infinity;
  if (offerType === "bogo_adults" && !isFixedPackage && (offer.bogoEligibleTarget ?? "adults") === "adults") {
    const groupSize = Math.max(2, Math.floor(offer.bogoGroupSize ?? 2));
    const payingAdults = Math.ceil(effectiveAdults / groupSize);
    const freeAdults = Math.max(0, effectiveAdults - payingAdults);
    const unitPromoRate = offer.promoUnitPriceAed !== void 0 && offer.promoUnitPriceAed >= 0 ? offer.promoUnitPriceAed : offer.discountedPriceAed > 0 ? offer.discountedPriceAed : adultSale;
    const rawAdultPayable = payingAdults * unitPromoRate;
    const rawSavings = Math.max(0, baselineAdultTotal - rawAdultPayable);
    const cappedSavings = Math.min(rawSavings, maxCap);
    return {
      payableAdultTotal: Math.max(0, baselineAdultTotal - cappedSavings),
      payableChildTotal: discountedChildrenCount * childSale,
      payingAdults,
      freeAdults
    };
  }
  if (offerType === "percentage") {
    const pct = Math.min(95, Math.max(0, offer.discountPercentage || offer.discountValue || 0));
    if (pct > 0) {
      const rawSavings = Math.round(baselineSum * pct / 100);
      const cappedSavings = Math.min(baselineSum, Math.min(rawSavings, maxCap));
      const adultShare = baselineSum > 0 ? Math.round(cappedSavings * baselineAdultTotal / baselineSum) : 0;
      const childShare = Math.max(0, cappedSavings - adultShare);
      return {
        payableAdultTotal: Math.max(0, baselineAdultTotal - adultShare),
        payableChildTotal: Math.max(0, baselineChildTotal - childShare),
        payingAdults: effectiveAdults,
        freeAdults: 0
      };
    }
  }
  if (offerType === "fixed_amount") {
    const fixedAmt = offer.fixedDiscountAed ?? offer.discountValue ?? 0;
    if (fixedAmt > 0) {
      if (offer.discountScope === "single_guest") {
        const singleUnitCap = isFixedPackage ? baselineAdultTotal : Math.min(adultSale, baselineAdultTotal);
        const cappedSavings2 = Math.max(
          0,
          Math.min(singleUnitCap, Math.min(Math.round(fixedAmt), maxCap))
        );
        return {
          payableAdultTotal: Math.max(0, baselineAdultTotal - cappedSavings2),
          payableChildTotal: baselineChildTotal,
          payingAdults: effectiveAdults,
          freeAdults: 0
        };
      }
      const cappedSavings = Math.min(baselineSum, Math.min(Math.round(fixedAmt), maxCap));
      const adultShare = Math.min(baselineAdultTotal, cappedSavings);
      const remaining = Math.max(0, cappedSavings - adultShare);
      const childShare = Math.min(baselineChildTotal, remaining);
      return {
        payableAdultTotal: Math.max(0, baselineAdultTotal - adultShare),
        payableChildTotal: Math.max(0, baselineChildTotal - childShare),
        payingAdults: effectiveAdults,
        freeAdults: 0
      };
    }
  }
  if (offerType === "custom") {
    const promoUnit = offer.promoUnitPriceAed ?? offer.discountedPriceAed;
    if (promoUnit > 0) {
      const targetAdultTotal = isFixedPackage ? units * promoUnit : effectiveAdults * promoUnit;
      const rawSavings = Math.max(0, baselineAdultTotal - targetAdultTotal);
      const cappedSavings = Math.min(rawSavings, maxCap);
      return {
        payableAdultTotal: Math.max(0, baselineAdultTotal - cappedSavings),
        payableChildTotal: baselineChildTotal,
        payingAdults: effectiveAdults,
        freeAdults: 0
      };
    }
  }
  return {
    payableAdultTotal: baselineAdultTotal,
    payableChildTotal: baselineChildTotal,
    payingAdults: effectiveAdults,
    freeAdults: 0
  };
}
function calculateBookingPrice(input) {
  const {
    pkg,
    adults: rawAdults,
    children: rawChildren,
    childrenAges = [],
    childPricingDefaults,
    privateVehicle = false,
    addOnIds = [],
    offers = [],
    selectedOfferId = null,
    couponCode = "",
    referenceDateIso = getTodayIsoDate(),
    visitorExpiries
  } = input;
  const adults = Math.max(1, Math.floor(rawAdults || 1));
  const children = Math.max(0, Math.floor(rawChildren || 0));
  const totalGuests = adults + children;
  const minGuests = Math.max(1, pkg.minGuests ?? 1);
  const maxGuests = pkg.maxGuests ?? pkg.maxCapacity ?? 30;
  let guestLimitError = null;
  if (totalGuests < minGuests) {
    guestLimitError = `Minimum ${minGuests} guest(s) required for this package.`;
  } else if (totalGuests > maxGuests) {
    guestLimitError = `Maximum ${maxGuests} guest(s) allowed for this package.`;
  }
  const pkgPricing = calculatePackagePricing(pkg, childPricingDefaults);
  const adultOrig = pkgPricing.originalPrice;
  const adultSale = pkgPricing.finalPrice;
  const childOrig = pkgPricing.childOriginalPrice;
  const childSale = pkgPricing.childFinalPrice;
  const childMinAge = pkgPricing.childMinAge;
  const childFreeMaxAge = pkgPricing.childFreeMaxAge;
  const childMaxAge = childFreeMaxAge;
  const childDiscountPercentage = 0;
  let freeChildrenCount = 0;
  const discountedChildrenCount = 0;
  let overageChildrenAsAdults = 0;
  for (let i = 0; i < children; i += 1) {
    const rawAge = i < childrenAges.length ? childrenAges[i] : childFreeMaxAge + 1;
    const age = Number.isFinite(rawAge) ? Math.max(0, Math.floor(rawAge)) : childFreeMaxAge + 1;
    if (age <= childFreeMaxAge) {
      freeChildrenCount += 1;
    } else {
      overageChildrenAsAdults += 1;
    }
  }
  const effectiveAdults = adults + overageChildrenAsAdults;
  const isFixedPackage = isFixedRatePackage(pkg);
  const isPrivateUpgrade = Boolean(!isFixedPackage && privateVehicle && pkg.privateVehiclePrice);
  let origAdultTotal = 0;
  const origChildTotal = 0;
  let baselineAdultTotal = 0;
  const baselineChildTotal = 0;
  let vehiclesCount = 1;
  if (isFixedPackage) {
    const capacityPerUnit = pkg.includedPersons && pkg.includedPersons > 0 ? pkg.includedPersons : pkg.maxCapacity && pkg.maxCapacity > 0 ? pkg.maxCapacity : 6;
    const units = Math.max(1, Math.ceil(totalGuests / capacityPerUnit));
    vehiclesCount = units;
    origAdultTotal = units * adultOrig;
    baselineAdultTotal = Math.max(0, units * adultSale - (pkg.fixedDiscountAed ?? 0));
  } else if (isPrivateUpgrade && pkg.privateVehiclePrice) {
    const capacityPerPrivateVehicle = pkg.maxCapacity && pkg.maxCapacity > 0 ? pkg.maxCapacity : 6;
    const privateVehiclesNeeded = Math.max(1, Math.ceil(totalGuests / capacityPerPrivateVehicle));
    vehiclesCount = privateVehiclesNeeded;
    origAdultTotal = privateVehiclesNeeded * pkg.privateVehiclePrice;
    baselineAdultTotal = privateVehiclesNeeded * pkg.privateVehiclePrice;
  } else {
    const capacityPerSharedVehicle = pkg.maxCapacity && pkg.maxCapacity > 0 ? pkg.maxCapacity : 6;
    vehiclesCount = Math.max(1, Math.ceil(totalGuests / capacityPerSharedVehicle));
    origAdultTotal = effectiveAdults * adultOrig;
    baselineAdultTotal = Math.max(0, effectiveAdults * adultSale - (pkg.fixedDiscountAed ?? 0));
  }
  const baselineSumBeforePromo = baselineAdultTotal + baselineChildTotal;
  const hasPrivateOrFixedVehicle = isFixedPackage || isPrivateUpgrade;
  const cleanCoupon = couponCode.trim().toUpperCase();
  let appliedOffer = null;
  let couponStatus = "none";
  if (cleanCoupon) {
    const matched = offers.find(
      (o) => o.couponCode && o.couponCode.trim().toUpperCase() === cleanCoupon && isOfferEligibleForPackage(
        o,
        pkg.id,
        effectiveAdults,
        children,
        referenceDateIso,
        baselineSumBeforePromo,
        hasPrivateOrFixedVehicle,
        visitorExpiries
      )
    );
    if (matched) {
      appliedOffer = matched;
      couponStatus = "applied";
    } else {
      couponStatus = "invalid";
    }
  }
  if (!cleanCoupon && !appliedOffer && selectedOfferId) {
    const matched = offers.find(
      (o) => o.id === selectedOfferId && !o.couponCode?.trim() && isOfferEligibleForPackage(
        o,
        pkg.id,
        effectiveAdults,
        children,
        referenceDateIso,
        baselineSumBeforePromo,
        hasPrivateOrFixedVehicle,
        visitorExpiries
      )
    );
    if (matched) appliedOffer = matched;
  }
  if (!cleanCoupon && !appliedOffer) {
    const autoCandidates = offers.filter(
      (o) => (!o.couponCode || o.couponCode.trim() === "") && o.autoApply !== false && isOfferEligibleForPackage(
        o,
        pkg.id,
        effectiveAdults,
        children,
        referenceDateIso,
        baselineSumBeforePromo,
        hasPrivateOrFixedVehicle,
        visitorExpiries
      )
    ).sort((a, b) => getOfferSortPriority(a) - getOfferSortPriority(b));
    if (autoCandidates.length > 0) {
      let bestCandidate = autoCandidates[0];
      let bestSavings = -1;
      for (const cand of autoCandidates) {
        const sim = applyOfferDiscountAmount(cand, baselineAdultTotal, baselineChildTotal, {
          isFixedPackage: isFixedPackage || isPrivateUpgrade,
          units: vehiclesCount,
          effectiveAdults,
          discountedChildrenCount,
          adultSale,
          childSale
        });
        const simSavings = baselineSumBeforePromo - (sim.payableAdultTotal + sim.payableChildTotal);
        if (simSavings > bestSavings) {
          bestSavings = simSavings;
          bestCandidate = cand;
        }
      }
      if (bestSavings > 0) {
        appliedOffer = bestCandidate;
      }
    }
  }
  let payableAdultTotal = baselineAdultTotal;
  let payableChildTotal = baselineChildTotal;
  let payingAdults = isFixedPackage ? totalGuests : effectiveAdults;
  let freeAdults = 0;
  if (appliedOffer) {
    const discounted = applyOfferDiscountAmount(appliedOffer, baselineAdultTotal, baselineChildTotal, {
      isFixedPackage: isFixedPackage || isPrivateUpgrade,
      units: vehiclesCount,
      effectiveAdults,
      discountedChildrenCount,
      adultSale,
      childSale
    });
    payableAdultTotal = discounted.payableAdultTotal;
    payableChildTotal = discounted.payableChildTotal;
    if (!isFixedPackage && !isPrivateUpgrade) {
      payingAdults = discounted.payingAdults;
      freeAdults = discounted.freeAdults;
    }
  }
  const addOnsTotalAed = addOnIds.reduce((sum, addOnId) => {
    const addon = pkg.addOns.find((a) => a.id === addOnId);
    if (!addon) return sum;
    if (addon.id === "private-transfer" && (privateVehicle && pkg.privateVehiclePrice || pkg.pricingModel === "per_vehicle")) {
      return sum;
    }
    const label = addon.unitLabel.toLowerCase();
    if (label.includes("guest") || label.includes("rider") || label.includes("person")) {
      return sum + addon.priceAed * effectiveAdults;
    }
    if (addon.id === "private-transfer") {
      return sum + addon.priceAed * Math.max(1, Math.ceil(totalGuests / 6));
    }
    return sum + addon.priceAed;
  }, 0);
  const originalTotalAed = origAdultTotal + origChildTotal;
  const baselineTotalAed = baselineAdultTotal + baselineChildTotal;
  const afterPromoSubtotal = payableAdultTotal + payableChildTotal;
  const packageDiscountAed = Math.max(0, originalTotalAed - baselineTotalAed);
  const promotionalSavingsAed = Math.max(0, baselineTotalAed - afterPromoSubtotal);
  const totalDiscountAed = Math.max(0, originalTotalAed - afterPromoSubtotal);
  const finalTotalAed = Math.max(0, afterPromoSubtotal + addOnsTotalAed);
  const freeGuests = freeAdults + freeChildrenCount;
  const payingGuests = isFixedPackage || isPrivateUpgrade ? Math.max(0, totalGuests - freeChildrenCount) : payingAdults + discountedChildrenCount;
  const freeChildrenSavingsAed = isFixedPackage || isPrivateUpgrade ? 0 : freeChildrenCount * adultSale;
  return {
    originalTotalAed,
    baselineTotalAed,
    packageDiscountAed,
    promotionalSavingsAed,
    totalDiscountAed,
    adultsTotalAed: payableAdultTotal,
    childrenTotalAed: payableChildTotal,
    addOnsTotalAed,
    finalTotalAed,
    payingAdults,
    freeAdults,
    freeChildrenCount,
    discountedChildrenCount,
    freeChildrenSavingsAed,
    freeGuests,
    payingGuests,
    unitAdultOriginalAed: adultOrig,
    unitAdultSaleAed: adultSale,
    unitChildOriginalAed: childOrig,
    unitChildSaleAed: childSale,
    childMinAge,
    childFreeMaxAge,
    childMaxAge,
    childDiscountPercentage,
    appliedOffer,
    appliedOfferId: appliedOffer?.id || null,
    appliedOfferTitle: appliedOffer?.title || null,
    appliedCouponCode: appliedOffer?.couponCode || null,
    isFixedPackage,
    vehiclesCount,
    guestLimitError,
    couponStatus
  };
}

// src/types/offers.ts
function buildOfferFromScratchData(params) {
  const cleanCode = params.couponCode.trim().toUpperCase();
  const amount = Math.max(1, Math.round(params.discountAed));
  const pkgIds = Array.isArray(params.eligiblePackageIds) ? params.eligiblePackageIds.filter(Boolean) : [];
  return {
    id: `scratch:${params.id}`,
    slug: `scratch-${params.id}`,
    badge: params.badge || `AED ${amount} Off`,
    title: params.title || `AED ${amount} Off One Guest`,
    subtitle: `Choose any safari package and enjoy AED ${amount} off one guest's fare. Additional guests are charged at their regular rates.`,
    description: `Single-guest fixed AED ${amount} coupon deduction applied once per booking.`,
    packageId: pkgIds.length === 1 ? pkgIds[0] : "all",
    packageSlug: "/booking",
    discountPercentage: 0,
    discountType: "fixed_amount",
    offerType: "fixed_amount",
    discountValue: amount,
    fixedDiscountAed: amount,
    discountScope: "single_guest",
    maxDiscountAed: amount,
    originalPriceAed: 0,
    discountedPriceAed: 0,
    expiryDate: params.expiresAt ? params.expiresAt.slice(0, 10) : "2099-12-31",
    couponCode: cleanCode,
    displayPositions: ["booking_auto"],
    status: "active",
    isActive: true,
    priority: 1,
    autoApply: false,
    stackable: false,
    startAt: null,
    endAt: params.expiresAt || null,
    countdownMode: "fixed_deadline",
    countdownDurationValue: null,
    countdownDurationUnit: null,
    timerVersion: 1,
    maxTotalUses: null,
    currentUses: 0,
    perCustomerLimit: 1,
    allowedPackageIds: pkgIds,
    excludedPackageIds: [],
    rules: {
      allowedPackageIds: pkgIds,
      excludedPackageIds: [],
      minAdults: 1,
      minGuests: 1,
      maxGuests: null,
      minBookingAmountAed: 0,
      applicableTravelDays: [],
      travelDateStart: null,
      travelDateEnd: null,
      requirePrivateVehicle: false
    }
  };
}
function applyPackageOverrides(basePackages, overrides) {
  if (!Array.isArray(overrides) || overrides.length === 0) {
    return basePackages;
  }
  const byId = new Map(overrides.map((ov) => [ov.id, ov]));
  return basePackages.map((pkg, idx) => {
    const ov = byId.get(pkg.id);
    if (!ov) return pkg;
    const adultPrice = Math.max(1, Math.round(Number(ov.adultPrice) || pkg.adultPrice));
    const sellingPrice = ov.sellingPrice !== null && ov.sellingPrice !== void 0 && Number(ov.sellingPrice) >= 0 ? Math.round(Number(ov.sellingPrice)) : pkg.sellingPrice;
    const effectiveSale = sellingPrice ?? adultPrice;
    const discountPercentage = adultPrice > 0 && effectiveSale < adultPrice ? Math.max(0, Math.min(90, Math.round((adultPrice - effectiveSale) / adultPrice * 100))) : 0;
    return {
      ...pkg,
      adultPrice,
      sellingPrice,
      privateVehiclePrice: ov.privateVehiclePrice !== null && ov.privateVehiclePrice !== void 0 ? Math.max(0, Math.round(Number(ov.privateVehiclePrice))) || void 0 : pkg.privateVehiclePrice,
      discountPercentage,
      availability: ov.availability || pkg.availability,
      featured: typeof ov.featured === "boolean" ? ov.featured : pkg.featured,
      isPublished: typeof ov.isPublished === "boolean" ? ov.isPublished : pkg.isPublished ?? true,
      sortOrder: Number.isFinite(ov.sortOrder) ? ov.sortOrder : pkg.sortOrder ?? (idx + 1) * 10
    };
  }).sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}
function isValidSafeAssetOrHttpUrl(url) {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

// src/server/offers-service.ts
var VALID_POSITIONS = [
  "announcement_bar",
  "hero_banner",
  "offers_grid",
  "booking_auto",
  "eligibility_checker"
];
var VALID_STATUSES = [
  "draft",
  "scheduled",
  "active",
  "paused",
  "expired",
  "archived"
];
var VALID_DISCOUNT_TYPES = [
  "percentage",
  "fixed_amount",
  "custom",
  "bogo_adults"
];
var VALID_COUNTDOWN_MODES = ["fixed_deadline", "evergreen_visitor"];
var VALID_DURATION_UNITS = ["seconds", "minutes", "hours", "days"];
var STORE_FILE = process.env.VERCEL ? path.resolve("/tmp", ".data", "offers-store.json") : path.resolve(process.cwd(), ".data", "offers-store.json");
function getSessionSecret() {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalThis.__ddstAdminSessionSecret) {
    globalThis.__ddstAdminSessionSecret = crypto2.randomBytes(32).toString("hex");
  }
  return globalThis.__ddstAdminSessionSecret;
}
var storageMode = "local_fallback";
var firestoreAdminInstance = null;
var committedStore = null;
var pendingStore = null;
var mutationContext = new AsyncLocalStorage();
var storeRevision = null;
var lastRefreshMs = 0;
var lastRevisionCheck = 0;
var quotaRetryAt = 0;
var allowLocalStore = () => !process.env.VERCEL && process.env.NODE_ENV !== "production" && process.env.ALLOW_LOCAL_JSON_STORE === "true";
var pendingBroadcast = false;
var lastHydratedAt = null;
var lastInitSummary = null;
var storeQueue = Promise.resolve();
var sseClients = /* @__PURE__ */ new Set();
function emitOffersUpdatedEvent() {
  const payload = `event: offers_updated
data: ${JSON.stringify({ updatedAt: (/* @__PURE__ */ new Date()).toISOString() })}

`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}
function broadcastOffersUpdated() {
  if (mutationContext.getStore() && storageMode === "firestore") {
    pendingBroadcast = true;
    return;
  }
  emitOffersUpdatedEvent();
}
function safeDeepClone(value) {
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(
      JSON.stringify(value, (_k, v) => {
        if (v && typeof v === "object" && typeof v.toDate === "function") {
          try {
            return v.toDate().toISOString();
          } catch {
            return null;
          }
        }
        if (typeof v === "bigint") return Number(v);
        return v;
      })
    );
  }
}
function safeGetBody(req) {
  const raw = req.body;
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}
var warnedMissingScratchCreds = false;
function requireScratchFirestoreDb() {
  const db = getFirebaseAdminFirestore();
  if (!db) {
    const diag = getFirebaseAdminDiagnostics();
    throw new ScratchServiceError(
      "Scratch reward service is temporarily unavailable because Cloud Firestore is not connected. Please verify Firebase Admin environment variables and redeploy.",
      503,
      diag.lastErrorCode || "firestore_unavailable"
    );
  }
  warnedMissingScratchCreds = false;
  return db;
}
function logScratchApiError(req, endpoint, err) {
  const requestId = String(req.headers["x-vercel-id"] || "").trim() || `scr_${crypto2.randomBytes(6).toString("hex")}`;
  const errObj = err;
  const diag = getFirebaseAdminDiagnostics();
  const isExpectedMissingCredsRead = endpoint === "/api/scratch/state" && req.method === "GET" && (errObj?.code === "missing_credentials" || diag.lastErrorCode === "missing_credentials");
  if (isExpectedMissingCredsRead) {
    if (!warnedMissingScratchCreds) {
      warnedMissingScratchCreds = true;
      console.warn(
        `[ScratchAPI] Cloud Firestore credentials are not configured (code=missing_credentials, db=${diag.databaseId}). Returning 503 until Firebase Admin environment variables are set.`
      );
    }
    return requestId;
  }
  console.error(
    JSON.stringify({
      tag: "ScratchAPIError",
      requestId,
      endpoint,
      method: req.method,
      statusCode: resolveErrorHttpStatus(err, 500),
      errorName: errObj?.name || typeof err,
      errorCode: errObj?.code ?? null,
      errorMessage: String(errObj?.message || err || "unknown").slice(0, 500),
      firestoreReady: diag.firestoreReady,
      credentialSource: diag.credentialSource,
      projectIdConfigured: diag.projectIdConfigured,
      databaseId: diag.databaseId,
      firebaseErrorCode: diag.lastErrorCode
    })
  );
  return requestId;
}
function classifyFirestoreErrorForScratch(err) {
  const errObj = err;
  if (!errObj) return null;
  const rawCode = errObj.code;
  const numericCode = typeof rawCode === "number" ? rawCode : typeof rawCode === "string" && /^\d+$/.test(rawCode.trim()) ? Number(rawCode.trim()) : null;
  const stringCode = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  const msg = String(errObj.message || "");
  if (numericCode === 5 || stringCode === "NOT_FOUND" || /\b5 NOT_FOUND\b/i.test(msg)) {
    return {
      status: 503,
      code: "firestore_database_not_found",
      message: "Configured Cloud Firestore database was not found. Please verify FIREBASE_DATABASE_ID matches your Firebase project and that Firestore is enabled."
    };
  }
  if (numericCode === 7 || stringCode === "PERMISSION_DENIED" || /\b7 PERMISSION_DENIED\b/i.test(msg)) {
    return {
      status: 503,
      code: "firestore_permission_denied",
      message: "Firebase Admin service account does not have permission to access Cloud Firestore. Check IAM roles and Firestore API enablement."
    };
  }
  if (numericCode === 16 || stringCode === "UNAUTHENTICATED" || /\b16 UNAUTHENTICATED\b/i.test(msg) || /invalid[_\s-]?grant|decoder routines|ERR_OSSL_/i.test(msg)) {
    return {
      status: 503,
      code: "firestore_unauthenticated",
      message: "Firebase Admin credentials were rejected or invalid. Please regenerate and update FIREBASE_SERVICE_ACCOUNT_JSON (or private key) in environment variables."
    };
  }
  if (numericCode === 9 || stringCode === "FAILED_PRECONDITION" || /\b9 FAILED_PRECONDITION\b/i.test(msg)) {
    return {
      status: 503,
      code: "firestore_failed_precondition",
      message: "Cloud Firestore precondition failed. Verify Firestore is in Native mode and required indexes are ready."
    };
  }
  if (numericCode === 8 || stringCode === "RESOURCE_EXHAUSTED") {
    return {
      status: 429,
      code: "firestore_quota_exceeded",
      message: "Cloud Firestore quota temporarily exceeded. Please try again shortly."
    };
  }
  if (numericCode === 14 || stringCode === "UNAVAILABLE") {
    return {
      status: 503,
      code: "firestore_unavailable",
      message: "Cloud Firestore is temporarily unavailable. Please try again."
    };
  }
  if (numericCode === 4 || stringCode === "DEADLINE_EXCEEDED") {
    return {
      status: 504,
      code: "firestore_timeout",
      message: "Cloud Firestore request timed out. Please try again."
    };
  }
  if (numericCode === 10 || stringCode === "ABORTED") {
    return {
      status: 409,
      code: "firestore_transaction_aborted",
      message: "Scratch reward request conflicted with another update. Please try again."
    };
  }
  if (numericCode === 6 || stringCode === "ALREADY_EXISTS") {
    return {
      status: 409,
      code: "firestore_already_exists",
      message: "A conflicting scratch reward record already exists. Please retry."
    };
  }
  if (numericCode === 3 || stringCode === "INVALID_ARGUMENT") {
    return {
      status: 400,
      code: "firestore_invalid_argument",
      message: "Invalid Cloud Firestore query or data format."
    };
  }
  return null;
}
function sendScratchJsonError(res, req, endpoint, err, fallbackStatus) {
  const requestId = logScratchApiError(req, endpoint, err);
  const isScratchErr = err instanceof ScratchServiceError;
  const firestoreClassified = isScratchErr ? null : classifyFirestoreErrorForScratch(err);
  const status = isScratchErr ? err.statusCode : firestoreClassified ? firestoreClassified.status : resolveErrorHttpStatus(err, fallbackStatus);
  const code = isScratchErr ? err.code : firestoreClassified ? firestoreClassified.code : typeof err?.code === "string" ? String(err.code) : "scratch_request_failed";
  const message = isScratchErr ? err.message : firestoreClassified ? firestoreClassified.message : sanitizeServerErrorMessage(err, "Unable to process scratch reward request. Please try again.");
  if (!res.headersSent) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(status).json({
      error: message,
      code,
      requestId
    });
  }
}
function enqueueStore(fn) {
  const next = storeQueue.then(fn, fn);
  storeQueue = next.catch(() => void 0);
  return next;
}
function withStoreLock(fn, additionalWrites) {
  return enqueueStore(async () => {
    await refreshStore();
    return mutationContext.run(true, async () => {
      const previous = committedStore;
      pendingStore = null;
      pendingBroadcast = false;
      try {
        const result = await fn();
        if (storageMode === "firestore" && firestoreAdminInstance && pendingStore && previous) {
          const ops = computeStoreFirestoreDiff(
            previous,
            pendingStore,
            aggregateCustomersFromBookings
          );
          try {
            storeRevision = await commitFirestoreOps(
              firestoreAdminInstance,
              ops,
              storeRevision,
              additionalWrites ? (tx) => additionalWrites(tx, result) : void 0
            );
          } catch (err) {
            if (err instanceof ScratchServiceError || err instanceof FirestorePersistenceError) throw err;
            console.error("[FirestorePersistError]", err?.code || "unavailable");
            throw new FirestorePersistenceError("Database could not save this request. Please try again.");
          }
          committedStore = pendingStore;
          publicUntil = 0;
          if (additionalWrites) lastRefreshMs = 0;
        }
        if (pendingBroadcast) emitOffersUpdatedEvent();
        return result;
      } catch (err) {
        committedStore = previous;
        lastRefreshMs = 0;
        throw err;
      } finally {
        pendingStore = null;
        pendingBroadcast = false;
      }
    });
  });
}
function mapLegacyOfferToDynamic(o, index) {
  const packageId = o.packageId || "all";
  return {
    id: o.id,
    slug: o.id,
    badge: o.badge,
    title: o.title,
    subtitle: o.subtitle,
    description: o.subtitle,
    packageId,
    packageSlug: o.packageSlug || "/packages",
    discountPercentage: o.discountPercentage,
    discountValue: o.offerType === "fixed_amount" ? o.fixedDiscountAed ?? 0 : o.offerType === "custom" ? o.promoUnitPriceAed ?? o.discountedPriceAed : o.discountPercentage,
    discountType: o.offerType || "percentage",
    maxDiscountAed: o.maxDiscountAed ?? null,
    fixedDiscountAed: o.fixedDiscountAed,
    promoUnitPriceAed: o.promoUnitPriceAed,
    originalPriceAed: o.originalPriceAed,
    discountedPriceAed: o.discountedPriceAed,
    expiryDate: o.expiryDate || "2026-12-31",
    startDate: o.startDate,
    couponCode: o.couponCode,
    bannerImageUrl: o.bannerImageUrl ?? null,
    ctaLabel: "Claim Offer & Book",
    ctaUrl: null,
    displayPositions: o.displayPositions ?? ["offers_grid", "booking_auto", "eligibility_checker"],
    status: o.isActive ? "active" : "paused",
    isActive: Boolean(o.isActive),
    priority: (index + 1) * 10,
    autoApply: Boolean(!o.couponCode),
    stackable: false,
    startAt: o.startDate ? `${o.startDate}T00:00:00+04:00` : null,
    endAt: o.expiryDate ? `${o.expiryDate}T23:59:59+04:00` : null,
    countdownMode: o.countdownMode || "fixed_deadline",
    countdownDurationValue: o.countdownDurationValue ?? null,
    countdownDurationUnit: o.countdownDurationUnit ?? null,
    timerVersion: o.timerVersion ?? 1,
    maxTotalUses: null,
    currentUses: 0,
    perCustomerLimit: 1,
    rules: {
      allowedPackageIds: packageId === "all" ? [] : [packageId],
      excludedPackageIds: [],
      minAdults: o.minAdults ?? 1,
      minGuests: o.minGuests ?? 1,
      maxGuests: o.maxGuests ?? null,
      minBookingAmountAed: o.minBookingAmountAed ?? 0,
      applicableTravelDays: o.applicableTravelDays ?? [],
      travelDateStart: o.travelDateStart ?? null,
      travelDateEnd: o.travelDateEnd ?? null,
      requirePrivateVehicle: Boolean(o.requirePrivateVehicle)
    },
    allowedPackageIds: packageId === "all" ? [] : [packageId],
    excludedPackageIds: [],
    minAdults: o.minAdults ?? 1,
    minGuests: o.minGuests ?? 1,
    maxGuests: o.maxGuests ?? null,
    minBookingAmountAed: o.minBookingAmountAed ?? 0,
    applicableTravelDays: o.applicableTravelDays ?? [],
    travelDateStart: o.travelDateStart ?? null,
    travelDateEnd: o.travelDateEnd ?? null,
    requirePrivateVehicle: Boolean(o.requirePrivateVehicle),
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function defaultPromotionSettings() {
  return {
    promoSectionEnabled: true,
    featuredOfferId: null,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function defaultScratchSettings() {
  return {
    isEnabled: true,
    popupDelaySeconds: 3,
    expiryMinutes: 10,
    dailyScratchLimit: 1,
    soundEnabled: true,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function defaultScratchRewards() {
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  return [
    {
      id: "scr-aed10",
      title: "AED 10 Off Any Safari",
      badge: "Welcome Gift",
      couponCode: "LAHBAB10",
      discountAed: 10,
      weight: 40,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 10,
      createdAt: nowIso,
      updatedAt: nowIso
    },
    {
      id: "scr-aed20",
      title: "AED 20 Off Red Dunes",
      badge: "Golden Bonus",
      couponCode: "DUNES20",
      discountAed: 20,
      weight: 30,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 20,
      createdAt: nowIso,
      updatedAt: nowIso
    },
    {
      id: "scr-aed35",
      title: "AED 35 Off Safari Fare",
      badge: "Explorer Pass",
      couponCode: "SAFARI35",
      discountAed: 35,
      weight: 20,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 30,
      createdAt: nowIso,
      updatedAt: nowIso
    },
    {
      id: "scr-aed50",
      title: "AED 50 VIP Desert Treat",
      badge: "Grand Jackpot",
      couponCode: "GOLD50",
      discountAed: 50,
      weight: 10,
      eligiblePackageIds: [],
      isActive: true,
      maxTotalUses: null,
      currentUses: 0,
      sortOrder: 40,
      createdAt: nowIso,
      updatedAt: nowIso
    }
  ];
}
function buildDefaultStore() {
  return {
    offers: CONFIGURED_OFFERS.map((o, idx) => mapLegacyOfferToDynamic(o, idx)),
    redemptions: [],
    analyticsEvents: [],
    promotionSettings: defaultPromotionSettings(),
    visitorTimers: [],
    testimonials: [],
    reviews: [],
    scratchSettings: defaultScratchSettings(),
    scratchRewards: defaultScratchRewards(),
    scratchClaims: [],
    scratchRedemptions: [],
    bookings: [],
    supportInquiries: [],
    packageOverrides: [],
    siteSettings: {},
    notifications: [],
    paymentRecords: [],
    galleryItems: GALLERY_LIST.map((item, idx) => ({
      ...item,
      sortOrder: (idx + 1) * 10,
      isPublished: true
    })),
    activityLogs: [],
    supportConversations: [],
    adminCredential: null
  };
}
function readLocalFallbackFile() {
  if (!fs.existsSync(STORE_FILE)) {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    const initial = buildDefaultStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const defaults = buildDefaultStore();
    return {
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
      analyticsEvents: Array.isArray(parsed.analyticsEvents) ? parsed.analyticsEvents : [],
      promotionSettings: parsed.promotionSettings && typeof parsed.promotionSettings === "object" ? {
        promoSectionEnabled: parsed.promotionSettings.promoSectionEnabled !== false,
        featuredOfferId: parsed.promotionSettings.featuredOfferId ?? null,
        updatedAt: parsed.promotionSettings.updatedAt
      } : defaults.promotionSettings,
      visitorTimers: Array.isArray(parsed.visitorTimers) ? parsed.visitorTimers : [],
      testimonials: Array.isArray(parsed.testimonials) ? parsed.testimonials : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      scratchSettings: parsed.scratchSettings && typeof parsed.scratchSettings === "object" ? {
        isEnabled: parsed.scratchSettings.isEnabled !== false,
        popupDelaySeconds: Math.min(60, Math.max(0, Number(parsed.scratchSettings.popupDelaySeconds ?? 3))),
        expiryMinutes: Math.min(1440, Math.max(1, Number(parsed.scratchSettings.expiryMinutes ?? 10))),
        dailyScratchLimit: Math.min(20, Math.max(1, Number(parsed.scratchSettings.dailyScratchLimit ?? 1))),
        soundEnabled: parsed.scratchSettings.soundEnabled !== false,
        updatedAt: parsed.scratchSettings.updatedAt
      } : defaults.scratchSettings,
      scratchRewards: Array.isArray(parsed.scratchRewards) && parsed.scratchRewards.length > 0 ? parsed.scratchRewards : defaults.scratchRewards,
      scratchClaims: Array.isArray(parsed.scratchClaims) ? parsed.scratchClaims : [],
      scratchRedemptions: Array.isArray(parsed.scratchRedemptions) ? parsed.scratchRedemptions : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      supportInquiries: Array.isArray(parsed.supportInquiries) ? parsed.supportInquiries : [],
      packageOverrides: Array.isArray(parsed.packageOverrides) ? parsed.packageOverrides : [],
      siteSettings: parsed.siteSettings && typeof parsed.siteSettings === "object" ? parsed.siteSettings : {},
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      paymentRecords: Array.isArray(parsed.paymentRecords) ? parsed.paymentRecords : [],
      galleryItems: Array.isArray(parsed.galleryItems) && parsed.galleryItems.length > 0 ? parsed.galleryItems : defaults.galleryItems,
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      supportConversations: Array.isArray(parsed.supportConversations) ? parsed.supportConversations : [],
      adminCredential: parsed.adminCredential ?? null
    };
  } catch {
    return buildDefaultStore();
  }
}
async function refreshStore(forceRefresh = false) {
  const db = getFirebaseAdminFirestore();
  if (!db && allowLocalStore()) {
    storageMode = "local_fallback";
    firestoreAdminInstance = null;
    committedStore = null;
    readLocalFallbackFile();
    return { storageMode, lastHydratedAt: null };
  }
  if (!db) throw new FirestorePersistenceError("Database is temporarily unavailable. Please try again.");
  try {
    const now = Date.now();
    if (now < quotaRetryAt) throw new FirestorePersistenceError("Database is temporarily unavailable. Please try again.");
    const warm = committedStore && firestoreAdminInstance === db && lastRefreshMs > 0;
    if (!forceRefresh && warm && now - lastRevisionCheck < 3e3) return { storageMode, lastHydratedAt };
    const current = await readStoreRevision(db);
    lastRevisionCheck = now;
    if (!forceRefresh && committedStore && firestoreAdminInstance === db && current === storeRevision && Date.now() - lastRefreshMs < 6e5) {
      return { storageMode, lastHydratedAt };
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const before = attempt === 0 ? current : await readStoreRevision(db);
      const defaults = buildDefaultStore();
      const { state, missingDefaults } = await hydrateStoreFromFirestore(db, defaults);
      const after = await readStoreRevision(db);
      if (before !== after) continue;
      const initRes = await ensureFirestoreDefaults(db, missingDefaults, defaults);
      if (initRes.createdCount) {
        lastInitSummary = { initializedAt: (/* @__PURE__ */ new Date()).toISOString(), ...initRes };
      }
      firestoreAdminInstance = db;
      storageMode = "firestore";
      committedStore = { ...state, adminCredential: null };
      storeRevision = after;
      lastRefreshMs = Date.now();
      lastHydratedAt = (/* @__PURE__ */ new Date()).toISOString();
      return { storageMode, lastHydratedAt };
    }
    throw new FirestoreStoreConflictError();
  } catch (err) {
    lastRefreshMs = 0;
    if (Number(err?.code) === 8) quotaRetryAt = Date.now() + 6e4;
    console.error("[Persistence] Firestore refresh failed:", err?.code || "unavailable");
    if (err instanceof FirestorePersistenceError) throw err;
    throw new FirestorePersistenceError("Database is temporarily unavailable. Please try again.");
  }
}
function initializePersistenceStore(forceRefresh = false) {
  return enqueueStore(() => refreshStore(forceRefresh));
}
var publicContext = new AsyncLocalStorage();
var publicRead;
var publicUntil = 0;
async function publicSnapshot(db) {
  if (publicRead && Date.now() < publicUntil) return publicRead;
  if (Date.now() < quotaRetryAt) throw new Error("Database unavailable");
  const defaults = buildDefaultStore();
  publicUntil = Date.now() + 3e4;
  publicRead = hydrateStoreFromFirestore(db, defaults, true).then(({ state }) => ({ ...state, adminCredential: null })).catch((error) => {
    publicUntil = 0;
    if (Number(error?.code) === 8) quotaRetryAt = Date.now() + 6e4;
    throw error;
  });
  return publicRead;
}
function readLocalStore() {
  const view = publicContext.getStore();
  if (view && !mutationContext.getStore()) return safeDeepClone(view);
  if (storageMode === "firestore" && committedStore) {
    return safeDeepClone(mutationContext.getStore() && pendingStore ? pendingStore : committedStore);
  }
  if (allowLocalStore()) return readLocalFallbackFile();
  throw new FirestorePersistenceError("Database is temporarily unavailable. Please try again.");
}
function writeLocalStore(store) {
  if (storageMode === "firestore" && mutationContext.getStore()) {
    pendingStore = safeDeepClone(store);
    return;
  }
  if (!allowLocalStore()) throw new FirestorePersistenceError("Database is temporarily unavailable. Please try again.");
  fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
  const tmpFile = `${STORE_FILE}.${crypto2.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), "utf-8");
  fs.renameSync(tmpFile, STORE_FILE);
}
function syncDynamicOfferFields(offer) {
  const pkg = SAFARI_PACKAGES.find((p) => p.id === offer.packageId) || SAFARI_PACKAGES.find((p) => offer.rules.allowedPackageIds.includes(p.id)) || SAFARI_PACKAGES[0];
  const isLiveStatus = offer.status === "active" || offer.status === "scheduled";
  const rules = {
    allowedPackageIds: Array.isArray(offer.rules?.allowedPackageIds) ? offer.rules.allowedPackageIds : [],
    excludedPackageIds: Array.isArray(offer.rules?.excludedPackageIds) ? offer.rules.excludedPackageIds : [],
    minAdults: Math.max(1, Number(offer.rules?.minAdults) || 1),
    minGuests: Math.max(1, Number(offer.rules?.minGuests) || 1),
    maxGuests: offer.rules?.maxGuests !== null && offer.rules?.maxGuests !== void 0 ? Math.max(1, Number(offer.rules.maxGuests)) : null,
    minBookingAmountAed: Math.max(0, Number(offer.rules?.minBookingAmountAed) || 0),
    applicableTravelDays: Array.isArray(offer.rules?.applicableTravelDays) ? offer.rules.applicableTravelDays.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7) : [],
    travelDateStart: offer.rules?.travelDateStart || null,
    travelDateEnd: offer.rules?.travelDateEnd || null,
    requirePrivateVehicle: Boolean(offer.rules?.requirePrivateVehicle)
  };
  const targetPkgId = offer.packageId || (rules.allowedPackageIds.length === 1 ? rules.allowedPackageIds[0] : "all");
  const pkgRates = pkg ? calculatePackagePricing(pkg) : null;
  const computedOrig = typeof offer.originalPriceAed === "number" && offer.originalPriceAed > 0 ? offer.originalPriceAed : pkgRates ? pkgRates.originalPrice : 0;
  const computedBase = typeof offer.originalPriceAed === "number" && offer.originalPriceAed > 0 ? offer.originalPriceAed : pkgRates ? pkgRates.finalPrice : computedOrig;
  let computedDiscountedPrice = offer.discountedPriceAed ?? computedBase;
  let computedPct = offer.discountPercentage ?? 0;
  if (offer.discountType === "percentage") {
    computedPct = Math.min(95, Math.max(0, Number(offer.discountValue) || 0));
    const baseForCalc = pkgRates && !offer.originalPriceAed ? pkgRates.finalPrice : computedBase;
    computedDiscountedPrice = Math.max(0, Math.round(baseForCalc * (1 - computedPct / 100)));
  } else if (offer.discountType === "fixed_amount") {
    const fixedAmt = Math.max(0, Number(offer.discountValue) || 0);
    const baseForCalc = pkgRates && !offer.originalPriceAed ? pkgRates.finalPrice : computedBase;
    computedDiscountedPrice = Math.max(0, baseForCalc - fixedAmt);
    computedPct = baseForCalc > 0 ? Math.min(95, Math.round(fixedAmt / baseForCalc * 100)) : 0;
  } else if (offer.discountType === "custom") {
    const promo = Number(offer.promoUnitPriceAed ?? offer.discountedPriceAed ?? offer.discountValue) || computedBase;
    computedDiscountedPrice = promo;
    computedPct = computedOrig > 0 ? Math.max(0, Math.min(95, Math.round((computedOrig - promo) / computedOrig * 100))) : 0;
  }
  return {
    ...offer,
    packageId: targetPkgId,
    packageSlug: offer.packageSlug || (pkg ? pkg.routePath : "/packages"),
    discountPercentage: computedPct,
    fixedDiscountAed: offer.discountType === "fixed_amount" ? Number(offer.discountValue) || 0 : void 0,
    promoUnitPriceAed: offer.discountType === "custom" ? Number(offer.promoUnitPriceAed ?? offer.discountedPriceAed ?? offer.discountValue) || void 0 : offer.promoUnitPriceAed,
    originalPriceAed: offer.originalPriceAed || computedOrig,
    discountedPriceAed: computedDiscountedPrice,
    expiryDate: offer.endAt ? getDubaiDateIso(new Date(offer.endAt)) : offer.expiryDate || "2099-12-31",
    startDate: offer.startAt ? getDubaiDateIso(new Date(offer.startAt)) : void 0,
    countdownMode: VALID_COUNTDOWN_MODES.includes(offer.countdownMode) ? offer.countdownMode : "fixed_deadline",
    countdownDurationValue: offer.countdownDurationValue && offer.countdownDurationValue >= 1 ? Math.floor(offer.countdownDurationValue) : null,
    countdownDurationUnit: offer.countdownDurationUnit && VALID_DURATION_UNITS.includes(offer.countdownDurationUnit) ? offer.countdownDurationUnit : null,
    timerVersion: Math.max(1, Math.floor(Number(offer.timerVersion) || 1)),
    isActive: isLiveStatus,
    offerType: offer.discountType,
    stackable: false,
    rules,
    allowedPackageIds: rules.allowedPackageIds,
    excludedPackageIds: rules.excludedPackageIds,
    minAdults: rules.minAdults,
    minGuests: rules.minGuests,
    maxGuests: rules.maxGuests,
    minBookingAmountAed: rules.minBookingAmountAed,
    applicableTravelDays: rules.applicableTravelDays,
    travelDateStart: rules.travelDateStart,
    travelDateEnd: rules.travelDateEnd,
    requirePrivateVehicle: rules.requirePrivateVehicle
  };
}
function validateOfferPayload(raw, existing) {
  const title = typeof raw.title === "string" ? raw.title.trim() : existing?.title || "";
  if (title.length < 2 || title.length > 160) {
    throw new Error("Offer title must be between 2 and 160 characters.");
  }
  const subtitle = typeof raw.subtitle === "string" ? raw.subtitle.trim().slice(0, 280) : existing?.subtitle || "";
  const description = typeof raw.description === "string" ? raw.description.trim().slice(0, 2e3) : existing?.description || subtitle;
  const badge = typeof raw.badge === "string" ? raw.badge.trim().slice(0, 80) : existing?.badge || "Special Offer";
  const discountType = VALID_DISCOUNT_TYPES.includes(raw.discountType) ? raw.discountType : existing?.discountType || "percentage";
  const discountValue = Number(raw.discountValue ?? existing?.discountValue ?? 0);
  if (!Number.isFinite(discountValue) || discountValue < 0) {
    throw new Error("Discount value must be zero or positive.");
  }
  if (discountType === "percentage" && discountValue > 95) {
    throw new Error("Percentage discount cannot exceed 95%.");
  }
  const maxDiscountAed = raw.maxDiscountAed === "" || raw.maxDiscountAed === null || raw.maxDiscountAed === void 0 ? null : Number(raw.maxDiscountAed);
  if (maxDiscountAed !== null && (!Number.isFinite(maxDiscountAed) || maxDiscountAed < 0)) {
    throw new Error("Maximum discount cap must be a valid non-negative AED amount.");
  }
  const rawStatus = raw.status ?? existing?.status ?? "draft";
  const status = VALID_STATUSES.includes(rawStatus) ? rawStatus : "draft";
  const priority = Math.min(
    1e4,
    Math.max(0, Math.round(Number(raw.priority ?? existing?.priority ?? 100) || 100))
  );
  const bannerImageUrl = typeof raw.bannerImageUrl === "string" ? raw.bannerImageUrl.trim() || null : existing?.bannerImageUrl ?? null;
  if (!isValidSafeAssetOrHttpUrl(bannerImageUrl)) {
    throw new Error("Banner image URL must be a valid https://, http://, or site-relative / path.");
  }
  const ctaLabel = typeof raw.ctaLabel === "string" && raw.ctaLabel.trim() ? raw.ctaLabel.trim().slice(0, 60) : existing?.ctaLabel || "Claim Offer & Book";
  const ctaUrl = typeof raw.ctaUrl === "string" ? raw.ctaUrl.trim() || null : existing?.ctaUrl ?? null;
  if (!isValidSafeAssetOrHttpUrl(ctaUrl)) {
    throw new Error("CTA URL must be a valid URL or site-relative path.");
  }
  const rawPositions = Array.isArray(raw.displayPositions) ? raw.displayPositions.filter(
    (p) => VALID_POSITIONS.includes(p)
  ) : existing?.displayPositions || ["offers_grid"];
  const displayPositions = rawPositions.length > 0 ? Array.from(new Set(rawPositions)) : ["offers_grid"];
  const countdownMode = VALID_COUNTDOWN_MODES.includes(
    raw.countdownMode
  ) ? raw.countdownMode : existing?.countdownMode || "fixed_deadline";
  const rawDurVal = raw.countdownDurationValue !== void 0 ? raw.countdownDurationValue : existing?.countdownDurationValue;
  const countdownDurationValue = rawDurVal === "" || rawDurVal === null || rawDurVal === void 0 ? null : Math.max(1, Math.floor(Number(rawDurVal) || 0));
  const rawDurUnit = raw.countdownDurationUnit !== void 0 ? raw.countdownDurationUnit : existing?.countdownDurationUnit;
  const countdownDurationUnit = typeof rawDurUnit === "string" && VALID_DURATION_UNITS.includes(rawDurUnit) ? rawDurUnit : null;
  if (countdownMode === "evergreen_visitor" && (!countdownDurationValue || !countdownDurationUnit)) {
    throw new Error("Per-visitor timed offers require a valid countdown duration and unit.");
  }
  const startAtRaw = raw.startAt !== void 0 ? raw.startAt : existing?.startAt;
  const endAtRaw = raw.endAt !== void 0 ? raw.endAt : existing?.endAt;
  const startAt = typeof startAtRaw === "string" && startAtRaw.trim() ? new Date(parseDubaiTimestampMs(startAtRaw, "start") || Date.now()).toISOString() : null;
  let endAt = typeof endAtRaw === "string" && endAtRaw.trim() ? new Date(parseDubaiTimestampMs(endAtRaw, "end") || Date.now()).toISOString() : null;
  if (countdownMode === "fixed_deadline" && raw.applyDurationToFixedEnd === true && countdownDurationValue && countdownDurationUnit) {
    const startBaseMs = startAt ? Math.max(Date.now(), Date.parse(startAt)) : Date.now();
    endAt = new Date(startBaseMs + durationToMs(countdownDurationValue, countdownDurationUnit)).toISOString();
  }
  if (startAt && endAt && Date.parse(endAt) <= Date.parse(startAt)) {
    throw new Error("Offer end date/time must be after the start date/time in Dubai time.");
  }
  const baseVersion = existing?.timerVersion ?? 1;
  const timerVersion = raw.resetVisitorTimers === true ? baseVersion + 1 : Math.max(1, Math.floor(Number(raw.timerVersion ?? baseVersion) || 1));
  const explicitOrigPrice = raw.originalPriceAed !== "" && raw.originalPriceAed !== null && raw.originalPriceAed !== void 0 ? Math.max(0, Number(raw.originalPriceAed) || 0) : existing?.originalPriceAed || 0;
  const explicitDiscPrice = raw.discountedPriceAed !== "" && raw.discountedPriceAed !== null && raw.discountedPriceAed !== void 0 ? Math.max(0, Number(raw.discountedPriceAed) || 0) : existing?.discountedPriceAed || 0;
  const maxTotalUses = raw.maxTotalUses === "" || raw.maxTotalUses === null || raw.maxTotalUses === void 0 ? null : Math.max(1, Math.floor(Number(raw.maxTotalUses)));
  const perCustomerLimit = Math.min(
    50,
    Math.max(1, Math.floor(Number(raw.perCustomerLimit ?? existing?.perCustomerLimit ?? 1) || 1))
  );
  const couponRaw = typeof raw.couponCode === "string" ? raw.couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") : existing?.couponCode || "";
  if (couponRaw && (couponRaw.length < 3 || couponRaw.length > 40)) {
    throw new Error("Promo code must be 3 to 40 alphanumeric characters.");
  }
  const rawRules = raw.rules && typeof raw.rules === "object" ? raw.rules : {};
  const allowedPackageIds = Array.isArray(rawRules.allowedPackageIds) ? rawRules.allowedPackageIds.map(String).filter(Boolean) : existing?.rules?.allowedPackageIds || [];
  const excludedPackageIds = Array.isArray(rawRules.excludedPackageIds) ? rawRules.excludedPackageIds.map(String).filter(Boolean) : existing?.rules?.excludedPackageIds || [];
  const minAdults = Math.max(1, Math.floor(Number(rawRules.minAdults ?? existing?.rules?.minAdults ?? 1) || 1));
  const minGuests = Math.max(1, Math.floor(Number(rawRules.minGuests ?? existing?.rules?.minGuests ?? 1) || 1));
  const maxGuests = rawRules.maxGuests === "" || rawRules.maxGuests === null || rawRules.maxGuests === void 0 ? null : Math.max(minGuests, Math.floor(Number(rawRules.maxGuests)));
  const minBookingAmountAed = Math.max(
    0,
    Number(rawRules.minBookingAmountAed ?? existing?.rules?.minBookingAmountAed ?? 0) || 0
  );
  const applicableTravelDays = Array.isArray(rawRules.applicableTravelDays) ? rawRules.applicableTravelDays.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 7) : existing?.rules?.applicableTravelDays || [];
  const travelDateStart = typeof rawRules.travelDateStart === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawRules.travelDateStart) ? rawRules.travelDateStart : null;
  const travelDateEnd = typeof rawRules.travelDateEnd === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawRules.travelDateEnd) ? rawRules.travelDateEnd : null;
  if (travelDateStart && travelDateEnd && travelDateEnd < travelDateStart) {
    throw new Error("Travel end date cannot be earlier than travel start date.");
  }
  const targetPackageId = typeof raw.packageId === "string" && raw.packageId.trim() ? raw.packageId.trim() : allowedPackageIds.length === 1 ? allowedPackageIds[0] : "all";
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const baseOffer = {
    id: existing?.id || `offer-${crypto2.randomBytes(5).toString("hex")}`,
    slug: existing?.slug || `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}-${crypto2.randomBytes(2).toString("hex")}`,
    badge,
    title,
    subtitle,
    description,
    packageId: targetPackageId,
    packageSlug: SAFARI_PACKAGES.find((p) => p.id === targetPackageId)?.routePath || existing?.packageSlug || "/packages",
    discountType,
    discountValue,
    discountPercentage: discountType === "percentage" ? discountValue : 0,
    maxDiscountAed,
    promoUnitPriceAed: discountType === "custom" ? Number(raw.promoUnitPriceAed ?? (explicitDiscPrice > 0 ? explicitDiscPrice : discountValue)) : void 0,
    originalPriceAed: explicitOrigPrice,
    discountedPriceAed: explicitDiscPrice,
    expiryDate: endAt ? getDubaiDateIso(new Date(endAt)) : "2099-12-31",
    couponCode: couponRaw || void 0,
    bannerImageUrl,
    ctaLabel,
    ctaUrl,
    displayPositions,
    status,
    priority,
    autoApply: raw.autoApply !== void 0 ? Boolean(raw.autoApply) : !couponRaw,
    stackable: false,
    startAt,
    endAt,
    countdownMode,
    countdownDurationValue,
    countdownDurationUnit,
    timerVersion,
    maxTotalUses,
    currentUses: existing?.currentUses ?? 0,
    perCustomerLimit,
    rules: {
      allowedPackageIds,
      excludedPackageIds,
      minAdults,
      minGuests,
      maxGuests,
      minBookingAmountAed,
      applicableTravelDays,
      travelDateStart,
      travelDateEnd,
      requirePrivateVehicle: Boolean(
        rawRules.requirePrivateVehicle ?? existing?.rules?.requirePrivateVehicle
      )
    },
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso
  };
  return syncDynamicOfferFields(baseOffer);
}
async function fetchAllOffersFromDataSource() {
  const store = readLocalStore();
  return store.offers.map(syncDynamicOfferFields).sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
}
function parseCookies(cookieHeader) {
  if (!cookieHeader) return {};
  const out = {};
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}
function sanitizeVisitorKey(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!/^[A-Za-z0-9_-]{8,96}$/.test(trimmed)) return null;
  return trimmed;
}
function resolveVisitorKey(req, res, explicit) {
  const cookies = parseCookies(req.headers.cookie);
  const body = safeGetBody(req);
  const cookieKey = sanitizeVisitorKey(cookies["ddst_vid"]);
  const explicitKey = sanitizeVisitorKey(explicit ?? body.visitorKey ?? req.query?.visitorKey);
  const chosen = cookieKey || explicitKey || `v_${crypto2.randomBytes(16).toString("hex")}`;
  if (res && !res.headersSent && cookieKey !== chosen) {
    const secureSuffix = isSecureRequest(req) ? "; Secure" : "";
    res.setHeader(
      "Set-Cookie",
      `ddst_vid=${encodeURIComponent(chosen)}; Path=/; Max-Age=31536000; SameSite=Lax${secureSuffix}`
    );
  }
  return chosen;
}
function timersToExpiryMap(timers) {
  const out = {};
  for (const [offerId, rec] of Object.entries(timers)) {
    if (rec?.expiresAt) {
      out[offerId] = rec.expiresAt;
    }
  }
  return out;
}
async function getPromotionSettings() {
  const store = readLocalStore();
  return store.promotionSettings || defaultPromotionSettings();
}
async function updatePromotionSettings(payload, adminUserId) {
  const current = await getPromotionSettings();
  const next = {
    promoSectionEnabled: typeof payload.promoSectionEnabled === "boolean" ? payload.promoSectionEnabled : current.promoSectionEnabled,
    featuredOfferId: payload.featuredOfferId === void 0 ? current.featuredOfferId : typeof payload.featuredOfferId === "string" && payload.featuredOfferId.trim() ? payload.featuredOfferId.trim() : null,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  return withStoreLock(async () => {
    const store = readLocalStore();
    store.promotionSettings = next;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}
async function getOrCreateVisitorOfferTimers(visitorKey, targetOfferIds) {
  const cleanKey = sanitizeVisitorKey(visitorKey);
  if (!cleanKey) return {};
  const allOffers = await fetchAllOffersFromDataSource();
  const nowMs = Date.now();
  const evergreenOffers = allOffers.filter((offer) => {
    if (offer.countdownMode !== "evergreen_visitor") return false;
    if (!offer.countdownDurationValue || !offer.countdownDurationUnit) return false;
    if (targetOfferIds && targetOfferIds.length > 0 && !targetOfferIds.includes(offer.id)) {
      return false;
    }
    return isOfferCurrentlyLiveInDubai(offer, nowMs);
  });
  if (evergreenOffers.length === 0) return {};
  return withStoreLock(async () => {
    const store = readLocalStore();
    let mutated = false;
    const result = {};
    const checkNowMs = Date.now();
    for (const offer of evergreenOffers) {
      const ver = offer.timerVersion ?? 1;
      const existing = store.visitorTimers.find(
        (t) => t.visitorKey === cleanKey && t.offerId === offer.id && t.timerVersion === ver
      );
      if (existing) {
        result[offer.id] = {
          offerId: offer.id,
          timerVersion: ver,
          startedAt: existing.startedAt,
          expiresAt: existing.expiresAt,
          expired: checkNowMs >= Date.parse(existing.expiresAt)
        };
      } else {
        const durMs = durationToMs(
          offer.countdownDurationValue || 1,
          offer.countdownDurationUnit || "hours"
        );
        const capEndMs = parseDubaiTimestampMs(offer.endAt || null, "end");
        const rawEndMs = checkNowMs + Math.max(1e3, durMs);
        const finalEndMs = capEndMs !== null ? Math.min(rawEndMs, capEndMs) : rawEndMs;
        const startedAt = new Date(checkNowMs).toISOString();
        const expiresAt = new Date(finalEndMs).toISOString();
        store.visitorTimers.push({
          visitorKey: cleanKey,
          offerId: offer.id,
          timerVersion: ver,
          startedAt,
          expiresAt
        });
        mutated = true;
        result[offer.id] = {
          offerId: offer.id,
          timerVersion: ver,
          startedAt,
          expiresAt,
          expired: checkNowMs >= finalEndMs
        };
      }
    }
    if (mutated) {
      if (store.visitorTimers.length > 5e3) {
        store.visitorTimers = store.visitorTimers.slice(-5e3);
      }
      writeLocalStore(store);
    }
    return result;
  });
}
async function getPublicActiveOffers(visitorExpiries) {
  const all = await fetchAllOffersFromDataSource();
  const nowMs = Date.now();
  return all.filter((offer) => isOfferCurrentlyLiveInDubai(offer, nowMs, visitorExpiries));
}
async function getAdminAllOffers() {
  const all = await fetchAllOffersFromDataSource();
  const nowMs = Date.now();
  return all.map((offer) => {
    const endMs = parseDubaiTimestampMs(offer.endAt, "end");
    if ((offer.status === "active" || offer.status === "scheduled") && endMs !== null && nowMs >= endMs) {
      return { ...offer, status: "expired" };
    }
    return offer;
  });
}
function validateTestimonialPayload(raw, existing) {
  const customerName = typeof raw.customerName === "string" ? raw.customerName.trim() : existing?.customerName || "";
  if (customerName.length < 2 || customerName.length > 80) {
    throw new Error("Customer name must be between 2 and 80 characters.");
  }
  const customerLocation = typeof raw.customerLocation === "string" ? raw.customerLocation.trim().slice(0, 80) : existing?.customerLocation || "";
  const packageId = typeof raw.packageId === "string" && raw.packageId.trim() ? raw.packageId.trim().slice(0, 80) : existing?.packageId ?? null;
  const matchedPkg = packageId ? SAFARI_PACKAGES.find((p) => p.id === packageId) : void 0;
  const packageName = typeof raw.packageName === "string" && raw.packageName.trim() ? raw.packageName.trim().slice(0, 120) : matchedPkg?.name || existing?.packageName || "";
  const travelDate = typeof raw.travelDate === "string" && raw.travelDate.trim() ? raw.travelDate.trim().slice(0, 40) : existing?.travelDate ?? null;
  const rating = Math.min(
    5,
    Math.max(1, Math.round(Number(raw.rating ?? existing?.rating ?? 5) || 5))
  );
  const quote = typeof raw.quote === "string" ? raw.quote.trim() : existing?.quote || "";
  if (quote.length < 10 || quote.length > 600) {
    throw new Error("Testimonial quote must be between 10 and 600 characters.");
  }
  const sortOrder = Math.min(
    1e4,
    Math.max(0, Math.round(Number(raw.sortOrder ?? existing?.sortOrder ?? 100) || 100))
  );
  const isPublished = typeof raw.isPublished === "boolean" ? raw.isPublished : existing?.isPublished ?? true;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: existing?.id || `tm-${crypto2.randomBytes(5).toString("hex")}`,
    customerName,
    customerLocation,
    packageId,
    packageName,
    travelDate,
    rating,
    quote,
    sortOrder,
    isPublished,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso
  };
}
async function getPublicTestimonials() {
  const store = readLocalStore();
  return [...store.testimonials].filter((t) => t.isPublished !== false).sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}
async function getAdminAllTestimonials() {
  const store = readLocalStore();
  return [...store.testimonials].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}
async function upsertTestimonialRecord(payload, existingId, adminUserId) {
  return withStoreLock(async () => {
    const store = readLocalStore();
    const existing = existingId ? store.testimonials.find((t) => t.id === existingId) : void 0;
    if (existingId && !existing) throw new Error("Testimonial not found.");
    const validated = validateTestimonialPayload(payload, existing);
    if (existing) {
      store.testimonials = store.testimonials.map(
        (t) => t.id === validated.id ? validated : t
      );
    } else {
      store.testimonials.push(validated);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
    return validated;
  });
}
async function toggleTestimonialPublishedRecord(id, isPublished) {
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.testimonials.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error("Testimonial not found.");
    store.testimonials[idx] = {
      ...store.testimonials[idx],
      isPublished,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    writeLocalStore(store);
    broadcastOffersUpdated();
    return store.testimonials[idx];
  });
}
async function deleteTestimonialRecord(id) {
  await withStoreLock(async () => {
    const store = readLocalStore();
    store.testimonials = store.testimonials.filter((t) => t.id !== id);
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
}
async function upsertOfferRecord(payload, existingId, adminUserId) {
  return withStoreLock(async () => {
    const store = readLocalStore();
    const existing = existingId ? store.offers.find((o) => o.id === existingId) : void 0;
    if (existingId && !existing) {
      throw new Error("Offer not found");
    }
    const validated = validateOfferPayload(payload, existing);
    if (validated.couponCode) {
      const conflict = store.offers.find(
        (o) => o.id !== validated.id && o.couponCode && o.couponCode.toUpperCase() === validated.couponCode.toUpperCase()
      );
      if (conflict) {
        throw new Error(`Promo code "${validated.couponCode}" is already assigned to "${conflict.title}".`);
      }
    }
    if (existing) {
      store.offers = store.offers.map((o) => o.id === validated.id ? validated : o);
    } else {
      store.offers.unshift(validated);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
    return validated;
  });
}
async function updateOfferStatusRecord(offerId, status) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error("Invalid offer status.");
  }
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.offers.findIndex((o) => o.id === offerId);
    if (idx === -1) throw new Error("Offer not found");
    const updated = syncDynamicOfferFields({
      ...store.offers[idx],
      status,
      isActive: status === "active" || status === "scheduled",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    store.offers[idx] = updated;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return updated;
  });
}
async function duplicateOfferRecord(offerId) {
  const all = await fetchAllOffersFromDataSource();
  const source = all.find((o) => o.id === offerId);
  if (!source) throw new Error("Offer not found");
  const duplicatedPayload = {
    ...source,
    title: `${source.title} (Copy)`.slice(0, 160),
    status: "draft",
    couponCode: source.couponCode ? `${source.couponCode.slice(0, 32)}COPY` : "",
    rules: { ...source.rules }
  };
  delete duplicatedPayload.id;
  delete duplicatedPayload.slug;
  delete duplicatedPayload.currentUses;
  return upsertOfferRecord(duplicatedPayload);
}
async function deleteOfferRecord(offerId) {
  await withStoreLock(async () => {
    const store = readLocalStore();
    const hasRedemptions = store.redemptions.some((r) => r.offerId === offerId);
    if (hasRedemptions) {
      store.offers = store.offers.map(
        (o) => o.id === offerId ? syncDynamicOfferFields({ ...o, status: "archived", isActive: false }) : o
      );
    } else {
      store.offers = store.offers.filter((o) => o.id !== offerId);
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
}
async function updateScratchSettings(payload, _adminUserId) {
  const db = requireScratchFirestoreDb();
  const next = await updateScratchSettingsInFirestore(
    db,
    payload,
    defaultScratchSettings(),
    defaultScratchRewards()
  );
  broadcastOffersUpdated();
  return next;
}
function validateScratchRewardPayload(raw, existing) {
  const title = typeof raw.title === "string" ? raw.title.trim() : existing?.title || "";
  if (title.length < 2 || title.length > 120) {
    throw new ScratchServiceError("Reward title must be between 2 and 120 characters.", 400, "invalid_title");
  }
  const badge = typeof raw.badge === "string" && raw.badge.trim() ? raw.badge.trim().slice(0, 60) : existing?.badge || "Desert Reward";
  const couponCode = (typeof raw.couponCode === "string" ? raw.couponCode : existing?.couponCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (couponCode.length < 3 || couponCode.length > 32) {
    throw new ScratchServiceError("Coupon code must be 3 to 32 alphanumeric characters.", 400, "invalid_coupon_code");
  }
  const discountAed = Math.round(Number(raw.discountAed ?? existing?.discountAed ?? 0));
  if (!Number.isFinite(discountAed) || discountAed < 1 || discountAed > 5e3) {
    throw new ScratchServiceError("Fixed AED discount must be between 1 and 5000.", 400, "invalid_discount");
  }
  const rawWeight = Number(raw.weight ?? existing?.weight ?? 25);
  const weight = Number.isFinite(rawWeight) ? Math.min(1e3, Math.max(1, Math.round(rawWeight))) : 25;
  const eligiblePackageIds = Array.isArray(raw.eligiblePackageIds) ? raw.eligiblePackageIds.map(String).filter(Boolean) : existing?.eligiblePackageIds || [];
  const isActive = typeof raw.isActive === "boolean" ? raw.isActive : existing?.isActive ?? true;
  const rawMaxUses = Number(raw.maxTotalUses);
  const maxTotalUses = raw.maxTotalUses === "" || raw.maxTotalUses === null || raw.maxTotalUses === void 0 || !Number.isFinite(rawMaxUses) ? null : Math.max(1, Math.round(rawMaxUses));
  const rawSort = Number(raw.sortOrder ?? existing?.sortOrder ?? 100);
  const sortOrder = Number.isFinite(rawSort) ? Math.max(0, Math.round(rawSort)) : 100;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  return {
    id: existing?.id || `scr-${crypto2.randomBytes(4).toString("hex")}`,
    title,
    badge,
    couponCode,
    discountAed,
    weight,
    eligiblePackageIds,
    isActive,
    maxTotalUses,
    currentUses: existing?.currentUses ?? 0,
    sortOrder,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso
  };
}
async function upsertScratchReward(payload, existingId, _adminUserId) {
  const db = requireScratchFirestoreDb();
  let existing;
  if (existingId) {
    const all = await getScratchRewardsFromFirestore(db, defaultScratchSettings(), defaultScratchRewards());
    existing = all.find((r) => r.id === existingId);
    if (!existing) {
      throw new ScratchServiceError("Scratch reward not found.", 404, "reward_not_found");
    }
  }
  const validated = validateScratchRewardPayload(payload, existing);
  const saved = await upsertScratchRewardInFirestore(db, validated, existingId);
  broadcastOffersUpdated();
  return saved;
}
async function deleteScratchReward(rewardId) {
  const db = requireScratchFirestoreDb();
  await deleteScratchRewardInFirestore(db, rewardId);
  broadcastOffersUpdated();
}
async function getScratchPublicState(visitorKey) {
  const db = requireScratchFirestoreDb();
  const cleanKey = sanitizeVisitorKey(visitorKey) || "server_anonymous";
  return getScratchPublicStateFromFirestore(
    db,
    cleanKey,
    defaultScratchSettings(),
    defaultScratchRewards()
  );
}
async function revealScratchReward(visitorKey) {
  const db = requireScratchFirestoreDb();
  const cleanKey = sanitizeVisitorKey(visitorKey);
  if (!cleanKey) {
    throw new ScratchServiceError(
      "Valid visitor session is required to reveal a scratch reward.",
      400,
      "invalid_visitor_key"
    );
  }
  return revealScratchRewardInFirestore(
    db,
    cleanKey,
    defaultScratchSettings(),
    defaultScratchRewards()
  );
}
async function resolveScratchCouponMatch(cleanCoupon, visitorKey) {
  if (!cleanCoupon) {
    return { offer: null, claim: null, reward: null, errorReason: null };
  }
  const db = getFirebaseAdminFirestore();
  if (!db) {
    return { offer: null, claim: null, reward: null, errorReason: null };
  }
  const found = await findScratchCouponInFirestore(db, cleanCoupon, visitorKey);
  if (found.errorReason || !found.reward) {
    return {
      offer: null,
      claim: found.claim,
      reward: found.reward,
      errorReason: found.errorReason
    };
  }
  return {
    offer: buildOfferFromScratchData({
      id: found.reward.id,
      title: found.reward.title,
      badge: found.reward.badge,
      couponCode: found.claim?.uniqueCode || found.reward.couponCode,
      discountAed: found.reward.discountAed,
      eligiblePackageIds: found.reward.eligiblePackageIds,
      expiresAt: found.claim?.expiresAt || null
    }),
    claim: found.claim,
    reward: found.reward,
    errorReason: null
  };
}
async function getScratchAdminOverview() {
  const db = requireScratchFirestoreDb();
  return getScratchAdminOverviewFromFirestore(
    db,
    defaultScratchSettings(),
    defaultScratchRewards(),
    maskIdentifier
  );
}
async function validateOfferSelection(params) {
  const effectivePackages = await getEffectivePackages();
  const pkg = effectivePackages.find((p) => p.id === params.packageId || p.slug === params.packageId);
  if (!pkg || pkg.isPublished === false) {
    throw new Error("Selected safari package was not found.");
  }
  assertBookingQuantities(params.adults, params.children, 0, params.privateVehicle);
  const adults = Math.max(1, Math.floor(Number(params.adults) || 1));
  const children = Math.max(0, Math.floor(Number(params.children) || 0));
  const travelDate = params.travelDate && /^\d{4}-\d{2}-\d{2}$/.test(params.travelDate) ? params.travelDate : getDubaiDateIso();
  const privateVehicle = Boolean(params.privateVehicle);
  const couponCode = String(params.couponCode || "").trim().toUpperCase();
  if (couponCode.length > 128) throw new Error("Invalid coupon code.");
  const offerId = params.offerId || null;
  const visitorTimers = params.visitorKey ? await getOrCreateVisitorOfferTimers(params.visitorKey) : {};
  const visitorExpiries = timersToExpiryMap(visitorTimers);
  const allOffers = await fetchAllOffersFromDataSource();
  const liveOffers = allOffers.filter(
    (o) => isOfferCurrentlyLiveInDubai(o, Date.now(), visitorExpiries)
  );
  const scratchMatch = couponCode ? await resolveScratchCouponMatch(couponCode, params.visitorKey) : { offer: null, claim: null, reward: null, errorReason: null };
  const effectiveOffers = scratchMatch.offer ? [scratchMatch.offer, ...liveOffers] : liveOffers;
  const childPricingDefaults = await getWebsiteSettings();
  const pricing = calculateBookingPrice({
    pkg,
    childPricingDefaults,
    adults,
    children,
    childrenAges: Array.isArray(params.childrenAges) ? params.childrenAges : [],
    privateVehicle,
    addOnIds: Array.isArray(params.addOnIds) ? [...new Set(params.addOnIds)] : [],
    offers: effectiveOffers,
    selectedOfferId: offerId,
    couponCode,
    referenceDateIso: travelDate,
    visitorExpiries
  });
  const matchedDynamic = pricing.appliedOffer ? effectiveOffers.find((o) => o.id === pricing.appliedOffer.id) || null : null;
  const candidateOffers = liveOffers.filter((o) => {
    const diag = diagnoseOfferEligibility(o, {
      packageId: pkg.id,
      adults,
      children,
      travelDateIso: travelDate,
      baselineAmountAed: pricing.baselineTotalAed,
      privateVehicle: pricing.isFixedPackage || privateVehicle,
      visitorExpiries
    });
    return diag.eligible;
  }).map((cand) => {
    const sim = calculateBookingPrice({
      pkg,
      childPricingDefaults,
      adults,
      children,
      childrenAges: Array.isArray(params.childrenAges) ? params.childrenAges : [],
      privateVehicle,
      addOnIds: Array.isArray(params.addOnIds) ? [...new Set(params.addOnIds)] : [],
      offers: [cand],
      selectedOfferId: cand.id,
      couponCode: cand.couponCode || "",
      referenceDateIso: travelDate,
      visitorExpiries
    });
    return {
      offer: cand,
      savingsAed: sim.promotionalSavingsAed,
      finalTotalAed: sim.finalTotalAed
    };
  }).filter((item) => item.savingsAed > 0).sort((a, b) => b.savingsAed - a.savingsAed);
  let reason = "No promotional discount applies to these criteria yet.";
  if (couponCode && scratchMatch.errorReason) {
    reason = scratchMatch.errorReason;
  } else if (couponCode && pricing.couponStatus === "invalid") {
    if (scratchMatch.offer) {
      reason = diagnoseOfferEligibility(scratchMatch.offer, {
        packageId: pkg.id,
        adults,
        children,
        travelDateIso: travelDate,
        baselineAmountAed: pricing.baselineTotalAed,
        privateVehicle: pricing.isFixedPackage || privateVehicle,
        visitorExpiries
      }).reason;
    } else {
      const couponOffer = allOffers.find(
        (o) => o.couponCode && o.couponCode.toUpperCase() === couponCode
      );
      if (couponOffer) {
        const rec = visitorTimers[couponOffer.id];
        if (couponOffer.countdownMode === "evergreen_visitor" && rec?.expired) {
          reason = "Your limited-time offer countdown has expired and this promo code is no longer active.";
        } else {
          reason = diagnoseOfferEligibility(couponOffer, {
            packageId: pkg.id,
            adults,
            children,
            travelDateIso: travelDate,
            baselineAmountAed: pricing.baselineTotalAed,
            privateVehicle: pricing.isFixedPackage || privateVehicle,
            visitorExpiries
          }).reason;
        }
      } else {
        reason = `Promo code "${couponCode}" is invalid, inactive, or expired in Dubai time.`;
      }
    }
  } else if (matchedDynamic && pricing.promotionalSavingsAed > 0) {
    reason = matchedDynamic.discountScope === "single_guest" ? `Coupon applied: AED ${pricing.promotionalSavingsAed.toLocaleString("en-US")} off one guest's fare.` : `Eligible: "${matchedDynamic.title}" saves AED ${pricing.promotionalSavingsAed.toLocaleString("en-US")}.`;
  } else if (offerId) {
    const target = allOffers.find((o) => o.id === offerId);
    if (target) {
      const rec = visitorTimers[target.id];
      if (target.countdownMode === "evergreen_visitor" && rec?.expired) {
        reason = "Your personal limited-time offer countdown has expired.";
      } else {
        reason = diagnoseOfferEligibility(target, {
          packageId: pkg.id,
          adults,
          children,
          travelDateIso: travelDate,
          baselineAmountAed: pricing.baselineTotalAed,
          privateVehicle: pricing.isFixedPackage || privateVehicle,
          visitorExpiries
        }).reason;
      }
    }
  }
  return {
    eligible: Boolean(
      matchedDynamic && pricing.promotionalSavingsAed > 0 && pricing.couponStatus !== "invalid" && !scratchMatch.errorReason
    ),
    reason,
    couponStatus: scratchMatch.errorReason ? "invalid" : pricing.couponStatus,
    appliedOffer: scratchMatch.errorReason ? null : matchedDynamic,
    savingsAed: scratchMatch.errorReason ? 0 : pricing.promotionalSavingsAed,
    originalTotalAed: pricing.originalTotalAed + pricing.addOnsTotalAed,
    baselineTotalAed: pricing.baselineTotalAed + pricing.addOnsTotalAed,
    finalTotalAed: scratchMatch.errorReason ? pricing.baselineTotalAed + pricing.addOnsTotalAed : pricing.finalTotalAed,
    evaluatedAtDubai: `${getDubaiDateIso()} (Asia/Dubai)`,
    candidateOffers
  };
}
function applyBookingOffer(store, offerId, booking, baselineAmountAed, visitorExpiries) {
  const index = store.offers.findIndex((item) => item.id === offerId);
  if (index < 0) throw new Error("Offer not found.");
  const offer = syncDynamicOfferFields(store.offers[index]);
  if (!isOfferCurrentlyLiveInDubai(offer, Date.now(), visitorExpiries)) {
    throw new Error("Offer has expired, is paused, or reached its usage limit.");
  }
  const customerIdentifier = normalizeCustomerPhoneKey(booking.customerPhone) || booking.customerEmail.toLowerCase();
  const used = store.redemptions.filter((r) => r.offerId === offer.id && r.status === "applied" && (normalizeCustomerPhoneKey(r.customerIdentifier) || r.customerIdentifier.toLowerCase()) === customerIdentifier).length;
  if (used >= (offer.perCustomerLimit ?? 1)) throw new Error("Per-customer redemption limit reached for this offer.");
  const redeemedAt = (/* @__PURE__ */ new Date()).toISOString();
  store.redemptions.unshift({
    id: crypto2.randomUUID(),
    offerId: offer.id,
    offerTitle: offer.title,
    couponCode: booking.couponCode,
    bookingReference: booking.bookingReference,
    customerIdentifier,
    customerEmail: booking.customerEmail || null,
    packageId: booking.packageId,
    travelDate: booking.travelDate,
    adults: booking.adults,
    children: booking.smallChildren,
    originalAmountAed: baselineAmountAed,
    discountAmountAed: booking.promoDiscountAed,
    finalAmountAed: booking.finalAmountAed,
    status: "applied",
    redeemedAt
  });
  store.offers[index] = syncDynamicOfferFields({ ...offer, currentUses: (offer.currentUses ?? 0) + 1, updatedAt: redeemedAt });
}
async function recordOfferAnalyticsEvent(params) {
  const validTypes = ["impression", "click", "eligibility_check", "checkout_apply"];
  if (!validTypes.includes(params.eventType)) return;
  await withStoreLock(async () => {
    const store = readLocalStore();
    if (!store.offers.some((o) => o.id === params.offerId)) return;
    store.analyticsEvents.push({
      id: crypto2.randomUUID(),
      offerId: params.offerId,
      eventType: params.eventType,
      position: params.position,
      packageId: params.packageId,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (store.analyticsEvents.length > 5e3) {
      store.analyticsEvents = store.analyticsEvents.slice(-5e3);
    }
    writeLocalStore(store);
  });
}
async function getAdminAnalyticsDashboard() {
  const allOffers = await getAdminAllOffers();
  let redemptions = [];
  let events = [];
  const store = readLocalStore();
  redemptions = store.redemptions.slice(0, 100).map((r) => ({
    ...r,
    customerIdentifier: maskIdentifier(r.customerIdentifier),
    customerEmail: r.customerEmail ? maskIdentifier(r.customerEmail) : null
  }));
  events = store.analyticsEvents;
  const rows = allOffers.map((offer) => {
    const offerEvents = events.filter((e) => e.offerId === offer.id);
    const impressions = offerEvents.filter((e) => e.eventType === "impression").length;
    const clicks = offerEvents.filter((e) => e.eventType === "click").length;
    const eligibilityChecks = offerEvents.filter((e) => e.eventType === "eligibility_check").length;
    const offerRedemptions = redemptions.filter((r) => r.offerId === offer.id && r.status === "applied");
    const totalDiscountAed = offerRedemptions.reduce((sum, r) => sum + r.discountAmountAed, 0);
    const totalRevenueAed = offerRedemptions.reduce((sum, r) => sum + r.finalAmountAed, 0);
    const denom = Math.max(impressions, clicks, offerRedemptions.length);
    const conversionRatePct = denom > 0 ? Number((offerRedemptions.length / denom * 100).toFixed(1)) : 0;
    return {
      offerId: offer.id,
      title: offer.title,
      status: offer.status,
      impressions,
      clicks,
      eligibilityChecks,
      redemptions: offerRedemptions.length,
      currentUses: offer.currentUses,
      maxTotalUses: offer.maxTotalUses,
      totalDiscountAed,
      totalRevenueAed,
      conversionRatePct
    };
  });
  const activeOffers = allOffers.filter((o) => isOfferCurrentlyLiveInDubai(o)).length;
  const scheduledOffers = allOffers.filter((o) => o.status === "scheduled").length;
  const pausedOrDraftOffers = allOffers.filter((o) => ["paused", "draft", "expired"].includes(o.status)).length;
  return {
    summary: {
      activeOffers,
      scheduledOffers,
      pausedOrDraftOffers,
      totalRedemptions: redemptions.filter((r) => r.status === "applied").length,
      totalDiscountAed: rows.reduce((s, r) => s + r.totalDiscountAed, 0),
      totalImpressions: rows.reduce((s, r) => s + r.impressions, 0),
      totalClicks: rows.reduce((s, r) => s + r.clicks, 0)
    },
    offers: rows,
    recentRedemptions: redemptions.slice(0, 30)
  };
}
function maskIdentifier(val) {
  const s = val.trim();
  if (s.length <= 4) return "****";
  if (s.includes("@")) {
    const [local, domain] = s.split("@");
    return `${local.slice(0, 2)}***@${domain}`;
  }
  return `${s.slice(0, 3)}****${s.slice(-2)}`;
}
function signLocalAdminToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto2.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifyLocalAdminToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto2.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto2.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    if (!payload || Date.now() > payload.exp) return null;
    return { sub: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}
var ADMIN_AUTH_WINDOW_MS = 15 * 60 * 1e3;
var ADMIN_AUTH_LOCKOUT_MS = 15 * 60 * 1e3;
var ADMIN_AUTH_MAX_ATTEMPTS = 5;
var adminAuthAttemptMap = /* @__PURE__ */ new Map();
var revokedAdminTokenHashes = /* @__PURE__ */ new Map();
function hashBearerToken(token) {
  return crypto2.createHash("sha256").update(token).digest("hex");
}
function revokeAdminBearerToken(token) {
  const trimmed = token.trim();
  if (!trimmed) return;
  const now = Date.now();
  for (const [hash, exp] of revokedAdminTokenHashes.entries()) {
    if (exp <= now) revokedAdminTokenHashes.delete(hash);
  }
  revokedAdminTokenHashes.set(hashBearerToken(trimmed), now + 24 * 60 * 60 * 1e3);
}
function isAdminBearerTokenRevoked(token) {
  const trimmed = token.trim();
  if (!trimmed) return true;
  const hash = hashBearerToken(trimmed);
  const exp = revokedAdminTokenHashes.get(hash);
  if (!exp) return false;
  if (Date.now() > exp) {
    revokedAdminTokenHashes.delete(hash);
    return false;
  }
  return true;
}
function getAuthAttemptKeys(clientIp, email) {
  const cleanIp = (clientIp || "unknown").trim().slice(0, 80);
  const keys = [`ip:${cleanIp}`];
  const cleanEmail = String(email || "").trim().toLowerCase().slice(0, 160);
  if (cleanEmail) {
    keys.push(`ip_email:${cleanIp}:${cleanEmail}`);
  }
  return keys;
}
function pruneAuthAttemptMap(now) {
  if (adminAuthAttemptMap.size < 500) return;
  for (const [k, bucket] of adminAuthAttemptMap.entries()) {
    if (bucket.lockedUntilMs <= now && now - bucket.windowStartMs > ADMIN_AUTH_WINDOW_MS) {
      adminAuthAttemptMap.delete(k);
    }
  }
}
function checkAdminAuthRateLimit(clientIp, email) {
  const now = Date.now();
  pruneAuthAttemptMap(now);
  let maxRetryMs = 0;
  for (const key of getAuthAttemptKeys(clientIp, email)) {
    const bucket = adminAuthAttemptMap.get(key);
    if (!bucket) continue;
    if (bucket.lockedUntilMs > now) {
      maxRetryMs = Math.max(maxRetryMs, bucket.lockedUntilMs - now);
    } else if (now - bucket.windowStartMs > ADMIN_AUTH_WINDOW_MS) {
      adminAuthAttemptMap.delete(key);
    }
  }
  return {
    limited: maxRetryMs > 0,
    retryAfterSeconds: maxRetryMs > 0 ? Math.max(1, Math.ceil(maxRetryMs / 1e3)) : 0
  };
}
function recordAdminAuthFailure(clientIp, email) {
  const now = Date.now();
  pruneAuthAttemptMap(now);
  let maxRetryMs = 0;
  for (const key of getAuthAttemptKeys(clientIp, email)) {
    const existing = adminAuthAttemptMap.get(key);
    if (!existing || existing.lockedUntilMs <= now && now - existing.windowStartMs > ADMIN_AUTH_WINDOW_MS) {
      adminAuthAttemptMap.set(key, {
        count: 1,
        windowStartMs: now,
        lockedUntilMs: 0
      });
      continue;
    }
    if (existing.lockedUntilMs > now) {
      maxRetryMs = Math.max(maxRetryMs, existing.lockedUntilMs - now);
      continue;
    }
    existing.count += 1;
    if (existing.count >= ADMIN_AUTH_MAX_ATTEMPTS) {
      existing.lockedUntilMs = now + ADMIN_AUTH_LOCKOUT_MS;
      maxRetryMs = Math.max(maxRetryMs, ADMIN_AUTH_LOCKOUT_MS);
    }
  }
  return {
    limited: maxRetryMs > 0,
    retryAfterSeconds: maxRetryMs > 0 ? Math.max(1, Math.ceil(maxRetryMs / 1e3)) : 0
  };
}
function clearAdminAuthRateLimit(clientIp, email) {
  for (const key of getAuthAttemptKeys(clientIp, email)) {
    adminAuthAttemptMap.delete(key);
  }
}
function resolveErrorHttpStatus(err, fallback) {
  if (err instanceof ScratchServiceError) {
    return err.statusCode;
  }
  if (err instanceof FirestorePersistenceError) {
    return err.statusCode;
  }
  const code = err?.statusCode;
  if (typeof code === "number" && code >= 400 && code <= 599) {
    return code;
  }
  return fallback;
}
function sanitizeServerErrorMessage(err, fallback) {
  const raw = err instanceof Error ? err.message : String(err || "");
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 220) {
    return fallback;
  }
  const sensitivePattern = /(firestore|firebase|permission[-_\s]?denied|unauthenticated|credential|service[_\s]?(account|role)|auth\/|enoent|eacces|econn|stack|syntaxerror|typeerror|referenceerror|sqlite|postgres|admin_passcode|token|secret|node_modules|\/app\/)/i;
  if (sensitivePattern.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}
function getAdminAuthStatus() {
  const tokenVerifyReady = isFirebaseTokenVerificationConfigured();
  return {
    available: tokenVerifyReady && hasFirebaseServerCredentials() || Boolean(allowLocalStore() && process.env.ADMIN_PASSCODE?.trim()),
    mode: tokenVerifyReady ? "firebase" : "local",
    firebaseConfigured: tokenVerifyReady,
    firestoreServerSyncConfigured: hasFirebaseServerCredentials(),
    needsFirstRunSetup: false
  };
}
function verifyLocalAdminLogin(passcode) {
  const envPass = allowLocalStore() ? process.env.ADMIN_PASSCODE?.trim() : void 0;
  const attempt = passcode.trim();
  if (!attempt || !envPass) {
    throw new Error("Invalid email address or password.");
  }
  const aBuf = Buffer.from(attempt);
  const bBuf = Buffer.from(envPass);
  if (aBuf.length !== bBuf.length || !crypto2.timingSafeEqual(aBuf, bBuf)) {
    throw new Error("Invalid email address or password.");
  }
  return {
    token: signLocalAdminToken({
      sub: "env-admin",
      role: "super_admin",
      exp: Date.now() + 24 * 60 * 60 * 1e3
    })
  };
}
async function authenticateAdminRequest(req) {
  const authHeader = req.headers.authorization || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (!token || isAdminBearerTokenRevoked(token)) return null;
  if (isFirebaseTokenVerificationConfigured()) {
    const fbAdmin = await verifyFirebaseAdminToken(token, () => {
      if (!req.res?.headersSent) req.res?.status(503).json({ error: "Firestore temporarily unavailable." });
    });
    if (fbAdmin) {
      return {
        id: fbAdmin.uid,
        email: fbAdmin.email,
        role: fbAdmin.role,
        authMode: "firebase"
      };
    }
  }
  if (allowLocalStore() && process.env.ADMIN_PASSCODE?.trim()) {
    const local = verifyLocalAdminToken(token);
    if (!local) return null;
    return {
      id: local.sub,
      email: "admin@local-preview",
      role: local.role,
      authMode: "local"
    };
  }
  return null;
}
function registerOfferApiRoutes(app) {
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.path.startsWith("/admin")) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    }
    if (req.path.startsWith("/admin/auth/") || req.path === "/admin/workspace" || req.path === "/admin/media" || req.path === "/offers/redeem" || req.path === "/offers/stream" || (req.path === "/scratch/state" || req.path === "/scratch/reveal" || req.path === "/scratch/redeem")) {
      return next();
    }
    if (req.path.startsWith("/admin/") && !/^Bearer\s+\S+$/i.test(req.headers.authorization || "")) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (req.method === "GET" && ["/site/state", "/reviews", "/gallery", "/offers/public"].includes(req.path)) {
      const db = getFirebaseAdminFirestore();
      if (db) {
        void publicSnapshot(db).then((view) => {
          if (req.path === "/offers/public" && view.offers.some((o) => o.countdownMode === "evergreen_visitor")) {
            return initializePersistenceStore().then(() => next());
          }
          if (req.path !== "/offers/public") {
            res.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=30");
          }
          publicContext.run(view, () => next());
        }).catch(() => res.status(503).json({ error: "Database temporarily unavailable.", code: "database_unavailable" }));
        return;
      }
    }
    void initializePersistenceStore().then(() => next()).catch((err) => {
      res.status(resolveErrorHttpStatus(err, 503)).json({
        error: "Database temporarily unavailable. Please try again.",
        code: "database_unavailable"
      });
    });
  });
  app.get("/api/offers/public", async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.query?.visitorKey);
      const [promotionSettings, visitorTimers, testimonials] = await Promise.all([
        getPromotionSettings(),
        getOrCreateVisitorOfferTimers(visitorKey),
        getPublicTestimonials()
      ]);
      const visitorExpiries = timersToExpiryMap(visitorTimers);
      const offers = await getPublicActiveOffers(visitorExpiries);
      res.json({
        offers,
        promotionSettings,
        testimonials,
        visitorTimers,
        visitorKey,
        dubaiDate: getDubaiDateIso(),
        realtimeSource: "sse"
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/offers/visitor-session", async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const offerIds = Array.isArray(req.body?.offerIds) ? req.body.offerIds.map(String).filter(Boolean) : void 0;
      const timers = await getOrCreateVisitorOfferTimers(visitorKey, offerIds);
      res.json({ visitorKey, timers });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/offers/stream", (_req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    res.write(`event: connected
data: ${JSON.stringify({ ok: true })}

`);
    sseClients.add(res);
    const heartbeat = setInterval(() => {
      try {
        res.write(": keepalive\n\n");
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25e3);
    _req.on("close", () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });
  app.post("/api/offers/validate", async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const result = await validateOfferSelection({ ...req.body || {}, visitorKey });
      res.json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/offers/redeem", (_req, res) => {
    res.status(409).json({ error: "Redeem your coupon by submitting a booking.", code: "booking_required" });
  });
  app.post("/api/offers/events", async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.offerId || !body.eventType) {
        return res.status(400).json({ error: "offerId and eventType are required." });
      }
      await recordOfferAnalyticsEvent({
        offerId: String(body.offerId),
        eventType: body.eventType,
        position: body.position ? String(body.position) : void 0,
        packageId: body.packageId ? String(body.packageId) : void 0
      });
      res.status(202).json({ ok: true });
    } catch {
      res.status(202).json({ ok: true });
    }
  });
  app.get("/api/admin/auth/status", (_req, res) => {
    res.json(getAdminAuthStatus());
  });
  app.post("/api/admin/auth/setup", (_req, res) => {
    return res.status(403).json({ error: "Public admin registration is disabled." });
  });
  const ALLOWED_CLIENT_AUTH_STAGES = /* @__PURE__ */ new Set([
    "firebase_signin_failed",
    "firebase_rate_limited",
    "firebase_network_error",
    "client_email_unverified",
    "client_admin_doc_not_found",
    "client_admin_doc_inactive",
    "client_token_refresh_failed",
    "anonymous_user_rejected",
    "no_firebase_user",
    "client_unknown"
  ]);
  const maskEmailHint = (email) => {
    const clean = String(email || "").trim().toLowerCase();
    const at = clean.indexOf("@");
    if (at <= 0) return "none";
    const local = clean.slice(0, at);
    const domain = clean.slice(at + 1);
    return `${local.slice(0, 2)}***@${domain}`;
  };
  const maskUid = (uid) => {
    const clean = String(uid || "").trim();
    if (!clean) return "none";
    return clean.length <= 8 ? `${clean.slice(0, 2)}***` : `${clean.slice(0, 4)}...${clean.slice(-4)}`;
  };
  const logAdminAuthDiagnostic = (payload) => {
    const safeCode = payload.code && /^[a-zA-Z0-9/_-]{1,64}$/.test(payload.code) ? payload.code : void 0;
    const line = JSON.stringify({
      ts: (/* @__PURE__ */ new Date()).toISOString(),
      source: payload.source,
      stage: payload.stage,
      ...safeCode ? { code: safeCode } : {},
      email: maskEmailHint(payload.email || ""),
      ...payload.uid ? { uid: maskUid(payload.uid) } : {},
      ...typeof payload.emailVerified === "boolean" ? { emailVerified: payload.emailVerified } : {},
      ...payload.role ? { role: payload.role } : {}
    });
    const expectedStages = /* @__PURE__ */ new Set([
      "session_verified_firebase",
      "firebase_signin_failed",
      "client_email_unverified",
      "email_unverified"
    ]);
    if (expectedStages.has(payload.stage)) {
      console.info("[AdminAuthDiagnostic]", line);
    } else {
      console.warn("[AdminAuthDiagnostic]", line);
    }
  };
  app.post("/api/admin/auth/precheck", (req, res) => {
    const clientIp = getRequestClientIp(req);
    const email = String(req.body?.email || "").trim().toLowerCase();
    const rate = checkAdminAuthRateLimit(clientIp, email);
    if (rate.limited) {
      logAdminAuthDiagnostic({ source: "server", stage: "rate_limited_precheck", email });
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: "Too many failed sign-in attempts. Please wait a few minutes and try again."
      });
    }
    return res.json({ allowed: true });
  });
  app.post("/api/admin/auth/failure", (req, res) => {
    const clientIp = getRequestClientIp(req);
    const email = String(req.body?.email || "").trim().toLowerCase();
    const rawStage = String(req.body?.stage || "").trim();
    const stage = ALLOWED_CLIENT_AUTH_STAGES.has(rawStage) ? rawStage : "client_unknown";
    const code = String(req.body?.code || "").trim();
    logAdminAuthDiagnostic({ source: "client", stage, code, email });
    const result = recordAdminAuthFailure(clientIp, email);
    if (result.limited) {
      res.setHeader("Retry-After", String(result.retryAfterSeconds));
      return res.status(429).json({
        error: "Too many failed sign-in attempts. Please wait a few minutes and try again."
      });
    }
    return res.status(401).json({ error: "Invalid email address or password." });
  });
  app.post("/api/admin/auth/session", async (req, res) => {
    const clientIp = getRequestClientIp(req);
    const emailHint = String(req.body?.email || "").trim().toLowerCase();
    const rate = checkAdminAuthRateLimit(clientIp, emailHint);
    if (rate.limited) {
      logAdminAuthDiagnostic({ source: "server", stage: "rate_limited_session", email: emailHint });
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: "Too many failed sign-in attempts. Please wait a few minutes and try again."
      });
    }
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match || !match[1].trim()) {
      logAdminAuthDiagnostic({ source: "server", stage: "missing_bearer_token", email: emailHint });
      recordAdminAuthFailure(clientIp, emailHint);
      return res.status(401).json({ error: "Invalid email address or password." });
    }
    const token = match[1].trim();
    if (isAdminBearerTokenRevoked(token)) {
      logAdminAuthDiagnostic({ source: "server", stage: "token_revoked", email: emailHint });
      recordAdminAuthFailure(clientIp, emailHint);
      return res.status(401).json({ error: "Invalid email address or password." });
    }
    if (isFirebaseTokenVerificationConfigured()) {
      let unavailable = false;
      const fbAdmin = await verifyFirebaseAdminToken(token, () => {
        unavailable = true;
      });
      if (unavailable) return res.status(503).json({ error: "Firestore temporarily unavailable. Check quota before retrying." });
      if (fbAdmin) {
        clearAdminAuthRateLimit(clientIp, fbAdmin.email || emailHint);
        logAdminAuthDiagnostic({
          source: "server",
          stage: "session_verified_firebase",
          email: fbAdmin.email || emailHint,
          uid: fbAdmin.uid,
          role: fbAdmin.role,
          emailVerified: true
        });
        return res.json({
          authenticated: true,
          email: fbAdmin.email,
          role: fbAdmin.role
        });
      }
    }
    if (allowLocalStore() && process.env.ADMIN_PASSCODE?.trim()) {
      const local = verifyLocalAdminToken(token);
      if (local) {
        clearAdminAuthRateLimit(clientIp, emailHint);
        return res.json({
          authenticated: true,
          email: "admin@local-preview",
          role: local.role
        });
      }
    }
    logAdminAuthDiagnostic({
      source: "server",
      stage: isFirebaseTokenVerificationConfigured() ? "firebase_token_invalid" : "firebase_not_configured",
      email: emailHint
    });
    const failResult = recordAdminAuthFailure(clientIp, emailHint);
    if (failResult.limited) {
      res.setHeader("Retry-After", String(failResult.retryAfterSeconds));
      return res.status(429).json({
        error: "Too many failed sign-in attempts. Please wait a few minutes and try again."
      });
    }
    return res.status(401).json({ error: "Invalid email address or password." });
  });
  app.post("/api/admin/auth/login", (req, res) => {
    const clientIp = getRequestClientIp(req);
    const emailHint = String(req.body?.email || "").trim().toLowerCase();
    const rate = checkAdminAuthRateLimit(clientIp, emailHint);
    if (rate.limited) {
      res.setHeader("Retry-After", String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: "Too many failed sign-in attempts. Please wait a few minutes and try again."
      });
    }
    try {
      const { token } = verifyLocalAdminLogin(String(req.body?.passcode || ""));
      clearAdminAuthRateLimit(clientIp, emailHint);
      res.json({ token, role: "super_admin" });
    } catch {
      const failResult = recordAdminAuthFailure(clientIp, emailHint);
      if (failResult.limited) {
        res.setHeader("Retry-After", String(failResult.retryAfterSeconds));
        return res.status(429).json({
          error: "Too many failed sign-in attempts. Please wait a few minutes and try again."
        });
      }
      res.status(401).json({ error: "Invalid email address or password." });
    }
  });
  app.post("/api/admin/auth/logout", (req, res) => {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]) {
      revokeAdminBearerToken(match[1]);
    }
    res.json({ ok: true });
  });
  const OFFER_ADMIN_ACTIVITY_COLLECTIONS = /* @__PURE__ */ new Set(["offers", "promotion_settings"]);
  const requireAdminRead = async (req, res, next) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: "Authentication required." });
    }
    req.admin = admin;
    next();
  };
  const requireAdminWrite = async (req, res, next) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (admin.role === "analyst") {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    req.admin = admin;
    next();
  };
  const requireCoreAdminRead = async (req, res, next) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (admin.role === "offer_admin") {
      return res.status(403).json({ error: "You do not have permission to access this resource." });
    }
    req.admin = admin;
    next();
  };
  const requireCoreAdminWrite = async (req, res, next) => {
    const admin = await authenticateAdminRequest(req);
    if (res.headersSent) return;
    if (!admin) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (admin.role === "analyst" || admin.role === "offer_admin") {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    req.admin = admin;
    next();
  };
  app.post("/api/admin/media", requireCoreAdminWrite, uploadAdminImage);
  app.get("/api/admin/workspace", requireAdminRead, async (req, res) => {
    try {
      const actor = req.admin;
      await initializePersistenceStore();
      const common = {
        offers: { offers: await getAdminAllOffers(), dubaiDate: getDubaiDateIso() },
        analytics: await getAdminAnalyticsDashboard(),
        promoSettings: { settings: await getPromotionSettings() }
      };
      if (actor.role === "offer_admin") return res.json(common);
      const store = readLocalStore();
      const settings = await getWebsiteSettings();
      const conversations = [...store.supportConversations || []].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      const scratch = await getScratchAdminOverview().catch(() => null);
      return res.json({
        ...common,
        scratch,
        mediaEnabled: actor.role === "super_admin" && uploadsConfigured(),
        bookings: await getAdminBookingsAndCustomers(),
        support: await getAdminSupportInquiries(),
        packages: { packages: await getEffectivePackages() },
        siteSettings: { settings },
        notifications: await getAdminNotifications(),
        revenue: await getAdminRevenueReport(),
        reviews: await getAdminCustomerReviews(),
        gallery: { gallery: [...store.galleryItems].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)) },
        payments: { payments: [...store.paymentRecords].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) },
        logs: { logs: [...store.activityLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200) },
        supportConvs: {
          conversations,
          supportOnline: settings.supportOnline !== false,
          totalUnreadCount: conversations.reduce((n, c) => n + (Number(c.unreadCount) || (c.unreadByAdmin ? 1 : 0)), 0)
        },
        dbStatus: { storageMode, firebaseConnected: storageMode === "firestore", lastHydratedAt }
      });
    } catch {
      return res.status(503).json({ error: "Workspace temporarily unavailable. Check Firestore usage and refresh." });
    }
  });
  app.get("/api/admin/offers", requireAdminRead, async (_req, res) => {
    try {
      const offers = await getAdminAllOffers();
      res.json({ offers, dubaiDate: getDubaiDateIso() });
    } catch (err) {
      res.status(500).json({ error: sanitizeServerErrorMessage(err, "Unable to load offers.") });
    }
  });
  app.post("/api/admin/offers", requireAdminWrite, async (req, res) => {
    try {
      const admin = req.admin;
      const offer = await upsertOfferRecord(req.body || {}, void 0, admin?.id);
      res.status(201).json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.put("/api/admin/offers/:id", requireAdminWrite, async (req, res) => {
    try {
      const offer = await upsertOfferRecord(req.body || {}, req.params.id);
      res.json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/offers/:id/status", requireAdminWrite, async (req, res) => {
    try {
      const offer = await updateOfferStatusRecord(req.params.id, req.body?.status);
      res.json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/admin/offers/:id/duplicate", requireAdminWrite, async (req, res) => {
    try {
      const offer = await duplicateOfferRecord(req.params.id);
      res.status(201).json({ offer });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.delete("/api/admin/offers/:id", requireAdminWrite, async (req, res) => {
    try {
      await deleteOfferRecord(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/analytics", requireAdminRead, async (_req, res) => {
    try {
      const dashboard = await getAdminAnalyticsDashboard();
      res.json(dashboard);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/settings", requireAdminRead, async (_req, res) => {
    try {
      const settings = await getPromotionSettings();
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.put("/api/admin/settings", requireAdminWrite, async (req, res) => {
    try {
      const admin = req.admin;
      const settings = await updatePromotionSettings(req.body || {}, admin?.id);
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/testimonials", requireCoreAdminRead, async (_req, res) => {
    try {
      const testimonials = await getAdminAllTestimonials();
      res.json({ testimonials });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/admin/testimonials", requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = req.admin;
      const testimonial = await upsertTestimonialRecord(req.body || {}, void 0, admin?.id);
      res.status(201).json({ testimonial });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.put("/api/admin/testimonials/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const testimonial = await upsertTestimonialRecord(req.body || {}, req.params.id);
      res.json({ testimonial });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/testimonials/:id/publish", requireCoreAdminWrite, async (req, res) => {
    try {
      const testimonial = await toggleTestimonialPublishedRecord(
        req.params.id,
        Boolean(req.body?.isPublished)
      );
      res.json({ testimonial });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.delete("/api/admin/testimonials/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      await deleteTestimonialRecord(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/scratch/state", async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.query?.visitorKey);
      const state = await getScratchPublicState(visitorKey);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.json(state);
    } catch (err) {
      sendScratchJsonError(res, req, "/api/scratch/state", err, 500);
    }
  });
  app.post("/api/scratch/reveal", async (req, res) => {
    try {
      const body = safeGetBody(req);
      const visitorKey = resolveVisitorKey(req, res, body.visitorKey);
      const state = await revealScratchReward(visitorKey);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.status(201).json(state);
    } catch (err) {
      sendScratchJsonError(res, req, "/api/scratch/reveal", err, 500);
    }
  });
  app.post("/api/scratch/validate", async (req, res) => {
    try {
      const body = safeGetBody(req);
      const visitorKey = resolveVisitorKey(req, res, body.visitorKey);
      const result = await validateOfferSelection({ ...body, packageId: String(body.packageId || ""), visitorKey });
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.json(result);
    } catch (err) {
      sendScratchJsonError(res, req, "/api/scratch/validate", err, 400);
    }
  });
  app.post("/api/scratch/redeem", (_req, res) => {
    res.status(409).json({ error: "Redeem your coupon by submitting a booking.", code: "booking_required" });
  });
  app.get("/api/admin/scratch", requireCoreAdminRead, async (req, res) => {
    try {
      const overview = await getScratchAdminOverview();
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.json(overview);
    } catch (err) {
      sendScratchJsonError(res, req, "/api/admin/scratch", err, 500);
    }
  });
  app.put("/api/admin/scratch/settings", requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = req.admin;
      const settings = await updateScratchSettings(safeGetBody(req), admin?.id);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.json({ settings });
    } catch (err) {
      sendScratchJsonError(res, req, "/api/admin/scratch/settings", err, 400);
    }
  });
  app.post("/api/admin/scratch/rewards", requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = req.admin;
      const reward = await upsertScratchReward(safeGetBody(req), void 0, admin?.id);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.status(201).json({ reward });
    } catch (err) {
      sendScratchJsonError(res, req, "/api/admin/scratch/rewards", err, 400);
    }
  });
  app.put("/api/admin/scratch/rewards/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const reward = await upsertScratchReward(safeGetBody(req), req.params.id);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.json({ reward });
    } catch (err) {
      sendScratchJsonError(res, req, "/api/admin/scratch/rewards/:id", err, 400);
    }
  });
  app.delete("/api/admin/scratch/rewards/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      await deleteScratchReward(req.params.id);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.json({ ok: true });
    } catch (err) {
      sendScratchJsonError(res, req, "/api/admin/scratch/rewards/:id", err, 400);
    }
  });
  app.post("/api/bookings", async (req, res) => {
    try {
      const visitorKey = resolveVisitorKey(req, res, req.body?.visitorKey);
      const result = await createServerBooking({ ...req.body || {}, visitorKey });
      res.status(201).json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/support-inquiries", async (req, res) => {
    try {
      const clientIp = getRequestClientIp(req);
      const result = await createSupportInquiry(req.body || {}, clientIp);
      res.status(result.duplicatePrevented ? 200 : 201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/reviews", async (_req, res) => {
    try {
      const data = await getPublicApprovedReviews();
      res.json(data);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/reviews", async (req, res) => {
    try {
      const clientIp = getRequestClientIp(req);
      const result = await submitPublicCustomerReview(req.body || {}, clientIp);
      res.status(result.duplicatePrevented ? 200 : 201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/bookings", requireCoreAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminBookingsAndCustomers();
      res.json(overview);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/bookings/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const booking = await updateAdminBooking(req.params.id, req.body || {});
      res.json({ booking });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/support", requireCoreAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminSupportInquiries();
      res.json(overview);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/support/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const inquiry = await updateAdminSupportInquiry(req.params.id, req.body || {});
      res.json({ inquiry });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/reviews", requireCoreAdminRead, async (_req, res) => {
    try {
      const overview = await getAdminCustomerReviews();
      res.json(overview);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/admin/reviews/import", requireCoreAdminWrite, async (req, res) => {
    try {
      const result = await importAdminCustomerReviews(req.body || {});
      res.status(201).json(result);
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/reviews/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const review = await updateAdminCustomerReview(req.params.id, req.body || {});
      res.json({ review });
    } catch (err) {
      const status = err instanceof InquiryApiError ? err.status : 400;
      res.status(status).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.delete("/api/admin/reviews/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      await deleteAdminCustomerReview(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/site/state", async (_req, res) => {
    try {
      const [packageOverrides, siteSettings, promotionSettings] = await Promise.all([
        getPackageOverridesList(),
        getWebsiteSettings(),
        getPromotionSettings()
      ]);
      res.json({
        packageOverrides,
        siteSettings,
        promotionSettings,
        realtimeSource: "sse"
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/packages", requireCoreAdminRead, async (_req, res) => {
    try {
      const [packages, overrides] = await Promise.all([
        getEffectivePackages(),
        getPackageOverridesList()
      ]);
      res.json({ packages, overrides });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.put("/api/admin/packages/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const result = await upsertPackageOverrideRecord(req.params.id, req.body || {});
      res.json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/site-settings", requireCoreAdminRead, async (_req, res) => {
    try {
      const settings = await getWebsiteSettings();
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.put("/api/admin/site-settings", requireCoreAdminWrite, async (req, res) => {
    try {
      const admin = req.admin;
      const settings = await updateWebsiteSettings(req.body || {}, admin?.id);
      res.json({ settings });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/notifications", requireCoreAdminRead, async (_req, res) => {
    try {
      const result = await getAdminNotifications();
      res.json(result);
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/notifications/read-all", requireCoreAdminWrite, async (_req, res) => {
    try {
      await markAllNotificationsRead();
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/notifications/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const notification = await markNotificationRead(
        req.params.id,
        req.body?.isRead !== void 0 ? Boolean(req.body.isRead) : true
      );
      res.json({ notification });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/reports/revenue", requireCoreAdminRead, async (_req, res) => {
    try {
      const report = await getAdminRevenueReport();
      res.json(report);
    } catch (err) {
      res.status(500).json({ error: sanitizeServerErrorMessage(err, "Unable to load revenue report.") });
    }
  });
  const handleDatabaseStatus = async (_req, res) => {
    const activeFirestore = storageMode === "firestore" && Boolean(firestoreAdminInstance);
    res.json({
      storageMode,
      firebaseConnected: activeFirestore,
      cloudSyncConfigured: activeFirestore,
      sessionVerificationEnabled: isFirebaseTokenVerificationConfigured(),
      lastHydratedAt,
      lastInitSummary
    });
  };
  app.get("/api/admin/database/status", requireCoreAdminRead, handleDatabaseStatus);
  app.post("/api/admin/database/sync-defaults", requireCoreAdminWrite, async (_req, res) => {
    try {
      const createdCount = await withStoreLock(async () => {
        const store = readLocalStore();
        const defaults = buildDefaultStore();
        let created = 0;
        if (store.offers.length === 0 && defaults.offers.length > 0) {
          store.offers = defaults.offers;
          created += defaults.offers.length;
        }
        if (store.scratchRewards.length === 0 && defaults.scratchRewards.length > 0) {
          store.scratchRewards = defaults.scratchRewards;
          created += defaults.scratchRewards.length;
        }
        if (store.galleryItems.length === 0 && defaults.galleryItems.length > 0) {
          store.galleryItems = defaults.galleryItems;
          created += defaults.galleryItems.length;
        }
        if (created > 0) {
          writeLocalStore(store);
          broadcastOffersUpdated();
        }
        return created;
      });
      res.json({
        ok: true,
        createdCount,
        alreadyInitialized: createdCount === 0,
        storageMode
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({
        error: sanitizeServerErrorMessage(err, "Unable to sync default records.")
      });
    }
  });
  app.get("/api/gallery", (_req, res) => {
    const items = [...readLocalStore().galleryItems].filter((g) => g.isPublished !== false).sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
    res.json({ gallery: items });
  });
  app.get("/api/admin/gallery", requireCoreAdminRead, (_req, res) => {
    const items = [...readLocalStore().galleryItems].sort(
      (a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)
    );
    res.json({ gallery: items });
  });
  app.post("/api/admin/gallery", requireCoreAdminWrite, async (req, res) => {
    try {
      const body = req.body || {};
      const item = await withStoreLock(async () => {
        const store = readLocalStore();
        const id = String(body.id || `gal_${Date.now()}_${crypto2.randomBytes(2).toString("hex")}`).trim();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const record = {
          id,
          src: String(body.src || "").trim(),
          fallbackGradient: "linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)",
          alt: String(body.alt || "").trim().slice(0, 240),
          title: String(body.caption || body.alt || "Desert Photo").trim().slice(0, 240),
          caption: String(body.caption || "").trim().slice(0, 280),
          category: body.category || "landscapes",
          aspect: "landscape",
          sortOrder: Math.max(1, Number(body.sortOrder) || 100),
          isPublished: body.isPublished !== false,
          createdAt: nowIso,
          updatedAt: nowIso
        };
        if (!isValidSafeAssetOrHttpUrl(record.src)) {
          throw new Error("Gallery image URL must be a valid https://, http://, or / path.");
        }
        const idx = store.galleryItems.findIndex((g) => g.id === id);
        if (idx === -1) store.galleryItems.unshift(record);
        else store.galleryItems[idx] = { ...store.galleryItems[idx], ...record };
        writeLocalStore(store);
        broadcastOffersUpdated();
        return record;
      });
      res.status(201).json({ item });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.delete("/api/admin/gallery/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      await withStoreLock(async () => {
        const store = readLocalStore();
        store.galleryItems = store.galleryItems.filter((g) => g.id !== req.params.id);
        writeLocalStore(store);
        broadcastOffersUpdated();
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/payments", requireCoreAdminRead, (_req, res) => {
    const payments = [...readLocalStore().paymentRecords].sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt)
    );
    res.json({ payments });
  });
  app.get("/api/admin/activity-logs", requireCoreAdminRead, (_req, res) => {
    const logs = [...readLocalStore().activityLogs].sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt)
    );
    res.json({ logs: logs.slice(0, 200) });
  });
  app.post("/api/admin/activity-logs", requireAdminWrite, async (req, res) => {
    try {
      const admin = req.admin;
      const body = req.body || {};
      const targetCollection = String(body.targetCollection || "system").slice(0, 80);
      if (admin?.role === "offer_admin" && !OFFER_ADMIN_ACTIVITY_COLLECTIONS.has(targetCollection)) {
        return res.status(403).json({ error: "You do not have permission to log activity for this resource." });
      }
      const log = {
        id: `log_${Date.now()}_${crypto2.randomBytes(2).toString("hex")}`,
        actorUid: admin?.id || "admin",
        actorEmail: admin?.email || "admin",
        action: String(body.action || "admin_action").slice(0, 80),
        targetCollection,
        targetId: body.targetId ? String(body.targetId).slice(0, 128) : null,
        summary: String(body.summary || "").slice(0, 500),
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await withStoreLock(async () => {
        const store = readLocalStore();
        store.activityLogs.unshift(log);
        store.activityLogs = store.activityLogs.slice(0, 500);
        writeLocalStore(store);
      });
      res.status(201).json({ log });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  const SUPPORT_FIRST_MESSAGE_AUTO_ACK = "Thanks for reaching out! We've received your message. Our team will reply as soon as possible.";
  const VALID_LIVE_CHAT_STATUSES = ["open", "pending", "resolved"];
  const getCallerVisitorKey = (req) => {
    const cookies = parseCookies(req.headers.cookie);
    const explicit = sanitizeVisitorKey(req.body?.visitorKey ?? req.query?.visitorKey);
    const cookieKey = sanitizeVisitorKey(cookies["ddst_vid"]);
    return explicit || cookieKey || "";
  };
  const toConversationHeader = (conv) => {
    const { messages: _msgs, ...header } = conv;
    return header;
  };
  app.get("/api/support-status", async (_req, res) => {
    try {
      const settings = await getWebsiteSettings();
      res.json({ supportOnline: settings.supportOnline !== false });
    } catch {
      res.json({ supportOnline: true });
    }
  });
  app.post("/api/support-conversations/start", async (req, res) => {
    try {
      const body = req.body || {};
      const customerName = String(body.customerName || "").trim().slice(0, 120);
      const customerEmail = String(body.customerEmail || "").trim().slice(0, 160);
      const requestedId = String(body.conversationId || "").trim().slice(0, 120);
      const ownerUid = body.ownerUid ? String(body.ownerUid).trim().slice(0, 128) : null;
      if (customerName.length < 2) {
        return res.status(400).json({ error: "Please enter your full name." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(customerEmail)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }
      const visitorKey = sanitizeVisitorKey(body.visitorKey) || resolveVisitorKey(req, res, body.visitorKey);
      const secureSuffix = isSecureRequest(req) ? "; Secure" : "";
      res.setHeader(
        "Set-Cookie",
        `ddst_vid=${encodeURIComponent(visitorKey)}; Path=/; Max-Age=31536000; SameSite=Lax${secureSuffix}`
      );
      const settings = await getWebsiteSettings();
      const result = await withStoreLock(async () => {
        const store = readLocalStore();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        let existing;
        if (requestedId) {
          const candidate = store.supportConversations.find((c) => c.id === requestedId);
          if (candidate && candidate.visitorKey === visitorKey) {
            existing = candidate;
          }
        }
        if (existing) {
          existing.customerName = customerName;
          existing.customerEmail = customerEmail;
          if (ownerUid && !existing.ownerUid) existing.ownerUid = ownerUid;
          existing.updatedAt = nowIso;
          writeLocalStore(store);
          broadcastOffersUpdated();
          return { conversation: existing, messages: existing.messages || [] };
        }
        const newId = `conv_${crypto2.randomBytes(14).toString("hex")}`;
        const created = {
          id: newId,
          ownerUid,
          visitorKey,
          customerName,
          customerEmail,
          topic: "Support",
          status: "open",
          lastMessageText: "",
          lastSender: "customer",
          unreadByAdmin: false,
          unreadCount: 0,
          ackSent: false,
          customerTypingAt: null,
          agentTypingAt: null,
          customerLastSeenAt: nowIso,
          adminLastSeenAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: []
        };
        store.supportConversations.unshift(created);
        store.supportConversations = store.supportConversations.slice(0, 500);
        writeLocalStore(store);
        broadcastOffersUpdated();
        return { conversation: created, messages: created.messages };
      });
      res.status(201).json({
        conversation: toConversationHeader(result.conversation),
        messages: result.messages,
        visitorKey,
        supportOnline: settings.supportOnline !== false
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/support-conversations/:id", async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const settings = await getWebsiteSettings();
      const store = readLocalStore();
      const conv = store.supportConversations.find((c) => c.id === req.params.id);
      if (!conv) {
        return res.status(404).json({ error: "Support conversation not found." });
      }
      if (!callerKey || conv.visitorKey !== callerKey) {
        return res.status(403).json({ error: "Private conversation access denied." });
      }
      res.json({
        conversation: toConversationHeader(conv),
        messages: conv.messages || [],
        supportOnline: settings.supportOnline !== false
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/support-conversations/:id/messages", async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const text = String(req.body?.text || "").trim().slice(0, 2e3);
      if (!text) {
        return res.status(400).json({ error: "Please enter a message." });
      }
      const result = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error("Support conversation not found."), { statusCode: 404 });
        }
        if (!callerKey || conv.visitorKey !== callerKey) {
          throw Object.assign(new Error("Private conversation access denied."), { statusCode: 403 });
        }
        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const msgId = `msg_${nowMs}_${crypto2.randomBytes(3).toString("hex")}`;
        const customerMsg = {
          id: msgId,
          conversationId: conv.id,
          sender: "customer",
          text,
          timestamp: nowIso,
          status: "delivered",
          deliveredAt: nowIso
        };
        conv.messages = [...conv.messages || [], customerMsg];
        conv.customerTypingAt = null;
        conv.unreadByAdmin = true;
        conv.unreadCount = Math.max(0, Number(conv.unreadCount) || 0) + 1;
        conv.status = conv.status === "resolved" ? "open" : conv.status || "open";
        if (!["open", "pending", "resolved"].includes(String(conv.status))) {
          conv.status = "open";
        }
        conv.lastMessageText = text;
        conv.lastSender = "customer";
        conv.updatedAt = nowIso;
        let autoAckSent = false;
        let autoAckMsg = null;
        if (!conv.ackSent) {
          conv.ackSent = true;
          autoAckSent = true;
          const ackIso = new Date(nowMs + 10).toISOString();
          autoAckMsg = {
            id: `msg_${nowMs + 10}_ack`,
            conversationId: conv.id,
            sender: "agent",
            text: SUPPORT_FIRST_MESSAGE_AUTO_ACK,
            timestamp: ackIso,
            status: "delivered",
            deliveredAt: ackIso,
            isAutoAck: true
          };
          conv.messages.push(autoAckMsg);
        }
        appendLocalNotification(store, {
          type: "support",
          title: `New live message from ${conv.customerName}`,
          message: `${conv.customerEmail}: "${text.slice(0, 140)}"`,
          relatedId: conv.id
        });
        writeLocalStore(store);
        broadcastOffersUpdated();
        return { conversation: conv, customerMsg, autoAckMsg, messages: conv.messages, autoAckSent };
      });
      res.status(201).json({
        conversation: toConversationHeader(result.conversation),
        messages: result.messages,
        autoAckSent: result.autoAckSent
      });
    } catch (err) {
      const code = err.statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/support-conversations/:id/typing", async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const isTyping = Boolean(req.body?.isTyping);
      await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error("Support conversation not found."), { statusCode: 404 });
        }
        if (!callerKey || conv.visitorKey !== callerKey) {
          throw Object.assign(new Error("Private conversation access denied."), { statusCode: 403 });
        }
        conv.customerTypingAt = isTyping ? (/* @__PURE__ */ new Date()).toISOString() : null;
        writeLocalStore(store);
        broadcastOffersUpdated();
      });
      res.json({ ok: true });
    } catch (err) {
      const code = err.statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/support-conversations/:id/seen", async (req, res) => {
    try {
      const callerKey = getCallerVisitorKey(req);
      const updated = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error("Support conversation not found."), { statusCode: 404 });
        }
        if (!callerKey || conv.visitorKey !== callerKey) {
          throw Object.assign(new Error("Private conversation access denied."), { statusCode: 403 });
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        let changed = false;
        conv.messages = (conv.messages || []).map((m) => {
          if (m.sender === "agent" && m.status !== "seen") {
            changed = true;
            return { ...m, status: "seen", seenAt: nowIso };
          }
          return m;
        });
        conv.customerLastSeenAt = nowIso;
        if (changed) {
          writeLocalStore(store);
          broadcastOffersUpdated();
        }
        return { conversation: toConversationHeader(conv), messages: conv.messages };
      });
      res.json(updated);
    } catch (err) {
      const code = err.statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.get("/api/admin/support-conversations", requireCoreAdminRead, async (_req, res) => {
    try {
      const settings = await getWebsiteSettings();
      const store = readLocalStore();
      const conversations = [...store.supportConversations || []].sort(
        (a, b) => b.updatedAt.localeCompare(a.updatedAt)
      );
      const totalUnreadCount = conversations.reduce(
        (sum, c) => sum + (Number(c.unreadCount) || (c.unreadByAdmin ? 1 : 0)),
        0
      );
      res.json({
        conversations,
        supportOnline: settings.supportOnline !== false,
        totalUnreadCount
      });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 500)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/admin/support-conversations/:id/reply", requireCoreAdminWrite, async (req, res) => {
    try {
      const text = String(req.body?.text || "").trim().slice(0, 2e3);
      if (!text) {
        return res.status(400).json({ error: "Reply text cannot be empty." });
      }
      const requestedStatus = String(req.body?.status || "").trim();
      const result = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error("Support conversation not found."), { statusCode: 404 });
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        const msg = {
          id: `msg_${Date.now()}_${crypto2.randomBytes(3).toString("hex")}`,
          conversationId: conv.id,
          sender: "agent",
          text,
          timestamp: nowIso,
          status: "delivered",
          deliveredAt: nowIso
        };
        conv.messages = [
          ...(conv.messages || []).map(
            (m) => m.sender === "customer" && m.status !== "seen" ? { ...m, status: "seen", seenAt: nowIso } : m
          ),
          msg
        ];
        conv.unreadByAdmin = false;
        conv.unreadCount = 0;
        conv.agentTypingAt = null;
        conv.adminLastSeenAt = nowIso;
        conv.lastMessageText = text;
        conv.lastSender = "agent";
        conv.status = VALID_LIVE_CHAT_STATUSES.includes(requestedStatus) ? requestedStatus : conv.status === "resolved" ? "open" : conv.status || "open";
        conv.updatedAt = nowIso;
        writeLocalStore(store);
        broadcastOffersUpdated();
        return conv;
      });
      res.status(201).json({ conversation: result, messages: result.messages });
    } catch (err) {
      const code = err.statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.patch("/api/admin/support-conversations/:id", requireCoreAdminWrite, async (req, res) => {
    try {
      const rawStatus = req.body?.status ? String(req.body.status).trim() : "";
      const markSeen = Boolean(req.body?.markSeen);
      const updated = await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error("Support conversation not found."), { statusCode: 404 });
        }
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        if (VALID_LIVE_CHAT_STATUSES.includes(rawStatus)) {
          conv.status = rawStatus;
        }
        if (markSeen) {
          conv.unreadByAdmin = false;
          conv.unreadCount = 0;
          conv.adminLastSeenAt = nowIso;
          conv.messages = (conv.messages || []).map(
            (m) => m.sender === "customer" && m.status !== "seen" ? { ...m, status: "seen", seenAt: nowIso } : m
          );
        }
        conv.updatedAt = nowIso;
        writeLocalStore(store);
        broadcastOffersUpdated();
        return conv;
      });
      res.json({ conversation: updated, messages: updated.messages });
    } catch (err) {
      const code = err.statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.post("/api/admin/support-conversations/:id/typing", requireCoreAdminWrite, async (req, res) => {
    try {
      const isTyping = Boolean(req.body?.isTyping);
      await withStoreLock(async () => {
        const store = readLocalStore();
        const conv = store.supportConversations.find((c) => c.id === req.params.id);
        if (!conv) {
          throw Object.assign(new Error("Support conversation not found."), { statusCode: 404 });
        }
        conv.agentTypingAt = isTyping ? (/* @__PURE__ */ new Date()).toISOString() : null;
        writeLocalStore(store);
        broadcastOffersUpdated();
      });
      res.json({ ok: true });
    } catch (err) {
      const code = err.statusCode || 400;
      res.status(code).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
  app.put("/api/admin/support-status", requireCoreAdminWrite, async (req, res) => {
    try {
      const supportOnline = Boolean(req.body?.supportOnline);
      const admin = req.admin;
      const next = await updateWebsiteSettings({ supportOnline }, admin?.id);
      res.json({ supportOnline: next.supportOnline !== false });
    } catch (err) {
      res.status(resolveErrorHttpStatus(err, 400)).json({ error: sanitizeServerErrorMessage(err, "Unable to complete the request.") });
    }
  });
}
var VALID_BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled"
];
var VALID_PAYMENT_STATUSES = [
  "unpaid",
  "deposit_paid",
  "paid",
  "refunded"
];
var VALID_PAYMENT_METHODS = [
  "pay_on_pickup",
  "card",
  "bank_transfer",
  "cash"
];
var VALID_SUPPORT_STATUSES = ["new", "read", "in_progress", "resolved"];
var InquiryApiError = class extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
};
var inquiryIpRateMap = /* @__PURE__ */ new Map();
var reviewIpRateMap = /* @__PURE__ */ new Map();
function getRequestClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  const first = Array.isArray(xff) ? xff[0] : typeof xff === "string" ? xff.split(",")[0] : "";
  return (first || req.ip || req.socket?.remoteAddress || "unknown").trim().slice(0, 80);
}
function checkSlidingIpRateLimit(bucket, ip, maxRequests, windowMs) {
  const now = Date.now();
  const prev = (bucket.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxRequests) {
    bucket.set(ip, prev);
    return false;
  }
  prev.push(now);
  bucket.set(ip, prev);
  if (bucket.size > 2e3) {
    const firstKey = bucket.keys().next().value;
    if (firstKey) bucket.delete(firstKey);
  }
  return true;
}
function generateInquiryReference(seedId, createdAt) {
  const datePart = (createdAt ? createdAt.slice(0, 10) : getDubaiDateIso()).replace(/-/g, "").slice(2);
  const suffix = seedId ? seedId.replace(/-/g, "").slice(0, 6).toUpperCase() : crypto2.randomBytes(3).toString("hex").toUpperCase();
  return `INQ-${datePart}-${suffix}`;
}
function generateBookingReference() {
  const datePart = getDubaiDateIso().replace(/-/g, "").slice(2);
  const randPart = crypto2.randomBytes(6).toString("hex").toUpperCase();
  return `DXB-${datePart}-${randPart}`;
}
function assertBookingQuantities(adults = 1, children = 0, older = 0, vehicle = false) {
  if (![adults, children, older].every((n) => typeof n === "number" && Number.isSafeInteger(n)) || Number(adults) < 1 || Number(children) < 0 || Number(children) > 20 || Number(older) < 0 || Number(older) > 20 || Number(adults) + Number(older) > 40 || typeof vehicle !== "boolean") throw new Error("Invalid guest count or vehicle selection.");
}
async function createServerBooking(params) {
  const visitorTimers = params.visitorKey ? await getOrCreateVisitorOfferTimers(params.visitorKey) : {};
  const visitorExpiries = timersToExpiryMap(visitorTimers);
  assertBookingQuantities(params.adults, params.smallChildren, params.olderChildren, params.privateVehicle);
  if (String(params.couponCode || "").length > 128) throw new Error("Invalid coupon code.");
  let scratchToRedeem = null;
  return withStoreLock(async () => {
    const effectivePackages = await getEffectivePackages();
    const pkg = effectivePackages.find(
      (p) => p.id === params.packageId || p.slug === params.packageId
    );
    if (!pkg || pkg.isPublished === false) {
      throw new Error("Please choose a valid Dubai desert safari package.");
    }
    const customerName = String(params.customerName || "").trim().slice(0, 120);
    const customerPhone = String(params.customerPhone || "").trim().slice(0, 60);
    const customerEmail = String(params.customerEmail || "").trim().slice(0, 160);
    const pickupLocation = String(params.pickupLocation || "").trim().slice(0, 220);
    if (customerName.length < 2) {
      throw new Error("Guest full name is required (minimum 2 characters).");
    }
    if (!/^[+\d\s().-]+$/.test(customerPhone) || customerPhone.replace(/\D/g, "").length < 7 || customerPhone.replace(/\D/g, "").length > 16) {
      throw new Error("A valid WhatsApp or mobile phone number is required.");
    }
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) throw new Error("Please provide a valid email address.");
    if (pickupLocation.length < 2) {
      throw new Error("Please provide your Dubai pickup hotel, residence, or landmark.");
    }
    const bookingChannel = params.bookingChannel === "whatsapp_inquiry" || params.whatsappDispatched === true ? "whatsapp_inquiry" : "direct_request";
    const whatsappDispatched = false;
    const clientRequestId = String(params.clientRequestId || "").trim().slice(0, 100);
    const travelDate = String(params.travelDate || "");
    const travelDateMs = Date.parse(travelDate + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate) || !Number.isFinite(travelDateMs) || new Date(travelDateMs).toISOString().slice(0, 10) !== travelDate || travelDate < getDubaiDateIso()) {
      throw new Error("Please select a valid future travel date.");
    }
    const legacyOlder = Math.min(20, Math.max(0, Math.floor(Number(params.olderChildren) || 0)));
    const adults = Math.min(
      40,
      Math.max(1, Math.floor(Number(params.adults) || 1)) + legacyOlder
    );
    const smallChildren = Math.min(20, Math.max(0, Math.floor(Number(params.smallChildren) || 0)));
    const olderChildren = 0;
    const children = smallChildren;
    const childrenAges = Array.from({ length: smallChildren }, () => 3);
    const privateVehicle = Boolean(params.privateVehicle);
    const requestedAddOns = Array.isArray(params.addOnIds) ? params.addOnIds.map(String) : [];
    const validAddOnMap = new Map(pkg.addOns.filter((a) => !(a.id === "private-transfer" && (privateVehicle && pkg.privateVehiclePrice || pkg.pricingModel === "per_vehicle"))).map((a) => [a.id, a]));
    const normalizedAddOnIds = Array.from(new Set(requestedAddOns)).filter((id) => validAddOnMap.has(id));
    const selectedAddOns = normalizedAddOnIds.map((id) => {
      const item = validAddOnMap.get(id);
      return { id: item.id, name: item.name, priceAed: item.priceAed };
    });
    const cleanCoupon = String(params.couponCode || "").trim().toUpperCase();
    if (clientRequestId) {
      const existingLocal = readLocalStore().bookings.find(
        (b) => b.clientRequestId && b.clientRequestId === clientRequestId
      );
      if (existingLocal) {
        if (existingLocal.visitorKey !== params.visitorKey || existingLocal.customerPhone !== customerPhone || existingLocal.customerEmail !== customerEmail || existingLocal.packageId !== pkg.id || existingLocal.travelDate !== travelDate) {
          throw new Error("Booking request ID is already in use. Please start a new request.");
        }
        return { booking: existingLocal, deduplicated: true };
      }
    }
    const allOffers = await fetchAllOffersFromDataSource();
    const liveOffers = allOffers.filter(
      (o) => isOfferCurrentlyLiveInDubai(o, Date.now(), visitorExpiries)
    );
    const scratchMatch = cleanCoupon ? await resolveScratchCouponMatch(cleanCoupon, params.visitorKey) : { offer: null, claim: null, reward: null, errorReason: null };
    if (cleanCoupon && scratchMatch.errorReason) {
      throw new Error(scratchMatch.errorReason);
    }
    const effectiveOffers = scratchMatch.offer ? [scratchMatch.offer, ...liveOffers] : liveOffers;
    const pricing = calculateBookingPrice({
      pkg,
      childPricingDefaults: await getWebsiteSettings(),
      adults,
      children,
      childrenAges,
      privateVehicle,
      addOnIds: normalizedAddOnIds,
      offers: effectiveOffers,
      selectedOfferId: scratchMatch.offer?.id || params.offerId || null,
      couponCode: cleanCoupon,
      referenceDateIso: travelDate,
      visitorExpiries
    });
    if (pricing.guestLimitError) {
      throw new Error(pricing.guestLimitError);
    }
    if (cleanCoupon && (pricing.couponStatus !== "applied" || pricing.promotionalSavingsAed <= 0)) {
      throw new Error(`Coupon "${cleanCoupon}" is expired, inactive, or not valid for this booking.`);
    }
    if (params.offerId && !cleanCoupon && params.offerId !== pricing.appliedOfferId) {
      throw new Error("Offer is no longer available. Please refresh your booking.");
    }
    const bookingReference = generateBookingReference();
    const shouldRedeemOffer = Boolean(pricing.appliedOfferId && pricing.promotionalSavingsAed > 0);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const originalGrossAed = pricing.originalTotalAed + pricing.addOnsTotalAed;
    const store = readLocalStore();
    const record = {
      id: crypto2.randomUUID(),
      bookingReference,
      packageId: pkg.id,
      packageName: pkg.name,
      travelDate,
      preferredTime: String(params.preferredTime || pkg.pickupTiming || "").slice(0, 120),
      adults,
      smallChildren,
      olderChildren,
      privateVehicle: pricing.isFixedPackage ? true : privateVehicle,
      vehiclesCount: pricing.vehiclesCount,
      selectedAddOns,
      pickupLocation,
      pickupDetails: String(params.pickupDetails || "").trim().slice(0, 240),
      specialRequests: String(params.specialRequests || "").trim().slice(0, 800),
      customerName,
      customerPhone,
      customerEmail,
      originalAmountAed: originalGrossAed,
      addOnsTotalAed: pricing.addOnsTotalAed,
      unitAdultSaleAed: pricing.unitAdultSaleAed,
      isFixedPackage: pricing.isFixedPackage,
      packageDiscountAed: pricing.packageDiscountAed,
      promoDiscountAed: pricing.promotionalSavingsAed,
      finalAmountAed: pricing.finalTotalAed,
      appliedOfferId: pricing.appliedOfferId,
      appliedOfferTitle: pricing.appliedOfferTitle,
      couponCode: pricing.appliedCouponCode || (cleanCoupon || null),
      scratchClaimId: pricing.appliedOfferId?.startsWith("scratch:") ? scratchMatch.claim?.id || null : null,
      bookingStatus: "pending",
      paymentStatus: "unpaid",
      paymentMethod: "pay_on_pickup",
      bookingChannel,
      clientRequestId: clientRequestId || null,
      visitorKey: params.visitorKey || null,
      adminNotes: "",
      whatsappDispatched,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    if (shouldRedeemOffer && pricing.appliedOfferId) {
      if (pricing.appliedOfferId.startsWith("scratch:")) {
        if (!scratchMatch.claim || !scratchMatch.reward || !params.visitorKey) {
          throw new Error("A valid scratch reward claim is required.");
        }
        scratchToRedeem = {
          rewardId: scratchMatch.reward.id,
          claimId: scratchMatch.claim.id,
          visitorKey: params.visitorKey,
          expectedRewardDiscountAed: scratchMatch.reward.discountAed,
          couponCode: scratchMatch.claim.uniqueCode,
          bookingReference,
          customerIdentifier: normalizeCustomerPhoneKey(customerPhone) || customerEmail.toLowerCase(),
          customerEmail: customerEmail || null,
          packageId: pkg.id,
          travelDate,
          adults,
          children,
          originalAmountAed: pricing.baselineTotalAed + pricing.addOnsTotalAed,
          discountAmountAed: pricing.promotionalSavingsAed,
          finalAmountAed: pricing.finalTotalAed
        };
      } else {
        applyBookingOffer(store, pricing.appliedOfferId, record, pricing.baselineTotalAed + pricing.addOnsTotalAed, visitorExpiries);
      }
    }
    store.bookings.unshift(record);
    store.paymentRecords.unshift({
      id: `pay_${record.id}`,
      bookingId: record.id,
      bookingReference: record.bookingReference,
      customerName: record.customerName,
      customerEmail: record.customerEmail,
      amountAed: record.finalAmountAed,
      discountAed: record.packageDiscountAed + record.promoDiscountAed,
      paymentMethod: record.paymentMethod,
      paymentStatus: record.paymentStatus,
      recordedBy: "system",
      paidAt: null,
      createdAt: nowIso,
      updatedAt: nowIso
    });
    appendLocalNotification(store, {
      type: "booking",
      title: `New ${bookingChannel === "whatsapp_inquiry" ? "WhatsApp" : "Direct"} booking ${bookingReference}`,
      message: `${customerName} booked ${pkg.name} for ${travelDate} (AED ${pricing.finalTotalAed.toLocaleString("en-US")}).`,
      relatedId: record.id
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return { booking: record, pricing };
  }, async (tx, result) => {
    if (scratchToRedeem && !("deduplicated" in result)) {
      await redeemScratchCouponInFirestore(requireScratchFirestoreDb(), scratchToRedeem, tx);
    }
  });
}
function normalizeCustomerPhoneKey(rawPhone) {
  let digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (digits.length === 10 && digits.startsWith("05")) {
    digits = `971${digits.slice(1)}`;
  }
  return digits.length >= 6 ? digits : "";
}
function normalizeCustomerEmailKey(rawEmail) {
  const clean = String(rawEmail || "").trim().toLowerCase();
  return clean && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) ? clean : "";
}
function aggregateCustomersFromBookings(bookings) {
  const byKey = /* @__PURE__ */ new Map();
  const phoneToKey = /* @__PURE__ */ new Map();
  const emailToKey = /* @__PURE__ */ new Map();
  const chronological = [...bookings].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const b of chronological) {
    const phoneKey = normalizeCustomerPhoneKey(b.customerPhone);
    const emailKey = normalizeCustomerEmailKey(b.customerEmail);
    const existingKey = phoneKey && phoneToKey.get(phoneKey) || emailKey && emailToKey.get(emailKey) || null;
    const key = existingKey || (phoneKey ? `tel:${phoneKey}` : emailKey ? `mail:${emailKey}` : `booking:${b.id}`);
    if (phoneKey && !phoneToKey.has(phoneKey)) phoneToKey.set(phoneKey, key);
    if (emailKey && !emailToKey.has(emailKey)) emailToKey.set(emailKey, key);
    const isCancelled = b.bookingStatus === "cancelled";
    const isConfirmedOrDone = b.bookingStatus === "confirmed" || b.bookingStatus === "completed";
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        key,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        customerEmail: b.customerEmail,
        bookingsCount: 1,
        confirmedBookingsCount: isConfirmedOrDone ? 1 : 0,
        totalSpentAed: isCancelled ? 0 : b.finalAmountAed,
        totalSavedAed: isCancelled ? 0 : b.packageDiscountAed + b.promoDiscountAed,
        lastTourDate: b.travelDate,
        lastBookedAt: b.createdAt,
        bookingReferences: [b.bookingReference]
      });
    } else {
      existing.bookingsCount += 1;
      if (isConfirmedOrDone) existing.confirmedBookingsCount += 1;
      if (!isCancelled) {
        existing.totalSpentAed += b.finalAmountAed;
        existing.totalSavedAed += b.packageDiscountAed + b.promoDiscountAed;
      }
      if (b.travelDate > existing.lastTourDate) existing.lastTourDate = b.travelDate;
      if (b.createdAt > existing.lastBookedAt) {
        existing.lastBookedAt = b.createdAt;
        if (b.customerName) existing.customerName = b.customerName;
      }
      if (!existing.customerEmail && b.customerEmail) existing.customerEmail = b.customerEmail;
      if (!existing.customerPhone && b.customerPhone) existing.customerPhone = b.customerPhone;
      if (!existing.bookingReferences.includes(b.bookingReference)) {
        existing.bookingReferences.push(b.bookingReference);
      }
    }
  }
  return Array.from(byKey.values()).sort((a, b) => b.lastBookedAt.localeCompare(a.lastBookedAt));
}
async function getAdminBookingsAndCustomers() {
  let bookings = [];
  bookings = [...readLocalStore().bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const customers = aggregateCustomersFromBookings(bookings);
  const nonCancelled = bookings.filter((b) => b.bookingStatus !== "cancelled");
  const paidOrders = bookings.filter((b) => b.paymentStatus === "paid");
  return {
    bookings,
    customers,
    stats: {
      totalBookings: bookings.length,
      pendingBookings: bookings.filter((b) => b.bookingStatus === "pending").length,
      confirmedBookings: bookings.filter((b) => b.bookingStatus === "confirmed").length,
      completedBookings: bookings.filter((b) => b.bookingStatus === "completed").length,
      cancelledBookings: bookings.filter((b) => b.bookingStatus === "cancelled").length,
      grossRevenueAed: nonCancelled.reduce((sum, b) => sum + b.finalAmountAed, 0),
      collectedRevenueAed: paidOrders.reduce((sum, b) => sum + b.finalAmountAed, 0),
      totalCouponDiscountsAed: nonCancelled.reduce((sum, b) => sum + b.promoDiscountAed, 0),
      uniqueCustomers: customers.length
    },
    dubaiDate: getDubaiDateIso()
  };
}
async function updateAdminBooking(id, patch) {
  const cleanId = String(id || "").trim();
  if (!cleanId) throw new Error("Booking ID is required.");
  const updates = {};
  if (patch.bookingStatus !== void 0) {
    if (!VALID_BOOKING_STATUSES.includes(patch.bookingStatus)) {
      throw new Error("Invalid booking status.");
    }
    updates.booking_status = patch.bookingStatus;
  }
  if (patch.paymentStatus !== void 0) {
    if (!VALID_PAYMENT_STATUSES.includes(patch.paymentStatus)) {
      throw new Error("Invalid payment status.");
    }
    updates.payment_status = patch.paymentStatus;
  }
  if (patch.paymentMethod !== void 0) {
    if (!VALID_PAYMENT_METHODS.includes(patch.paymentMethod)) {
      throw new Error("Invalid payment method.");
    }
    updates.payment_method = patch.paymentMethod;
  }
  if (patch.adminNotes !== void 0) {
    updates.admin_notes = String(patch.adminNotes).slice(0, 1e3);
  }
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.bookings.findIndex((b) => b.id === cleanId);
    if (idx === -1) throw new Error("Booking record not found.");
    const current = store.bookings[idx];
    const next = {
      ...current,
      bookingStatus: patch.bookingStatus ?? current.bookingStatus,
      paymentStatus: patch.paymentStatus ?? current.paymentStatus,
      paymentMethod: patch.paymentMethod ?? current.paymentMethod,
      adminNotes: patch.adminNotes !== void 0 ? String(patch.adminNotes).slice(0, 1e3) : current.adminNotes,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    store.bookings[idx] = next;
    const payId = `pay_${next.id}`;
    const pIdx = store.paymentRecords.findIndex((p) => p.id === payId || p.bookingId === next.id);
    const payEntry = {
      id: payId,
      bookingId: next.id,
      bookingReference: next.bookingReference,
      customerName: next.customerName,
      customerEmail: next.customerEmail,
      amountAed: next.finalAmountAed,
      discountAed: (next.packageDiscountAed || 0) + (next.promoDiscountAed || 0),
      paymentMethod: next.paymentMethod,
      paymentStatus: next.paymentStatus,
      recordedBy: "admin",
      paidAt: next.paymentStatus === "paid" || next.paymentStatus === "deposit_paid" ? (/* @__PURE__ */ new Date()).toISOString() : null,
      createdAt: next.createdAt,
      updatedAt: next.updatedAt
    };
    if (pIdx === -1) store.paymentRecords.unshift(payEntry);
    else store.paymentRecords[pIdx] = { ...store.paymentRecords[pIdx], ...payEntry };
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}
function formatDubaiDateTimeLabel(isoString) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dubai",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(new Date(isoString)) + " GST";
  } catch {
    return isoString;
  }
}
async function createSupportInquiry(params, clientIp = "") {
  const honeypotValue = String(params.website ?? params.honeypot ?? "").trim();
  if (honeypotValue.length > 0) {
    throw new InquiryApiError("Submission rejected.", 400);
  }
  if (clientIp && !checkSlidingIpRateLimit(inquiryIpRateMap, clientIp, 15, 10 * 60 * 1e3)) {
    throw new InquiryApiError("Too many inquiries submitted recently. Please wait a few minutes.", 429);
  }
  const source = params.source === "contact" ? "contact" : "support";
  if (source === "contact" && typeof params.formLoadedAt === "number" && Number.isFinite(params.formLoadedAt) && Date.now() - params.formLoadedAt < 1200) {
    throw new InquiryApiError("Please take a moment to complete your message before submitting.", 400);
  }
  const customerName = String(params.customerName || "").trim().slice(0, 120);
  const customerEmail = String(params.customerEmail || "").trim().slice(0, 160);
  const customerPhone = source === "contact" ? "" : String(params.customerPhone || "").trim().slice(0, 60);
  const topic = source === "contact" ? "Contact Page Inquiry" : String(params.topic || "General Inquiry").trim().slice(0, 160);
  const message = String(params.message || "").trim().slice(0, 4e3);
  const clientRequestId = typeof params.clientRequestId === "string" && params.clientRequestId.trim() ? params.clientRequestId.trim().slice(0, 100) : "";
  if (customerName.length < 2 || /<[^>]+>/.test(customerName)) {
    throw new InquiryApiError("Please enter your full name (at least 2 characters).", 400);
  }
  if (source === "contact") {
    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) {
      throw new InquiryApiError("Please enter a valid email address.", 400);
    }
    if (message.length < 10) {
      throw new InquiryApiError("Please enter an inquiry message of at least 10 characters.", 400);
    }
    if (/<[^>]+>|https?:\/\/|www\./i.test(message) || /(.)\1{11,}/.test(message)) {
      throw new InquiryApiError("Links, HTML markup, or repetitive text are not permitted in inquiries.", 400);
    }
  } else if (message.length < 3) {
    throw new InquiryApiError("Please include a brief inquiry message.", 400);
  }
  const submittedHash = crypto2.createHash("sha256").update(
    `${source}|${customerEmail.toLowerCase()}|${message.replace(/\s+/g, " ").trim().toLowerCase()}`
  ).digest("hex");
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const dedupeWindowCutoffIso = new Date(Date.now() - 15 * 60 * 1e3).toISOString();
  return withStoreLock(async () => {
    const store = readLocalStore();
    if (clientRequestId) {
      const existingByReq = store.supportInquiries.find(
        (item) => item.clientRequestId === clientRequestId
      );
      if (existingByReq) {
        return { inquiry: existingByReq, duplicatePrevented: true };
      }
    }
    if (source === "contact") {
      const recentDup = store.supportInquiries.find(
        (item) => item.source === "contact" && item.customerEmail.trim().toLowerCase() === customerEmail.toLowerCase() && item.message.replace(/\s+/g, " ").trim().toLowerCase() === message.replace(/\s+/g, " ").trim().toLowerCase() && item.createdAt >= dedupeWindowCutoffIso
      );
      if (recentDup) {
        const ref = recentDup.inquiryReference || generateInquiryReference(recentDup.id, recentDup.createdAt);
        throw new InquiryApiError(
          `This inquiry was already submitted (Reference: ${ref}). Our team has received your message.`,
          409
        );
      }
    }
    const inquiryReference = generateInquiryReference();
    const record = {
      id: crypto2.randomUUID(),
      inquiryReference,
      source,
      customerName,
      customerEmail,
      customerPhone,
      topic,
      message,
      status: "new",
      adminReply: "",
      createdAt: nowIso,
      updatedAt: nowIso,
      ...clientRequestId ? { clientRequestId } : {},
      submittedHash
    };
    store.supportInquiries.unshift(record);
    appendLocalNotification(store, {
      type: "support",
      title: `${inquiryReference} \xB7 ${customerName}${customerEmail ? ` (${customerEmail})` : ""}`,
      message: `Inquiry ID: ${inquiryReference} | Customer: ${customerName} | Email: ${customerEmail || "\u2014"} | Submitted: ${formatDubaiDateTimeLabel(nowIso)}
${message}`,
      relatedId: record.id
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return { inquiry: record };
  });
}
async function getAdminSupportInquiries() {
  let inquiries = [];
  inquiries = [...readLocalStore().supportInquiries].map((item) => ({
    ...item,
    inquiryReference: item.inquiryReference || generateInquiryReference(item.id, item.createdAt)
  })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    inquiries,
    newCount: inquiries.filter((i) => i.status === "new").length
  };
}
async function updateAdminSupportInquiry(id, patch) {
  const cleanId = String(id || "").trim();
  if (!cleanId) throw new Error("Inquiry ID is required.");
  const updates = {};
  if (patch.status !== void 0) {
    if (!VALID_SUPPORT_STATUSES.includes(patch.status)) {
      throw new Error("Invalid inquiry status.");
    }
    updates.status = patch.status;
  }
  if (patch.adminReply !== void 0) {
    updates.admin_reply = String(patch.adminReply).slice(0, 2e3);
  }
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.supportInquiries.findIndex((i) => i.id === cleanId);
    if (idx === -1) throw new Error("Inquiry record not found.");
    const current = store.supportInquiries[idx];
    const next = {
      ...current,
      inquiryReference: current.inquiryReference || generateInquiryReference(current.id, current.createdAt),
      status: patch.status ?? current.status,
      adminReply: patch.adminReply !== void 0 ? String(patch.adminReply).slice(0, 2e3) : current.adminReply,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    store.supportInquiries[idx] = next;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}
var VALID_REVIEW_SOURCES = ["company", "google"];
var VALID_REVIEW_STATUSES = ["pending", "approved", "rejected"];
var MAX_FEATURED_REVIEWS = 5;
function normalizeLocalReview(r) {
  return {
    ...r,
    source: VALID_REVIEW_SOURCES.includes(r.source) ? r.source : "company",
    status: VALID_REVIEW_STATUSES.includes(r.status) ? r.status : "approved",
    isFeatured: Boolean(r.isFeatured),
    submittedAt: r.submittedAt || r.createdAt
  };
}
function sortReviewsBySubmittedDesc(reviews) {
  return [...reviews].sort((a, b) => {
    const tA = Date.parse(a.submittedAt || a.createdAt) || 0;
    const tB = Date.parse(b.submittedAt || b.createdAt) || 0;
    return tB - tA;
  });
}
function computeServerReviewStats(reviews) {
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  let companyCount = 0;
  let googleCount = 0;
  let featuredCount = 0;
  for (const r of reviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
    counts[clamped] += 1;
    sum += clamped;
    if (r.source === "google") googleCount += 1;
    else companyCount += 1;
    if (r.isFeatured) featuredCount += 1;
  }
  const totalCount = reviews.length;
  const averageRating = totalCount > 0 ? Math.round(sum / totalCount * 10) / 10 : 0;
  return {
    totalCount,
    companyCount,
    googleCount,
    featuredCount,
    averageRating,
    counts
  };
}
function isValidReviewPhotoUrl(src) {
  if (!src) return true;
  const trimmed = String(src).trim();
  if (!trimmed) return true;
  return isValidSafeAssetOrHttpUrl(trimmed);
}
async function verifyBookingReferenceInLedger(ref) {
  if (!ref) return false;
  const clean = ref.trim().toUpperCase();
  if (!clean) return false;
  const store = readLocalStore();
  if (store.bookings.some((b) => b.bookingReference.toUpperCase() === clean)) {
    return true;
  }
  return /^(DXB|DDST)-[A-Z0-9-]{4,}$/.test(clean);
}
function toPublicReview(review) {
  const { bookingReference: _privateRef, clientRequestId: _privateReqId, ...publicFields } = review;
  return publicFields;
}
async function getPublicApprovedReviews() {
  const approved = readLocalStore().reviews.map(normalizeLocalReview).filter((r) => r.status === "approved").map(toPublicReview);
  const sorted = sortReviewsBySubmittedDesc(approved);
  const featuredExplicit = sorted.filter((r) => r.isFeatured).slice(0, MAX_FEATURED_REVIEWS);
  const featuredReviews = featuredExplicit.length > 0 ? featuredExplicit : sorted.slice(0, MAX_FEATURED_REVIEWS);
  return {
    reviews: sorted,
    featuredReviews,
    companyReviews: sorted.filter((r) => r.source === "company"),
    googleReviews: sorted.filter((r) => r.source === "google"),
    stats: computeServerReviewStats(sorted)
  };
}
async function submitPublicCustomerReview(params, clientIp = "") {
  const honeypotVal = String(params.website ?? params.honeypot ?? "").trim();
  if (honeypotVal.length > 0) {
    throw new InquiryApiError("Submission blocked.", 400);
  }
  if (clientIp && !checkSlidingIpRateLimit(reviewIpRateMap, clientIp, 8, 10 * 60 * 1e3)) {
    throw new InquiryApiError("Too many reviews submitted recently. Please wait before trying again.", 429);
  }
  if (typeof params.formLoadedAt === "number" && Number.isFinite(params.formLoadedAt) && Date.now() - params.formLoadedAt < 1200) {
    throw new InquiryApiError("Please take a moment before submitting your review.", 400);
  }
  const customerName = String(params.customerName || "").trim().slice(0, 120);
  const customerLocation = String(params.customerLocation || "").trim().slice(0, 120);
  const reviewText = String(params.reviewText || "").trim().slice(0, 1200);
  const rating = Math.round(Number(params.rating));
  const bookingReference = String(params.bookingReference || "").trim().toUpperCase().slice(0, 40) || void 0;
  const packageId = String(params.packageId || "").trim().slice(0, 120) || void 0;
  const packageName = String(params.packageName || "").trim().slice(0, 160) || void 0;
  const travelDate = String(params.travelDate || "").trim().slice(0, 40) || void 0;
  const travelerType = String(params.travelerType || "").trim().slice(0, 60) || void 0;
  const photoUrl = String(params.photoUrl || "").trim() || void 0;
  const clientRequestId = typeof params.clientRequestId === "string" && params.clientRequestId.trim() ? params.clientRequestId.trim().slice(0, 100) : void 0;
  if (customerName.length < 2 || customerName.length > 80 || /<[^>]+>/.test(customerName)) {
    throw new InquiryApiError("Please enter your name (2\u201380 characters).", 400);
  }
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new InquiryApiError("Please select a star rating from 1 to 5.", 400);
  }
  if (reviewText.length < 15 || reviewText.length > 1200) {
    throw new InquiryApiError("Please write a review between 15 and 1,200 characters.", 400);
  }
  if (/https?:\/\/|www\.|<[^>]+>/i.test(reviewText) || /(.)\1{11,}/.test(reviewText)) {
    throw new InquiryApiError("Links and HTML tags are not permitted inside customer reviews.", 400);
  }
  if (photoUrl && !isValidReviewPhotoUrl(photoUrl)) {
    throw new InquiryApiError("File uploads and Base64 images are not supported.", 400);
  }
  const isVerifiedBooking = await verifyBookingReferenceInLedger(bookingReference);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  return withStoreLock(async () => {
    const store = readLocalStore();
    if (clientRequestId) {
      const existing = store.reviews.find(
        (r) => r.clientRequestId === clientRequestId
      );
      if (existing) {
        return {
          ok: true,
          status: "pending",
          review: toPublicReview(existing),
          isVerifiedBooking: existing.isVerifiedBooking,
          duplicatePrevented: true
        };
      }
    }
    const dupContent = store.reviews.find(
      (r) => r.customerName.trim().toLowerCase() === customerName.toLowerCase() && r.reviewText.trim().toLowerCase() === reviewText.toLowerCase() && Date.now() - Date.parse(r.createdAt) < 15 * 60 * 1e3
    );
    if (dupContent) {
      throw new InquiryApiError("You have already submitted this review.", 409);
    }
    const record = {
      id: crypto2.randomUUID(),
      customerName,
      customerLocation: customerLocation || void 0,
      source: "company",
      status: "pending",
      isFeatured: false,
      rating,
      reviewText,
      bookingReference,
      packageId,
      packageName,
      travelDate,
      travelerType,
      photoUrl,
      isVerifiedBooking,
      importedByAdmin: false,
      submittedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...clientRequestId ? { clientRequestId } : {}
    };
    store.reviews.unshift(record);
    appendLocalNotification(store, {
      type: "review",
      title: `New review pending approval \xB7 ${customerName} (${rating}/5)`,
      message: `${reviewText.slice(0, 260)}`,
      relatedId: record.id
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return {
      ok: true,
      status: "pending",
      review: toPublicReview(record),
      isVerifiedBooking
    };
  });
}
async function getAdminCustomerReviews() {
  let reviews = [];
  reviews = sortReviewsBySubmittedDesc(readLocalStore().reviews.map(normalizeLocalReview));
  return {
    reviews,
    counts: {
      total: reviews.length,
      pending: reviews.filter((r) => r.status === "pending").length,
      approved: reviews.filter((r) => r.status === "approved").length,
      rejected: reviews.filter((r) => r.status === "rejected").length,
      featured: reviews.filter((r) => r.status === "approved" && r.isFeatured).length,
      company: reviews.filter((r) => r.source === "company").length,
      google: reviews.filter((r) => r.source === "google").length
    }
  };
}
function parseGenuineOriginalDate(raw) {
  const str = String(raw || "").trim();
  if (!str) {
    throw new InquiryApiError(
      "Original submission date (submittedAt) is required when importing genuine historical reviews.",
      400
    );
  }
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(str) ? `${str}T12:00:00.000Z` : str;
  const parsed = Date.parse(normalized);
  if (!Number.isFinite(parsed)) {
    throw new InquiryApiError(`Invalid original submission date: "${str}". Use YYYY-MM-DD or ISO format.`, 400);
  }
  if (parsed > Date.now() + 24 * 60 * 60 * 1e3) {
    throw new InquiryApiError("Original submission date cannot be in the future.", 400);
  }
  return new Date(parsed).toISOString();
}
async function importAdminCustomerReviews(payload) {
  const rawList = Array.isArray(payload.reviews) ? payload.reviews : payload.review && typeof payload.review === "object" ? [payload.review] : [];
  if (rawList.length === 0) {
    throw new InquiryApiError("Provide at least one customer review to import.", 400);
  }
  if (rawList.length > 50) {
    throw new InquiryApiError("You can import up to 50 reviews per batch.", 400);
  }
  const normalizedBatch = [];
  for (const item of rawList) {
    const customerName = String(item.customerName || "").trim().slice(0, 120);
    const customerLocation = String(item.customerLocation || "").trim().slice(0, 120);
    const sourceRaw = String(item.source || "").trim().toLowerCase();
    const source = sourceRaw === "google" ? "google" : "company";
    if (sourceRaw !== "company" && sourceRaw !== "google") {
      throw new InquiryApiError('Review source must be explicitly set to "company" or "google".', 400);
    }
    const rating = Math.round(Number(item.rating));
    const reviewText = String(item.reviewText || "").trim().slice(0, 1200);
    if (customerName.length < 2 || /<[^>]+>/.test(customerName)) {
      throw new InquiryApiError("Each imported review requires a genuine customer name (min 2 chars).", 400);
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw new InquiryApiError(`Invalid rating for "${customerName}". Rating must be 1\u20135.`, 400);
    }
    if (reviewText.length < 10 || /<[^>]+>/.test(reviewText)) {
      throw new InquiryApiError(`Feedback for "${customerName}" must be at least 10 characters without HTML.`, 400);
    }
    const submittedAt = parseGenuineOriginalDate(item.submittedAt);
    normalizedBatch.push({
      customerName,
      customerLocation: customerLocation || void 0,
      source,
      status: "approved",
      isFeatured: Boolean(item.isFeatured),
      rating,
      reviewText,
      bookingReference: String(item.bookingReference || "").trim().toUpperCase() || void 0,
      packageId: String(item.packageId || "").trim() || void 0,
      packageName: String(item.packageName || "").trim() || void 0,
      travelDate: String(item.travelDate || "").trim() || void 0,
      travelerType: String(item.travelerType || "").trim() || void 0,
      photoUrl: void 0,
      isVerifiedBooking: Boolean(item.isVerifiedBooking),
      importedByAdmin: true,
      submittedAt
    });
  }
  const incomingFeaturedCount = normalizedBatch.filter((r) => r.isFeatured).length;
  const existingOverview = await getAdminCustomerReviews();
  const currentFeaturedCount = existingOverview.counts.featured;
  if (currentFeaturedCount + incomingFeaturedCount > MAX_FEATURED_REVIEWS) {
    throw new InquiryApiError(
      `Only ${MAX_FEATURED_REVIEWS} reviews can be featured at once (${currentFeaturedCount} currently active).`,
      400
    );
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  return withStoreLock(async () => {
    const store = readLocalStore();
    const imported = normalizedBatch.map((r) => ({
      ...r,
      id: crypto2.randomUUID(),
      createdAt: nowIso,
      updatedAt: nowIso
    }));
    store.reviews = sortReviewsBySubmittedDesc([...imported, ...store.reviews.map(normalizeLocalReview)]);
    writeLocalStore(store);
    broadcastOffersUpdated();
    return { imported, count: imported.length };
  });
}
async function updateAdminCustomerReview(id, patch) {
  const cleanId = String(id || "").trim();
  if (!cleanId) throw new InquiryApiError("Review ID is required.", 400);
  const overview = await getAdminCustomerReviews();
  const current = overview.reviews.find((r) => r.id === cleanId);
  if (!current) throw new InquiryApiError("Review record not found.", 404);
  const nextStatus = patch.status ?? current.status;
  if (!VALID_REVIEW_STATUSES.includes(nextStatus)) {
    throw new InquiryApiError("Invalid review status.", 400);
  }
  const nextSource = patch.source ?? current.source;
  if (!VALID_REVIEW_SOURCES.includes(nextSource)) {
    throw new InquiryApiError("Review source must be company or google.", 400);
  }
  let nextFeatured = typeof patch.isFeatured === "boolean" ? patch.isFeatured : current.isFeatured;
  if (nextStatus !== "approved") {
    nextFeatured = false;
  }
  if (nextFeatured && nextStatus === "approved") {
    const otherFeatured = overview.reviews.filter(
      (r) => r.id !== cleanId && r.status === "approved" && r.isFeatured
    ).length;
    if (otherFeatured >= MAX_FEATURED_REVIEWS) {
      throw new InquiryApiError(
        `Maximum of ${MAX_FEATURED_REVIEWS} featured reviews is already selected. Unfeature one first.`,
        400
      );
    }
  }
  const nextName = patch.customerName !== void 0 ? String(patch.customerName).trim().slice(0, 120) : current.customerName;
  if (nextName.length < 2 || /<[^>]+>/.test(nextName)) {
    throw new InquiryApiError("Customer name must be at least 2 characters.", 400);
  }
  const nextLocation = patch.customerLocation !== void 0 ? String(patch.customerLocation).trim().slice(0, 120) : current.customerLocation || "";
  const nextRating = patch.rating !== void 0 ? Math.round(Number(patch.rating)) : current.rating;
  if (!Number.isFinite(nextRating) || nextRating < 1 || nextRating > 5) {
    throw new InquiryApiError("Rating must be between 1 and 5.", 400);
  }
  const nextText = patch.reviewText !== void 0 ? String(patch.reviewText).trim().slice(0, 1200) : current.reviewText;
  if (nextText.length < 10 || /<[^>]+>/.test(nextText)) {
    throw new InquiryApiError("Review text must be at least 10 characters without HTML.", 400);
  }
  const nextSubmittedAt = patch.submittedAt !== void 0 ? parseGenuineOriginalDate(patch.submittedAt) : current.submittedAt;
  const nextVerified = typeof patch.isVerifiedBooking === "boolean" ? patch.isVerifiedBooking : current.isVerifiedBooking;
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.reviews.findIndex((r) => r.id === cleanId);
    if (idx === -1) throw new InquiryApiError("Review record not found.", 404);
    const updated = {
      ...normalizeLocalReview(store.reviews[idx]),
      status: nextStatus,
      isFeatured: nextFeatured,
      source: nextSource,
      customerName: nextName,
      customerLocation: nextLocation || void 0,
      rating: nextRating,
      reviewText: nextText,
      submittedAt: nextSubmittedAt,
      isVerifiedBooking: nextVerified,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    store.reviews[idx] = updated;
    writeLocalStore(store);
    broadcastOffersUpdated();
    return updated;
  });
}
async function deleteAdminCustomerReview(id) {
  const cleanId = String(id || "").trim();
  if (!cleanId) throw new Error("Review ID is required.");
  await withStoreLock(async () => {
    const store = readLocalStore();
    store.reviews = store.reviews.filter((r) => r.id !== cleanId);
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
}
var VALID_AVAILABILITIES = ["Daily", "Morning Only", "Seasonal", "Limited"];
function defaultWebsiteSettings() {
  return {
    id: "default",
    ...CONTACT_CONFIG,
    logoUrl: "",
    announcementEnabled: Boolean(BUSINESS_CONFIG.announcementEnabled),
    announcementText: BUSINESS_CONFIG.announcementText || "",
    announcementLink: BUSINESS_CONFIG.announcementLink || "/packages",
    heroEyebrow: "",
    heroHeadlineLine1: "",
    heroHeadlineLine2: "",
    heroSupporting: "",
    childMinAge: BUSINESS_CONFIG.childPricing?.childMinAge ?? 1,
    childFreeMaxAge: BUSINESS_CONFIG.childPricing?.childFreeMaxAge ?? 5,
    childMaxAge: BUSINESS_CONFIG.childPricing?.childMaxAge ?? 5,
    childDiscountPercentage: 0,
    googleReviewUrl: BUSINESS_CONFIG.googleReviewUrl || "",
    supportOnline: true
  };
}
function appendLocalNotification(store, input) {
  const rec = {
    id: crypto2.randomUUID(),
    type: input.type,
    title: input.title.slice(0, 160),
    message: input.message.slice(0, 2e3),
    relatedId: input.relatedId || null,
    isRead: false,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.notifications.unshift(rec);
  if (store.notifications.length > 300) {
    store.notifications = store.notifications.slice(0, 300);
  }
}
async function getPackageOverridesList() {
  return readLocalStore().packageOverrides || [];
}
async function getEffectivePackages() {
  const overrides = await getPackageOverridesList();
  const base = SAFARI_PACKAGES.map((pkg, idx) => ({
    ...pkg,
    isPublished: true,
    sortOrder: (idx + 1) * 10
  }));
  return applyPackageOverrides(base, overrides);
}
async function upsertPackageOverrideRecord(packageId, patch) {
  const cleanId = String(packageId || "").trim();
  const baseIdx = SAFARI_PACKAGES.findIndex((p) => p.id === cleanId);
  if (baseIdx === -1) {
    throw new Error("Safari package not found.");
  }
  const basePkg = SAFARI_PACKAGES[baseIdx];
  const existingOverrides = await getPackageOverridesList();
  const prev = existingOverrides.find((o) => o.id === cleanId);
  const adultPrice = Math.round(Number(patch.adultPrice ?? prev?.adultPrice ?? basePkg.adultPrice));
  if (!Number.isFinite(adultPrice) || adultPrice < 1 || adultPrice > 5e4) {
    throw new Error("Base rate must be between AED 1 and AED 50,000.");
  }
  let sellingPrice = prev?.sellingPrice ?? basePkg.sellingPrice ?? null;
  if (patch.sellingPrice !== void 0) {
    if (patch.sellingPrice === null || patch.sellingPrice === "") {
      sellingPrice = null;
    } else {
      const parsedSale = Math.round(Number(patch.sellingPrice));
      if (!Number.isFinite(parsedSale) || parsedSale < 1 || parsedSale > adultPrice) {
        throw new Error("Sale rate must be between AED 1 and the base rate.");
      }
      sellingPrice = parsedSale;
    }
  }
  let privateVehiclePrice = prev?.privateVehiclePrice ?? basePkg.privateVehiclePrice ?? null;
  if (patch.privateVehiclePrice !== void 0) {
    if (patch.privateVehiclePrice === null || patch.privateVehiclePrice === "" || Number(patch.privateVehiclePrice) === 0) {
      privateVehiclePrice = null;
    } else {
      const parsedPriv = Math.round(Number(patch.privateVehiclePrice));
      if (!Number.isFinite(parsedPriv) || parsedPriv < 50 || parsedPriv > 5e4) {
        throw new Error("Private 4x4 price must be at least AED 50.");
      }
      privateVehiclePrice = parsedPriv;
    }
  }
  const rawAvail = String(patch.availability ?? prev?.availability ?? basePkg.availability);
  const availability = VALID_AVAILABILITIES.includes(rawAvail) ? rawAvail : basePkg.availability;
  const featured = typeof patch.featured === "boolean" ? patch.featured : prev?.featured ?? basePkg.featured;
  const isPublished = typeof patch.isPublished === "boolean" ? patch.isPublished : prev?.isPublished ?? true;
  const sortOrder = Math.max(
    1,
    Math.min(1e4, Math.round(Number(patch.sortOrder ?? prev?.sortOrder ?? (baseIdx + 1) * 10)))
  );
  const override = {
    id: cleanId,
    adultPrice,
    sellingPrice,
    privateVehiclePrice,
    availability,
    featured,
    isPublished,
    sortOrder,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  await withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.packageOverrides.findIndex((o) => o.id === cleanId);
    if (idx === -1) {
      store.packageOverrides.push(override);
    } else {
      store.packageOverrides[idx] = override;
    }
    writeLocalStore(store);
    broadcastOffersUpdated();
  });
  const effective = await getEffectivePackages();
  const updatedPkg = effective.find((p) => p.id === cleanId);
  return { package: updatedPkg, override };
}
function mergeWebsiteSettings(partial) {
  const base = defaultWebsiteSettings();
  if (!partial || typeof partial !== "object") return base;
  const whatsappNumber = partial.whatsappNumber ? getCleanWhatsAppNumber(String(partial.whatsappNumber)) : base.whatsappNumber;
  return {
    ...base,
    ...partial,
    id: "default",
    whatsappNumber: whatsappNumber || base.whatsappNumber,
    childFreeMaxAge: Math.min(
      12,
      Math.max(1, Math.round(Number(partial.childFreeMaxAge ?? base.childFreeMaxAge) || 5))
    ),
    childMaxAge: Math.min(
      12,
      Math.max(1, Math.round(Number(partial.childFreeMaxAge ?? base.childFreeMaxAge) || 5))
    ),
    childDiscountPercentage: 0,
    supportOnline: partial.supportOnline !== void 0 ? Boolean(partial.supportOnline) : base.supportOnline
  };
}
async function getWebsiteSettings() {
  return mergeWebsiteSettings(readLocalStore().siteSettings);
}
async function updateWebsiteSettings(patch, adminUserId) {
  const current = await getWebsiteSettings();
  const next = mergeWebsiteSettings({
    ...current,
    brandName: typeof patch.brandName === "string" && patch.brandName.trim() ? patch.brandName.trim().slice(0, 120) : current.brandName,
    businessName: typeof patch.businessName === "string" && patch.businessName.trim() ? patch.businessName.trim().slice(0, 140) : current.businessName,
    tagline: typeof patch.tagline === "string" ? patch.tagline.trim().slice(0, 200) : current.tagline,
    whatsappNumber: typeof patch.whatsappNumber === "string" && patch.whatsappNumber.trim() ? getCleanWhatsAppNumber(patch.whatsappNumber.trim()) : current.whatsappNumber,
    whatsappDisplay: typeof patch.whatsappDisplay === "string" && patch.whatsappDisplay.trim() ? patch.whatsappDisplay.trim().slice(0, 40) : current.whatsappDisplay,
    whatsappDefaultMessage: typeof patch.whatsappDefaultMessage === "string" ? patch.whatsappDefaultMessage.trim().slice(0, 300) : current.whatsappDefaultMessage,
    phoneNumber: typeof patch.phoneNumber === "string" && patch.phoneNumber.trim() ? patch.phoneNumber.trim().slice(0, 40) : current.phoneNumber,
    phoneDisplay: typeof patch.phoneDisplay === "string" && patch.phoneDisplay.trim() ? patch.phoneDisplay.trim().slice(0, 40) : current.phoneDisplay,
    businessEmail: typeof patch.businessEmail === "string" && patch.businessEmail.trim() ? patch.businessEmail.trim().slice(0, 140) : current.businessEmail,
    operatingHours: typeof patch.operatingHours === "string" && patch.operatingHours.trim() ? patch.operatingHours.trim().slice(0, 120) : current.operatingHours,
    locationLabel: typeof patch.locationLabel === "string" && patch.locationLabel.trim() ? patch.locationLabel.trim().slice(0, 160) : current.locationLabel,
    businessAddress: typeof patch.businessAddress === "string" && patch.businessAddress.trim() ? patch.businessAddress.trim().slice(0, 220) : current.businessAddress,
    announcementEnabled: typeof patch.announcementEnabled === "boolean" ? patch.announcementEnabled : current.announcementEnabled,
    announcementText: typeof patch.announcementText === "string" ? patch.announcementText.trim().slice(0, 240) : current.announcementText,
    announcementLink: typeof patch.announcementLink === "string" && isValidSafeAssetOrHttpUrl(patch.announcementLink) ? patch.announcementLink.trim().slice(0, 200) || "/packages" : current.announcementLink,
    heroEyebrow: typeof patch.heroEyebrow === "string" ? patch.heroEyebrow.trim().slice(0, 100) : current.heroEyebrow,
    heroHeadlineLine1: typeof patch.heroHeadlineLine1 === "string" ? patch.heroHeadlineLine1.trim().slice(0, 100) : current.heroHeadlineLine1,
    heroHeadlineLine2: typeof patch.heroHeadlineLine2 === "string" ? patch.heroHeadlineLine2.trim().slice(0, 100) : current.heroHeadlineLine2,
    heroSupporting: typeof patch.heroSupporting === "string" ? patch.heroSupporting.trim().slice(0, 320) : current.heroSupporting,
    childFreeMaxAge: patch.childFreeMaxAge !== void 0 ? Math.min(12, Math.max(1, Math.round(Number(patch.childFreeMaxAge) || 5))) : current.childFreeMaxAge,
    googleReviewUrl: typeof patch.googleReviewUrl === "string" && isValidSafeAssetOrHttpUrl(patch.googleReviewUrl) ? patch.googleReviewUrl.trim().slice(0, 300) : current.googleReviewUrl,
    supportOnline: typeof patch.supportOnline === "boolean" ? patch.supportOnline : current.supportOnline
  });
  return withStoreLock(async () => {
    const store = readLocalStore();
    store.siteSettings = next;
    appendLocalNotification(store, {
      type: "system",
      title: "Website settings updated",
      message: `Storefront contact, hero copy, and child age policy synced live.`
    });
    writeLocalStore(store);
    broadcastOffersUpdated();
    return next;
  });
}
async function getAdminNotifications() {
  const store = readLocalStore();
  const list = [...store.notifications || []].sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt)
  );
  return {
    notifications: list.slice(0, 150),
    unreadCount: list.filter((n) => !n.isRead).length
  };
}
async function markNotificationRead(id, isRead) {
  const cleanId = String(id || "").trim();
  if (!cleanId) throw new Error("Notification ID is required.");
  return withStoreLock(async () => {
    const store = readLocalStore();
    const idx = store.notifications.findIndex((n) => n.id === cleanId);
    if (idx === -1) throw new Error("Notification not found.");
    const next = { ...store.notifications[idx], isRead };
    store.notifications[idx] = next;
    writeLocalStore(store);
    return next;
  });
}
async function markAllNotificationsRead() {
  await withStoreLock(async () => {
    const store = readLocalStore();
    store.notifications = store.notifications.map((n) => ({ ...n, isRead: true }));
    writeLocalStore(store);
  });
}
async function getAdminRevenueReport() {
  const { bookings } = await getAdminBookingsAndCustomers();
  const active = bookings.filter((b) => b.bookingStatus !== "cancelled");
  const cancelled = bookings.filter((b) => b.bookingStatus === "cancelled");
  const grossRevenueAed = active.reduce((s, b) => s + b.finalAmountAed, 0);
  const collectedRevenueAed = active.filter((b) => b.paymentStatus === "paid").reduce((s, b) => s + b.finalAmountAed, 0);
  const refundedAmountAed = bookings.filter((b) => b.paymentStatus === "refunded").reduce((s, b) => s + b.finalAmountAed, 0);
  const pendingCollectionAed = active.filter((b) => b.paymentStatus === "unpaid" || b.paymentStatus === "deposit_paid").reduce((s, b) => s + b.finalAmountAed, 0);
  const packageDiscountsAed = active.reduce((s, b) => s + b.packageDiscountAed, 0);
  const couponDiscountsAed = active.reduce((s, b) => s + b.promoDiscountAed, 0);
  const direct = active.filter((b) => b.bookingChannel === "direct_request");
  const whatsapp = active.filter((b) => b.bookingChannel === "whatsapp_inquiry");
  const byPaymentStatus = VALID_PAYMENT_STATUSES.map((status) => {
    const matching = bookings.filter((b) => b.paymentStatus === status);
    return {
      status,
      count: matching.length,
      amountAed: matching.reduce((s, b) => s + b.finalAmountAed, 0)
    };
  });
  const byPaymentMethod = VALID_PAYMENT_METHODS.map((method) => {
    const matching = active.filter((b) => b.paymentMethod === method);
    return {
      method,
      count: matching.length,
      amountAed: matching.reduce((s, b) => s + b.finalAmountAed, 0)
    };
  });
  const pkgMap = /* @__PURE__ */ new Map();
  for (const b of active) {
    const prev = pkgMap.get(b.packageId);
    const guests = b.adults + (b.olderChildren || 0) + b.smallChildren;
    if (!prev) {
      pkgMap.set(b.packageId, {
        packageId: b.packageId,
        packageName: b.packageName,
        bookingsCount: 1,
        guestsCount: guests,
        revenueAed: b.finalAmountAed,
        couponSavingsAed: b.promoDiscountAed
      });
    } else {
      prev.bookingsCount += 1;
      prev.guestsCount += guests;
      prev.revenueAed += b.finalAmountAed;
      prev.couponSavingsAed += b.promoDiscountAed;
    }
  }
  const dailyMap = /* @__PURE__ */ new Map();
  for (const b of active) {
    const day = (b.createdAt || "").slice(0, 10) || b.travelDate;
    const prev = dailyMap.get(day);
    if (!prev) {
      dailyMap.set(day, { date: day, bookingsCount: 1, revenueAed: b.finalAmountAed });
    } else {
      prev.bookingsCount += 1;
      prev.revenueAed += b.finalAmountAed;
    }
  }
  return {
    totalBookings: bookings.length,
    activeBookings: active.length,
    cancelledBookings: cancelled.length,
    grossRevenueAed,
    collectedRevenueAed,
    pendingCollectionAed,
    refundedAmountAed,
    packageDiscountsAed,
    couponDiscountsAed,
    directBookingsCount: direct.length,
    directRevenueAed: direct.reduce((s, b) => s + b.finalAmountAed, 0),
    whatsappBookingsCount: whatsapp.length,
    whatsappRevenueAed: whatsapp.reduce((s, b) => s + b.finalAmountAed, 0),
    byPaymentStatus,
    byPaymentMethod,
    byPackage: Array.from(pkgMap.values()).sort((a, b) => b.revenueAed - a.revenueAed),
    dailyTrend: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-14)
  };
}

// src/server/vercel-entry.ts
function isMalformedJsonError(err) {
  return err instanceof SyntaxError && typeof err === "object" && err !== null && "status" in err && err.status === 400 && "body" in err;
}
async function createVercelApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (isSecureRequest(req)) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });
  app.use(express.json({ limit: "1mb" }));
  app.use((err, req, res, next) => {
    if (isMalformedJsonError(err)) {
      return res.status(400).json({ error: "Invalid JSON request payload." });
    }
    if (req.path.startsWith("/api")) {
      return res.status(500).json({ error: "Unable to process request." });
    }
    next(err);
  });
  app.get("/api/health", async (_req, res) => {
    const diag = await probeFirebaseFirestore();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.status(diag.firestoreReady ? 200 : 503).json({
      ok: diag.firestoreReady,
      runtime: "vercel",
      firebaseConfigured: diag.projectIdConfigured,
      firestoreServerSyncConfigured: diag.credentialsPresent && diag.firestoreReady,
      firestoreReady: diag.firestoreReady,
      credentialSource: diag.credentialSource,
      databaseId: diag.databaseId,
      firestoreErrorCode: diag.firestoreReady ? null : diag.lastErrorCode
    });
  });
  registerOfferApiRoutes(app);
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app.get("/robots.txt", (req, res) => {
    const siteUrl = getRequestOrigin(req);
    res.setHeader("Cache-Control", "public, max-age=300");
    res.type("text/plain; charset=utf-8").send(buildRobotsTxt(siteUrl));
  });
  app.get("/sitemap.xml", (req, res) => {
    const siteUrl = getRequestOrigin(req);
    const xml = buildSitemapXml(siteUrl, SAFARI_PACKAGES);
    res.setHeader("Cache-Control", "public, max-age=300");
    res.type("application/xml; charset=utf-8").send(xml);
  });
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const errObj = err;
    console.error(
      JSON.stringify({
        tag: "VercelExpressError",
        method: req.method,
        path: req.path,
        errorName: errObj?.name || typeof err,
        errorCode: errObj?.code ?? null,
        errorMessage: String(errObj?.message || err || "unknown").slice(0, 500)
      })
    );
    if (req.path.startsWith("/api")) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.status(500).json({
        error: "Unable to complete the request.",
        code: "internal_api_error"
      });
    }
    return next(err);
  });
  return app;
}
var vercelAppPromise = null;
function getVercelApp() {
  if (!vercelAppPromise) {
    vercelAppPromise = createVercelApp().catch((err) => {
      vercelAppPromise = null;
      throw err;
    });
  }
  return vercelAppPromise;
}
async function handler(req, res) {
  try {
    const app = await getVercelApp();
    return app(req, res);
  } catch (err) {
    const errObj = err;
    console.error(
      JSON.stringify({
        tag: "VercelHandlerError",
        method: req?.method || "UNKNOWN",
        url: String(req?.url || "").slice(0, 200),
        errorName: errObj?.name || typeof err,
        errorCode: errObj?.code ?? null,
        errorMessage: String(errObj?.message || err || "unknown").slice(0, 500)
      })
    );
    if (!res.headersSent) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.status(503).json({
        error: "Database or API temporarily unavailable. Please verify Firebase environment variables and try again.",
        code: "serverless_init_failed"
      });
    }
  }
}
export {
  handler as default
};
