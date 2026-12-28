export type Locale = 'en' | 'bn';

export interface Translations {
  brand: string;
  nav: {
    home: string;
    map: string;
    reporter: string;
    bumpBill: string;
    privacy: string;
    reportPothole: string;
    menu: string;
    closeMenu: string;
  };
  mode: {
    liveLabel: string;
    demoLabel: string;
    liveTooltip: string;
    demoTooltip: string;
    demoBadge: string;
    liveBadge: string;
  };
  auth: {
    signInGoogle: string;
    signingIn: string;
    signOut: string;
    anonymousLive: string;
    googleSignedIn: string;
  };
  hero: {
    reporterBannerTitle: string;
    reporterBannerSubtitle: string;
    reportIncidentLink: string;
    browseReportsLink: string;
    eyebrow: string;
    headlinePrefix: string;
    headlineAccent: string;
    subheadline: string;
    ctaReport: string;
    ctaFullMap: string;
    statPotholes: string;
    statJolts: string;
    statContributors: string;
    statPhotos: string;
    openFullMap: string;
  };
  map: {
    loading: string;
    withPhotos: string;
    includeOlder: string;
    satellite: string;
    streetMap: string;
    pickInstruction: string;
    cancel: string;
    reportBtn: string;
    searchPlaceholder: string;
    browseDistricts: string;
    severe: string;
    major: string;
    minor: string;
    stale: string;
    fixed: string;
    legendHint: string;
    areasTitle: string;
    clearFilter: string;
    allBangladesh: string;
    tabLatest: string;
    tabMost: string;
    tabVerify: string;
    emptyFilter: string;
    emptyLiveTitle: string;
    emptyLiveHint: string;
    turnOnDemo: string;
    reportFirstHere: string;
    authorityLabel: string;
    draftEmail: string;
    stillThere: string;
    fixedVote: string;
    sidebarDisclaimer: string;
    fullMapTitle: string;
    fullMapSubtitle: string;
    fullMapHighlight: string;
  };
  reportModal: {
    chooseTitle: string;
    chooseSubtitle: string;
    useGps: string;
    locatingGps: string;
    pickOnMap: string;
    formTitle: string;
    districtLabel: string;
    roadLabel: string;
    roadPlaceholder: string;
    severityLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    authorityLabel: string;
    addPhoto: string;
    photoAttached: string;
    compressingPhoto: string;
    movePin: string;
    submitBtn: string;
    submittingBtn: string;
    anonymousNote: string;
    aiHelperTitle: string;
    aiHelperHint: string;
    aiDraftBtn: string;
    aiDraftingBtn: string;
    aiApplyNote: string;
    aiOpenEmail: string;
  };
  reporter: {
    eyebrow: string;
    title: string;
    subtitle: string;
    reportBtn: string;
    allHazards: string;
    allDivisions: string;
    confirmBtn: string;
    draftAiEmail: string;
    emptyFeed: string;
    modalTitle: string;
    modalSubtitle: string;
    headlineLabel: string;
    headlinePlaceholder: string;
    hazardTypeLabel: string;
    districtLabel: string;
    roadLabel: string;
    roadPlaceholder: string;
    detailsLabel: string;
    detailsPlaceholder: string;
    attachPhoto: string;
    photoAttached: string;
    anonymousCheckbox: string;
    publishBtn: string;
    publishingBtn: string;
    categories: {
      crater: string;
      waterlogging: string;
      manhole: string;
      construction: string;
      streetlight: string;
    };
  };
  bumpBill: {
    headlineLine1: string;
    headlinePrefix: string;
    headlineAccent: string;
    description: string;
    oneOfficeRide: string;
    jolts: string;
    billed: string;
    tryRoute: string;
    reset: string;
    draftInvoice: string;
    openMap: string;
    cardHeader: string;
    cardTitle: string;
    surcharge: string;
    satireReceipt: string;
  };
  sections: {
    builtOpenTitle: string;
    howMapWorksTitle: string;
    howItWorksTitle: string;
    tariffTitle: string;
    authoritiesTitle: string;
    creditsTitle: string;
    faqTitle: string;
    rideSafelyTitle: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    brand: 'Dear Gormint BD',
    nav: {
      home: 'Home',
      map: 'Pothole map',
      reporter: 'Citizen reporter',
      bumpBill: 'Bump bill',
      privacy: 'Privacy',
      reportPothole: 'Report pothole',
      menu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    mode: {
      liveLabel: 'Live',
      demoLabel: 'Demo mode',
      liveTooltip: 'Showing real Firestore & live submitted reports only',
      demoTooltip: 'Previewing 64-district sample dataset alongside live reports',
      demoBadge: 'Demo data',
      liveBadge: 'Live Firestore data',
    },
    auth: {
      signInGoogle: 'Google Sign-In',
      signingIn: 'Signing in…',
      signOut: 'Sign out',
      anonymousLive: 'Anonymous live mode',
      googleSignedIn: 'Signed in',
    },
    hero: {
      reporterBannerTitle: 'Citizen reporter · Bangladesh',
      reporterBannerSubtitle: 'Share road hazards, craters & waterlogging · anonymous by default',
      reportIncidentLink: 'Report an incident',
      browseReportsLink: 'Browse community reports',
      eyebrow: 'Dear Government · Dear Gormint BD',
      headlinePrefix: 'Every pothole has a ',
      headlineAccent: 'price.',
      subheadline:
        "Bangladesh's live pothole map, built by riders. Report a crater across all 64 districts right here, calculate your BDT bump bill, and draft a formal complaint to the exact road office.",
      ctaReport: 'Report a pothole',
      ctaFullMap: 'Full-screen map',
      statPotholes: 'potholes mapped',
      statJolts: 'jolts reported',
      statContributors: 'contributors',
      statPhotos: 'photos',
      openFullMap: 'Open full-screen map',
    },
    map: {
      loading: 'Loading Bangladesh Pothole Map…',
      withPhotos: 'With photos',
      includeOlder: 'Include older spots',
      satellite: 'Satellite',
      streetMap: 'Street map',
      pickInstruction: 'Click anywhere on the Bangladesh map to drop the pothole pin',
      cancel: 'Cancel',
      reportBtn: 'Report a pothole',
      searchPlaceholder: 'Search any city or district…',
      browseDistricts: 'Browse all 64 districts by division…',
      severe: 'Severe',
      major: 'Major',
      minor: 'Minor',
      stale: 'Not reported 7+ days',
      fixed: 'Fixed',
      legendHint:
        'Numbers are potholes in that district; the ring shows severity. Tap one to zoom in. Spots with 3 fixed confirmations turn green.',
      areasTitle: 'Areas with most potholes',
      clearFilter: 'Clear filter',
      allBangladesh: 'All Bangladesh',
      tabLatest: 'Latest',
      tabMost: 'Most reported',
      tabVerify: 'Verify these',
      emptyFilter: 'No spots logged in this filter yet.',
      emptyLiveTitle: 'No live potholes reported yet',
      emptyLiveHint:
        'Live mode displays real Firestore documents only. Pin the first real pothole or toggle Demo mode to preview all 64 districts.',
      turnOnDemo: 'Preview Demo mode',
      reportFirstHere: '+ Report first pothole here',
      authorityLabel: 'Responsible road authority',
      draftEmail: 'Draft authority email',
      stillThere: 'Still there',
      fixedVote: 'Fixed',
      sidebarDisclaimer:
        'Anonymous jolts & citizen pins from Bangladesh riders. Satire app, not affiliated with any government office.',
      fullMapTitle: 'Bangladesh Pothole Map',
      fullMapSubtitle: 'Every jhatka our riders feel.',
      fullMapHighlight: 'You drive like a change maker.',
    },
    reportModal: {
      chooseTitle: 'Report a pothole',
      chooseSubtitle:
        'Where is it? Stand near the pothole and use your location, or pick the spot on the Bangladesh map.',
      useGps: 'Use my current location',
      locatingGps: 'Locating GPS…',
      pickOnMap: 'Pick on the map',
      formTitle: 'Pin pothole details',
      districtLabel: 'District (Zila)',
      roadLabel: 'Road name / nearby landmark',
      roadPlaceholder: 'e.g. Mirpur-10 Roundabout near Metro Pillar 268',
      severityLabel: 'Jolt severity (Bump Bill rate)',
      notesLabel: 'Field note (Bangla, Banglish, or English)',
      notesPlaceholder: 'e.g. Mirpur-10 metro pillar er niche boro gorto, brishti hole bike pore jai…',
      authorityLabel: 'Auto-matched authority',
      addPhoto: 'Add photo',
      photoAttached: 'Photo ready',
      compressingPhoto: 'Compressing…',
      movePin: 'Move pin',
      submitBtn: 'Submit pothole report',
      submittingBtn: 'Submitting…',
      anonymousNote: 'Submits live anonymously — Google Sign-In is optional.',
      aiHelperTitle: 'AI Complaint Helper (Bangla / Banglish → Formal Email)',
      aiHelperHint: 'Turn your rough Bangla or Banglish note into a formal complaint email.',
      aiDraftBtn: 'Draft formal email',
      aiDraftingBtn: 'Drafting with Gemini…',
      aiApplyNote: 'Use polished note',
      aiOpenEmail: 'View & send email',
    },
    reporter: {
      eyebrow: 'Citizen reporter · Anonymous by default',
      title: 'Bangladesh road hazard feed',
      subtitle:
        'Document uncovered manholes, monsoon waterlogging, unlit excavations, and dangerous craters across all 8 divisions so nearby commuters stay alert.',
      reportBtn: 'Report an incident',
      allHazards: 'All hazards',
      allDivisions: 'All 8 Divisions',
      confirmBtn: 'Confirm',
      draftAiEmail: 'Draft AI email',
      emptyFeed: 'No citizen reports in this filter yet. Be the first rider to alert commuters here.',
      modalTitle: 'Report a road hazard',
      modalSubtitle: 'Anonymous live submission enabled. Help nearby riders avoid dangerous stretches.',
      headlineLabel: 'Headline',
      headlinePlaceholder: 'e.g. Open drainage pit right beside Farmgate bus stand',
      hazardTypeLabel: 'Hazard type',
      districtLabel: 'District (Zila)',
      roadLabel: 'Road / exact spot',
      roadPlaceholder: 'e.g. Mirpur-10 to Shewrapara Southbound Lane',
      detailsLabel: 'Details (Bangla, Banglish, or English)',
      detailsPlaceholder: 'Write rough notes in Bangla, Banglish, or English…',
      attachPhoto: 'Add photo (<500KB)',
      photoAttached: 'Photo ready',
      anonymousCheckbox: 'Post anonymously as "Anonymous Rider"',
      publishBtn: 'Publish citizen report',
      publishingBtn: 'Publishing…',
      categories: {
        crater: 'Road Crater',
        waterlogging: 'Waterlogging',
        manhole: 'Broken Manhole',
        construction: 'Unlit Excavation',
        streetlight: 'Streetlight Out',
      },
    },
    bumpBill: {
      headlineLine1: 'Every pothole',
      headlinePrefix: 'has a ',
      headlineAccent: 'price.',
      description:
        'You pay road tax. The road pays you back in jolts. Dear Gormint BD counts every jhatka on your daily commute and turns it into an itemised BDT invoice for the exact city corporation or highway office.',
      oneOfficeRide: 'one office ride',
      jolts: 'jolts',
      billed: 'billed',
      tryRoute: 'Try a Bangladesh commute route',
      reset: 'Reset',
      draftInvoice: 'Draft invoice email',
      openMap: 'Bangladesh pothole map',
      cardHeader: 'Dear Gormint BD · Ride report',
      cardTitle: 'The bump bill',
      surcharge: 'Bad-stretch surcharge',
      satireReceipt: 'Satire receipt',
    },
    sections: {
      builtOpenTitle: 'Built in the open for Bangladesh',
      howMapWorksTitle: 'How the map works',
      howItWorksTitle: 'How it works',
      tariffTitle: 'The bump bill (BDT)',
      authoritiesTitle: 'Bangladesh road authorities directory',
      creditsTitle: 'Credits',
      faqTitle: 'Dear Government BD & Dear Gormint: FAQ',
      rideSafelyTitle: 'Ride safely',
    },
  },
  bn: {
    brand: 'ডিয়ার গভর্নমেন্ট বিডি',
    nav: {
      home: 'হোম',
      map: 'গর্তের ম্যাপ',
      reporter: 'সিটিজেন রিপোর্টার',
      bumpBill: 'ঝাঁকুনির বিল',
      privacy: 'প্রাইভেসি',
      reportPothole: 'গর্ত রিপোর্ট করুন',
      menu: 'মেনু খুলুন',
      closeMenu: 'মেনু বন্ধ করুন',
    },
    mode: {
      liveLabel: 'লাইভ',
      demoLabel: 'ডেমো মোড',
      liveTooltip: 'শুধুমাত্র লাইভ ফায়ারস্টোর ও বাস্তব রিপোর্ট দেখানো হচ্ছে',
      demoTooltip: '৬৪ জেলার নমুনা ডেটাসহ লাইভ রিপোর্ট দেখানো হচ্ছে',
      demoBadge: 'ডেমো ডেটা',
      liveBadge: 'লাইভ ফায়ারস্টোর ডেটা',
    },
    auth: {
      signInGoogle: 'গুগল সাইন-ইন',
      signingIn: 'সাইন-ইন হচ্ছে…',
      signOut: 'সাইন আউট',
      anonymousLive: 'অ্যানোনিমাস লাইভ',
      googleSignedIn: 'লগইন করা আছে',
    },
    hero: {
      reporterBannerTitle: 'সিটিজেন রিপোর্টার · বাংলাদেশ',
      reporterBannerSubtitle: 'ভাঙা রাস্তা, গর্ত ও জলাবদ্ধতা জানান · ডিফল্টভাবে অ্যানোনিমাস',
      reportIncidentLink: 'ঘটনা রিপোর্ট করুন',
      browseReportsLink: 'সবার রিপোর্ট দেখুন',
      eyebrow: 'ডিয়ার গভর্নমেন্ট · ডিয়ার গরমিণ্ট বিডি',
      headlinePrefix: 'প্রতিটি গর্তের একটি ',
      headlineAccent: 'দাম আছে।',
      subheadline:
        'রাইডারদের তৈরি বাংলাদেশের লাইভ গর্তের ম্যাপ। ৬৪ জেলার যেকোনো রাস্তার গর্ত পিন করুন, টাকার ঝাঁকুনির বিল হিসাব করুন এবং সঠিক সরকারি দপ্তরে আনুষ্ঠানিক অভিযোগ ইমেইল তৈরি করুন।',
      ctaReport: 'গর্ত রিপোর্ট করুন',
      ctaFullMap: 'ফুল-স্ক্রিন ম্যাপ',
      statPotholes: 'ম্যাপ করা গর্ত',
      statJolts: 'রিপোর্ট করা ঝাঁকুনি',
      statContributors: 'অবদানকারী',
      statPhotos: 'ছবি',
      openFullMap: 'ফুল-স্ক্রিন ম্যাপ খুলুন',
    },
    map: {
      loading: 'বাংলাদেশ গর্তের ম্যাপ লোড হচ্ছে…',
      withPhotos: 'ছবিসহ',
      includeOlder: 'পুরনো স্পটসহ',
      satellite: 'স্যাটেলাইট',
      streetMap: 'স্ট্রিট ম্যাপ',
      pickInstruction: 'গর্তের পিন বসাতে ম্যাপের সঠিক জায়গায় ক্লিক করুন',
      cancel: 'বাতিল',
      reportBtn: 'গর্ত রিপোর্ট করুন',
      searchPlaceholder: 'যেকোনো শহর বা জেলা খুঁজুন…',
      browseDistricts: 'বিভাগ অনুযায়ী ৬৪ জেলা দেখুন…',
      severe: 'মারাত্মক',
      major: 'বড়',
      minor: 'ছোট',
      stale: '৭+ দিন আপডেট নেই',
      fixed: 'মেরামত হয়েছে',
      legendHint:
        'সংখ্যাটি ওই জেলার গর্তের সংখ্যা; রিংয়ের রঙ তীব্রতা দেখায়। জুম করতে ট্যাপ করুন। ৩ জন মেরামত নিশ্চিত করলে স্পটটি সবুজ হয়।',
      areasTitle: 'সবচেয়ে বেশি গর্তের এলাকা',
      clearFilter: 'ফিল্টার মুছুন',
      allBangladesh: 'সারা বাংলাদেশ',
      tabLatest: 'সাম্প্রতিক',
      tabMost: 'সবচেয়ে বেশি',
      tabVerify: 'যাচাই করুন',
      emptyFilter: 'এই ফিল্টারে এখনো কোনো স্পট নেই।',
      emptyLiveTitle: 'এখনো কোনো লাইভ গর্ত রিপোর্ট করা হয়নি',
      emptyLiveHint:
        'লাইভ মোডে শুধু বাস্তব ফায়ারস্টোর রিপোর্ট দেখানো হয়। প্রথম গর্তটি পিন করুন অথবা ৬৪ জেলার প্রিভিউ দেখতে ডেমো মোড চালু করুন।',
      turnOnDemo: 'ডেমো মোড দেখুন',
      reportFirstHere: '+ এখানে প্রথম গর্ত রিপোর্ট করুন',
      authorityLabel: 'দায়িত্বপ্রাপ্ত সড়ক কর্তৃপক্ষ',
      draftEmail: 'অভিযোগ ইমেইল তৈরি করুন',
      stillThere: 'এখনো আছে',
      fixedVote: 'ঠিক হয়েছে',
      sidebarDisclaimer:
        'বাংলাদেশের রাইডারদের অ্যানোনিমাস রিপোর্ট। এটি স্যাটায়ার কমিউনিটি অ্যাপ, কোনো সরকারি অফিসের সাথে যুক্ত নয়।',
      fullMapTitle: 'বাংলাদেশ গর্তের ম্যাপ',
      fullMapSubtitle: 'রাইডারদের প্রতিটি ঝাঁকুনির হিসাব।',
      fullMapHighlight: 'পরিবর্তনের পথে আপনিও অংশ নিন।',
    },
    reportModal: {
      chooseTitle: 'গর্ত রিপোর্ট করুন',
      chooseSubtitle:
        'গর্তটি কোথায়? গর্তের কাছে দাঁড়িয়ে জিপিএস ব্যবহার করুন অথবা ম্যাপে জায়গাটি সিলেক্ট করুন।',
      useGps: 'আমার বর্তমান লোকেশন নিন',
      locatingGps: 'জিপিএস খোঁজা হচ্ছে…',
      pickOnMap: 'ম্যাপ থেকে বাছুন',
      formTitle: 'গর্তের বিবরণ দিন',
      districtLabel: 'জেলা',
      roadLabel: 'রাস্তার নাম / কাছের ল্যান্ডমার্ক',
      roadPlaceholder: 'যেমন: মিরপুর-১০ গোলচত্বর, মেট্রো পিলার ২৬৮ এর পাশে',
      severityLabel: 'ঝাঁকুনির তীব্রতা (বিল রেট)',
      notesLabel: 'নোট লিখুন (বাংলা, বাংলিশ বা ইংরেজি)',
      notesPlaceholder: 'যেমন: Mirpur-10 metro pillar er niche boro gorto, brishti hole pani jome…',
      authorityLabel: 'স্বয়ংক্রিয় নির্বাচিত কর্তৃপক্ষ',
      addPhoto: 'ছবি যোগ করুন',
      photoAttached: 'ছবি যুক্ত হয়েছে',
      compressingPhoto: 'কম্প্রেস হচ্ছে…',
      movePin: 'পিন সরান',
      submitBtn: 'রিপোর্ট জমা দিন',
      submittingBtn: 'জমা হচ্ছে…',
      anonymousNote: 'লগইন ছাড়াই অ্যানোনিমাসভাবে লাইভ জমা হবে — গুগল সাইন-ইন ঐচ্ছিক।',
      aiHelperTitle: 'AI অভিযোগ সহকারী (বাংলা / বাংলিশ → আনুষ্ঠানিক ইমেইল)',
      aiHelperHint: 'আপনার বাংলা বা বাংলিশ নোট থেকে সরকারি দপ্তরের উপযোগী আনুষ্ঠানিক ইমেইল তৈরি করুন।',
      aiDraftBtn: 'আনুষ্ঠানিক ইমেইল তৈরি করুন',
      aiDraftingBtn: 'Gemini দিয়ে তৈরি হচ্ছে…',
      aiApplyNote: 'পরিমার্জিত নোট বসান',
      aiOpenEmail: 'ইমেইল দেখুন ও পাঠান',
    },
    reporter: {
      eyebrow: 'সিটিজেন রিপোর্টার · ডিফল্টভাবে অ্যানোনিমাস',
      title: 'বাংলাদেশ সড়ক ঝুঁকি ফিড',
      subtitle:
        'ঢাকনাবিহীন ম্যানহোল, জলাবদ্ধতা, আলোহীন খোঁড়াখুঁড়ি ও মারাত্মক গর্তের খবর শেয়ার করুন যেন অন্য যাত্রীরা সতর্ক থাকতে পারেন।',
      reportBtn: 'ঘটনা রিপোর্ট করুন',
      allHazards: 'সব ঝুঁকি',
      allDivisions: 'সকল ৮ বিভাগ',
      confirmBtn: 'নিশ্চিত করুন',
      draftAiEmail: 'AI ইমেইল তৈরি',
      emptyFeed: 'এই ফিল্টারে এখনো কোনো রিপোর্ট নেই। প্রথম রিপোর্টটি আপনিই দিন।',
      modalTitle: 'সড়ক ঝুঁকি রিপোর্ট করুন',
      modalSubtitle: 'লগইন ছাড়াই অ্যানোনিমাসভাবে লাইভ পোস্ট করা যাবে।',
      headlineLabel: 'শিরোনাম',
      headlinePlaceholder: 'যেমন: ফার্মগেট বাসস্ট্যান্ডের পাশে খোলা ড্রেন',
      hazardTypeLabel: 'ঝুঁকির ধরন',
      districtLabel: 'জেলা',
      roadLabel: 'রাস্তা / নির্দিষ্ট স্থান',
      roadPlaceholder: 'যেমন: মিরপুর-১০ থেকে শেওড়াপাড়া দক্ষিণমুখী লেন',
      detailsLabel: 'বিস্তারিত (বাংলা, বাংলিশ বা ইংরেজি)',
      detailsPlaceholder: 'বাংলা, বাংলিশ বা ইংরেজিতে সমস্যার বিবরণ লিখুন…',
      attachPhoto: 'ছবি যুক্ত করুন (<৫০০KB)',
      photoAttached: 'ছবি যুক্ত হয়েছে',
      anonymousCheckbox: '"Anonymous Rider" হিসেবে পরিচয় গোপন রেখে পোস্ট করুন',
      publishBtn: 'রিপোর্ট প্রকাশ করুন',
      publishingBtn: 'প্রকাশ হচ্ছে…',
      categories: {
        crater: 'রাস্তার গর্ত',
        waterlogging: 'জলাবদ্ধতা',
        manhole: 'ভাঙা ম্যানহোল',
        construction: 'অরক্ষিত খোঁড়াখুঁড়ি',
        streetlight: 'সড়কবাতি নষ্ট',
      },
    },
    bumpBill: {
      headlineLine1: 'প্রতিটি গর্তের',
      headlinePrefix: 'একটি ',
      headlineAccent: 'দাম আছে।',
      description:
        'আপনি রোড ট্যাক্স দেন, আর রাস্তা ফিরিয়ে দেয় ঝাঁকুনি। ডিয়ার গভর্নমেন্ট বিডি আপনার প্রতিদিনের যাতায়াতের প্রতিটি ঝাঁকুনি গুনে সঠিক সিটি কর্পোরেশন বা সড়ক ও জনপথ অফিসের জন্য টাকার হিসাব তৈরি করে।',
      oneOfficeRide: 'একটি অফিস যাত্রা',
      jolts: 'ঝাঁকুনি',
      billed: 'মোট বিল',
      tryRoute: 'বাংলাদেশের একটি রুট বেছে নিন',
      reset: 'রিসেট',
      draftInvoice: 'ইনভয়েস ইমেইল তৈরি করুন',
      openMap: 'বাংলাদেশ গর্তের ম্যাপ',
      cardHeader: 'ডিয়ার গভর্নমেন্ট বিডি · রাইড রিপোর্ট',
      cardTitle: 'ঝাঁকুনির বিল',
      surcharge: 'খারাপ রাস্তার সারচার্জ',
      satireReceipt: 'স্যাটায়ার রসিদ',
    },
    sections: {
      builtOpenTitle: 'বাংলাদেশের জন্য ওপেন-সোর্স উদ্যোগ',
      howMapWorksTitle: 'ম্যাপটি যেভাবে কাজ করে',
      howItWorksTitle: 'ব্যবহারের ৪ ধাপ',
      tariffTitle: 'ঝাঁকুনির বিল তালিকা (টাকা)',
      authoritiesTitle: 'বাংলাদেশের সড়ক কর্তৃপক্ষের তালিকা',
      creditsTitle: 'কৃতজ্ঞতা',
      faqTitle: 'সাধারণ জিজ্ঞাসা (FAQ)',
      rideSafelyTitle: 'নিরাপদে চলাচল করুন',
    },
  },
};
