"use client";

// The Pro example card beside the drop zone: a verified example of what the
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
  const busyTimer = useRef<number | null>(null);

  useEffect(() => {
    track("price_view", {
      where: "home",
      moment: "tool",
      offer_id: OFFER_ID,
      variant: "b",
    });
    return () => {
      if (busyTimer.current !== null) window.clearTimeout(busyTimer.current);
    };
  }, []);

  const press = () => {
    setBusy(true);
    if (busyTimer.current !== null) window.clearTimeout(busyTimer.current);
    busyTimer.current = window.setTimeout(() => setBusy(false), 3000);
  };

  return (
    <aside
      className="sr-pro-card"
      aria-label={t.proExampleTitle}
      data-shipsite-paywall
      data-shipsite-moment="limit"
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
      <a
        className="ss-primary sr-pro-cta"
        href={CHECKOUT_URL}
        rel="nofollow"
        data-shipsite-cta
        data-shipsite-moment="limit"
        data-shipsite-offer={OFFER_ID}
        data-shipsite-variant="b"
        data-product="pro-monthly"
        aria-busy={busy ? "true" : undefined}
        onClick={press}
      >
        {t.proExampleCta}
      </a>
      <p className="sr-pro-terms">{t.proExampleTerms}</p>
    </aside>
  );
}
