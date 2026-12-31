"use client";

// The pricing page's buy button as a client component: the button stays the
// same server-shaped anchor (same classes, href, checkout and CTA tags), and
// the client adds only the click listener that records cta_click before the
// link navigates — track enqueues without awaiting, so navigation is not
// delayed. The measurement kit's own report of the same click dedupes against
// this one by name, path, offer, variant and moment.

import { track } from "@/lib/shipsite-events";

export default function PlanCta({
  tier,
  cta,
  offer,
  quiet,
}: {
  tier: string;
  cta: string;
  offer?: string;
  quiet?: boolean;
}) {
  const onClick = () => {
    track("cta_click", { moment: "page", ...(offer ? { offer_id: offer } : {}), variant: "b" });
  };
  return (
    <a
      className={`${quiet ? "sr-secondary" : "sr-primary"} sr-plan-cta`}
      href={`/api/pay/checkout?plan=${tier}`}
      data-shipsite-checkout
      data-product={tier}
      data-shipsite-cta
      data-shipsite-moment="page"
      data-shipsite-variant="b"
      {...(offer ? { "data-shipsite-offer": offer } : {})}
      rel="nofollow"
      onClick={onClick}
    >
      {cta}
    </a>
  );
}
