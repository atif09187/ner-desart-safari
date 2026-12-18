export type LanguageCode = 'en' | 'ar' | 'hi';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'EN', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
];

export interface TranslationDictionary {
  nav: {
    home: string;
    packages: string;
    experiences: string;
    gallery: string;
    reviews: string;
    about: string;
    contact: string;
    support: string;
    faq: string;
    bookNow: string;
    menuOpen: string;
    menuClose: string;
    chooseLanguage: string;
    packagesDropdownLabel: string;
    experiencesDropdownLabel: string;
    allPackages: string;
  };
  hero: {
    eyebrow: string;
    headlineLine1: string;
    headlineLine2: string;
    supporting: string;
    primaryCta: string;
    secondaryCta: string;
    scrollPrompt: string;
  };
  quickSearch: {
    eyebrow: string;
    safariType: string;
    date: string;
    guests: string;
    guestSingular: string;
    guestPlural: string;
    submit: string;
  };
  sections: {
    featuredPackagesEyebrow: string;
    featuredPackagesTitle: string;
    viewAllPackages: string;
    experiencesEyebrow: string;
    experiencesTitle: string;
    whyChooseEyebrow: string;
    whyChooseTitle: string;
    whyChooseCta: string;
    galleryEyebrow: string;
    galleryTitle: string;
    viewFullGallery: string;
    viewAllPhotos: string;
    reviewsEyebrow: string;
    reviewsTitle: string;
    offersEyebrow: string;
    offersTitle: string;
    faqEyebrow: string;
    faqTitle: string;
    viewAllFaq: string;
    finalCtaEyebrow: string;
    finalCtaTitle: string;
    finalCtaBody: string;
    finalCtaButton: string;
  };
  common: {
    viewDetails: string;
    bookNow: string;
    startingFrom: string;
    exploreMorePackages: string;
    perAdult: string;
    perVehicle: string;
    perBuggy: string;
    perPerson: string;
    off: string;
    whatsappChat: string;
    supportChat: string;
    readMore: string;
    packagesCount: string;
    freeChildUnder5: string;
    compare: string;
    comparing: string;
    comparePackages: string;
    clearSelection: string;
    close: string;
    previous: string;
    next: string;
    photo: string;
    of: string;
    loadingPage: string;
  };
  packagesPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    filterEvening: string;
    filterMorning: string;
    filterPrivate: string;
    filterBuggy: string;
    filterExperiences: string;
    packagesShown: string;
    emptyStateTitle: string;
    emptyStateSubtitle: string;
    resetFilters: string;
    compareLimitNotice: string;
    compareSelectedTitle: string;
    compareBarPrompt: string;
    compareNow: string;
    compareModalEyebrow: string;
    compareModalTitle: string;
    comparePrice: string;
    compareDuration: string;
    comparePickup: string;
    compareVehicle: string;
    compareChildPolicy: string;
    compareHighlights: string;
    compareBook: string;
  };
  packageDetail: {
    backToPackages: string;
    privateCharterNote: string;
    childrenPolicyLine: string;
    childrenFixedLine: string;
    durationLabel: string;
    pickupLabel: string;
    vehicleLabel: string;
    locationLabel: string;
    includedTitle: string;
    excludedTitle: string;
    diningTitle: string;
    itineraryTitle: string;
    importantInfoTitle: string;
    addOnsTitle: string;
    faqTitle: string;
    galleryTitle: string;
    bookingSidebarEyebrow: string;
    dateLabel: string;
    adultsLabel: string;
    childrenPaidLabel: string;
    infantsFreeLabel: string;
    vehicleCountLabel: string;
    privateUpgradeToggle: string;
    estimatedTotal: string;
    continueBooking: string;
    askOnWhatsapp: string;
    childAgeRuleBanner: string;
    fixedVehicleSummary: string;
    freeAdultsAdded: string;
  };
  booking: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: {
      packageTitle: string;
      addonsTitle: string;
      dateGuestsTitle: string;
      confirmTitle: string;
    };
    step1: {
      heading: string;
      filterAll: string;
      filterEvening: string;
      filterMorning: string;
      filterPrivate: string;
      filterBuggy: string;
      filterExperiences: string;
      selectedLabel: string;
      selectLabel: string;
      seeMoreLabel: string;
      showLessLabel: string;
      nextButton: string;
    };
    step2: {
      heading: string;
      privateTransferCardTitle: string;
      privateTransferCardDesc: string;
      sharedIncludedNote: string;
      fixedVehicleNote: string;
      optionalAddOnsTitle: string;
      noAddOnsNote: string;
      perAdultShort: string;
      backButton: string;
      nextButton: string;
    };
    step3: {
      heading: string;
      tourDateLabel: string;
      calendarLegendSelected: string;
      calendarLegendToday: string;
      tomorrowChip: string;
      inTwoDaysChip: string;
      inThreeDaysChip: string;
      timeSlotLabel: string;
      timeSlotPlaceholder: string;
      adultsLabel: string;
      adultsHint: string;
      paidChildrenLabel: string;
      paidChildrenHint: string;
      infantsLabel: string;
      infantsHint: string;
      couponLabel: string;
      couponPlaceholder: string;
      applyCoupon: string;
      couponApplied: string;
      couponInvalid: string;
      capacityWarning: string;
      backButton: string;
      nextButton: string;
    };
    step4: {
      heading: string;
      fullNameLabel: string;
      fullNamePlaceholder: string;
      whatsappLabel: string;
      whatsappPlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      pickupLocationLabel: string;
      pickupLocationPlaceholder: string;
      pickupSuggestionsLabel: string;
      pickupDetailsLabel: string;
      pickupDetailsPlaceholder: string;
      specialRequestsLabel: string;
      specialRequestsPlaceholder: string;
      backButton: string;
      submitButton: string;
      submitDirectButton: string;
      continueWhatsappButton: string;
      validationName: string;
      validationPhone: string;
      validationEmail: string;
      validationPickup: string;
      validationDate: string;
      offerRedeemError: string;
    };
    summary: {
      eyebrow: string;
      title: string;
      selectedPackage: string;
      tourDate: string;
      departureSlot: string;
      guestsLabel: string;
      vehiclesLabel: string;
      basePackageLabel: string;
      paidChildrenLine: string;
      freeChildrenLine: string;
      privateVehicleLine: string;
      addOnsLine: string;
      discountLine: string;
      totalDue: string;
      perPersonEquivalent: string;
      freeCancellationNote: string;
      mobileSummaryToggle: string;
      hideBreakdown: string;
      showBreakdown: string;
      notSelectedYet: string;
    };
    confirmation: {
      eyebrow: string;
      title: string;
      subtitle: string;
      directEyebrow: string;
      directTitle: string;
      directSubtitle: string;
      referenceLabel: string;
      packageLabel: string;
      dateLabel: string;
      guestsLabel: string;
      pickupLabel: string;
      totalLabel: string;
      openWhatsappAgain: string;
      bookAnother: string;
      backHome: string;
      copiedMessage: string;
      copyDetails: string;
    };
  };
  reviews: {
    averageLabel: string;
    totalVerifiedLabel: string;
    noReviewsYetEyebrow: string;
    noReviewsYetTitle: string;
    noReviewsYetBody: string;
    inviteVerifiedPoint: string;
    invitePhotosPoint: string;
    inviteHonestPoint: string;
    verifiedBadge: string;
    guestFeedbackBadge: string;
    travelDatePrefix: string;
    shareStoryTitle: string;
    shareStorySubtitle: string;
    formNameLabel: string;
    formNamePlaceholder: string;
    formPackageLabel: string;
    formPackageOptional: string;
    formTravelDateLabel: string;
    formTravelerTypeLabel: string;
    travelerTypes: {
      couple: string;
      family: string;
      solo: string;
      group: string;
    };
    formBookingRefLabel: string;
    formBookingRefPlaceholder: string;
    formRatingLabel: string;
    formReviewLabel: string;
    formReviewPlaceholder: string;
    formPhotoLabel: string;
    formPhotoHint: string;
    submitReview: string;
    submittingReview: string;
    submitSuccess: string;
    viewAllReviews: string;
    writeReviewCta: string;
    googleReviewCta: string;
    readMore: string;
    showLess: string;
    pageEyebrow: string;
    pageTitle: string;
    pageSubtitle: string;
    filterAllRatings: string;
    starsSuffix: string;
    sortLabel: string;
    sortNewest: string;
    sortHighest: string;
    sortLowest: string;
    errorFileType: string;
    errorFileSize: string;
    errorTooFast: string;
    errorSubmitFailed: string;
    formLocationLabel: string;
    formLocationPlaceholder: string;
    allSourcesTab: string;
    companyReviewsTab: string;
    googleReviewsTab: string;
    companyReviewsSectionTitle: string;
    googleReviewsSectionTitle: string;
    companyBadgeLabel: string;
    googleBadgeLabel: string;
  };
  about: {
    eyebrow: string;
    title: string;
    subtitle: string;
    storyEyebrow: string;
    storyTitle: string;
    storyP1: string;
    storyP2: string;
    standardsTitle: string;
    fleetEyebrow: string;
    fleetTitle: string;
    fleetSubtitle: string;
    ctaTitle: string;
    ctaBody: string;
  };
  galleryPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    categories: {
      all: string;
      landscapes: string;
      vehicles: string;
      activities: string;
      sunset: string;
      camps: string;
      food: string;
    };
    photosCount: string;
    openLightboxHint: string;
  };
  faqPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    stillHaveQuestionsTitle: string;
    stillHaveQuestionsBody: string;
    contactDeskButton: string;
    openBookingButton: string;
  };
  contactPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    directChannelsTitle: string;
    whatsappDeskLabel: string;
    phoneLabel: string;
    emailLabel: string;
    hoursLabel: string;
    locationLabel: string;
    formEyebrow: string;
    formTitle: string;
    formSubtitle: string;
    nameLabel: string;
    phoneFieldLabel: string;
    emailFieldLabel: string;
    topicLabel: string;
    messageLabel: string;
    submitInquiryButton: string;
    submittingInquiryButton: string;
    referenceLabel: string;
    sendWhatsappButton: string;
    emailDirectButton: string;
    sentNotice: string;
  };
  supportPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    quickTopicsLabel: string;
    inputPlaceholder: string;
    sendToDesk: string;
    continueOnWhatsapp: string;
    clearChat: string;
    savedLocallyTag: string;
    directDeskBanner: string;
  };
  legalPage: {
    eyebrow: string;
    privacyTitle: string;
    termsTitle: string;
    cancellationTitle: string;
    lastUpdated: string;
    contactPrompt: string;
  };
  notFound: {
    eyebrow: string;
    title: string;
    body: string;
    homeButton: string;
    packagesButton: string;
  };
  floatingWhatsapp: {
    buttonLabel: string;
    greetingTitle: string;
    greetingSubtitle: string;
    greetingCta: string;
    dismissLabel: string;
    badgeLabel: string;
  };
  footer: {
    navigationTitle: string;
    packagesTitle: string;
    activitiesTitle: string;
    contactTitle: string;
    heritageNote: string;
    privacyPolicy: string;
    terms: string;
    cancellationPolicy: string;
    rightsReserved: string;
  };
  offersSystem: {
    announcementCopyCode: string;
    announcementCopied: string;
    announcementCta: string;
    dismissAnnouncement: string;
    endsInDubaiTime: string;
    daysShort: string;
    hoursShort: string;
    minsShort: string;
    secsShort: string;
    saveAmountPrefix: string;
    promoCodeLabel: string;
    claimOfferCta: string;
    checkerEyebrow: string;
    checkerTitle: string;
    checkerSubtitle: string;
    checkerPackageLabel: string;
    checkerDateLabel: string;
    checkerAdultsLabel: string;
    checkerChildrenLabel: string;
    checkerPrivateToggle: string;
    checkerCouponLabel: string;
    checkerCouponPlaceholder: string;
    checkerCheckButton: string;
    checkerChecking: string;
    checkerEligibleBadge: string;
    checkerStandardRateBadge: string;
    checkerInvalidCodeBadge: string;
    checkerOriginalRate: string;
    checkerPromoSavings: string;
    checkerChildSavings: string;
    checkerVsStandardRate: string;
    checkerFinalTotal: string;
    checkerApplyAndBook: string;
    checkerContinueBooking: string;
    checkerDubaiTimeNote: string;
    checkerAutoAppliedNote: string;
    gridValidAllPackages: string;
    gridMinGuests: string;
    gridUsesRemaining: string;
    limitedTimePrivilege: string;
    originalPriceLabel: string;
    offerPriceLabel: string;
    youSaveLabel: string;
    offerEndsLabel: string;
    sessionOfferLabel: string;
    claimOfferBookNow: string;
    daysLabel: string;
    hoursLabel: string;
    minutesLabel: string;
    secondsLabel: string;
    testimonialsEyebrow: string;
    testimonialsTitle: string;
    testimonialsSubtitle: string;
    prevTestimonial: string;
    nextTestimonial: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: {
    nav: {
      home: 'Home',
      packages: 'Safari Packages',
      experiences: 'Experiences',
      gallery: 'Gallery',
      reviews: 'Reviews',
      about: 'About',
      contact: 'Contact',
      support: 'Support Desk',
      faq: 'FAQ',
      bookNow: 'Book Now',
      menuOpen: 'Open navigation menu',
      menuClose: 'Close navigation menu',
      chooseLanguage: 'Choose website language',
      packagesDropdownLabel: 'Safari Packages Menu',
      experiencesDropdownLabel: 'Experiences Menu',
      allPackages: 'All Safari Packages',
    },
    hero: {
      eyebrow: 'Lahbab Red Dunes · Operating Since 2017',
      headlineLine1: 'Discover the Magic',
      headlineLine2: 'of the Arabian Desert',
      supporting:
        'Experience breathtaking dunes, thrilling desert adventures, unforgettable sunsets, and authentic Arabian hospitality.',
      primaryCta: 'Explore Safari',
      secondaryCta: 'Book Your Adventure',
      scrollPrompt: 'Scroll to explore',
    },
    quickSearch: {
      eyebrow: 'Plan Your Excursion',
      safariType: 'Safari Experience',
      date: 'Preferred Date',
      guests: 'Guests',
      guestSingular: 'Guest',
      guestPlural: 'Guests',
      submit: 'Check Availability',
    },
    sections: {
      featuredPackagesEyebrow: 'Curated Itineraries',
      featuredPackagesTitle: 'Featured Desert Safari Packages',
      viewAllPackages: 'View All Packages',
      experiencesEyebrow: 'Desert Activities',
      experiencesTitle: 'Signature Arabian Desert Experiences',
      whyChooseEyebrow: 'Operating Since 2017',
      whyChooseTitle: 'Why Travel With Dubai Desert Safari Tours',
      whyChooseCta: 'Read Our Safety & Fleet Standards',
      galleryEyebrow: 'Visual Stories',
      galleryTitle: 'Across the Red Dunes',
      viewFullGallery: 'Open Full Gallery',
      viewAllPhotos: 'View All Desert Photos',
      reviewsEyebrow: 'Guest Reviews',
      reviewsTitle: 'Guest Reviews & Ratings',
      offersEyebrow: 'Seasonal Rates',
      offersTitle: 'Current Safari Offers & Packages',
      faqEyebrow: 'Before You Ride',
      faqTitle: 'Frequently Asked Questions',
      viewAllFaq: 'View All Questions',
      finalCtaEyebrow: 'Reserve Your Date',
      finalCtaTitle: 'Ready for the Red Dunes of Dubai?',
      finalCtaBody:
        'Select your preferred desert safari package, departure window, and add-on experiences with transparent AED pricing.',
      finalCtaButton: 'Reserve Your Desert Safari',
    },
    common: {
      viewDetails: 'View Details',
      bookNow: 'Book Now',
      startingFrom: 'Starting from',
      exploreMorePackages: 'Explore More Packages',
      perAdult: 'per adult',
      perVehicle: 'per private 4x4',
      perBuggy: 'per buggy (2 people)',
      perPerson: 'per person',
      off: 'OFF',
      whatsappChat: 'WhatsApp',
      supportChat: 'Support',
      readMore: 'Explore Activity',
      packagesCount: 'Packages',
      freeChildUnder5: 'Children 1–5 Free',
      compare: 'Compare',
      comparing: 'Added',
      comparePackages: 'Compare Packages',
      clearSelection: 'Clear',
      close: 'Close',
      previous: 'Previous',
      next: 'Next',
      photo: 'Photo',
      of: 'of',
      loadingPage: 'Loading page…',
    },
    packagesPage: {
      eyebrow: 'Dubai Desert Portfolio',
      title: 'Safari Packages & Desert Experiences',
      subtitle:
        'Explore shared and private 4x4 desert safaris, morning dune adventures, overnight camps, quad biking, and 1000cc dune buggies with transparent AED pricing.',
      searchPlaceholder: 'Search evening safari, private 4x4, quad bike, camel...',
      filterAll: 'All Tours',
      filterEvening: 'Evening Safaris',
      filterMorning: 'Morning Safaris',
      filterPrivate: 'Private 4x4',
      filterBuggy: 'Dune Buggy',
      filterExperiences: 'Experiences',
      packagesShown: 'tours matching your selection',
      emptyStateTitle: 'No safari packages matched that filter',
      emptyStateSubtitle: 'Try clearing your search or selecting another safari category.',
      resetFilters: 'Show All Tours',
      compareLimitNotice: 'Select up to 3 packages to compare side by side.',
      compareSelectedTitle: 'Selected for comparison',
      compareBarPrompt: 'Compare up to 3 packages side by side',
      compareNow: 'Compare Now',
      compareModalEyebrow: 'Side-by-Side Comparison',
      compareModalTitle: 'Compare Selected Safari Packages',
      comparePrice: 'Starting Rate',
      compareDuration: 'Duration',
      comparePickup: 'Pickup Window',
      compareVehicle: 'Vehicle & Seating',
      compareChildPolicy: 'Child Pricing',
      compareHighlights: 'Key Highlights',
      compareBook: 'Book This Safari',
    },
    packageDetail: {
      backToPackages: 'Back to All Packages',
      privateCharterNote: 'Exclusive Private 4x4 Charter · Priced per vehicle (up to 6 guests)',
      childrenPolicyLine: 'Children 1–5 Free · Ages 6+ Regular fare',
      childrenFixedLine: 'Fixed rate per vehicle/buggy within seating capacity',
      durationLabel: 'Duration',
      pickupLabel: 'Pickup Timing',
      vehicleLabel: 'Transport & Fleet',
      locationLabel: 'Desert Location',
      includedTitle: 'What Is Included',
      excludedTitle: 'Not Included',
      diningTitle: 'Food & Refreshments',
      itineraryTitle: 'Typical Desert Itinerary',
      importantInfoTitle: 'Before You Depart',
      addOnsTitle: 'Available Upgrades & Add-Ons',
      faqTitle: 'Package Questions',
      galleryTitle: 'Package Photo Gallery',
      bookingSidebarEyebrow: 'Instant Rate Calculator',
      dateLabel: 'Preferred Date',
      adultsLabel: 'Guests (Ages 6+)',
      childrenPaidLabel: 'Guests (Ages 6+)',
      infantsFreeLabel: 'Children (Ages 1–5)',
      vehicleCountLabel: 'Vehicles / Buggies Needed',
      privateUpgradeToggle: 'Upgrade to Private 4x4 SUV',
      estimatedTotal: 'Estimated Total',
      continueBooking: 'Continue to Booking',
      askOnWhatsapp: 'Ask on WhatsApp',
      childAgeRuleBanner: 'Children aged 1–5 join FREE · Ages 6+ regular applicable fare',
      fixedVehicleSummary: 'Priced per vehicle/buggy within seating capacity',
      freeAdultsAdded: 'Complimentary Guest(s)',
    },
    booking: {
      eyebrow: 'Reservations Desk',
      title: 'Reserve Your Dubai Desert Safari',
      subtitle:
        'Choose your safari, customize date, guests, and desert activities, and confirm in three clear steps.',
      steps: {
        packageTitle: 'Choose Your Safari',
        addonsTitle: 'Customize',
        dateGuestsTitle: 'Customize Booking',
        confirmTitle: 'Pickup & Details',
      },
      step1: {
        heading: 'Step 1 — Choose Your Safari',
        filterAll: 'All',
        filterEvening: 'Evening',
        filterMorning: 'Morning',
        filterPrivate: 'Private 4x4',
        filterBuggy: 'Buggy',
        filterExperiences: 'Activities',
        selectedLabel: 'Selected',
        selectLabel: 'Select',
        seeMoreLabel: 'See More',
        showLessLabel: 'Show Less',
        nextButton: 'Customize Selected Safari',
      },
      step2: {
        heading: 'Step 2 — Customize Your Booking',
        privateTransferCardTitle: 'Private 4x4 Vehicle Upgrade',
        privateTransferCardDesc:
          'Reserve an exclusive Toyota Land Cruiser / Nissan Patrol for your party (up to 6 guests per vehicle) instead of shared seating.',
        sharedIncludedNote: 'Shared 4x4 air-conditioned Dubai hotel pickup & drop-off is included.',
        fixedVehicleNote: 'This package includes an exclusive private vehicle or buggy charter.',
        optionalAddOnsTitle: 'Optional Desert Activities',
        noAddOnsNote: 'This ride focuses directly on the core experience—no extra add-ons needed.',
        perAdultShort: 'per unit',
        backButton: 'Change Safari',
        nextButton: 'Continue to Pickup Details',
      },
      step3: {
        heading: 'Step 2 — Customize Your Booking',
        tourDateLabel: 'Tour Date',
        calendarLegendSelected: 'Selected',
        calendarLegendToday: 'Today',
        tomorrowChip: 'Tomorrow',
        inTwoDaysChip: 'In 2 Days',
        inThreeDaysChip: 'In 3 Days',
        timeSlotLabel: 'Departure Window',
        timeSlotPlaceholder: 'Select departure slot',
        adultsLabel: 'Guests',
        adultsHint: 'Regular applicable fare (includes ages 6+ & adults)',
        paidChildrenLabel: 'Guests (Ages 6+)',
        paidChildrenHint: 'Regular applicable fare',
        infantsLabel: 'Children (Ages 1–5)',
        infantsHint: 'Completely free (AED 0) · Counted in physical vehicle capacity',
        couponLabel: 'Coupon / Promo Code',
        couponPlaceholder: 'Enter coupon code',
        applyCoupon: 'Apply Code',
        couponApplied: 'Coupon applied once to this booking',
        couponInvalid: 'Coupon code is expired, invalid, or not applicable here.',
        capacityWarning:
          'Vehicle capacity threshold reached: multiple vehicles or buggies are automatically calculated.',
        backButton: 'Back to Safaris',
        nextButton: 'Continue to Pickup Details',
      },
      step4: {
        heading: 'Step 3 — Customer & Pickup Details',
        fullNameLabel: 'Full Name',
        fullNamePlaceholder: 'e.g. Sarah Al Mansoori',
        whatsappLabel: 'WhatsApp Number (with country code)',
        whatsappPlaceholder: 'e.g. +971 50 123 4567',
        emailLabel: 'Email Address',
        emailPlaceholder: 'name@example.com',
        pickupLocationLabel: 'Hotel / Pickup Location in Dubai',
        pickupLocationPlaceholder: 'e.g. JW Marriott Marquis, Business Bay',
        pickupSuggestionsLabel: 'Select Dubai Pickup Area',
        pickupDetailsLabel: 'Room Number / Landmark (Optional)',
        pickupDetailsPlaceholder: 'e.g. Room 412 or Main Hotel Lobby',
        specialRequestsLabel: 'Special Requests (Optional)',
        specialRequestsPlaceholder: 'Vegetarian BBQ, mild dune driving, child seat notes...',
        backButton: 'Back to Customize',
        submitButton: 'Continue on WhatsApp',
        submitDirectButton: 'Submit Booking Request',
        continueWhatsappButton: 'Continue on WhatsApp',
        validationName: 'Please enter your full name (at least 2 characters).',
        validationPhone: 'Please enter a valid WhatsApp phone number including country code.',
        validationEmail: 'Please enter a valid email address or leave the field blank.',
        validationPickup: 'Please specify your Dubai hotel, residence, or pickup area.',
        validationDate: 'Please select a valid upcoming tour date.',
        offerRedeemError:
          'The selected coupon or offer is no longer active for this selection. Updated totals are shown below.',
      },
      summary: {
        eyebrow: 'Live Fare Breakdown',
        title: 'Reservation Summary',
        selectedPackage: 'Selected Safari',
        tourDate: 'Tour Date',
        departureSlot: 'Pickup Window',
        guestsLabel: 'Party Size',
        vehiclesLabel: 'Vehicles / Units',
        basePackageLabel: 'Guests Fare',
        paidChildrenLine: 'Guests (6+ yrs)',
        freeChildrenLine: 'Children (Ages 1–5 · Free)',
        privateVehicleLine: 'Private Vehicle Charter',
        addOnsLine: 'Optional Activities',
        discountLine: 'Coupon Discount',
        totalDue: 'Final Total',
        perPersonEquivalent: 'Pay cash on pickup or confirm schedule directly with our Dubai team',
        freeCancellationNote: 'Free date change or cancellation up to 24 hours before pickup',
        mobileSummaryToggle: 'Fare Details',
        hideBreakdown: 'Hide details',
        showBreakdown: 'View breakdown',
        notSelectedYet: 'To be confirmed',
      },
      confirmation: {
        eyebrow: 'WhatsApp Inquiry Created',
        title: 'Continue Your Booking on WhatsApp',
        subtitle:
          'Your booking details have been recorded under your reference number and forwarded cleanly to WhatsApp so our Dubai coordinator can confirm your pickup time.',
        directEyebrow: 'Booking Request Confirmed',
        directTitle: 'Reservation Request Received',
        directSubtitle:
          'Thank you! Your desert safari request is saved in our Dubai reservations system. Our operations coordinator will confirm your pickup window shortly.',
        referenceLabel: 'Booking Reference',
        packageLabel: 'Safari Package',
        dateLabel: 'Tour Date',
        guestsLabel: 'Travelers',
        pickupLabel: 'Pickup Location',
        totalLabel: 'Final Payable Total',
        openWhatsappAgain: 'Open WhatsApp Chat',
        bookAnother: 'Book Another Safari',
        backHome: 'Return to Home',
        copiedMessage: 'Copied',
        copyDetails: 'Copy Summary',
      },
    },
    reviews: {
      averageLabel: 'Guest Rating',
      totalVerifiedLabel: 'reviews',
      noReviewsYetEyebrow: 'Guest Reviews',
      noReviewsYetTitle: 'Be the first to review your safari',
      noReviewsYetBody:
        'Only real guest reviews submitted after touring with us appear here.',
      inviteVerifiedPoint: 'Optional booking ref',
      invitePhotosPoint: 'Photos welcome',
      inviteHonestPoint: 'Real guests only',
      verifiedBadge: 'Verified Booking',
      guestFeedbackBadge: 'Guest',
      travelDatePrefix: 'Visited',
      shareStoryTitle: 'Write a Review',
      shareStorySubtitle:
        'Rate your pickup, driver, dunes, and camp experience.',
      formNameLabel: 'Your Name',
      formNamePlaceholder: 'e.g. Omar K.',
      formPackageLabel: 'Safari Package Taken',
      formPackageOptional: 'Select package (optional)',
      formTravelDateLabel: 'Month / Date of Tour (Optional)',
      formTravelerTypeLabel: 'Traveler Type',
      travelerTypes: {
        couple: 'Couple',
        family: 'Family',
        solo: 'Solo Traveler',
        group: 'Friends / Group',
      },
      formBookingRefLabel: 'Booking Reference (Optional)',
      formBookingRefPlaceholder: 'e.g. DDST-123456',
      formRatingLabel: 'Star Rating',
      formReviewLabel: 'Your Review',
      formReviewPlaceholder: 'Share details on pickup punctuality, dune driving, food, and camp atmosphere...',
      formPhotoLabel: 'Add a Desert Photo (Optional · JPG/PNG/WebP up to 3 MB)',
      formPhotoHint: 'Attach an authentic photo from your excursion.',
      submitReview: 'Submit Review',
      submittingReview: 'Submitting…',
      submitSuccess:
        'Thank you! Your review has been submitted and is awaiting administrator approval before publication.',
      viewAllReviews: 'All Reviews',
      writeReviewCta: 'Write a Review',
      googleReviewCta: 'Review on Google',
      readMore: 'More',
      showLess: 'Less',
      pageEyebrow: 'Guest Reviews',
      pageTitle: 'Dubai Desert Safari Guest Reviews',
      pageSubtitle:
        'Authentic feedback from travelers who experienced our morning, evening, private 4x4, quad bike, and overnight camps in Dubai.',
      filterAllRatings: 'All Ratings',
      starsSuffix: 'Stars',
      sortLabel: 'Sort reviews',
      sortNewest: 'Newest First',
      sortHighest: 'Highest Rated (5 ★)',
      sortLowest: 'Lowest Rated (1 ★)',
      errorFileType: 'Please upload a JPG, PNG, or WebP photo.',
      errorFileSize: 'Photo must be 3 MB or smaller.',
      errorTooFast: 'Please take a moment to review your feedback before submitting.',
      errorSubmitFailed: 'Unable to save your review right now. Please try again.',
      formLocationLabel: 'City / Country (Optional)',
      formLocationPlaceholder: 'e.g. London, UK',
      allSourcesTab: 'All Reviews',
      companyReviewsTab: 'Company Reviews',
      googleReviewsTab: 'Google Reviews',
      companyReviewsSectionTitle: 'Company-Owned Guest Reviews',
      googleReviewsSectionTitle: 'Google-Sourced Reviews',
      companyBadgeLabel: 'Company Review',
      googleBadgeLabel: 'Google Review',
    },
    about: {
      eyebrow: 'Our Desert Heritage · Since 2017',
      title: 'About Dubai Desert Safari Tours',
      subtitle:
        'Operating safe, thoughtfully paced 4x4 desert expeditions, quad adventures, and authentic evening camps across Dubai’s Lahbab Red Dunes since 2017.',
      storyEyebrow: 'Who We Are',
      storyTitle: 'Crafted Around Real Hospitality & Dune Safety',
      storyP1:
        'Established in Dubai in 2017, every excursion begins at your hotel doorstep with an air-conditioned 4x4 Land Cruiser or Nissan Patrol driven by licensed desert marshals.',
      storyP2:
        'Before entering the tall crimson dunes of Lahbab, drivers perform proper tire deflation and safety checks so families, solo travelers, and thrill-seekers alike enjoy confident pacing.',
      standardsTitle: 'Our Safety & Fleet Commitments',
      fleetEyebrow: '4x4 & Off-Road Fleet',
      fleetTitle: 'Maintained for Comfort Across Deep Sand',
      fleetSubtitle:
        'Roll-caged 4x4 SUVs, inspected 1000cc dune buggies, and well-cared-for camel caravans.',
      ctaTitle: 'Plan a Bespoke or Private Desert Excursion',
      ctaBody:
        'Speak directly with our Dubai reservations team for family groups, corporate charters, or dietary requests.',
    },
    galleryPage: {
      eyebrow: 'Lahbab Red Dunes & Camp Life',
      title: 'Dubai Desert Safari Photo Gallery',
      subtitle:
        'Click any photograph to inspect full-screen moments across 4x4 dune bashing, sunrise sandboarding, camel caravans, quad trails, and lantern-lit BBQ camps.',
      categories: {
        all: 'All Photos',
        landscapes: 'Landscapes',
        vehicles: '4x4 & Buggies',
        activities: 'Activities',
        sunset: 'Sunset',
        camps: 'Desert Camps',
        food: 'BBQ & Dining',
      },
      photosCount: 'photos',
      openLightboxHint: 'View full size',
    },
    faqPage: {
      eyebrow: 'Traveler Guide',
      title: 'Frequently Asked Questions',
      subtitle:
        'Everything to know before your Dubai desert pickup—clothing, child age pricing, pregnancy & medical safety notes, vegetarian dining, and cancellations.',
      stillHaveQuestionsTitle: 'Need Specific Pickup or Dietary Assistance?',
      stillHaveQuestionsBody:
        'Message our Dubai reservations coordinators directly or start building your customized safari itinerary online.',
      contactDeskButton: 'Contact Reservations',
      openBookingButton: 'Open Booking Calculator',
    },
    contactPage: {
      eyebrow: 'Dubai Reservations Desk',
      title: 'Contact Dubai Desert Safari Tours',
      subtitle:
        'Reach our team directly via WhatsApp, phone, or email for instant pickup verification, group quotes, and custom private 4x4 itineraries.',
      directChannelsTitle: 'Direct Contact Channels',
      whatsappDeskLabel: 'WhatsApp Reservations',
      phoneLabel: 'Phone Desk',
      emailLabel: 'Email Support',
      hoursLabel: 'Operating Hours',
      locationLabel: 'Desert Operating Area',
      formEyebrow: 'Direct Inquiry',
      formTitle: 'Send Us an Inquiry',
      formSubtitle:
        'Submit your question below and our Dubai reservations coordinators will respond directly to your email.',
      nameLabel: 'Full Name',
      phoneFieldLabel: 'Phone / WhatsApp',
      emailFieldLabel: 'Email Address',
      topicLabel: 'Inquiry Topic',
      messageLabel: 'Message',
      submitInquiryButton: 'Submit Inquiry',
      submittingInquiryButton: 'Submitting Inquiry…',
      referenceLabel: 'Inquiry Reference ID',
      sendWhatsappButton: 'Send Inquiry via WhatsApp',
      emailDirectButton: 'Send via Email',
      sentNotice:
        'Your inquiry has been received and assigned a reference ID. Our reservations team will reply by email shortly.',
    },
    supportPage: {
      eyebrow: 'Concierge Desk',
      title: 'Safari Concierge & Support Desk',
      subtitle:
        'Send your safari or pickup question below to connect directly with our Dubai reservations coordinators on WhatsApp.',
      quickTopicsLabel: 'Common Questions',
      inputPlaceholder: 'Ask about pickup timings, private 4x4 capacity, kids, or dietary needs...',
      sendToDesk: 'Send via WhatsApp',
      continueOnWhatsapp: 'Open WhatsApp Conversation',
      clearChat: 'New Inquiry',
      savedLocallyTag: 'Sent to WhatsApp Concierge',
      directDeskBanner: 'Dubai reservations specialists available daily on WhatsApp',
    },
    legalPage: {
      eyebrow: 'Guest Policies',
      privacyTitle: 'Privacy Policy',
      termsTitle: 'Terms & Conditions',
      cancellationTitle: 'Cancellation & Refund Policy',
      lastUpdated: 'Effective Year: 2026',
      contactPrompt: 'Questions regarding this policy? Contact',
    },
    notFound: {
      eyebrow: '404 · Route Not Found',
      title: 'This Dune Trail Leads Nowhere',
      body: 'The page you requested has moved or does not exist. Explore our Dubai desert safari packages or return to the homepage.',
      homeButton: 'Return Home',
      packagesButton: 'Browse All Safaris',
    },
    floatingWhatsapp: {
      buttonLabel: 'Chat on WhatsApp with Dubai Reservations',
      greetingTitle: 'Need help picking a safari?',
      greetingSubtitle: 'Instant pickup timings & private 4x4 quotes on WhatsApp.',
      greetingCta: 'Start WhatsApp Chat',
      dismissLabel: 'Dismiss chat prompt',
      badgeLabel: 'WhatsApp Desk',
    },
    footer: {
      navigationTitle: 'Explore',
      packagesTitle: 'Safari Packages',
      activitiesTitle: 'Desert Activities',
      contactTitle: 'Reservations & Contact',
      heritageNote: 'Serving Dubai desert travelers since 2017.',
      privacyPolicy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      cancellationPolicy: 'Cancellation Policy',
      rightsReserved: 'All rights reserved.',
    },
    offersSystem: {
      announcementCopyCode: 'Code',
      announcementCopied: 'Copied',
      announcementCta: 'View Offer',
      dismissAnnouncement: 'Dismiss announcement',
      endsInDubaiTime: 'Ends in (Dubai GST)',
      daysShort: 'd',
      hoursShort: 'h',
      minsShort: 'm',
      secsShort: 's',
      saveAmountPrefix: 'Save',
      promoCodeLabel: 'Promo Code',
      claimOfferCta: 'Apply Offer & Book',
      checkerEyebrow: 'Instant Rate & Offer Check',
      checkerTitle: 'Check Offer Eligibility & Instant Fare',
      checkerSubtitle:
        'Select your safari package, travel date, and guests to check active Dubai promotions, child discounts, and your exact AED total before booking.',
      checkerPackageLabel: 'Safari Package',
      checkerDateLabel: 'Tour Date (Dubai GST)',
      checkerAdultsLabel: 'Guests (Ages 6+)',
      checkerChildrenLabel: 'Children (Ages 1–5 · Free)',
      checkerPrivateToggle: 'Private 4x4 Upgrade',
      checkerCouponLabel: 'Promo Code (Optional)',
      checkerCouponPlaceholder: 'Enter code if available',
      checkerCheckButton: 'Check Fare & Offers',
      checkerChecking: 'Checking available rates…',
      checkerEligibleBadge: 'Offer Eligible & Applied',
      checkerStandardRateBadge: 'Standard Seasonal Fare',
      checkerInvalidCodeBadge: 'Promo Code Not Applicable',
      checkerOriginalRate: 'Package Base Total',
      checkerPromoSavings: 'Promotional Discount',
      checkerChildSavings: 'Free Child Policy (Ages 1–5)',
      checkerVsStandardRate: 'below standard fare',
      checkerFinalTotal: 'Total Estimated Fare',
      checkerApplyAndBook: 'Apply Offer & Book',
      checkerContinueBooking: 'Continue to Booking',
      checkerDubaiTimeNote: 'Live Dubai (GST) rates · Transparent pricing with no hidden fees',
      checkerAutoAppliedNote: 'Best eligible discount automatically selected without stacking.',
      gridValidAllPackages: 'Valid across eligible safari packages',
      gridMinGuests: 'Min guests',
      gridUsesRemaining: 'Remaining redemptions',
      limitedTimePrivilege: 'Limited-Time Desert Privilege',
      originalPriceLabel: 'Regular Fare',
      offerPriceLabel: 'Offer Rate',
      youSaveLabel: 'Your Instant Savings',
      offerEndsLabel: 'Campaign Countdown (Dubai GST)',
      sessionOfferLabel: 'Personal Timed Offer Window',
      claimOfferBookNow: 'Claim Offer & Book Now',
      daysLabel: 'Days',
      hoursLabel: 'Hours',
      minutesLabel: 'Mins',
      secondsLabel: 'Secs',
      testimonialsEyebrow: 'Guest Voices · Operating Since 2017',
      testimonialsTitle: 'Memorable Moments Across the Red Dunes',
      testimonialsSubtitle:
        'Genuine experiences shared by travelers who explored Lahbab’s red dunes with our desert hospitality team.',
      prevTestimonial: 'Previous guest testimonial',
      nextTestimonial: 'Next guest testimonial',
    },
  },
  ar: {
    nav: {
      home: 'الرئيسية',
      packages: 'باقات السفاري',
      experiences: 'التجارب',
      gallery: 'المعرض',
      reviews: 'التقييمات',
      about: 'من نحن',
      contact: 'اتصل بنا',
      support: 'مكتب الدعم',
      faq: 'الأسئلة الشائعة',
      bookNow: 'احجز الآن',
      menuOpen: 'فتح قائمة التنقل',
      menuClose: 'إغلاق قائمة التنقل',
      chooseLanguage: 'اختر لغة الموقع',
      packagesDropdownLabel: 'قائمة باقات السفاري',
      experiencesDropdownLabel: 'قائمة التجارب الصحراوية',
      allPackages: 'جميع باقات السفاري',
    },
    hero: {
      eyebrow: 'كثبان لهباب الحمراء · خبرة منذ 2017',
      headlineLine1: 'اكتشف سحر',
      headlineLine2: 'الصحراء العربية',
      supporting:
        'استمتع بالكثبان الرملية الخلابة، ومغامرات الصحراء المشوقة، وغروب الشمس الساحر، وكرم الضيافة العربية الأصيلة.',
      primaryCta: 'استكشف السفاري',
      secondaryCta: 'احجز مغامرتك',
      scrollPrompt: 'مرر للاستكشاف',
    },
    quickSearch: {
      eyebrow: 'خطط لرحلتك',
      safariType: 'تجربة السفاري',
      date: 'التاريخ المفضل',
      guests: 'عدد الضيوف',
      guestSingular: 'ضيف',
      guestPlural: 'ضيوف',
      submit: 'تحقق من التوفر',
    },
    sections: {
      featuredPackagesEyebrow: 'برامج مختارة',
      featuredPackagesTitle: 'باقات سفاري الصحراء المميزة',
      viewAllPackages: 'عرض جميع الباقات',
      experiencesEyebrow: 'أنشطة الصحراء',
      experiencesTitle: 'تجارب صحراوية عربية أصيلة',
      whyChooseEyebrow: 'نعمل في دبي منذ عام 2017',
      whyChooseTitle: 'لماذا تختار رحلات سفاري صحراء دبي',
      whyChooseCta: 'اطلع على معايير السلامة والأسطول',
      galleryEyebrow: 'لحظات مصورة',
      galleryTitle: 'عبر الكثبان الحمراء',
      viewFullGallery: 'فتح المعرض الكامل',
      viewAllPhotos: 'عرض جميع صور الصحراء',
      reviewsEyebrow: 'تقييمات الضيوف',
      reviewsTitle: 'تقييمات وآراء الضيوف',
      offersEyebrow: 'عروض موسمية',
      offersTitle: 'العروض والباقات الخاصة',
      faqEyebrow: 'قبل الانطلاق',
      faqTitle: 'الأسئلة الشائعة',
      viewAllFaq: 'عرض جميع الأسئلة',
      finalCtaEyebrow: 'احجز موعدك',
      finalCtaTitle: 'هل أنت مستعد لكثبان دبي الحمراء؟',
      finalCtaBody:
        'اختر باقة السفاري المناسبة وتوقيت الانطلاق والإضافات الاختيارية بأسعار واضحة بالدرهم الإماراتي.',
      finalCtaButton: 'احجز رحلة السفاري الآن',
    },
    common: {
      viewDetails: 'عرض التفاصيل',
      bookNow: 'احجز الآن',
      startingFrom: 'ابتداءً من',
      exploreMorePackages: 'استكشف المزيد من الباقات',
      perAdult: 'للبالغ',
      perVehicle: 'لسيارة 4x4 خاصة',
      perBuggy: 'للبقي (شخصين)',
      perPerson: 'للشخص',
      off: 'خصم',
      whatsappChat: 'واتساب',
      supportChat: 'الدعم',
      readMore: 'استكشف النشاط',
      packagesCount: 'باقات',
      freeChildUnder5: 'الأطفال 1–5 مجاناً',
      compare: 'مقارنة',
      comparing: 'مضاف',
      comparePackages: 'مقارنة الباقات',
      clearSelection: 'مسح',
      close: 'إغلاق',
      previous: 'السابق',
      next: 'التالي',
      photo: 'صورة',
      of: 'من',
      loadingPage: 'جارٍ التحميل…',
    },
    packagesPage: {
      eyebrow: 'مجموعة رحلات دبي',
      title: 'باقات السفاري والتجارب الصحراوية',
      subtitle:
        'اكتشف رحلات الدفع الرباعي المشتركة والخاصة، ومغامرات الكثبان الصباحية، والمخيمات الليلية، والدراجات الرباعية، وعربات البقي بأسعار واضحة بالدرهم الإماراتي.',
      searchPlaceholder: 'ابحث عن سفاري مسائي، سيارة خاصة، دراجة رملية، جمل...',
      filterAll: 'جميع الرحلات',
      filterEvening: 'سفاري مسائي',
      filterMorning: 'سفاري صباحي',
      filterPrivate: 'سيارة 4x4 خاصة',
      filterBuggy: 'دون بقي',
      filterExperiences: 'تجارب فردية',
      packagesShown: 'رحلات متاحة ضمن اختيارك',
      emptyStateTitle: 'لا توجد باقات مطابقة لهذا البحث',
      emptyStateSubtitle: 'جرّب مسح كلمات البحث أو اختيار فئة أخرى من رحلات السفاري.',
      resetFilters: 'عرض جميع الرحلات',
      compareLimitNotice: 'اختر حتى 3 باقات للمقارنة جنباً إلى جنب.',
      compareSelectedTitle: 'محدد للمقارنة',
      compareBarPrompt: 'قارن حتى 3 باقات جنباً إلى جنب',
      compareNow: 'قارن الآن',
      compareModalEyebrow: 'مقارنة تفصيلية',
      compareModalTitle: 'مقارنة باقات السفاري المختارة',
      comparePrice: 'السعر المبدئي',
      compareDuration: 'المدة',
      comparePickup: 'موعد الاستلام',
      compareVehicle: 'المركبة والمقاعد',
      compareChildPolicy: 'سياسة الأطفال',
      compareHighlights: 'أبرز المزايا',
      compareBook: 'احجز هذه الباقة',
    },
    packageDetail: {
      backToPackages: 'العودة إلى جميع الباقات',
      privateCharterNote: 'رحلة خاصة بسيارة دفع رباعي · السعر للمركبة بالكامل (حتى 6 ضيوف)',
      childrenPolicyLine: 'الأطفال 1–5 سنوات مجاناً · 6+ سنوات بالسعر الاعتيادي',
      childrenFixedLine: 'سعر ثابت للمركبة أو البقي ضمن السعة المحددة',
      durationLabel: 'المدة',
      pickupLabel: 'موعد الانطلاق',
      vehicleLabel: 'المركبة والنقل',
      locationLabel: 'الموقع الصحراوي',
      includedTitle: 'ما تشمله الباقة',
      excludedTitle: 'غير مشمول',
      diningTitle: 'الطعام والمشروبات',
      itineraryTitle: 'البرنامج الزمني المتوقع',
      importantInfoTitle: 'معلومات مهمة قبل الرحلة',
      addOnsTitle: 'ترقيات وإضافات اختيارية',
      faqTitle: 'أسئلة حول هذه الباقة',
      galleryTitle: 'معرض صور الباقة',
      bookingSidebarEyebrow: 'حاسبة الأسعار الفورية',
      dateLabel: 'التاريخ المفضل',
      adultsLabel: 'الضيوف (6+ سنوات)',
      childrenPaidLabel: 'الضيوف (6+ سنوات)',
      infantsFreeLabel: 'الأطفال (1–5 سنوات)',
      vehicleCountLabel: 'عدد المركبات / العربات المطلوبة',
      privateUpgradeToggle: 'الترقية إلى سيارة 4x4 خاصة',
      estimatedTotal: 'الإجمالي التقديري',
      continueBooking: 'متابعة الحجز',
      askOnWhatsapp: 'استفسر عبر واتساب',
      childAgeRuleBanner: 'الأطفال 1–5 سنوات مجاناً · 6+ سنوات بالسعر الاعتيادي',
      fixedVehicleSummary: 'السعر للمركبة بالكامل ضمن السعة القصوى',
      freeAdultsAdded: 'ضيف مجاني',
    },
    booking: {
      eyebrow: 'مكتب الحجوزات',
      title: 'احجز رحلة سفاري صحراء دبي',
      subtitle:
        'اختر الباقة وخصّص التاريخ والضيوف والأنشطة ثم أكد الحجز خلال ثلاث خطوات واضحة.',
      steps: {
        packageTitle: 'اختر السفاري',
        addonsTitle: 'التخصيص',
        dateGuestsTitle: 'تخصيص الحجز',
        confirmTitle: 'الاستلام والتفاصيل',
      },
      step1: {
        heading: 'الخطوة 1 — اختر رحلة السفاري',
        filterAll: 'الكل',
        filterEvening: 'مسائي',
        filterMorning: 'صباحي',
        filterPrivate: 'سيارة خاصة',
        filterBuggy: 'بقي',
        filterExperiences: 'أنشطة',
        selectedLabel: 'محدد',
        selectLabel: 'اختيار',
        seeMoreLabel: 'عرض المزيد',
        showLessLabel: 'إظهار أقل',
        nextButton: 'تخصيص هذه الرحلة',
      },
      step2: {
        heading: 'الخطوة 2 — خصّص حجزك',
        privateTransferCardTitle: 'ترقية إلى سيارة 4x4 خاصة',
        privateTransferCardDesc:
          'احجز سيارة تويوتا لاندكروزر أو نيسان باترول خاصة بمجموعتك فقط (حتى 6 ضيوف للمركبة) بدلاً من المقاعد المشتركة.',
        sharedIncludedNote: 'يشمل النقل المشترك ذهاباً وإياباً بسيارة دفع رباعي مكيفة من فنادق دبي.',
        fixedVehicleNote: 'تشمل هذه الباقة مركبة خاصة أو عربة بقي مخصصة بالكامل.',
        optionalAddOnsTitle: 'أنشطة صحراوية اختيارية',
        noAddOnsNote: 'يركّز هذا النشاط مباشرة على التجربة المختارة دون الحاجة لإضافات أخرى.',
        perAdultShort: 'لكل وحدة',
        backButton: 'تغيير الباقة',
        nextButton: 'المتابعة لبيانات الاستلام',
      },
      step3: {
        heading: 'الخطوة 2 — خصّص حجزك',
        tourDateLabel: 'تاريخ الرحلة',
        calendarLegendSelected: 'التاريخ المختار',
        calendarLegendToday: 'اليوم',
        tomorrowChip: 'غداً',
        inTwoDaysChip: 'بعد يومين',
        inThreeDaysChip: 'بعد 3 أيام',
        timeSlotLabel: 'فترة الانطلاق',
        timeSlotPlaceholder: 'اختر موعد الانطلاق',
        adultsLabel: 'الضيوف',
        adultsHint: 'السعر الاعتيادي المطبّق (يشمل 6+ سنوات والبالغين)',
        paidChildrenLabel: 'الضيوف (6+ سنوات)',
        paidChildrenHint: 'السعر الاعتيادي المطبّق',
        infantsLabel: 'الأطفال (1–5 سنوات)',
        infantsHint: 'مجاناً بالكامل (0 درهم) · يُحتسبون ضمن سعة مقاعد المركبة',
        couponLabel: 'رمز الكوبون أو الخصم',
        couponPlaceholder: 'أدخل رمز الخصم',
        applyCoupon: 'تطبيق الرمز',
        couponApplied: 'تم تطبيق الخصم مرة واحدة لهذا الحجز',
        couponInvalid: 'الرمز منتهي الصلاحية أو غير منطبق على هذا الاختيار.',
        capacityWarning:
          'تم بلوغ سعة المركبة: تم احتساب المركبات أو العربات الإضافية تلقائياً في السعر.',
        backButton: 'العودة لاختيار الباقة',
        nextButton: 'المتابعة لبيانات الاستلام',
      },
      step4: {
        heading: 'الخطوة 3 — بيانات الضيف والاستلام',
        fullNameLabel: 'الاسم الكامل',
        fullNamePlaceholder: 'مثال: سارة المنصوري',
        whatsappLabel: 'رقم الواتساب (مع رمز الدولة)',
        whatsappPlaceholder: 'مثال: ‎+971 50 123 4567',
        emailLabel: 'البريد الإلكتروني',
        emailPlaceholder: 'name@example.com',
        pickupLocationLabel: 'الفندق أو موقع الاستلام في دبي',
        pickupLocationPlaceholder: 'مثال: فندق جي دبليو ماريوت ماركيز، الخليج التجاري',
        pickupSuggestionsLabel: 'اختر منطقة الاستلام في دبي',
        pickupDetailsLabel: 'رقم الغرفة / معلم قريب (اختياري)',
        pickupDetailsPlaceholder: 'مثال: الغرفة 412 أو البهو الرئيسي',
        specialRequestsLabel: 'طلبات خاصة (اختياري)',
        specialRequestsPlaceholder: 'عشاء نباتي، قيادة هادئة على الكثبان...',
        backButton: 'العودة للتخصيص',
        submitButton: 'المتابعة عبر واتساب',
        submitDirectButton: 'إرسال طلب الحجز',
        continueWhatsappButton: 'المتابعة عبر واتساب',
        validationName: 'يرجى إدخال الاسم الكامل (حرفين على الأقل).',
        validationPhone: 'يرجى إدخال رقم واتساب صحيح مع رمز الدولة.',
        validationEmail: 'يرجى إدخال بريد إلكتروني صحيح أو ترك الحقل فارغاً.',
        validationPickup: 'يرجى تحديد اسم الفندق أو منطقة الاستلام في دبي.',
        validationDate: 'يرجى اختيار تاريخ رحلة قادم وصالح.',
        offerRedeemError:
          'لم يعد الكوبون أو العرض المحدد متاحاً لهذا الحجز. الأسعار المحدثة موضحة أدناه.',
      },
      summary: {
        eyebrow: 'تفصيل السعر المباشر',
        title: 'ملخص الحجز',
        selectedPackage: 'السفاري المختار',
        tourDate: 'تاريخ الرحلة',
        departureSlot: 'فترة الانطلاق',
        guestsLabel: 'عدد المسافرين',
        vehiclesLabel: 'المركبات / الوحدات',
        basePackageLabel: 'رسوم الضيوف',
        paidChildrenLine: 'الضيوف (6+ سنوات)',
        freeChildrenLine: 'الأطفال (1–5 سنوات · مجاناً)',
        privateVehicleLine: 'سيارة خاصة كاملة',
        addOnsLine: 'الأنشطة الاختيارية',
        discountLine: 'خصم الكوبون',
        totalDue: 'الإجمالي النهائي',
        perPersonEquivalent: 'الدفع عند الاستلام أو التأكيد مباشرة مع فريقنا في دبي',
        freeCancellationNote: 'تعديل أو إلغاء مجاني حتى 24 ساعة قبل موعد الاستلام',
        mobileSummaryToggle: 'تفاصيل السعر',
        hideBreakdown: 'إخفاء التفاصيل',
        showBreakdown: 'عرض التفاصيل',
        notSelectedYet: 'يتم تحديده لاحقاً',
      },
      confirmation: {
        eyebrow: 'تم تسجيل طلب واتساب',
        title: 'أكمل محادثة الحجز على واتساب',
        subtitle:
          'تم حفظ بيانات حجزك برقم مرجعي وإعداد طلبك للانتقال مباشرة إلى واتساب ليؤكد المنسق موعد الاستلام.',
        directEyebrow: 'تم استلام طلب الحجز',
        directTitle: 'تم تأكيد استلام طلب الحجز',
        directSubtitle:
          'شكراً لك! تم حفظ طلب السفاري في نظام حجوزات دبي لدينا وسيتواصل معك المنسق قريباً لتأكيد وقت الاستلام.',
        referenceLabel: 'مرجع الحجز',
        packageLabel: 'باقة السفاري',
        dateLabel: 'تاريخ الرحلة',
        guestsLabel: 'المسافرون',
        pickupLabel: 'موقع الاستلام',
        totalLabel: 'الإجمالي المستحق',
        openWhatsappAgain: 'فتح محادثة واتساب',
        bookAnother: 'حجز رحلة أخرى',
        backHome: 'العودة للرئيسية',
        copiedMessage: 'تم النسخ',
        copyDetails: 'نسخ الملخص',
      },
    },
    reviews: {
      averageLabel: 'تقييم الضيوف',
      totalVerifiedLabel: 'تقييمات',
      noReviewsYetEyebrow: 'تقييمات الضيوف',
      noReviewsYetTitle: 'كن أول من يقيّم رحلته',
      noReviewsYetBody:
        'تُعرض هنا التقييمات الحقيقية لضيوفنا بعد تجربتهم معنا فقط.',
      inviteVerifiedPoint: 'توثيق اختياري برقم الحجز',
      invitePhotosPoint: 'إضافة صور اختيارية',
      inviteHonestPoint: 'آراء حقيقية فقط',
      verifiedBadge: 'حجز موثق',
      guestFeedbackBadge: 'ضيف',
      travelDatePrefix: 'تاريخ الزيارة',
      shareStoryTitle: 'اكتب تقييماً',
      shareStorySubtitle: 'قيّم الاستلام والسائق والكثبان والضيافة في المخيم.',
      formNameLabel: 'الاسم',
      formNamePlaceholder: 'مثال: عمر ك.',
      formPackageLabel: 'الباقة المختارة',
      formPackageOptional: 'اختر الباقة (اختياري)',
      formTravelDateLabel: 'شهر / تاريخ الرحلة (اختياري)',
      formTravelerTypeLabel: 'نوع الرحلة',
      travelerTypes: {
        couple: 'ثنائي',
        family: 'عائلة',
        solo: 'مسافر منفرد',
        group: 'أصدقاء / مجموعة',
      },
      formBookingRefLabel: 'مرجع الحجز (اختياري)',
      formBookingRefPlaceholder: 'مثال: DDST-123456',
      formRatingLabel: 'التقييم بالنجوم',
      formReviewLabel: 'رأيك في الرحلة',
      formReviewPlaceholder: 'اكتب انطباعك عن السائق، الكثبان الرملية، العشاء، والعروض الحية...',
      formPhotoLabel: 'أرفق صورة من رحلتك (اختياري · JPG/PNG/WebP حتى 3 ميجابايت)',
      formPhotoHint: 'أضف صورة حقيقية التقطتها خلال رحلتك.',
      submitReview: 'إرسال التقييم',
      submittingReview: 'جارٍ الإرسال…',
      submitSuccess: 'شكراً لمشاركتك! تم استلام تقييمك وهو بانتظار موافقة الإدارة قبل النشر.',
      viewAllReviews: 'كل التقييمات',
      writeReviewCta: 'اكتب تقييماً',
      googleReviewCta: 'تقييم على Google',
      readMore: 'المزيد',
      showLess: 'أقل',
      pageEyebrow: 'تقييمات الضيوف',
      pageTitle: 'تقييمات ضيوف سفاري صحراء دبي',
      pageSubtitle:
        'انطباعات حقيقية من المسافرين الذين استمتعوا برحلاتنا الصباحية والمسائية والخاصة والمخيمات الليلية.',
      filterAllRatings: 'جميع التقييمات',
      starsSuffix: 'نجوم',
      sortLabel: 'ترتيب التقييمات',
      sortNewest: 'الأحدث أولاً',
      sortHighest: 'الأعلى تقييماً (5 ★)',
      sortLowest: 'الأقل تقييماً (1 ★)',
      errorFileType: 'يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.',
      errorFileSize: 'يجب ألا يتجاوز حجم الصورة 3 ميجابايت.',
      errorTooFast: 'يرجى مراجعة تقييمك قبل الإرسال.',
      errorSubmitFailed: 'تعذر حفظ التقييم حالياً. يرجى المحاولة مرة أخرى.',
      formLocationLabel: 'المدينة / الدولة (اختياري)',
      formLocationPlaceholder: 'مثال: الرياض، السعودية',
      allSourcesTab: 'جميع التقييمات',
      companyReviewsTab: 'تقييمات الشركة',
      googleReviewsTab: 'تقييمات Google',
      companyReviewsSectionTitle: 'تقييمات ضيوف الشركة المباشرة',
      googleReviewsSectionTitle: 'التقييمات المستوردة من Google',
      companyBadgeLabel: 'تقييم الشركة',
      googleBadgeLabel: 'تقييم Google',
    },
    about: {
      eyebrow: 'تراثنا الصحراوي · منذ 2017',
      title: 'عن رحلات سفاري صحراء دبي',
      subtitle:
        'ننظم رحلات دفع رباعي آمنة ومتوازنة الإيقاع، ومغامرات الدراجات الرملية، وأمسيات الضيافة العربية عبر كثبان لهباب الحمراء في دبي منذ عام 2017.',
      storyEyebrow: 'من نحن',
      storyTitle: 'رحلات مصممة حول الضيافة الأصيلة وسلامة الكثبان',
      storyP1:
        'انطلقت خدماتنا في دبي منذ عام 2017، وتبدأ كل رحلة من باب فندقك بسيارة تويوتا لاندكروزر أو نيسان باترول مكيفة يقودها سائقون مرخصون وخبراء بمسارات الصحراء.',
      storyP2:
        'قبل الدخول إلى كثبان لهباب المرتفعة، يقوم السائقون بتعديل ضغط الإطارات وإجراء فحص السلامة لضمان راحة العائلات ومحبي المغامرة.',
      standardsTitle: 'التزاماتنا بالسلامة وجودة الأسطول',
      fleetEyebrow: 'أسطول الدفع الرباعي والطرق الوعرة',
      fleetTitle: 'مركبات مجهزة لأعلى مستويات الراحة على الرمال',
      fleetSubtitle:
        'سيارات 4x4 مزودة بأقفاص حماية، وعربات بقي 1000cc مفحوصة، وقوافل إبل معتنى بها.',
      ctaTitle: 'خطط لرحلة صحراوية خاصة أو مخصصة لمجموعتك',
      ctaBody:
        'تواصل مباشرة مع فريق الحجوزات في دبي لرحلات العائلات أو المجموعات أو المتطلبات الغذائية الخاصة.',
    },
    galleryPage: {
      eyebrow: 'كثبان لهباب والحياة في المخيم',
      title: 'معرض صور سفاري صحراء دبي',
      subtitle:
        'انقر على أي صورة لعرضها بالحجم الكامل عبر لحظات التطعيس، والتزلج على الرمال، وقوافل الإبل، والدراجات، والمخيمات المضاءة بالفوانيس.',
      categories: {
        all: 'جميع الصور',
        landscapes: 'مناظر الصحراء',
        vehicles: 'سيارات 4x4 وبقي',
        activities: 'الأنشطة',
        sunset: 'الغروب',
        camps: 'المخيمات',
        food: 'الشواء والضيافة',
      },
      photosCount: 'صورة',
      openLightboxHint: 'عرض بالحجم الكامل',
    },
    faqPage: {
      eyebrow: 'دليل المسافر',
      title: 'الأسئلة الشائعة',
      subtitle:
        'كل ما تحتاج معرفته قبل انطلاق رحلتك—الملابس المناسبة، أسعار الأطفال، تعليمات السلامة، الخيارات النباتية، وسياسة الإلغاء.',
      stillHaveQuestionsTitle: 'هل تحتاج مساعدة في الاستلام أو الطلبات الخاصة؟',
      stillHaveQuestionsBody:
        'راسل فريق الحجوزات في دبي مباشرة أو احسب تكلفة رحلتك عبر نموذج الحجز التفاعلي.',
      contactDeskButton: 'تواصل مع الحجوزات',
      openBookingButton: 'افتح حاسبة الحجز',
    },
    contactPage: {
      eyebrow: 'مكتب حجوزات دبي',
      title: 'تواصل مع رحلات سفاري صحراء دبي',
      subtitle:
        'تواصل مباشرة عبر واتساب أو الهاتف أو البريد الإلكتروني لتأكيد الاستلام الفندقي وعروض المجموعات والسيارات الخاصة.',
      directChannelsTitle: 'قنوات التواصل المباشرة',
      whatsappDeskLabel: 'حجوزات واتساب',
      phoneLabel: 'الهاتف المباشر',
      emailLabel: 'البريد الإلكتروني',
      hoursLabel: 'ساعات العمل',
      locationLabel: 'منطقة التشغيل الصحراوية',
      formEyebrow: 'استفسار مباشر',
      formTitle: 'أرسل استفسارك لفريق الحجوزات',
      formSubtitle:
        'أرسل سؤالك أدناه وسيتواصل معك فريق حجوزات دبي عبر البريد الإلكتروني قريباً.',
      nameLabel: 'الاسم الكامل',
      phoneFieldLabel: 'الهاتف / واتساب',
      emailFieldLabel: 'البريد الإلكتروني',
      topicLabel: 'موضوع الاستفسار',
      messageLabel: 'الرسالة',
      submitInquiryButton: 'إرسال الاستفسار',
      submittingInquiryButton: 'جارٍ الإرسال…',
      referenceLabel: 'رقم مرجع الاستفسار',
      sendWhatsappButton: 'إرسال الاستفسار عبر واتساب',
      emailDirectButton: 'الإرسال عبر البريد',
      sentNotice: 'تم استلام استفسارك بنجاح وتسجيل الرقم المرجعي الخاص بك. سيتواصل معك فريقنا قريباً.',
    },
    supportPage: {
      eyebrow: 'مكتب خدمة الضيوف',
      title: 'مركز الدعم ومساعدة السفاري',
      subtitle: 'اكتب استفسارك أدناه للتواصل مباشرة مع منسقي الحجوزات في دبي عبر واتساب.',
      quickTopicsLabel: 'أسئلة سريعة',
      inputPlaceholder: 'اسأل عن وقت الاستلام، سعة السيارة الخاصة، الأطفال، أو الطعام...',
      sendToDesk: 'إرسال عبر واتساب',
      continueOnWhatsapp: 'فتح المحادثة في واتساب',
      clearChat: 'استفسار جديد',
      savedLocallyTag: 'تم التجهيز للتواصل عبر واتساب',
      directDeskBanner: 'فريق الحجوزات متاح يومياً عبر واتساب',
    },
    legalPage: {
      eyebrow: 'سياسات الضيوف',
      privacyTitle: 'سياسة الخصوصية',
      termsTitle: 'الشروط والأحكام',
      cancellationTitle: 'سياسة الإلغاء والاسترداد',
      lastUpdated: 'سارية لعام: 2026',
      contactPrompt: 'هل لديك استفسار حول هذه السياسة؟ تواصل عبر',
    },
    notFound: {
      eyebrow: '404 · الصفحة غير موجودة',
      title: 'هذا المسار الصحراوي غير موجود',
      body: 'الصفحة التي طلبتها قد تم نقلها أو غير متوفرة. يمكنك تصفح باقات السفاري أو العودة إلى الرئيسية.',
      homeButton: 'العودة للرئيسية',
      packagesButton: 'تصفح جميع الباقات',
    },
    floatingWhatsapp: {
      buttonLabel: 'تواصل عبر واتساب مع مكتب حجوزات دبي',
      greetingTitle: 'تحتاج مساعدة في اختيار الباقة؟',
      greetingSubtitle: 'استفسر فوراً عن أوقات الاستلام والسيارات الخاصة عبر واتساب.',
      greetingCta: 'بدء محادثة واتساب',
      dismissLabel: 'إخفاء التنبيه',
      badgeLabel: 'مكتب واتساب',
    },
    footer: {
      navigationTitle: 'التنقل',
      packagesTitle: 'باقات السفاري',
      activitiesTitle: 'أنشطة الصحراء',
      contactTitle: 'الحجوزات والتواصل',
      heritageNote: 'في خدمة ضيوف صحراء دبي منذ عام 2017.',
      privacyPolicy: 'سياسة الخصوصية',
      terms: 'الشروط والأحكام',
      cancellationPolicy: 'سياسة الإلغاء',
      rightsReserved: 'جميع الحقوق محفوظة.',
    },
    offersSystem: {
      announcementCopyCode: 'الرمز',
      announcementCopied: 'تم النسخ',
      announcementCta: 'عرض التفاصيل',
      dismissAnnouncement: 'إغلاق الشريط',
      endsInDubaiTime: 'ينتهي خلال (توقيت دبي)',
      daysShort: 'ي',
      hoursShort: 'س',
      minsShort: 'د',
      secsShort: 'ث',
      saveAmountPrefix: 'وفّر',
      promoCodeLabel: 'رمز الخصم',
      claimOfferCta: 'تطبيق العرض والحجز',
      checkerEyebrow: 'التحقق المباشر من العروض والأسعار',
      checkerTitle: 'تحقق من أهلية العروض واحسب السعر فوراً',
      checkerSubtitle:
        'اختر باقة السفاري وتاريخ الرحلة وعدد الضيوف للتحقق من العروض النشطة بتوقيت دبي وخصومات الأطفال والإجمالي الفعلي بالدرهم الإماراتي.',
      checkerPackageLabel: 'باقة السفاري',
      checkerDateLabel: 'تاريخ الرحلة (توقيت دبي)',
      checkerAdultsLabel: 'الضيوف (6+ سنوات)',
      checkerChildrenLabel: 'الأطفال (1–5 مجاناً)',
      checkerPrivateToggle: 'ترقية إلى سيارة 4x4 خاصة',
      checkerCouponLabel: 'رمز الخصم (اختياري)',
      checkerCouponPlaceholder: 'أدخل رمز العرض',
      checkerCheckButton: 'تحقق من السعر والعرض',
      checkerChecking: 'جارٍ تحديث الأسعار…',
      checkerEligibleBadge: 'العرض مؤهل ومطبق',
      checkerStandardRateBadge: 'التعرفة الموسمية القياسية',
      checkerInvalidCodeBadge: 'الرمز غير قابل للتطبيق',
      checkerOriginalRate: 'الإجمالي الأساسي',
      checkerPromoSavings: 'الخصم الترويجي',
      checkerChildSavings: 'سياسة مجانية الأطفال (1–5 سنوات)',
      checkerVsStandardRate: 'خصم عن السعر العادي',
      checkerFinalTotal: 'الإجمالي المقدر',
      checkerApplyAndBook: 'تطبيق العرض والحجز',
      checkerContinueBooking: 'المتابعة للحجز',
      checkerDubaiTimeNote: 'أسعار محدثة بتوقيت دبي (GST) · تسعير شفاف بدون رسوم خفية',
      checkerAutoAppliedNote: 'يتم تطبيق أفضل خصم مؤهل تلقائياً دون تكديس.',
      gridValidAllPackages: 'متاح على باقات السفاري المؤهلة',
      gridMinGuests: 'الحد الأدنى للضيوف',
      gridUsesRemaining: 'المتبقي من العرض',
      limitedTimePrivilege: 'عرض صحراوي لفترة محدودة',
      originalPriceLabel: 'السعر الأصلي',
      offerPriceLabel: 'سعر العرض',
      youSaveLabel: 'مقدار التوفير الفوري',
      offerEndsLabel: 'العد التنازلي للعرض (توقيت دبي)',
      sessionOfferLabel: 'نافذة العرض الخاصة بزيارتك',
      claimOfferBookNow: 'احصل على العرض واحجز الآن',
      daysLabel: 'أيام',
      hoursLabel: 'ساعات',
      minutesLabel: 'دقائق',
      secondsLabel: 'ثوانٍ',
      testimonialsEyebrow: 'آراء الضيوف · نعمل منذ 2017',
      testimonialsTitle: 'لحظات لا تُنسى عبر الكثبان الحمراء',
      testimonialsSubtitle:
        'انطباعات حقيقية يشاركها ضيوفنا الذين استمتعوا بتجارب السفاري في صحراء لهباب مع فريقنا.',
      prevTestimonial: 'الشهادة السابقة',
      nextTestimonial: 'الشهادة التالية',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      packages: 'सफारी पैकेज',
      experiences: 'अनुभव',
      gallery: 'गैलरी',
      reviews: 'समीक्षाएँ',
      about: 'हमारे बारे में',
      contact: 'संपर्क करें',
      support: 'सहायता डेस्क',
      faq: 'सवाल-जवाब',
      bookNow: 'अभी बुक करें',
      menuOpen: 'मेनू खोलें',
      menuClose: 'मेनू बंद करें',
      chooseLanguage: 'वेबसाइट की भाषा चुनें',
      packagesDropdownLabel: 'सफारी पैकेज मेनू',
      experiencesDropdownLabel: 'डेजर्ट अनुभव मेनू',
      allPackages: 'सभी सफारी पैकेज',
    },
    hero: {
      eyebrow: 'लहबाब लाल टीले · 2017 से संचालित',
      headlineLine1: 'अरब के रेगिस्तान का',
      headlineLine2: 'जादू महसूस करें',
      supporting:
        'मनोरम लाल रेत के टीलों, रोमांचक 4x4 ड्यून बैशिंग, सुनहरे सूर्यास्त और प्रामाणिक अरबी मेहमाननवाज़ी का आनंद लें।',
      primaryCta: 'सफारी देखें',
      secondaryCta: 'अपनी यात्रा बुक करें',
      scrollPrompt: 'नीचे स्क्रॉल करें',
    },
    quickSearch: {
      eyebrow: 'अपनी यात्रा की योजना बनाएं',
      safariType: 'सफारी अनुभव',
      date: 'पसंदीदा तिथि',
      guests: 'अतिथि संख्या',
      guestSingular: 'अतिथि',
      guestPlural: 'अतिथि',
      submit: 'उपलब्धता देखें',
    },
    sections: {
      featuredPackagesEyebrow: 'चुनिंदा यात्रा कार्यक्रम',
      featuredPackagesTitle: 'प्रमुख दुबई डेजर्ट सफारी पैकेज',
      viewAllPackages: 'सभी पैकेज देखें',
      experiencesEyebrow: 'रेगिस्तानी गतिविधियाँ',
      experiencesTitle: 'विशेष डेजर्ट अनुभव',
      whyChooseEyebrow: '2017 से विश्वसनीय सेवा',
      whyChooseTitle: 'दुबई डेजर्ट सफारी टूर्स क्यों चुनें',
      whyChooseCta: 'हमारे सुरक्षा और वाहन मानक पढ़ें',
      galleryEyebrow: 'तस्वीरों की झलक',
      galleryTitle: 'लाल टीलों के पार',
      viewFullGallery: 'पूरी गैलरी देखें',
      viewAllPhotos: 'सभी डेजर्ट फ़ोटो देखें',
      reviewsEyebrow: 'अतिथि समीक्षाएँ',
      reviewsTitle: 'अतिथि समीक्षाएँ और रेटिंग',
      offersEyebrow: 'मौसमी ऑफ़र',
      offersTitle: 'विशेष ऑफ़र और डील्स',
      faqEyebrow: 'यात्रा से पहले',
      faqTitle: 'अक्सर पूछे जाने वाले प्रश्न',
      viewAllFaq: 'सभी प्रश्न देखें',
      finalCtaEyebrow: 'अपनी तारीख सुरक्षित करें',
      finalCtaTitle: 'क्या आप दुबई के लाल टीलों के लिए तैयार हैं?',
      finalCtaBody:
        'पारदर्शी AED कीमतों के साथ अपना पसंदीदा डेजर्ट सफारी पैकेज, पिकअप समय और एड-ऑन चुनें।',
      finalCtaButton: 'अपनी सफारी बुक करें',
    },
    common: {
      viewDetails: 'विवरण देखें',
      bookNow: 'बुक करें',
      startingFrom: 'शुरुआती कीमत',
      exploreMorePackages: 'और सफारी पैकेज देखें',
      perAdult: 'प्रति वयस्क',
      perVehicle: 'प्रति निजी 4x4',
      perBuggy: 'प्रति बग्गी (2 व्यक्ति)',
      perPerson: 'प्रति व्यक्ति',
      off: 'छूट',
      whatsappChat: 'व्हाट्सएप',
      supportChat: 'सहायता',
      readMore: 'गतिविधि देखें',
      packagesCount: 'पैकेज',
      freeChildUnder5: '1–5 वर्ष के बच्चे निःशुल्क',
      compare: 'तुलना करें',
      comparing: 'चयनित',
      comparePackages: 'पैकेज तुलना करें',
      clearSelection: 'साफ़ करें',
      close: 'बंद करें',
      previous: 'पिछला',
      next: 'अगला',
      photo: 'तस्वीर',
      of: 'में से',
      loadingPage: 'पेज लोड हो रहा है…',
    },
    packagesPage: {
      eyebrow: 'दुबई डेजर्ट संग्रह',
      title: 'सफारी पैकेज और डेजर्ट अनुभव',
      subtitle:
        'पारदर्शी AED कीमतों के साथ शेयर और प्राइवेट 4x4 डेजर्ट सफारी, मॉर्निंग ड्यून ड्राइव, ओवरनाइट कैंप, क्वाड बाइक और 1000cc ड्यून बग्गी देखें।',
      searchPlaceholder: 'इवनिंग सफारी, प्राइवेट 4x4, क्वाड बाइक, ऊंट खोजें...',
      filterAll: 'सभी टूर',
      filterEvening: 'इवनिंग सफारी',
      filterMorning: 'मॉर्निंग सफारी',
      filterPrivate: 'प्राइवेट 4x4',
      filterBuggy: 'ड्यून बग्गी',
      filterExperiences: 'गतिविधियाँ',
      packagesShown: 'पैकेज आपकी पसंद के अनुसार उपलब्ध हैं',
      emptyStateTitle: 'इस फ़िल्टर से कोई पैकेज नहीं मिला',
      emptyStateSubtitle: 'खोज शब्द साफ़ करें या दूसरी सफारी श्रेणी चुनें।',
      resetFilters: 'सभी टूर दिखाएं',
      compareLimitNotice: 'एक साथ तुलना के लिए अधिकतम 3 पैकेज चुनें।',
      compareSelectedTitle: 'तुलना के लिए चयनित',
      compareBarPrompt: 'अधिकतम 3 पैकेज की एक साथ तुलना करें',
      compareNow: 'अभी तुलना करें',
      compareModalEyebrow: 'आसान तुलना',
      compareModalTitle: 'चयनित सफारी पैकेजों की तुलना',
      comparePrice: 'शुरुआती शुल्क',
      compareDuration: 'अवधि',
      comparePickup: 'पिकअप समय',
      compareVehicle: 'वाहन और सीटिंग',
      compareChildPolicy: 'बाल शुल्क नीति',
      compareHighlights: 'मुख्य आकर्षण',
      compareBook: 'यह सफारी बुक करें',
    },
    packageDetail: {
      backToPackages: 'सभी पैकेज पर वापस जाएं',
      privateCharterNote: 'विशेष प्राइवेट 4x4 चार्टर · प्रति वाहन शुल्क (अधिकतम 6 मेहमान)',
      childrenPolicyLine: '1–5 वर्ष के बच्चे निःशुल्क · 6+ वर्ष: नियमित शुल्क',
      childrenFixedLine: 'निर्धारित क्षमता तक प्रति वाहन / बग्गी एकमुश्त शुल्क',
      durationLabel: 'अवधि',
      pickupLabel: 'पिकअप समय',
      vehicleLabel: 'वाहन एवं सुविधा',
      locationLabel: 'रेगिस्तान स्थान',
      includedTitle: 'पैकेज में शामिल',
      excludedTitle: 'शामिल नहीं है',
      diningTitle: 'भोजन और जलपान',
      itineraryTitle: 'संभावित यात्रा कार्यक्रम',
      importantInfoTitle: 'प्रस्थान से पहले महत्वपूर्ण जानकारी',
      addOnsTitle: 'वैकल्पिक अपग्रेड और एड-ऑन',
      faqTitle: 'इस पैकेज से जुड़े प्रश्न',
      galleryTitle: 'पैकेज फ़ोटो गैलरी',
      bookingSidebarEyebrow: 'तुरंत मूल्य कैलकुलेटर',
      dateLabel: 'पसंदीदा तिथि',
      adultsLabel: 'अतिथि (6+ वर्ष)',
      childrenPaidLabel: 'अतिथि (6+ वर्ष)',
      infantsFreeLabel: 'छोटे बच्चे (1–5 वर्ष)',
      vehicleCountLabel: 'आवश्यक वाहन / बग्गी',
      privateUpgradeToggle: 'प्राइवेट 4x4 SUV में अपग्रेड करें',
      estimatedTotal: 'अनुमानित कुल राशि',
      continueBooking: 'बुकिंग जारी रखें',
      askOnWhatsapp: 'व्हाट्सएप पर पूछें',
      childAgeRuleBanner: '1–5 वर्ष के बच्चे निःशुल्क · 6+ वर्ष पर नियमित दर लागू',
      fixedVehicleSummary: 'क्षमता के अनुसार प्रति वाहन निर्धारित मूल्य',
      freeAdultsAdded: 'निःशुल्क अतिथि',
    },
    booking: {
      eyebrow: 'आरक्षण डेस्क',
      title: 'अपनी दुबई डेजर्ट सफारी बुक करें',
      subtitle:
        'अपनी सफारी चुनें, तिथि, अतिथि और गतिविधियाँ कस्टमाइज़ करें और तीन सरल चरणों में पुष्टि करें।',
      steps: {
        packageTitle: 'सफारी चुनें',
        addonsTitle: 'कस्टमाइज़ करें',
        dateGuestsTitle: 'कस्टमाइज़ करें',
        confirmTitle: 'पिकअप और विवरण',
      },
      step1: {
        heading: 'चरण 1 — अपनी सफारी चुनें',
        filterAll: 'सभी',
        filterEvening: 'शाम',
        filterMorning: 'सुबह',
        filterPrivate: 'प्राइवेट',
        filterBuggy: 'बग्गी',
        filterExperiences: 'गतिविधियाँ',
        selectedLabel: 'चयनित',
        selectLabel: 'चुनें',
        seeMoreLabel: 'और देखें',
        showLessLabel: 'कम दिखाएं',
        nextButton: 'चयनित सफारी कस्टमाइज़ करें',
      },
      step2: {
        heading: 'चरण 2 — अपनी बुकिंग कस्टमाइज़ करें',
        privateTransferCardTitle: 'प्राइवेट 4x4 वाहन अपग्रेड',
        privateTransferCardDesc:
          'साझा सीटों के बजाय केवल अपने समूह (प्रति वाहन अधिकतम 6 अतिथि) के लिए अलग लैंड क्रूज़र / निसान पेट्रोल बुक करें।',
        sharedIncludedNote: 'दुबई होटल से वातानुकूलित 4x4 साझा पिकअप और ड्रॉप-ऑफ शामिल है।',
        fixedVehicleNote: 'इस पैकेज में विशेष प्राइवेट वाहन या बग्गी शामिल है।',
        optionalAddOnsTitle: 'वैकल्पिक डेजर्ट गतिविधियाँ',
        noAddOnsNote: 'यह विशेष गतिविधि सीधे राइड पर केंद्रित है—किसी अतिरिक्त एड-ऑन की आवश्यकता नहीं है।',
        perAdultShort: 'प्रति इकाई',
        backButton: 'सफारी बदलें',
        nextButton: 'पिकअप विवरण दर्ज करें',
      },
      step3: {
        heading: 'चरण 2 — अपनी बुकिंग कस्टमाइज़ करें',
        tourDateLabel: 'यात्रा की तिथि',
        calendarLegendSelected: 'चयनित तिथि',
        calendarLegendToday: 'आज',
        tomorrowChip: 'कल',
        inTwoDaysChip: '2 दिन बाद',
        inThreeDaysChip: '3 दिन बाद',
        timeSlotLabel: 'प्रस्थान समय',
        timeSlotPlaceholder: 'प्रस्थान समय चुनें',
        adultsLabel: 'अतिथि',
        adultsHint: 'नियमित लागू किराया (6+ वर्ष और वयस्क शामिल)',
        paidChildrenLabel: 'अतिथि (6+ वर्ष)',
        paidChildrenHint: 'नियमित लागू किराया',
        infantsLabel: 'बच्चे (1–5 वर्ष)',
        infantsHint: 'पूर्णतः निःशुल्क (AED 0) · वाहन की सीटिंग क्षमता में गिने जाते हैं',
        couponLabel: 'कूपन / प्रोमो कोड',
        couponPlaceholder: 'कूपन कोड दर्ज करें',
        applyCoupon: 'कोड लागू करें',
        couponApplied: 'कूपन इस बुकिंग पर एक बार लागू हुआ',
        couponInvalid: 'यह कोड समाप्त हो चुका है या इस पैकेज पर लागू नहीं है।',
        capacityWarning:
          'वाहन क्षमता सीमा: आपकी कुल संख्या के अनुसार अतिरिक्त वाहन/बग्गी अपने आप जुड़ गए हैं।',
        backButton: 'सफारी पर लौटें',
        nextButton: 'पिकअप विवरण दर्ज करें',
      },
      step4: {
        heading: 'चरण 3 — अतिथि और पिकअप विवरण',
        fullNameLabel: 'पूरा नाम',
        fullNamePlaceholder: 'उदा. आरव शर्मा',
        whatsappLabel: 'व्हाट्सएप नंबर (देश कोड सहित)',
        whatsappPlaceholder: 'उदा. +971 50 123 4567',
        emailLabel: 'ईमेल पता',
        emailPlaceholder: 'name@example.com',
        pickupLocationLabel: 'दुबई में होटल / पिकअप स्थान',
        pickupLocationPlaceholder: 'उदा. JW Marriott Marquis, Business Bay',
        pickupSuggestionsLabel: 'दुबई पिकअप क्षेत्र चुनें',
        pickupDetailsLabel: 'कमरा नंबर / नज़दीकी पहचान (वैकल्पिक)',
        pickupDetailsPlaceholder: 'उदा. कमरा 412 या मुख्य होटल लॉबी',
        specialRequestsLabel: 'विशेष अनुरोध (वैकल्पिक)',
        specialRequestsPlaceholder: 'शाकाहारी BBQ, हल्की ड्यून राइड, चाइल्ड सीट...',
        backButton: 'कस्टमाइज़ पर लौटें',
        submitButton: 'व्हाट्सएप पर जारी रखें',
        submitDirectButton: 'बुकिंग अनुरोध सबमिट करें',
        continueWhatsappButton: 'व्हाट्सएप पर जारी रखें',
        validationName: 'कृपया अपना पूरा नाम दर्ज करें (कम से कम 2 अक्षर)।',
        validationPhone: 'कृपया देश कोड सहित मान्य व्हाट्सएप नंबर दर्ज करें।',
        validationEmail: 'कृपया मान्य ईमेल पता दर्ज करें या इसे खाली छोड़ दें।',
        validationPickup: 'कृपया अपना दुबई होटल या पिकअप क्षेत्र दर्ज करें।',
        validationDate: 'कृपया आने वाली कोई मान्य यात्रा तिथि चुनें।',
        offerRedeemError:
          'चयनित कूपन या ऑफ़र अब सक्रिय नहीं है। अद्यतन राशि नीचे दिखाई गई है।',
      },
      summary: {
        eyebrow: 'लाइव किराया विवरण',
        title: 'बुकिंग सारांश',
        selectedPackage: 'चयनित सफारी',
        tourDate: 'यात्रा तिथि',
        departureSlot: 'पिकअप समय',
        guestsLabel: 'कुल यात्री',
        vehiclesLabel: 'वाहन / इकाइयाँ',
        basePackageLabel: 'अतिथि शुल्क',
        paidChildrenLine: 'अतिथि (6+ वर्ष)',
        freeChildrenLine: 'बच्चे (1–5 वर्ष · निःशुल्क)',
        privateVehicleLine: 'प्राइवेट वाहन शुल्क',
        addOnsLine: 'वैकल्पिक गतिविधियाँ',
        discountLine: 'कूपन छूट',
        totalDue: 'अंतिम कुल राशि',
        perPersonEquivalent: 'पिकअप पर नकद भुगतान करें या हमारी दुबई टीम से समय की पुष्टि करें',
        freeCancellationNote: 'पिकअप से 24 घंटे पहले तक निःशुल्क बदलाव या रद्दीकरण',
        mobileSummaryToggle: 'किराया विवरण',
        hideBreakdown: 'विवरण छुपाएं',
        showBreakdown: 'विवरण देखें',
        notSelectedYet: 'चयन बाकी है',
      },
      confirmation: {
        eyebrow: 'व्हाट्सएप पूछताछ सहेजी गई',
        title: 'व्हाट्सएप पर अपनी बुकिंग पूरी करें',
        subtitle:
          'आपकी बुकिंग जानकारी संदर्भ संख्या के साथ सहेजी गई है और हमारी दुबई टीम के साथ समय की पुष्टि के लिए व्हाट्सएप पर भेजी गई है।',
        directEyebrow: 'बुकिंग अनुरोध प्राप्त हुआ',
        directTitle: 'आपका बुकिंग अनुरोध दर्ज हो गया है',
        directSubtitle:
          'धन्यवाद! आपका सफारी अनुरोध हमारी दुबई आरक्षण प्रणाली में सहेज लिया गया है। हमारे समन्वयक जल्द ही पिकअप समय की पुष्टि करेंगे।',
        referenceLabel: 'बुकिंग संदर्भ',
        packageLabel: 'सफारी पैकेज',
        dateLabel: 'यात्रा तिथि',
        guestsLabel: 'यात्री संख्या',
        pickupLabel: 'पिकअप स्थान',
        totalLabel: 'अंतिम देय राशि',
        openWhatsappAgain: 'व्हाट्सएप चैट खोलें',
        bookAnother: 'एक और सफारी बुक करें',
        backHome: 'होम पेज पर जाएं',
        copiedMessage: 'कॉपी हो गया',
        copyDetails: 'सारांश कॉपी करें',
      },
    },
    reviews: {
      averageLabel: 'अतिथि रेटिंग',
      totalVerifiedLabel: 'समीक्षाएँ',
      noReviewsYetEyebrow: 'अतिथि समीक्षाएँ',
      noReviewsYetTitle: 'अपनी सफारी की पहली समीक्षा लिखें',
      noReviewsYetBody:
        'यहाँ केवल हमारे साथ यात्रा करने वाले वास्तविक मेहमानों की समीक्षाएँ दिखाई जाती हैं।',
      inviteVerifiedPoint: 'वैकल्पिक बुकिंग संदर्भ',
      invitePhotosPoint: 'फ़ोटो जोड़ें',
      inviteHonestPoint: 'केवल वास्तविक मेहमान',
      verifiedBadge: 'सत्यापित बुकिंग',
      guestFeedbackBadge: 'अतिथि',
      travelDatePrefix: 'यात्रा',
      shareStoryTitle: 'समीक्षा लिखें',
      shareStorySubtitle:
        'पिकअप, ड्राइवर, रेत के टीलों और कैंप अनुभव को रेट करें।',
      formNameLabel: 'आपका नाम',
      formNamePlaceholder: 'उदा. अनन्या एम.',
      formPackageLabel: 'चयनित सफारी पैकेज',
      formPackageOptional: 'पैकेज चुनें (वैकल्पिक)',
      formTravelDateLabel: 'यात्रा का महीना / तिथि (वैकल्पिक)',
      formTravelerTypeLabel: 'यात्री प्रकार',
      travelerTypes: {
        couple: 'कपल',
        family: 'परिवार',
        solo: 'अकेले यात्री',
        group: 'मित्र / समूह',
      },
      formBookingRefLabel: 'बुकिंग संदर्भ संख्या (वैकल्पिक)',
      formBookingRefPlaceholder: 'उदा. DDST-123456',
      formRatingLabel: 'स्टार रेटिंग',
      formReviewLabel: 'आपकी समीक्षा',
      formReviewPlaceholder: 'पिकअप की समयबद्धता, ड्यून ड्राइविंग, भोजन और कैंप अनुभव लिखें...',
      formPhotoLabel: 'सफारी की तस्वीर जोड़ें (वैकल्पिक · JPG/PNG/WebP अधिकतम 3 MB)',
      formPhotoHint: 'अपनी यात्रा की वास्तविक तस्वीर संलग्न करें।',
      submitReview: 'समीक्षा सबमिट करें',
      submittingReview: 'सबमिट हो रहा है…',
      submitSuccess: 'धन्यवाद! आपकी समीक्षा प्राप्त हो गई है और प्रकाशन से पहले व्यवस्थापक की स्वीकृति की प्रतीक्षा में है।',
      viewAllReviews: 'सभी समीक्षाएँ',
      writeReviewCta: 'समीक्षा लिखें',
      googleReviewCta: 'Google पर समीक्षा करें',
      readMore: 'और पढ़ें',
      showLess: 'कम दिखाएं',
      pageEyebrow: 'अतिथि समीक्षाएँ',
      pageTitle: 'दुबई डेजर्ट सफारी अतिथि समीक्षाएँ',
      pageSubtitle:
        'दुबई में हमारी मॉर्निंग, इवनिंग, प्राइवेट 4x4, क्वाड बाइक और ओवरनाइट कैंप सफारी के मेहमानों के वास्तविक अनुभव।',
      filterAllRatings: 'सभी रेटिंग',
      starsSuffix: 'स्टार',
      sortLabel: 'समीक्षा क्रम',
      sortNewest: 'नवीनतम पहले',
      sortHighest: 'सर्वोच्च रेटिंग (5 ★)',
      sortLowest: 'न्यूनतम रेटिंग (1 ★)',
      errorFileType: 'कृपया JPG, PNG, या WebP फ़ोटो अपलोड करें।',
      errorFileSize: 'फ़ोटो का आकार 3 MB या उससे कम होना चाहिए।',
      errorTooFast: 'कृपया सबमिट करने से पहले अपनी समीक्षा जांच लें।',
      errorSubmitFailed: 'अभी समीक्षा सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।',
      formLocationLabel: 'शहर / देश (वैकल्पिक)',
      formLocationPlaceholder: 'उदा. मुंबई, भारत',
      allSourcesTab: 'सभी समीक्षाएँ',
      companyReviewsTab: 'कंपनी समीक्षाएँ',
      googleReviewsTab: 'Google समीक्षाएँ',
      companyReviewsSectionTitle: 'कंपनी के प्रत्यक्ष अतिथि समीक्षाएँ',
      googleReviewsSectionTitle: 'Google-आधारित समीक्षाएँ',
      companyBadgeLabel: 'कंपनी समीक्षा',
      googleBadgeLabel: 'Google समीक्षा',
    },
    about: {
      eyebrow: 'हमारी रेगिस्तानी विरासत · 2017 से',
      title: 'दुबई डेजर्ट सफारी टूर्स के बारे में',
      subtitle:
        '2017 से दुबई के लहबाब रेड ड्यून्स में सुरक्षित 4x4 सफारी, क्वाड एडवेंचर और प्रामाणिक शाम के कैंप अनुभव प्रदान कर रहे हैं।',
      storyEyebrow: 'हम कौन हैं',
      storyTitle: 'सच्ची मेहमाननवाज़ी और सुरक्षा के प्रति समर्पित',
      storyP1:
        '2017 में दुबई में स्थापित, हमारी हर यात्रा आपके होटल के दरवाज़े से वातानुकूलित 4x4 लैंड क्रूज़र या निसान पेट्रोल के साथ शुरू होती है, जिसे लाइसेंस प्राप्त डेजर्ट मार्शल चलाते हैं।',
      storyP2:
        'लहबाब के ऊँचे लाल टीलों पर जाने से पहले ड्राइवर टायर प्रेशर और सुरक्षा जांच पूरी करते हैं ताकि परिवार और रोमांच प्रेमी निश्चिंत आनंद लें।',
      standardsTitle: 'हमारे सुरक्षा और वाहन मानक',
      fleetEyebrow: '4x4 और ऑफ-रोड बेड़ा',
      fleetTitle: 'रेत के टीलों पर आरामदायक यात्रा के लिए तैयार',
      fleetSubtitle:
        'रोल-केज युक्त 4x4 SUV, जांची गई 1000cc ड्यून बग्गी और प्रशिक्षित ऊंट काफिले।',
      ctaTitle: 'कस्टम या प्राइवेट डेजर्ट सफारी की योजना बनाएं',
      ctaBody:
        'पारिवारिक समूह, कॉर्पोरेट चार्टर या विशेष भोजन अनुरोधों के लिए सीधे हमारी दुबई आरक्षण टीम से बात करें।',
    },
    galleryPage: {
      eyebrow: 'लहबाब लाल टीले और कैंप जीवन',
      title: 'दुबई डेजर्ट सफारी फ़ोटो गैलरी',
      subtitle:
        '4x4 ड्यून बैशिंग, सैंडबोर्डिंग, ऊंट की सवारी, क्वाड ट्रेल्स और रोशन कैंप की तस्वीरें बड़े आकार में देखने के लिए क्लिक करें।',
      categories: {
        all: 'सभी फ़ोटो',
        landscapes: 'रेगिस्तान के दृश्य',
        vehicles: '4x4 और बग्गी',
        activities: 'गतिविधियाँ',
        sunset: 'सूर्यास्त',
        camps: 'डेजर्ट कैंप',
        food: 'BBQ और भोजन',
      },
      photosCount: 'तस्वीरें',
      openLightboxHint: 'पूर्ण आकार में देखें',
    },
    faqPage: {
      eyebrow: 'यात्री मार्गदर्शिका',
      title: 'अक्सर पूछे जाने वाले प्रश्न',
      subtitle:
        'दुबई डेजर्ट सफारी से पहले की सभी जानकारी—कपड़े, बच्चों का शुल्क, सुरक्षा निर्देश, शाकाहारी भोजन और रद्दीकरण नियम।',
      stillHaveQuestionsTitle: 'पिकअप या विशेष भोजन संबंधी सहायता चाहिए?',
      stillHaveQuestionsBody:
        'हमारे दुबई आरक्षण समन्वयकों को सीधे संदेश भेजें या ऑनलाइन बुकिंग कैलकुलेटर खोलें।',
      contactDeskButton: 'आरक्षण से संपर्क करें',
      openBookingButton: 'बुकिंग कैलकुलेटर खोलें',
    },
    contactPage: {
      eyebrow: 'दुबई आरक्षण डेस्क',
      title: 'दुबई डेजर्ट सफारी टूर्स से संपर्क करें',
      subtitle:
        'तुरंत पिकअप पुष्टि, समूह कोटेशन और प्राइवेट 4x4 यात्रा के लिए व्हाट्सएप, फ़ोन या ईमेल द्वारा संपर्क करें।',
      directChannelsTitle: 'सीधे संपर्क माध्यम',
      whatsappDeskLabel: 'व्हाट्सएप आरक्षण',
      phoneLabel: 'फ़ोन डेस्क',
      emailLabel: 'ईमेल सहायता',
      hoursLabel: 'कार्य समय',
      locationLabel: 'रेगिस्तान संचालन क्षेत्र',
      formEyebrow: 'सीधी पूछताछ',
      formTitle: 'हमारी टीम को पूछताछ भेजें',
      formSubtitle:
        'नीचे अपना प्रश्न सबमिट करें और हमारी दुबई आरक्षण टीम आपके ईमेल पर उत्तर देगी।',
      nameLabel: 'पूरा नाम',
      phoneFieldLabel: 'फ़ोन / व्हाट्सएप',
      emailFieldLabel: 'ईमेल पता',
      topicLabel: 'पूछताछ का विषय',
      messageLabel: 'संदेश',
      submitInquiryButton: 'पूछताछ सबमिट करें',
      submittingInquiryButton: 'सबमिट हो रहा है…',
      referenceLabel: 'पूछताछ संदर्भ संख्या',
      sendWhatsappButton: 'व्हाट्सएप पर भेजें',
      emailDirectButton: 'ईमेल द्वारा भेजें',
      sentNotice: 'आपकी पूछताछ सफलतापूर्वक दर्ज कर ली गई है और संदर्भ संख्या जारी कर दी गई है। हमारी टीम शीघ्र ही ईमेल द्वारा संपर्क करेगी।',
    },
    supportPage: {
      eyebrow: 'अतिथि सहायता डेस्क',
      title: 'सफारी कंसीयर्ज एवं सहायता डेस्क',
      subtitle: 'व्हाट्सएप पर हमारे दुबई आरक्षण विशेषज्ञों से सीधे जुड़ने के लिए नीचे अपना प्रश्न भेजें।',
      quickTopicsLabel: 'आम प्रश्न',
      inputPlaceholder: 'पिकअप समय, प्राइवेट 4x4 क्षमता, बच्चों या भोजन के बारे में पूछें...',
      sendToDesk: 'व्हाट्सएप पर भेजें',
      continueOnWhatsapp: 'व्हाट्सएप पर बातचीत खोलें',
      clearChat: 'नई पूछताछ शुरू करें',
      savedLocallyTag: 'व्हाट्सएप सहायता के लिए तैयार',
      directDeskBanner: 'दुबई आरक्षण टीम प्रतिदिन व्हाट्सएप पर उपलब्ध है',
    },
    legalPage: {
      eyebrow: 'अतिथि नीतियाँ',
      privacyTitle: 'गोपनीयता नीति',
      termsTitle: 'नियम एवं शर्तें',
      cancellationTitle: 'रद्दीकरण एवं रिफंड नीति',
      lastUpdated: 'प्रभावी वर्ष: 2026',
      contactPrompt: 'इस नीति से जुड़ा कोई प्रश्न है? संपर्क करें',
    },
    notFound: {
      eyebrow: '404 · पेज नहीं मिला',
      title: 'यह रेगिस्तानी रास्ता आगे नहीं जाता',
      body: 'आप जिस पेज को खोज रहे हैं वह उपलब्ध नहीं है। हमारे दुबई डेजर्ट सफारी पैकेज देखें या होम पेज पर लौटें।',
      homeButton: 'होम पर जाएं',
      packagesButton: 'सभी सफारी देखें',
    },
    floatingWhatsapp: {
      buttonLabel: 'दुबई आरक्षण टीम से व्हाट्सएप पर बात करें',
      greetingTitle: 'सफारी चुनने में मदद चाहिए?',
      greetingSubtitle: 'व्हाट्सएप पर तुरंत पिकअप समय और प्राइवेट 4x4 रेट जानें।',
      greetingCta: 'व्हाट्सएप चैट शुरू करें',
      dismissLabel: 'सूचना बंद करें',
      badgeLabel: 'व्हाट्सएप डेस्क',
    },
    footer: {
      navigationTitle: 'नेविगेशन',
      packagesTitle: 'सफारी पैकेज',
      activitiesTitle: 'रेगिस्तानी गतिविधियाँ',
      contactTitle: 'संपर्क और बुकिंग',
      heritageNote: '2017 से दुबई डेजर्ट यात्रियों की सेवा में।',
      privacyPolicy: 'गोपनीयता नीति',
      terms: 'नियम एवं शर्तें',
      cancellationPolicy: 'रद्दीकरण नीति',
      rightsReserved: 'सर्वाधिकार सुरक्षित।',
    },
    offersSystem: {
      announcementCopyCode: 'कोड',
      announcementCopied: 'कॉपी किया गया',
      announcementCta: 'ऑफ़र देखें',
      dismissAnnouncement: 'सूचना बंद करें',
      endsInDubaiTime: 'समाप्ति समय (दुबई GST)',
      daysShort: 'दि',
      hoursShort: 'घं',
      minsShort: 'मि',
      secsShort: 'से',
      saveAmountPrefix: 'बचत',
      promoCodeLabel: 'प्रोमो कोड',
      claimOfferCta: 'ऑफ़र लागू करें और बुक करें',
      checkerEyebrow: 'तुरंत किराया और ऑफ़र जांच',
      checkerTitle: 'ऑफ़र पात्रता और तुरंत AED किराया जांचें',
      checkerSubtitle:
        'बुकिंग से पहले सक्रिय दुबई ऑफ़र, बच्चों की छूट और सटीक AED कुल राशि देखने के लिए पैकेज, तिथि और अतिथि संख्या चुनें।',
      checkerPackageLabel: 'सफारी पैकेज',
      checkerDateLabel: 'यात्रा तिथि (दुबई GST)',
      checkerAdultsLabel: 'अतिथि (6+ वर्ष)',
      checkerChildrenLabel: 'बच्चे (1–5 वर्ष · निःशुल्क)',
      checkerPrivateToggle: 'प्राइवेट 4x4 अपग्रेड',
      checkerCouponLabel: 'प्रोमो कोड (वैकल्पिक)',
      checkerCouponPlaceholder: 'यदि उपलब्ध हो तो कोड लिखें',
      checkerCheckButton: 'किराया और ऑफ़र जांचें',
      checkerChecking: 'उपलब्ध दरें जांची जा रही हैं…',
      checkerEligibleBadge: 'ऑफ़र पात्र और लागू',
      checkerStandardRateBadge: 'मानक मौसमी शुल्क',
      checkerInvalidCodeBadge: 'प्रोमो कोड लागू नहीं',
      checkerOriginalRate: 'पैकेज मूल कुल',
      checkerPromoSavings: 'प्रोमो छूट',
      checkerChildSavings: 'बच्चों की छूट नीति लागू',
      checkerVsStandardRate: 'मानक दर से कम',
      checkerFinalTotal: 'कुल अनुमानित राशि',
      checkerApplyAndBook: 'ऑफ़र लागू करें और बुक करें',
      checkerContinueBooking: 'बुकिंग जारी रखें',
      checkerDubaiTimeNote: 'दुबई समय (GST) पर लाइव दरें · कोई छिपा शुल्क नहीं',
      checkerAutoAppliedNote: 'सर्वोत्तम पात्र छूट बिना दोहरे स्टैकिंग के स्वतः चुनी गई।',
      gridValidAllPackages: 'पात्र सफारी पैकेजों पर मान्य',
      gridMinGuests: 'न्यूनतम अतिथि',
      gridUsesRemaining: 'शेष उपयोग सीमा',
      limitedTimePrivilege: 'सीमित समय विशेष सफारी ऑफ़र',
      originalPriceLabel: 'नियमित शुल्क',
      offerPriceLabel: 'विशेष ऑफ़र मूल्य',
      youSaveLabel: 'आपकी तुरंत बचत',
      offerEndsLabel: 'ऑफ़र समाप्ति काउंटडाउन (दुबई GST)',
      sessionOfferLabel: 'आपकी विज़िट का विशेष टाइमर',
      claimOfferBookNow: 'ऑफ़र लें और अभी बुक करें',
      daysLabel: 'दिन',
      hoursLabel: 'घंटे',
      minutesLabel: 'मिनट',
      secondsLabel: 'सेकंड',
      testimonialsEyebrow: 'अतिथि अनुभव · 2017 से संचालित',
      testimonialsTitle: 'लाल रेत के टीलों में अविस्मरणीय सफारी पल',
      testimonialsSubtitle:
        'हमारी डेजर्ट सफारी टीम के साथ लहबाब के लाल टीलों की यात्रा करने वाले अतिथियों के वास्तविक अनुभव।',
      prevTestimonial: 'पिछली अतिथि समीक्षा',
      nextTestimonial: 'अगली अतिथि समीक्षा',
    },
  },
};
