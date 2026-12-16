/**
 * Live Astronomical Panchang & Timely Festival Micro-Journey Service
 * Deterministic Hindu lunar-solar calculation anchored to mean synodic month (29.53058867d).
 */

export interface PanchangInfo {
  paksha: "SHUKLA" | "KRISHNA";
  pakshaHindi: "शुक्ल पक्ष" | "कृष्ण पक्ष";
  tithiName: string;
  tithiHindi: string;
  tithiNumber: number; // 1..15 within paksha
  vaar: string;
  vaarHindi: string;
  dateFormatted: string;
  full: string;
  compact: string;
  suprabhatStamp: string;
  festivalCue: FestivalMicroCue;
}

export interface FestivalMicroCue {
  id: string;
  isAuspiciousToday: boolean;
  badge: string;
  title: string;
  titleHindi: string;
  subtitle: string;
  subtitleHindi: string;
  verseId: string;
  recommendedJourneyId: string;
}

const VEDIC_VAAR_NAMES = [
  "RAVIVAAR",
  "SOMAVAAR",
  "MANGALVAAR",
  "BUDHVAAR",
  "GURUVAAR",
  "SHUKRAVAAR",
  "SHANIVAAR",
];

const VEDIC_VAAR_HINDI = [
  "रविवार",
  "सोमवार",
  "मंगलवार",
  "बुधवार",
  "गुरुवार",
  "शुक्रवार",
  "शनिवार",
];

const TITHI_NAMES = [
  "PRATIPADA",
  "DWITIYA",
  "TRITIYA",
  "CHATURTHI",
  "PANCHAMI",
  "SHASHTHI",
  "SAPTAMI",
  "ASHTAMI",
  "NAVAMI",
  "DASHAMI",
  "EKADASHI",
  "DWADASHI",
  "TRAYODASHI",
  "CHATURDASHI",
  "PURNIMA",
];

const TITHI_HINDI = [
  "प्रतिपदा",
  "द्वितीया",
  "तृतीया",
  "चतुर्थी",
  "पंचमी",
  "षष्ठी",
  "सप्तमी",
  "अष्टमी",
  "नवमी",
  "दशमी",
  "एकादशी",
  "द्वादशी",
  "त्रयोदशी",
  "चतुर्दशी",
  "पूर्णिमा",
];

function computeFestivalCue(
  tithiNumber: number,
  isAmavasya: boolean,
  isPurnima: boolean,
  paksha: "SHUKLA" | "KRISHNA",
  dayOfWeek: number
): FestivalMicroCue {
  if (tithiNumber === 11) {
    return {
      id: "ekadashi-stillness",
      isAuspiciousToday: true,
      badge: "Ekadashi Vrat Today",
      title: "Ekadashi · Quiet the 11th Sense (Manas)",
      titleHindi: "एकादशी · मन की एकाग्रता और उपवास भाव",
      subtitle: "5-minute devotion pause & Bhagavad Gita 9.22 remembrance",
      subtitleHindi: "गीता 9.22 के साथ 5 मिनट का एकाग्र मनन",
      verseId: "bg_9_22",
      recommendedJourneyId: "gita-clarity-21",
    };
  }

  if (isPurnima) {
    return {
      id: "purnima-illumination",
      isAuspiciousToday: true,
      badge: "Purnima Full Moon",
      title: "Purnima · Full-Circle Light Within",
      titleHindi: "पूर्णिमा · पूर्णत्व और आंतरिक शांति",
      subtitle: "Contemplate Isha Upanishad Mantra 1 on wholeness",
      subtitleHindi: "ईशावास्य उपनिषद् मंत्र 1 का शांत चिंतन",
      verseId: "isha_1",
      recommendedJourneyId: "upanishad-peace-30",
    };
  }

  if (isAmavasya) {
    return {
      id: "amavasya-silence",
      isAuspiciousToday: true,
      badge: "Amavasya Inner Silence",
      title: "Amavasya · Rest in Witness Stillness",
      titleHindi: "अमावस्या · मौन और साक्षी भाव का विश्राम",
      subtitle: "Mandukya Mantra 7 contemplation & gratitude for ancestors",
      subtitleHindi: "माण्डूक्य मंत्र 7 के साथ आंतरिक मौन",
      verseId: "mandukya_7",
      recommendedJourneyId: "upanishad-peace-30",
    };
  }

  if (tithiNumber === 13) {
    return {
      id: "pradosh-dusk",
      isAuspiciousToday: true,
      badge: "Pradosh Sandhya",
      title: "Pradosh · Dusk Reset & Unburdening",
      titleHindi: "प्रदोष · संध्या विश्राम और समर्पण",
      subtitle: "Release the day's mental weight with Gita 18.66",
      subtitleHindi: "दिन भर का तनाव गीता 18.66 में समर्पित करें",
      verseId: "bg_18_66",
      recommendedJourneyId: "gita-clarity-21",
    };
  }

  if (tithiNumber === 4) {
    return {
      id: "chaturthi-clarity",
      isAuspiciousToday: true,
      badge: paksha === "KRISHNA" ? "Sankashti Chaturthi" : "Vinayaka Chaturthi",
      title: "Chaturthi · Clear Obstacles with Calm Focus",
      titleHindi: "चतुर्थी · विघ्न-निवारण और स्थिर बुद्धि",
      subtitle: "Patanjali Sutra 1.2: Quiet the noise before acting",
      subtitleHindi: "पतंजलि सूत्र 1.2: कर्म से पूर्व चित्त की स्थिरता",
      verseId: "ys_1_2",
      recommendedJourneyId: "karma-work-14",
    };
  }

  if (tithiNumber === 8) {
    return {
      id: "ashtami-fearlessness",
      isAuspiciousToday: true,
      badge: "Ashtami Strength",
      title: "Ashtami · Cultivate Abhayam (Fearlessness)",
      titleHindi: "अष्टमी · अभय और आंतरिक बल",
      subtitle: "Reflect on divine fearlessness in Bhagavad Gita 16.1",
      subtitleHindi: "गीता 16.1 में निर्भयता और सत्वशुद्धि का स्मरण",
      verseId: "bg_16_1",
      recommendedJourneyId: "karma-work-14",
    };
  }

  // Upcoming Ekadashi / Purnima countdown cue
  const daysToEkadashi = tithiNumber < 11 ? 11 - tithiNumber : 15 - tithiNumber + 11;
  if (dayOfWeek === 4) {
    return {
      id: "guruvaar-wisdom",
      isAuspiciousToday: false,
      badge: "Guruvaar · Teacher's Day",
      title: "Guruvaar · Walk with Steady Discernment",
      titleHindi: "गुरुवार · विवेक और स्वाध्याय दिवस",
      subtitle: `Ekadashi in ${daysToEkadashi}d · Practice Vivekachudamani clarity today`,
      subtitleHindi: `${daysToEkadashi} दिन में एकादशी · आज विवेकचूडामणि का मनन करें`,
      verseId: "vc_31",
      recommendedJourneyId: "upanishad-peace-30",
    };
  }

  return {
    id: "daily-panchang-flow",
    isAuspiciousToday: false,
    badge: `Ekadashi in ${daysToEkadashi}d`,
    title: "Daily Sankalp · 1 Shloka, 5 Quiet Minutes",
    titleHindi: "दैनिक संकल्प · १ श्लोक, ५ शांत मिनट",
    subtitle: "Join the 14-Day Karma Yoga at Work or 21-Day Gita Clarity track",
    subtitleHindi: "२१-दिवसीय गीता स्पष्टता या १४-दिवसीय कर्मयोग यात्रा से जुड़ें",
    verseId: "bg_2_47",
    recommendedJourneyId: "karma-work-14",
  };
}

export function getTodayPanchang(date: Date = new Date()): PanchangInfo {
  const dayIdx = date.getDay();
  const vaar = VEDIC_VAAR_NAMES[dayIdx] || "SHUBH DIN";
  const vaarHindi = VEDIC_VAAR_HINDI[dayIdx] || "शुभ दिन";
  const dateFormatted = date
    .toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    .toUpperCase();

  const SYNODIC_MONTH = 29.53058867;
  const NEW_MOON_EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
  const daysSinceEpoch = (date.getTime() - NEW_MOON_EPOCH_MS) / 86400000;
  const lunarAge = ((daysSinceEpoch % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const tithiIndex = Math.min(29, Math.floor((lunarAge / SYNODIC_MONTH) * 30));
  const isShukla = tithiIndex < 15;
  const paksha: "SHUKLA" | "KRISHNA" = isShukla ? "SHUKLA" : "KRISHNA";
  const pakshaHindi: "शुक्ल पक्ष" | "कृष्ण पक्ष" = isShukla ? "शुक्ल पक्ष" : "कृष्ण पक्ष";

  const isAmavasya = tithiIndex === 29;
  const isPurnima = tithiIndex === 14;
  const tithiInPaksha = (tithiIndex % 15) + 1;
  const tithiName = isAmavasya ? "AMAVASYA" : TITHI_NAMES[tithiIndex % 15] || "SHUBH TITHI";
  const tithiHindi = isAmavasya ? "अमावस्या" : TITHI_HINDI[tithiIndex % 15] || "शुभ तिथि";

  const festivalCue = computeFestivalCue(tithiInPaksha, isAmavasya, isPurnima, paksha, dayIdx);

  return {
    paksha,
    pakshaHindi,
    tithiName,
    tithiHindi,
    tithiNumber: tithiInPaksha,
    vaar,
    vaarHindi,
    dateFormatted,
    full: `${paksha} ${tithiName} · ${vaar} · ${dateFormatted}`,
    compact: `${paksha} ${tithiName} · ${dateFormatted}`,
    suprabhatStamp: `${vaarHindi} · ${pakshaHindi} ${tithiHindi}`,
    festivalCue,
  };
}
