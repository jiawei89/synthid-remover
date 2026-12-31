"use client";

// The upgrade card at the tool's paywall moments: once the clean result is on
// screen (moment "result") and once after the download (moment "export").
// Both reuse the kit's OfferCard with the entry offer (pro-monthly-intro).
// Like ProExampleCard, the card first checks /api/pay/status: only when the
// keys are bound and checkout actually charges pro-monthly does the button
// point at checkout; otherwise it degrades to a plain link to /pricing/.
// No countdowns, no reviews, no invented promises; the free tool is unchanged.

import { useEffect, useState } from "react";
import { OfferCard, useMomentClaim } from "@/components/Paywall";
import type { UiStrings } from "@/lib/ui-strings";

const OFFER_ID = "pro-monthly-intro";
const TIER_ID = "pro-monthly";
const CHECKOUT_HREF = "/api/pay/checkout?plan=pro-monthly";

// One shared fetch for every moment card on the page.
let statusPromise: Promise<{ keysBound?: boolean; products?: Record<string, unknown> } | null> | null = null;

function payStatus() {
  statusPromise ??= fetch("/api/pay/status", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
  return statusPromise;
}
export { payStatus };

export default function MomentUpgradeCard({ t, moment }: { t: UiStrings; moment: "result" | "export" }) {
  const [ready, setReady] = useState(false);
  // The OfferCard mounts one commit after ready: that commit's cleanup has
  // released this hook's claim, so the OfferCard claims the free slot itself.
  // Swapping them inside one commit loses the slot (the OfferCard's render-time
  // claim fails and its confirm never re-renders it) and the card never shows.
  const [showOffer, setShowOffer] = useState(false);
  // This hook holds the slot only while the degraded card is on screen.
  const claimed = useMomentClaim(moment, !ready);

  useEffect(() => {
    let alive = true;
    payStatus().then((data: { keysBound?: boolean; products?: Record<string, unknown> } | null) => {
      if (alive && data && data.keysBound === true && data.products && data.products[TIER_ID]) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (ready) setShowOffer(true);
  }, [ready]);

  const title = moment === "result" ? t.momentResultTitle : t.momentExportTitle;
  const bullets = [t.proExampleBatch, t.proExampleFiles, t.proExampleVideo];

  if (ready && showOffer) {
    return (
      <OfferCard
        moment={moment}
        offer={{ id: OFFER_ID, tierId: TIER_ID, button: t.proExampleCta, terms: t.proExampleTerms, href: CHECKOUT_HREF }}
        title={title}
        bullets={bullets}
        workaround={t.freeLimitNote}
      />
    );
  }

  if (!claimed) return null;
  // Payments not set up: no buy or checkout control — the card keeps the Pro
  // benefits and points at /pricing/ instead.
  return (
    <aside
      className="sr-pro-card"
      aria-label={title}
      data-shipsite-paywall=""
      data-shipsite-moment={moment}
      data-shipsite-offer={OFFER_ID}
    >
      <h3 className="sr-pro-title">{title}</h3>
      <ul className="sr-pro-facts">
        {bullets.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <a className="ss-primary sr-pro-cta" href="/pricing/">
        {t.planCtaPro}
      </a>
      <p className="sr-pro-terms">{t.freeLimitNote}</p>
    </aside>
  );
}
