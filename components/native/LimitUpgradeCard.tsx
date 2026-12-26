"use client";

// The limit card beside the drop zone: it carries the paywall marks with the
// moment "limit" when the free plan's limit is what stopped the job — the
// image is over the free size (50 MB / 40 MP), or more than one image was
// dropped. Like the other moment cards it first checks /api/pay/status: only
// when the keys are bound and checkout actually charges pro-monthly does the
// kit's LimitCard render the free vs paid rows beside one buy button;
// otherwise it degrades to the limit facts and a plain link to /pricing/.
// The copy is the tool's own limit lines; nothing new, nothing invented.

import { useEffect, useState } from "react";
import { LimitCard, useMomentClaim } from "@/components/Paywall";
import type { UiStrings } from "@/lib/ui-strings";
import { payStatus } from "./MomentUpgradeCard";

const OFFER_ID = "pro-monthly-intro";
const TIER_ID = "pro-monthly";
const CHECKOUT_HREF = "/api/pay/checkout?plan=pro-monthly";

export default function LimitUpgradeCard({ t, title }: { t: UiStrings; title: string }) {
  const [ready, setReady] = useState(false);
  // The LimitCard mounts one commit after ready: that commit's cleanup has
  // released this hook's claim, so the LimitCard claims the free slot itself.
  const [showOffer, setShowOffer] = useState(false);
  // This hook holds the limit slot only while the degraded card is on screen.
  const claimed = useMomentClaim("limit", !ready);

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

  if (ready && showOffer && title.trim()) {
    return (
      <LimitCard
        offer={{ id: OFFER_ID, tierId: TIER_ID, button: t.proExampleCta, terms: t.proExampleTerms, href: CHECKOUT_HREF }}
        title={title}
        limit={{ free: 1, paid: 20, unit: "image" }}
        freeLabel={t.planFreeName}
        paidLabel="Pro"
        workaround={t.freeLimitNote}
      />
    );
  }

  if (!claimed || !title.trim()) return null;
  // Payments not set up: no buy or checkout control — the card keeps the free
  // vs paid facts and points at /pricing/ instead.
  return (
    <aside
      className="sr-pro-card"
      aria-label={title}
      data-shipsite-paywall=""
      data-shipsite-moment="limit"
      data-shipsite-offer={OFFER_ID}
    >
      <h3 className="sr-pro-title">{title}</h3>
      <ul className="sr-pro-facts">
        <li>
          {t.planFreeName}: {t.planFreeScope}
        </li>
        <li>
          Pro: {t.planRaiseNote}
        </li>
      </ul>
      <a className="ss-primary sr-pro-cta" href="/pricing/">
        {t.planCtaPro}
      </a>
      <p className="sr-pro-terms">{t.freeLimitNote}</p>
    </aside>
  );
}
