import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle2,
  MapPin,
  Phone,
  BookOpen,
  Building2,
  Languages,
  Send,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Check,
  Compass,
} from "lucide-react";
import {
  panditService,
  type PanditOnboardingApplication,
} from "../../services/pandit.service";
import { ModalPortal } from "../ModalPortal";
import { validateSubmissionGuard } from "../../utils/spamProtection";
import { type AppTheme } from "../../types";

export interface PanditOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: AppTheme;
  onSuccess?: () => void;
}

type VedicTradition = PanditOnboardingApplication["tradition"];

const VEDIC_TRADITIONS: VedicTradition[] = [
  "Shukla Yajurveda",
  "Krishna Yajurveda",
  "Rigveda",
  "Samaveda",
  "Atharvaveda",
  "Smarta",
  "Vaishnava",
];

const COMMON_LANGUAGES = [
  "Sanskrit",
  "Hindi",
  "Marathi",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Gujarati",
  "Bengali",
  "Odia",
  "English",
];

const COMMON_RITUALS = [
  {
    id: "griha-pravesha",
    name: "Griha Pravesha & Vastu Shanti",
    sanskritName: "गृहप्रवेश",
    duration: "3 - 4 hours",
    description: "Vedic house warming and Vastu consecration ceremony",
  },
  {
    id: "satyanarayan",
    name: "Satyanarayan Vrat Katha",
    sanskritName: "सत्यनारायण पूजा",
    duration: "2 hours",
    description: "Traditional katha and puja for prosperity and peace",
  },
  {
    id: "rudrabhishek",
    name: "Rudrabhishekam",
    sanskritName: "रुद्राभिषेक",
    duration: "2 - 2.5 hours",
    description: "Sacred Rudram Namakam Chamakam chanting and abhishekam",
  },
  {
    id: "vivaha",
    name: "Vedic Vivaha Samskara",
    sanskritName: "विवाह संस्कार",
    duration: "3.5 - 4 hours",
    description: "Complete Vedic marriage rituals including Saptapadi",
  },
  {
    id: "namakarana",
    name: "Namakarana / Annaprashana",
    sanskritName: "नामकरण संस्कार",
    duration: "1.5 - 2 hours",
    description: "Child naming and first feeding ceremonies",
  },
  {
    id: "navagraha-homam",
    name: "Navagraha / Ganapati Homam",
    sanskritName: "नवग्रह हवन",
    duration: "2 - 3 hours",
    description: "Vedic fire offering for planetary peace and obstacle removal",
  },
  {
    id: "upanayanam",
    name: "Upanayanam (Sacred Thread)",
    sanskritName: "उपनयन संस्कार",
    duration: "4 - 5 hours",
    description: "Gayatri Upadesham and Brahmacharya initiation",
  },
  {
    id: "shraddha",
    name: "Ancestral / Shraddha Karma",
    sanskritName: "श्राद्ध कर्म",
    duration: "2 hours",
    description: "Pitra Tarpanam and sacred ancestral peace rituals",
  },
];

export const PanditOnboardingModal: React.FC<PanditOnboardingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  // Form State
  const [name, setName] = useState("");
  const [sanskritName, setSanskritName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [locality, setLocality] = useState("");
  const [willingToTravel, setWillingToTravel] = useState(true);
  const [tradition, setTradition] = useState<VedicTradition>("Shukla Yajurveda");
  const [experienceYears, setExperienceYears] = useState<number>(10);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([
    "Sanskrit",
    "Hindi",
  ]);
  const [selectedRitualIds, setSelectedRitualIds] = useState<string[]>([
    "griha-pravesha",
    "satyanarayan",
  ]);
  const [institution, setInstitution] = useState("");
  const [lineageOrGuru, setLineageOrGuru] = useState("");
  const [bio, setBio] = useState("");

  // Anti-spam honeypot state
  const [honeypot, setHoneypot] = useState("");

  // Status States
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Bind Escape key when open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  const toggleRitual = (ritualId: string) => {
    setSelectedRitualIds((prev) =>
      prev.includes(ritualId)
        ? prev.filter((id) => id !== ritualId)
        : [...prev, ritualId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Spam & Rate-Limit Protection Check
    const spamCheck = validateSubmissionGuard({
      actionKey: "pandit_onboarding",
      honeypotValue: honeypot,
      text: `${name} ${institution} ${bio}`,
    });

    if (!spamCheck.ok) {
      setError(spamCheck.error || "Please verify your details and try again.");
      return;
    }

    // Strict Client-side Validation
    if (!name.trim()) {
      setError("Please enter your Full Name / Acharya Title.");
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10+ digit Phone / WhatsApp Number.");
      return;
    }
    if (!city.trim() || !stateName.trim()) {
      setError("Please specify your City and State.");
      return;
    }
    if (!institution.trim()) {
      setError(
        "Please enter your Veda Pathashala, Gurukulam, or Certifying Institution."
      );
      return;
    }
    if (selectedRitualIds.length === 0) {
      setError("Please select at least one primary Vedic ritual you conduct.");
      return;
    }
    if (selectedLanguages.length === 0) {
      setError("Please select at least one language you speak.");
      return;
    }

    setIsSubmitting(true);

    const ritualNames: string[] = selectedRitualIds.map((id) => {
      const found = COMMON_RITUALS.find((r) => r.id === id);
      return found ? found.name : id;
    });

    const application: Omit<
      PanditOnboardingApplication,
      "id" | "submittedAt" | "status"
    > = {
      name: name.trim(),
      sanskritName: sanskritName.trim() || undefined,
      phone: phone.trim(),
      email: email.trim() || undefined,
      city: city.trim(),
      state: stateName.trim(),
      area: locality.trim() || undefined,
      willingToTravel,
      tradition,
      experienceYears: Number(experienceYears) || 5,
      languages: selectedLanguages,
      rituals: ritualNames,
      institution: institution.trim(),
      lineageOrGuru: lineageOrGuru.trim() || undefined,
      bio:
        bio.trim() ||
        `Dedicated ${tradition} Purohit trained at ${institution.trim()} offering authentic Vedic ceremonies in ${city.trim()}.`,
    };

    try {
      panditService.submitOnboardingApplication(application);
      setIsSuccess(true);
      if (onSuccess) onSuccess();
    } catch {
      setError("Something went wrong saving your registration. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setIsSuccess(false);
    setError(null);
    onClose();
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-modal-title"
        className="vc-modal-backdrop animate-fadeIn"
        onClick={resetAndClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="vc-modal-frame max-w-2xl animate-scaleUp"
        >
          <div className="vc-modal-sheet">
            {/* Confined 32px Scalloped Festive Paper Accent Strip — Strictly Separated From Typography */}
            <div className="vc-modal-top-band" aria-hidden="true">
              <div className="absolute inset-x-0 top-1.5 flex items-center justify-center gap-2 opacity-85">
                <span className="w-1.5 h-1.5 rounded-full bg-[#fff8ea]" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#fff8ea]">
                  sutraSparsh • Veda Pathashala Directory
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#fff8ea]" />
              </div>
            </div>

            {/* Clean Unobstructed Header Typography Zone */}
            <div className="px-5 sm:px-7 pt-5 pb-4 bg-[var(--vc-paper-cream-top)] border-b-2 border-dashed border-[#dcb878]/70 flex items-start justify-between gap-4 relative shrink-0">
              {/* Die-cut corner score accents */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 w-5 h-5 border-t-2 border-l-2 border-dashed border-[#b88040]/40 rounded-tl-xl"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-3 w-5 h-5 border-t-2 border-r-2 border-dashed border-[#b88040]/40 rounded-tr-xl"
              />

              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#ffe9a8] text-[#6b4300] shadow-[0_2px_0_rgba(120,70,20,0.18)] mb-2">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Zero Commission • Direct Seva</span>
                </div>
                <h2
                  id="onboarding-modal-title"
                  className="pc-display text-xl sm:text-2xl font-black tracking-[-0.015em] leading-tight text-[var(--vc-ink-navy)]"
                >
                  Join the Verified Vedic Purohit Directory
                </h2>
                <p className="text-xs sm:text-[13px] font-semibold text-[var(--vc-ink-secondary)] mt-1.5 leading-relaxed">
                  Connect directly with devout Yajamanas across India and the global
                  diaspora. 100% zero commission, zero booking fees, and full respect
                  for Vedic parampara.
                </p>
              </div>

              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close registration modal"
                className="shrink-0 w-9 h-9 rounded-full bg-[#f6e4c2] text-[#2a2150] hover:bg-[#ffd98a] shadow-[0_2px_0_rgba(110,60,15,0.25)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            {isSuccess ? (
              <div className="p-7 sm:p-10 text-center space-y-5 overflow-y-auto flex-1">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#e5f2e8] text-[#266b3a] border-2 border-[#3d9150] shadow-[0_4px_0_#25693a] flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="pc-display text-xl sm:text-2xl font-black text-[var(--vc-ink-navy)]">
                    Registration Received &amp; Published!
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--vc-ink-secondary)] max-w-md mx-auto leading-relaxed">
                    Pranam <strong className="text-[var(--vc-ink-navy)]">{name}</strong>. Your
                    profile is now live in the Vedic Purohit Directory for devotees in{" "}
                    <strong className="text-[var(--vc-ink-navy)]">{city}</strong>. Our Seva
                    Parishad will review your Pathashala credentials for the Verified badge.
                  </p>
                </div>

                <div className="vc-form-sheet-ochre text-xs text-[var(--vc-ink-secondary)] max-w-md mx-auto text-left space-y-1">
                  <div className="font-extrabold text-[var(--vc-paper-terracotta)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Next Steps for Verified Lineage Badge:</span>
                  </div>
                  <p className="leading-relaxed">
                    Our community coordinator will reach out on{" "}
                    <strong className="text-[var(--vc-ink-navy)]">{phone}</strong> to verify
                    your Pathashala certificate or peer reference from an existing listed
                    Acharya.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="vc-btn-cutout vc-btn-saffron px-7"
                  >
                    Return to Purohit Directory
                  </button>
                </div>
              </div>
            ) : (
              <form
                id="pandit-onboarding-form"
                onSubmit={handleSubmit}
                className="flex flex-col flex-1 min-h-0"
              >
                <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
                  {/* Anti-spam invisible honeypot */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="pandit-onboarding-hp">Website</label>
                    <input
                      id="pandit-onboarding-hp"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-2xl bg-[#fdeae5] border-2 border-[#d8452c]/50 text-[#9c2916] text-xs font-bold flex items-center gap-2 shadow-[0_2px_0_rgba(216,69,44,0.2)]"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* ════════════ SHEET A: PERSONAL & LINEAGE IDENTITY ════════════ */}
                  <section className="vc-form-sheet space-y-4" aria-label="Personal and Lineage Identity">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-[#dcb878]/65">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#ffd98a] text-[#6b3900] text-xs font-black flex items-center justify-center shadow-[0_2px_0_rgba(120,70,20,0.2)]">
                          1
                        </span>
                        <h3 className="pc-display text-sm sm:text-base font-extrabold text-[var(--vc-ink-navy)]">
                          Personal &amp; Lineage Identity
                        </h3>
                      </div>
                      <span className="text-[11px] font-bold text-[var(--vc-ink-muted)]">
                        * Required
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="onboard-name"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Full Name (English) *
                        </label>
                        <input
                          id="onboard-name"
                          type="text"
                          required
                          placeholder="e.g. Pandit Ramesh Shastri"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="vc-input"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="onboard-sanskrit-name"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          संस्कृत / देवनागरी नाम (Optional)
                        </label>
                        <input
                          id="onboard-sanskrit-name"
                          type="text"
                          placeholder="पं. रमेश शास्त्री"
                          value={sanskritName}
                          onChange={(e) => setSanskritName(e.target.value)}
                          className="vc-input vc-deva"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="onboard-tradition"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Veda Shakha / Tradition (वेद शाखा) *
                        </label>
                        <div className="vc-select-wrapper">
                          <select
                            id="onboard-tradition"
                            value={tradition}
                            onChange={(e) =>
                              setTradition(e.target.value as VedicTradition)
                            }
                            className="vc-ritual-select"
                          >
                            {VEDIC_TRADITIONS.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="onboard-exp"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Years of Vedic Experience *
                        </label>
                        <input
                          id="onboard-exp"
                          type="number"
                          min={1}
                          max={75}
                          required
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(Number(e.target.value))}
                          className="vc-input"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="onboard-phone"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Phone / WhatsApp Number (Direct Contact) *
                        </label>
                        <div className="relative">
                          <Phone
                            className="w-4 h-4 text-[var(--vc-paper-terracotta)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="onboard-phone"
                            type="tel"
                            required
                            placeholder="+91 98765 43210"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="vc-input !pl-10"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="onboard-email"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Email Address (Optional)
                        </label>
                        <input
                          id="onboard-email"
                          type="email"
                          placeholder="purohit@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="vc-input"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="onboard-institution"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Veda Pathashala / Certifying Institution *
                        </label>
                        <div className="relative">
                          <Building2
                            className="w-4 h-4 text-[var(--vc-paper-terracotta)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="onboard-institution"
                            type="text"
                            required
                            placeholder="e.g. Kashi Veda Pathashala"
                            value={institution}
                            onChange={(e) => setInstitution(e.target.value)}
                            className="vc-input !pl-10"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="onboard-guru"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Lineage / Parampara / Guru Name
                        </label>
                        <input
                          id="onboard-guru"
                          type="text"
                          placeholder="e.g. Shishya of Pt. Vidyadhar Shastri"
                          value={lineageOrGuru}
                          onChange={(e) => setLineageOrGuru(e.target.value)}
                          className="vc-input"
                        />
                      </div>
                    </div>
                  </section>

                  {/* ════════════ SHEET B: LOCATION & TRAVEL READINESS ════════════ */}
                  <section className="vc-form-sheet-ochre space-y-4" aria-label="Location and Travel Readiness">
                    <div className="flex items-center gap-2 pb-2 border-b border-dashed border-[#c99e57]/60">
                      <span className="w-6 h-6 rounded-full bg-[#fff8ea] text-[#6b3900] text-xs font-black flex items-center justify-center shadow-[0_2px_0_rgba(120,70,20,0.2)]">
                        2
                      </span>
                      <h3 className="pc-display text-sm sm:text-base font-extrabold text-[var(--vc-ink-navy)]">
                        Location, Languages &amp; Travel Readiness
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor="onboard-city"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          <MapPin className="w-3.5 h-3.5 inline mr-1 text-[var(--vc-paper-terracotta)]" />
                          City (नगर) *
                        </label>
                        <input
                          id="onboard-city"
                          type="text"
                          required
                          placeholder="e.g. Varanasi, Pune"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="vc-input"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="onboard-state"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          State (राज्य) *
                        </label>
                        <input
                          id="onboard-state"
                          type="text"
                          required
                          placeholder="e.g. Uttar Pradesh"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          className="vc-input"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="onboard-locality"
                          className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                        >
                          Locality / Teertha Area
                        </label>
                        <input
                          id="onboard-locality"
                          type="text"
                          placeholder="e.g. Assi Ghat, Malleswaram"
                          value={locality}
                          onChange={(e) => setLocality(e.target.value)}
                          className="vc-input"
                        />
                      </div>
                    </div>

                    {/* Travel Readiness Tactile Paper Toggle */}
                    <div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={willingToTravel}
                        data-selected={willingToTravel}
                        onClick={() => setWillingToTravel((prev) => !prev)}
                        className="vc-toggle-pill w-full justify-between"
                      >
                        <span className="flex items-center gap-2">
                          <Compass
                            className="w-4 h-4 text-[var(--vc-paper-terracotta)] shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            Willing to travel to other cities / overseas for major Yagnas &amp; Samskaras
                          </span>
                        </span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                            willingToTravel
                              ? "bg-[#3d9150] border-[#25693a] text-white"
                              : "bg-white/80 border-[#dcb878] text-transparent"
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      </button>
                    </div>

                    {/* Languages Spoken Tactile Paper Chips */}
                    <div>
                      <span className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-2">
                        <Languages className="w-3.5 h-3.5 inline mr-1.5 text-[var(--vc-paper-terracotta)]" />
                        Languages Spoken &amp; Explained *
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {COMMON_LANGUAGES.map((lang) => {
                          const isSelected = selectedLanguages.includes(lang);
                          return (
                            <button
                              key={lang}
                              type="button"
                              data-selected={isSelected}
                              onClick={() => toggleLanguage(lang)}
                              aria-pressed={isSelected}
                              className="vc-toggle-pill !py-1.5 !px-3 !rounded-full !text-xs"
                            >
                              {isSelected && (
                                <span className="w-4 h-4 rounded-full bg-[#3d9150] text-white inline-flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              )}
                              <span>{lang}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* ════════════ SHEET C: PRIMARY VEDIC RITUALS & BIO ════════════ */}
                  <section className="vc-form-sheet space-y-4" aria-label="Primary Vedic Rituals Conducted">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-[#dcb878]/65">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#ffd98a] text-[#6b3900] text-xs font-black flex items-center justify-center shadow-[0_2px_0_rgba(120,70,20,0.2)]">
                          3
                        </span>
                        <h3 className="pc-display text-sm sm:text-base font-extrabold text-[var(--vc-ink-navy)]">
                          Primary Vedic Rituals Conducted *
                        </h3>
                      </div>
                      <span className="text-[11px] font-extrabold text-[#2f7a45] bg-[#e5f2e8] px-2.5 py-0.5 rounded-full">
                        {selectedRitualIds.length} Selected
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {COMMON_RITUALS.map((r) => {
                        const isSelected = selectedRitualIds.includes(r.id);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            data-selected={isSelected}
                            aria-pressed={isSelected}
                            onClick={() => toggleRitual(r.id)}
                            className="vc-toggle-pill w-full justify-between"
                          >
                            <span className="min-w-0">
                              <span className="block leading-snug">{r.name}</span>
                              {r.sanskritName && (
                                <span className="vc-deva text-[11px] opacity-80 block">
                                  {r.sanskritName} • {r.duration}
                                </span>
                              )}
                            </span>
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                                isSelected
                                  ? "bg-[#3d9150] border-[#25693a] text-white shadow-xs"
                                  : "bg-white border-[#dcb878] text-transparent"
                              }`}
                              aria-hidden="true"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <label
                        htmlFor="onboard-bio"
                        className="block text-xs font-extrabold text-[var(--vc-ink-navy)] mb-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5 inline mr-1.5 text-[var(--vc-paper-terracotta)]" />
                        Short Bio &amp; Approach to Vedic Rituals
                      </label>
                      <textarea
                        id="onboard-bio"
                        rows={3}
                        placeholder="Share your experience, Vedic chanting specialties, and how you guide devotees through the meaning of mantras..."
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="vc-input resize-none leading-relaxed"
                      />
                    </div>
                  </section>
                </div>

                {/* Sticky Tactile 3D Paper-Cut Action Footer */}
                <div className="px-5 sm:px-7 py-4 bg-[var(--vc-paper-cream-top)] border-t-2 border-dashed border-[#dcb878]/75 flex flex-wrap items-center justify-end gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="vc-btn-cutout vc-btn-parchment !text-sm !py-2.5 !px-5"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="vc-btn-cutout vc-btn-saffron !text-sm !py-2.5 !px-6"
                  >
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {isSubmitting
                        ? "Submitting..."
                        : "Submit Registration (पंजीकरण जमा करें)"}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
