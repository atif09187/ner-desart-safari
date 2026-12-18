import { CONTACT_CONFIG, ContactConfig } from '../config/contact-config';
import { HERO_MEDIA } from '../config/image-config';
import { SAFARI_PACKAGES, SafariPackage, calculatePackagePricing } from '../config/package-data';
import { GENERAL_FAQS } from '../config/website-config';

export interface RouteSeoOverride {
  path: string;
  title: string;
  description: string;
  ogImage?: string;
}

export interface RouteSeoOptions {
  packages?: SafariPackage[];
  settings?: Partial<ContactConfig> & { logoUrl?: string };
  seoOverrides?: RouteSeoOverride[];
  faqs?: { question: string; answer: string }[];
}

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  ogImage: string;
  robots: 'index, follow' | 'noindex, nofollow';
  breadcrumbName: string;
  isNotFound?: boolean;
  jsonLd: Record<string, unknown>[];
}

function buildOrganizationAndLocalBusinessSchema(
  settings: ContactConfig & { logoUrl?: string }
) {
  const siteUrl = settings.websiteUrl || CONTACT_CONFIG.websiteUrl;
  const logoAbs =
    settings.logoUrl && settings.logoUrl.startsWith('http')
      ? settings.logoUrl
      : `${siteUrl}${HERO_MEDIA.poster}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings.brandName,
      url: siteUrl,
      logo: logoAbs,
      foundingDate: '2017',
      email: settings.businessEmail,
      telephone: settings.phoneNumber,
      sameAs: Object.values(settings.socialLinks).filter(Boolean),
    },
    {
      '@context': 'https://schema.org',
      '@type': ['TravelAgency', 'LocalBusiness'],
      name: settings.brandName,
      url: siteUrl,
      image: logoAbs,
      email: settings.businessEmail,
      telephone: settings.phoneNumber,
      priceRange: (() => {
        const eveningPkg = SAFARI_PACKAGES.find((p) => p.id === 'pkg-evening-safari');
        const luxuryPkg = SAFARI_PACKAGES.find((p) => p.id === 'pkg-luxury-private-safari');
        const minAed = eveningPkg ? calculatePackagePricing(eveningPkg).finalPrice : 115;
        const maxAed = luxuryPkg ? calculatePackagePricing(luxuryPkg).originalPrice : 3000;
        return `AED ${minAed.toLocaleString('en-US')} - AED ${maxAed.toLocaleString('en-US')}`;
      })(),
      areaServed: {
        '@type': 'City',
        name: 'Dubai',
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.locationLabel,
        addressLocality: 'Dubai',
        addressRegion: 'Dubai',
        addressCountry: 'AE',
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ],
          opens: '06:00',
          closes: '23:00',
        },
      ],
      sameAs: Object.values(settings.socialLinks).filter(Boolean),
    },
  ];
}

function buildBreadcrumbSchema(siteUrl: string, items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

function getStaticRoutes(
  siteUrl: string,
  faqs: { question: string; answer: string }[]
): Record<
  string,
  Omit<RouteSeoMeta, 'jsonLd' | 'robots'> & {
    robots?: 'index, follow' | 'noindex, nofollow';
    extraSchemas?: Record<string, unknown>[];
  }
> {
  return {
    '/': {
      path: '/',
      title: 'Dubai Desert Safari Tours – Luxury Dunes & Arabian Adventures',
      description:
        'Operating in Dubai since 2017. Book 4x4 Lahbab dune bashing, morning & evening desert safaris, quad bikes, dune buggies, and VIP BBQ camps with free hotel pickup.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Home',
      extraSchemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'TouristAttraction',
          name: 'Dubai Desert Safari Tours — Lahbab Red Dunes',
          description:
            'Guided 4x4 desert safari tours, dune bashing, camel riding, sandboarding, and evening camp hospitality across Dubai’s red sand desert.',
          url: siteUrl,
          touristType: ['Adventure travelers', 'Families', 'Couples'],
          isAccessibleForFree: false,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        },
      ],
    },
    '/packages': {
      path: '/packages',
      title: 'Dubai Desert Safari Packages – Morning, Evening, VIP & Buggy',
      description: (() => {
        const eveningPkg = SAFARI_PACKAGES.find((p) => p.id === 'pkg-evening-safari');
        const morningPkg = SAFARI_PACKAGES.find((p) => p.id === 'pkg-morning-safari');
        const eveningAed = eveningPkg ? calculatePackagePricing(eveningPkg).finalPrice : 115;
        const morningAed = morningPkg ? calculatePackagePricing(morningPkg).finalPrice : 140;
        return `Compare all Dubai Desert Safari packages in AED: Evening BBQ Safaris from AED ${eveningAed}, Morning Red Dunes from AED ${morningAed}, Private 4x4 tours, and Dune Buggies.`;
      })(),
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Safari Packages',
    },
    '/about': {
      path: '/about',
      title: 'About Dubai Desert Safari Tours – Safety & Fleet Standards',
      description:
        'Operating since 2017: licensed 4x4 off-road safari drivers, roll-cage vehicle safety checks, Dubai hotel pickup logistics, and Arabian desert camp hospitality.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'About Us',
    },
    '/gallery': {
      path: '/gallery',
      title: 'Dubai Desert Safari Gallery – Red Dunes, 4x4s & Desert Camps',
      description:
        'Browse photographs of Lahbab red dunes, sunset 4x4 dune bashing, camel caravans, quad bike trails, sandboarding, and lantern-lit desert camps.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Gallery',
    },
    '/reviews': {
      path: '/reviews',
      title: 'Guest Reviews & Star Ratings – Dubai Desert Safari Tours',
      description:
        'Explore guest ratings and experience highlights for our Morning, Evening, Private, and Overnight Dubai Desert Safari tours, or submit your own feedback.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Reviews',
    },
    '/faq': {
      path: '/faq',
      title: 'Dubai Desert Safari FAQ – Pickup, Attire, BBQ & Safety Rules',
      description:
        'Get answers on Dubai desert safari hotel pickup windows, dress code, vegetarian BBQ dinner options, quad bike age limits, and 24-hour free rescheduling.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'FAQ',
      extraSchemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        },
      ],
    },
    '/contact': {
      path: '/contact',
      title: 'Contact Dubai Desert Safari Tours – Reservations & WhatsApp',
      description:
        'Contact our Dubai reservations desk via WhatsApp, phone, or email for private 4x4 charters, group desert safari rates, and custom hotel pickups.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Contact Us',
    },
    '/support': {
      path: '/support',
      title: 'Reservations Support & Live Concierge – Dubai Desert Safari',
      description:
        'Open a live reservations support inquiry with our Dubai desert safari coordinators for pickup scheduling, dietary requests, and instant WhatsApp help.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Reservations Support',
    },
    '/booking': {
      path: '/booking',
      title: 'Book Dubai Desert Safari Online – Instant AED Fare Calculator',
      description:
        'Reserve your Dubai Desert Safari in 4 guided steps: customer details, safari package selection, date & pickup details with child discounts, and WhatsApp dispatch.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Booking',
    },
    '/privacy-policy': {
      path: '/privacy-policy',
      title: 'Privacy Policy – Dubai Desert Safari Tours',
      description:
        'Read how Dubai Desert Safari Tours collects, secures, and uses guest booking and pickup contact information solely for tour coordination.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Privacy Policy',
    },
    '/terms': {
      path: '/terms',
      title: 'Terms & Conditions – Dubai Desert Safari Tours',
      description:
        'Review health and safety advisories, shared 4x4 pickup windows, and self-drive quad bike or dune buggy age rules for Dubai Desert Safari Tours.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Terms & Conditions',
    },
    '/cancellation-policy': {
      path: '/cancellation-policy',
      title: 'Cancellation & Rescheduling Policy – Dubai Desert Safari Tours',
      description:
        'Learn about our 24-hour free cancellation and rescheduling policy, weather safety adjustments, and tour departure guidelines in Dubai.',
      ogImage: HERO_MEDIA.poster,
      breadcrumbName: 'Cancellation Policy',
    },
    '/admin': {
      path: '/admin',
      title: 'Offers Management Console – Dubai Desert Safari Tours',
      description: 'Internal offers, coupon codes, and redemption management console.',
      ogImage: HERO_MEDIA.poster,
      robots: 'noindex, nofollow',
      breadcrumbName: 'Admin',
    },
    '/admin/offers': {
      path: '/admin/offers',
      title: 'Offers Management Console – Dubai Desert Safari Tours',
      description: 'Internal offers, coupon codes, and redemption management console.',
      ogImage: HERO_MEDIA.poster,
      robots: 'noindex, nofollow',
      breadcrumbName: 'Admin Offers',
    },
  };
}

export function getRouteSeoMeta(pathname: string, options?: RouteSeoOptions): RouteSeoMeta {
  const normalizedRaw =
    pathname === '/' || pathname === '/index.html'
      ? '/'
      : pathname.replace(/\/+$/, '').replace(/\.html$/, '').replace(/^\/pages/, '');
  const cleanPath =
    normalizedRaw === '/2-seater-dune-buggy'
      ? '/dune-buggy'
      : normalizedRaw === '/private-safari'
      ? '/packages'
      : normalizedRaw;

  const mergedSettings: ContactConfig & { logoUrl?: string } = {
    ...CONTACT_CONFIG,
    ...options?.settings,
    socialLinks: {
      ...CONTACT_CONFIG.socialLinks,
      ...(options?.settings?.socialLinks || {}),
    },
  };
  const siteUrl = mergedSettings.websiteUrl || CONTACT_CONFIG.websiteUrl;

  const packages = options?.packages && options.packages.length > 0 ? options.packages : SAFARI_PACKAGES;
  const faqs = options?.faqs && options.faqs.length > 0 ? options.faqs : GENERAL_FAQS;
  const override = options?.seoOverrides?.find((o) => o.path === cleanPath);
  const orgAndLocalSchemas = buildOrganizationAndLocalBusinessSchema(mergedSettings);

  const staticRoutes = getStaticRoutes(siteUrl, faqs);
  const staticMatch = staticRoutes[cleanPath];
  if (staticMatch) {
    const breadcrumbs =
      cleanPath === '/'
        ? [{ name: 'Home', path: '/' }]
        : [
            { name: 'Home', path: '/' },
            { name: staticMatch.breadcrumbName, path: cleanPath },
          ];
    return {
      path: staticMatch.path,
      title: override?.title || staticMatch.title,
      description: override?.description || staticMatch.description,
      ogImage: override?.ogImage || staticMatch.ogImage,
      robots: staticMatch.robots || 'index, follow',
      breadcrumbName: staticMatch.breadcrumbName,
      jsonLd: [
        ...orgAndLocalSchemas,
        buildBreadcrumbSchema(siteUrl, breadcrumbs),
        ...(staticMatch.extraSchemas || []),
      ],
    };
  }

  const pkg = packages.find((p) => p.routePath === cleanPath || `/${p.slug}` === cleanPath);
  if (pkg) {
    const pricing = calculatePackagePricing(pkg);
    const parentPath = '/packages';
    const parentName = pkg.category === 'safari' ? 'Safari Packages' : 'Experiences';
    const pkgImage = (pkg as { ogImage?: string }).ogImage || pkg.coverImage;
    const pkgAbsImage = pkgImage.startsWith('http') ? pkgImage : `${siteUrl}${pkgImage}`;

    const offerSchema: Record<string, unknown> = {
      '@type': 'Offer',
      url: `${siteUrl}${pkg.routePath}`,
      priceCurrency: 'AED',
      price: String(pricing.finalPrice),
      availability: 'https://schema.org/InStock',
    };
    if (pkg.includedPersons) {
      offerSchema.eligibleQuantity = {
        '@type': 'QuantitativeValue',
        value: pkg.includedPersons,
        unitText: 'persons',
      };
    }

    const schemas: Record<string, unknown>[] = [
      ...orgAndLocalSchemas,
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: parentName, path: parentPath },
        { name: pkg.name, path: pkg.routePath },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: pkg.name,
        sku: pkg.id,
        category: pkg.subCategory || (pkg.category === 'safari' ? 'Desert Safari' : 'Desert Activity'),
        description: pkg.shortDescription,
        image: pkgAbsImage,
        brand: {
          '@type': 'Brand',
          name: mergedSettings.brandName,
        },
        offers: offerSchema,
      },
    ];

    if (pkg.itinerary && pkg.itinerary.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        name: pkg.name,
        description: override?.description || pkg.seoDescription,
        touristType: ['Tourists', 'Couples', 'Families', 'Adventure travelers'],
        itinerary: {
          '@type': 'ItemList',
          numberOfItems: pkg.itinerary.length,
          itemListElement: pkg.itinerary.map((stop, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: `${stop.time}: ${stop.activity}`,
          })),
        },
        offers: offerSchema,
      });
    }

    if (pkg.faqs && pkg.faqs.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: pkg.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }

    return {
      path: pkg.routePath,
      title: override?.title || pkg.seoTitle || pkg.name,
      description: override?.description || pkg.seoDescription || pkg.shortDescription,
      ogImage: override?.ogImage || pkgImage,
      robots: 'index, follow',
      breadcrumbName: pkg.name,
      jsonLd: schemas,
    };
  }

  return {
    path: cleanPath || '/',
    title: `Page Not Found (404) – ${mergedSettings.brandName}`,
    description:
      'The requested page or safari route could not be found. Browse our Dubai Desert Safari packages or contact our reservations team.',
    ogImage: HERO_MEDIA.poster,
    robots: 'noindex, nofollow',
    breadcrumbName: '404 Not Found',
    isNotFound: true,
    jsonLd: [],
  };
}
