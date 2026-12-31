// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  menu: "Menu",
  closeMenu: "Close menu",
  // clean-image tool: input
  dropTitle: "Drop an image here or",
  chooseImage: "Choose image",
  formatsNote: "PNG, JPG or WebP — nothing is uploaded",
  dropzoneLabel: "Drop an image here, or choose one from your device",
  // clean-image tool: report rows
  signalSynthid: "SynthID watermark",
  signalC2pa: "C2PA Content Credentials",
  signalExif: "EXIF / XMP metadata",
  signalCorner: "Visible corner watermark",
  stateUnscanned: "Not scanned",
  stateFound: "Found",
  stateNotFound: "Not found",
  stateRemoved: "Removed",
  // clean-image tool: actions and progress
  startNotReady: "Add an image to scan",
  startReady: "Remove & download",
  startWorking: "Cleaning…",
  scanWorking: "Scanning…",
  stageRead: "Reading the file",
  stageMeta: "Checking metadata blocks",
  stagePixels: "Scanning the corners for a visible watermark",
  stageRebuild: "Rebuilding the file without metadata",
  stageRepair: "Repairing the marked corner",
  // clean-image tool: result
  conclusionClean: "Nothing found — the file was rebuilt without any metadata blocks.",
  conclusionFound: "Removed. The clean file is ready below.",
  cornerFound: "Visible corner watermark repaired",
  cornerNameTopLeft: "top left",
  cornerNameTopRight: "top right",
  cornerNameBottomLeft: "bottom left",
  cornerNameBottomRight: "bottom right",
  cornerNotFound: "No visible corner watermark",
  metaStripped: "Metadata stripped",
  downloadClean: "Download clean file",
  cleanAnother: "Clean another image",
  feedbackInvite: "Did this do what you needed? Tell us what worked or what didn't —",
  feedbackLink: "send us a note",
  previewLabel: "Cleaned preview",
  sampleLabel: "Sample",
  sampleBefore: "Before",
  sampleAfter: "After",
  synthidHint:
    "The invisible SynthID pixel signal is not altered in this version — this report covers the watermark markers stored in the file.",
  errUnsupported: "That file is not a supported image — use PNG, JPEG or WebP.",
  errTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
  errRuntime: "Something went wrong while cleaning this image. Nothing was changed — try again.",
  repairUnavailable:
    "This browser could not rebuild the pixels, so the corner watermark is left in place — the metadata is still stripped.",
  // Contact form
  contactName: "Your name",
  contactEmail: "Email",
  contactMessage: "Message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSent: "Message sent — the reply goes to the address you gave.",
  contactFillAll: "Add your name, your email and a short message, then send again.",
  contactError: "That did not go through. Check the fields and try again.",
  contactRateLimited: "Too many messages from this browser right now — try again in a minute.",
  // Waitlist (pricing page)
  waitlistEmailLabel: "Email",
  waitlistJoin: "Join the waitlist",
  waitlistWorking: "Adding…",
  waitlistDone: "You're on the list — we'll write when paid cleaning opens.",
  waitlistInvalid: "Enter a valid email address.",
  waitlistError: "That didn't save. Check the address and try again.",
  waitlistRateLimited: "Too many sign-ups from this browser right now — try again in a minute.",
  waitlistConsent: "Email me when paid cleaning opens",
  // Pricing page plans
  cycleLegend: "Billing cycle",
  cycleMonthly: "Monthly",
  cycleYearly: "Yearly",
  cycleSave: "save 17% with yearly billing",
  planSaveProYearly: "saves $14 compared to monthly",
  planSaveNone: "no saving compared to yearly billing",
  planSavePack: "one-time — no monthly billing to compare",
  planRecommended: "Recommended",
  planOneTime: "One-time",
  priceNoteProMonthly: "first month, then $7 a month",
  priceNoteProYearly: "a month, billed $70 a year",
  priceNotePack: "once, covers 20 files",
  planProIntroPrice: "$1",
  planProStrikePrice: "$7",
  planProYearlyPrice: "$5.83",
  planPackPrice: "$4.99",
  planSetupNote: "Checkout is being connected — buy buttons appear once payments are set up.",
  paymentMarks: "Card payments handled by Stripe · your card details never touch this site.",
  docUpdated: "Last updated {date}",
  // Free-plan limits on the tool
  errTooDetailed: "This image is over {limit}. Trim it or pick a smaller one.",
  freeLimitNote: "Free plan: 1 image per job, up to 50 MB and 40 MP.",
  planRaiseNote: "Paid plans raise this to 50 images per job, 500 MB and 100 MP.",
  batchNoteLine: "Dropped more than one image? The free tool cleans one image per job.",
  // Homepage Pro example card (Pro intro offer, pro-monthly-intro)
  proExampleEyebrow: "Pro example",
  proExampleTitle: "What Pro adds",
  proExampleBatch: "Folder batch — clean up to 50 images in one job, download them as a ZIP",
  proExampleFiles: "Bigger files — up to 500 MB and 100 MP per image",
  proExampleVideo: "Video and audio metadata cleaning — 60 video minutes and 30 audio minutes a month",
  proExampleCta: "Get Pro — $1 first month",
  proExampleTerms: "then $7/month",
  // Upgrade cards at the tool's paywall moments (result, export; Pro intro offer)
  momentResultTitle: "Cleaned and ready — Pro takes this on to the whole folder",
  momentExportTitle: "Got your clean file? Pro handles the whole folder next",
  // Pricing page, free-first launch
  planLive: "Live today",
  planComingSoon: "Coming soon",
  planCtaPro: "Get Pro",
  planCtaProYearly: "Get Pro yearly",
  planCtaPack: "Buy the 20-File Pack",
  planFreeName: "Free",
  planFreePrice: "$0",
  planFreeScope: "1 image per job, files up to 50 MB and 40 megapixels",
  planFreeIncludes: "Scan report, metadata strip, corner repair, full-resolution download",
  planFreePrivate: "Runs in your browser — no sign-up, nothing uploaded",
  plansCleanCta: "Clean an image now",
  waitlistTitle: "Paid cleaning opens soon",
  contactFormTitle: "Write to the team",
  faqHeading: "Frequently asked questions",
  tableChecked: "Checked {date}",
  // Copy-to-clipboard on legal pages
  copyLink: "Copy link",
  copyLinkDone: "Link copied",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
