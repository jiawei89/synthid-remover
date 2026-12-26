"use client";

// The Pro example card below the tool: a verified example of what the
// paid plan adds (folder batch with ZIP, bigger files, video metadata
// cleaning), with the intro offer's single buy button. The card carries the
// paywall marks, so the measurement kit emits paywall_shown for it; the card
// itself emits price_view on render. Free use is unchanged: the free tool
// keeps its limits, and nothing here starts a checkout.

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";

const OFFER_ID = "pro-monthly-intro";
const CHECKOUT_URL = "/api/pay/checkout?plan=pro-monthly";

export default function ProExampleCard({ t }: { t: UiStrings }) {
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const busyTimer = useRef<number | null>(null);

  useEffect(() => {
    track("price_view", {
      where: "home",
      moment: "result",
      offer_id: OFFER_ID,
      variant: "b",
    });
    // Free-first launch: the card never links into /api/pay until the backend
    // reports payments are actually ready for this project's pro-monthly plan.
    let alive = true;
    fetch("/api/pay/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { keysBound?: boolean; products?: Record<string, unknown> } | null) => {
        if (alive && data && data.keysBound === true && data.products && data.products["pro-monthly"]) {
          setReady(true);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (busyTimer.current !== null) window.clearTimeout(busyTimer.current);
    };
  }, []);

  const press = () => {
    // Record the buy click before the link navigates; track enqueues without
    // awaiting, so navigation is not delayed. This beside-the-result-area card
    // is the standing paywall moment; its tags must match the anchor's
    // data-shipsite-* attributes exactly, so the kit's own report of the same
    // click dedupes against this one. The moment is one the funnel kit
    // records ("result"); a value outside its list would drop the moment
    // from paywall_shown and cta_click and make the card uncountable.
    track("cta_click", { moment: "result", offer_id: OFFER_ID, variant: "b" });
    setBusy(true);
    if (busyTimer.current !== null) window.clearTimeout(busyTimer.current);
    busyTimer.current = window.setTimeout(() => setBusy(false), 3000);
  };

  return (
    <aside
      className="sr-pro-card"
      aria-label={t.proExampleTitle}
      data-shipsite-paywall
      data-shipsite-moment="result"
      data-shipsite-offer={OFFER_ID}
      data-shipsite-variant="b"
    >
      <p className="sr-pro-eyebrow">{t.proExampleEyebrow}</p>
      <h3 className="sr-pro-title">{t.proExampleTitle}</h3>
      <ul className="sr-pro-facts">
        <li>{t.proExampleBatch}</li>
        <li>{t.proExampleFiles}</li>
        <li>{t.proExampleVideo}</li>
      </ul>
      {ready ? (
        <a
          className="ss-primary sr-pro-cta"
          href={CHECKOUT_URL}
          rel="nofollow"
          data-shipsite-cta
          data-shipsite-moment="result"
          data-shipsite-offer={OFFER_ID}
          data-shipsite-variant="b"
          data-product="pro-monthly"
          aria-busy={busy ? "true" : undefined}
          onClick={press}
        >
          {t.proExampleCta}
        </a>
      ) : (
        // Free-first: payments are not connected yet, so the card carries no
        // buy or checkout control at all — only a plain "Coming soon" note.
        <p className="sr-pro-cta sr-pro-soon">{t.planComingSoon}</p>
      )}
      <p className="sr-pro-terms">{t.proExampleTerms}</p>
    </aside>
  );
}
