import type { SandhyaAartiCatalogFile, SandhyaReminderConfig } from "../types/sandhyaAarti";

export const DEFAULT_SANDHYA_REMINDER_CONFIG: SandhyaReminderConfig = {
  enabled: false,
  time: "18:30",
  days: [0, 1, 2, 3, 4, 5, 6],
  soundEnabled: true,
  pushEnabled: true,
  lastTriggeredDateKey: null,
};

export const SANDHYA_TIME_PRESETS: Array<{ label: string; time: string; subtitle: string }> = [
  { label: "5:45 PM", time: "17:45", subtitle: "Winter dusk · early lighting" },
  { label: "6:00 PM", time: "18:00", subtitle: "Early Pradosh Sandhya" },
  { label: "6:30 PM", time: "18:30", subtitle: "Classic Sandhya Aarti hour" },
  { label: "7:00 PM", time: "19:00", subtitle: "Summer sunset Aarti" },
];

/**
 * Bundled safe fallback catalog so Sandhya Aarti always renders instantly even if offline
 * or if the remote /sandhya-aarti-catalog.json request fails.
 */
export const DEFAULT_SANDHYA_AARTI_CATALOG: SandhyaAartiCatalogFile = {
  version: "1.0.0",
  updatedAt: "2026-12-27T00:00:00+05:30",
  sourceNote: "Bundled offline sanctuary fallback for Sandhya Aarti.",
  aartis: [
    {
      id: "om-jai-jagdish-hare",
      slug: "om-jai-jagdish-hare",
      titleEn: "Om Jai Jagdish Hare",
      titleHi: "ॐ जय जगदीश हरे",
      titleSa: "ॐ जय जगदीश हरे",
      deityTradition: "Universal Evening Aarti",
      durationSeconds: 150,
      audioUrl: "",
      recommendedWindow: "5:30 PM – 8:30 PM IST",
      defaultSpeed: 0.85,
      tanpuraRecommended: true,
      status: "published",
      version: "1.0.0",
      updatedAt: "2026-12-27T00:00:00+05:30",
      summaryEn:
        "Classic universal evening Aarti offering gratitude, surrender, and prayer for peace and wisdom.",
      summaryHi:
        "संध्या काल में श्रद्धा, समर्पण और शांति की प्रार्थना के लिए पारंपरिक सर्वप्रिय आरती।",
      stanzas: [
        {
          id: "ojh-1",
          index: 1,
          startSec: 0,
          endSec: 30,
          devanagari:
            "ॐ जय जगदीश हरे, स्वामी जय जगदीश हरे।\nभक्त जनों के संकट, क्षण में दूर करे॥",
          transliteration:
            "om jaya jagadīśa hare, svāmī jaya jagadīśa hare |\nbhakta janoṁ ke saṅkaṭa, kṣaṇa meṁ dūra kare ||",
          meaningEn:
            "Victory to the Lord of the Universe! You swiftly remove the sorrows and difficulties of devoted hearts.",
          meaningHi:
            "हे जगदीश! आपकी जय हो। आप अपने भक्तों के संकट पल भर में दूर करने वाले हैं।",
        },
        {
          id: "ojh-2",
          index: 2,
          startSec: 30,
          endSec: 60,
          devanagari:
            "जो ध्यावै फल पावै, दुःख बिनसै मन का।\nसुख सम्पत्ति घर आवै, कष्ट मिटे तन का॥",
          transliteration:
            "jo dhyāvai phala pāvai, duḥkha binasai mana kā |\nsukha sampatti ghara āvai, kaṣṭa miṭe tana kā ||",
          meaningEn:
            "Whoever meditates with sincerity finds inner fulfilment; sorrow of mind dissolves, peace enters the home, and weariness fades.",
          meaningHi:
            "जो आपका ध्यान करता है, उसके मन का दुःख दूर होता है, घर में सुख-शांति आती है और तन की पीड़ा शांत होती है।",
        },
        {
          id: "ojh-3",
          index: 3,
          startSec: 60,
          endSec: 90,
          devanagari:
            "मात-पिता तुम मेरे, शरण गहूं मैं किसकी।\nतुम बिन और न दूजा, आस करूं जिसकी॥",
          transliteration:
            "māta-pitā tuma mere, śaraṇa gahūṁ maiṁ kisakī |\ntuma bina aura na dūjā, āsa karūṁ jisakī ||",
          meaningEn:
            "You are both mother and father to me; whose refuge else could I seek? Beyond You, there is no other shelter for the heart.",
          meaningHi:
            "आप ही मेरे माता-पिता हैं, मैं किसकी शरण जाऊँ। आपके सिवा कोई दूसरा सहारा नहीं है।",
        },
        {
          id: "ojh-4",
          index: 4,
          startSec: 90,
          endSec: 120,
          devanagari:
            "तुम पूरण परमात्मा, तुम अन्तर्यामी।\nपारब्रह्म परमेश्वर, तुम सबके स्वामी॥",
          transliteration:
            "tuma pūraṇa paramātmā, tuma antaryāmī |\npārabrahma parameśvara, tuma sabake svāmī ||",
          meaningEn:
            "You are the whole Supreme Reality, the indwelling witness, transcendent and sovereign Lord of all beings.",
          meaningHi:
            "आप पूर्ण परमात्मा और सबके अंतर्यामी हैं; आप ही परमब्रह्म और समस्त सृष्टि के स्वामी हैं।",
        },
        {
          id: "ojh-5",
          index: 5,
          startSec: 120,
          endSec: 150,
          devanagari:
            "विषय विकार मिटाओ, पाप हरो देवा।\nश्रद्धा भक्ति बढ़ाओ, सन्तन की सेवा॥",
          transliteration:
            "viṣaya vikāra miṭāo, pāpa haro devā |\nśraddhā bhakti baḍhāo, santana kī sevā ||",
          meaningEn:
            "Remove restless cravings and shortcomings; nurture faith, devotion, and humble service to the wise.",
          meaningHi:
            "हे प्रभु, मन के विकार और दोष दूर कीजिए, तथा श्रद्धा, भक्ति और संत-सेवा की भावना बढ़ाइए।",
        },
      ],
    },
    {
      id: "shanti-path-sandhya",
      slug: "shanti-path-sandhya",
      titleEn: "Sandhya Shanti Path",
      titleHi: "संध्या शान्ति पाठ",
      titleSa: "सन्ध्या शान्तिपाठः",
      deityTradition: "Upanishadic Dusk Invocation",
      durationSeconds: 60,
      audioUrl: "",
      recommendedWindow: "6:00 PM – 9:00 PM IST",
      defaultSpeed: 0.75,
      tanpuraRecommended: true,
      status: "published",
      version: "1.0.0",
      updatedAt: "2026-12-27T00:00:00+05:30",
      summaryEn:
        "Brihadaranyaka Upanishad Pavamana mantra and universal peace invocation to close the day calmly.",
      summaryHi: "दिन के समापन पर मन की स्थिरता और विश्व-शांति के लिए वैदिक शान्ति पाठ।",
      stanzas: [
        {
          id: "sht-1",
          index: 1,
          startSec: 0,
          endSec: 30,
          devanagari: "असतो मा सद्गमय।\nतमसो मा ज्योतिर्गमय।\nमृत्योर्मा अमृतं गमय॥",
          transliteration:
            "asato mā sadgamaya |\ntamaso mā jyotirgamaya |\nmṛtyormā amṛtaṁ gamaya ||",
          meaningEn:
            "Lead me from the unreal to the real. Lead me from darkness into light. Lead me from mortality to timeless stillness.",
          meaningHi:
            "हमें असत्य से सत्य की ओर ले चलो, अंधकार से प्रकाश की ओर ले चलो, और मृत्यु से अमरता की ओर ले चलो।",
        },
        {
          id: "sht-2",
          index: 2,
          startSec: 30,
          endSec: 60,
          devanagari:
            "सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः।\nसर्वे भद्राणि पश्यन्तु मा कश्चिद्दुःखभाग्भवेत्।\nॐ शान्तिः शान्तिः शान्तिः॥",
          transliteration:
            "sarve bhavantu sukhinaḥ sarve santu nirāmayāḥ |\nsarve bhadrāṇi paśyantu mā kaścidduḥkhabhāgbhavet |\nom śāntiḥ śāntiḥ śāntiḥ ||",
          meaningEn:
            "May all beings be happy and free from illness. May all behold auspiciousness, and may none suffer sorrow. Om Peace, Peace, Peace.",
          meaningHi:
            "सभी सुखी हों, सभी निरोग हों, सभी शुभ देखें और कोई दुःखी न हो। ॐ शान्तिः शान्तिः शान्तिः।",
        },
      ],
    },
  ],
};
