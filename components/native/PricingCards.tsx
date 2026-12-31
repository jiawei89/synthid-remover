"use client";

// The pricing cards: four plans side by side with every price visible at once
// — Free, Pro ($1 intro then $7), Pro yearly ($5.83 a month, billed $70) and
// the one-time 20-File Pack. The billing toggle above the cards sets which of
// the two Pro billings is active: the active card carries the accent treatment
// and the filled button, the other stays visible but quiet. Each paid card's
// button points straight at that tier's own checkout — but only once
// /api/pay/status reports the keys bound and that tier's product live; until
// then the card shows a setup note and carries no checkout control at all.

import { useEffect, useState } from "react";
import PlanCta from "./PlanCta";
import { payStatus } from "./MomentUpgradeCard";
import { RichBody } from "@/components/site/blocks";
import type { UiStrings } from "@/lib/ui-strings";

type PlanItem = { title: string; body?: string };

const TIER_BY_TITLE: Record<string, string> = {
  Free: "free",
  Pro: "pro",
  "Pro yearly": "pro-annual",
  "20-File Pack": "pack-20",
};

export default function PricingCards({ t, items }: { t: UiStrings; items: readonly PlanItem[] }) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [ready, setReady] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    payStatus().then((data: { keysBound?: boolean; products?: Record<string, unknown> } | null) => {
      if (alive && data && data.keysBound === true && data.products) {
        const p = data.products;
        setReady({
          pro: Boolean(p["pro"]),
          "pro-annual": Boolean(p["pro-annual"]),
          "pack-20": Boolean(p["pack-20"]),
        });
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const proActive = billing === "monthly";

  return (
    <>
      <div className="sr-cycle" role="group" aria-label={t.cycleLegend}>
        <span className="sr-cycle-legend">{t.cycleLegend}</span>
        <button
          type="button"
          className={billing === "monthly" ? "sr-cycle-btn sr-cycle-on" : "sr-cycle-btn"}
          aria-pressed={billing === "monthly"}
          onClick={() => setBilling("monthly")}
        >
          {t.cycleMonthly}
        </button>
        <button
          type="button"
          className={billing === "yearly" ? "sr-cycle-btn sr-cycle-on" : "sr-cycle-btn"}
          aria-pressed={billing === "yearly"}
          onClick={() => setBilling("yearly")}
        >
          {t.cycleYearly}
        </button>
        <span className="sr-cycle-save">{t.cycleSave}</span>
      </div>
      <div className="sr-pricing-grid">
        {items.map((item) => {
          const tier = TIER_BY_TITLE[item.title] ?? "";
          const isProCard = tier === "pro";
          const isYearlyCard = tier === "pro-annual";
          const idle = (isProCard || isYearlyCard) && (isProCard ? !proActive : proActive);
          const head = (() => {
            if (tier === "free") return { badge: "", figure: t.planFreePrice, strike: "", note: "" };
            if (tier === "pro") return { badge: t.planRecommended, figure: t.planProIntroPrice, strike: t.planProStrikePrice, note: t.priceNoteProMonthly };
            if (tier === "pro-annual") return { badge: "", figure: t.planProYearlyPrice, strike: "", note: t.priceNoteProYearly };
            if (tier === "pack-20") return { badge: t.planOneTime, figure: t.planPackPrice, strike: "", note: t.priceNotePack };
            return { badge: "", figure: "", strike: "", note: "" };
          })();
          const save =
            tier === "pro" ? t.planSaveNone : tier === "pro-annual" ? t.planSaveProYearly : tier === "pack-20" ? t.planSavePack : "";
          const ctaEl = (() => {
            if (tier === "free")
              return (
                <a className="sr-secondary sr-plan-cta" href="/#tool">
                  {t.plansCleanCta}
                </a>
              );
            if (!tier) return null;
            if (!ready[tier]) return <p className="sr-plan-setup">{t.planSetupNote}</p>;
            if (tier === "pro") return <PlanCta tier="pro" cta={t.planCtaPro} offer="pro-intro" quiet={idle} />;
            if (tier === "pro-annual") return <PlanCta tier="pro-annual" cta={t.planCtaProYearly} quiet={idle} />;
            return <PlanCta tier="pack-20" cta={t.planCtaPack} />;
          })();
          return (
            <article key={item.title} className={idle ? "sr-plan-card sr-plan-idle" : "sr-plan-card"} data-plan={tier || undefined}>
              <p className={head.badge ? "sr-plan-badge" : "sr-plan-badge sr-plan-badge-plain"}>{head.badge || "·"}</p>
              <h3 className="sr-plan-name">{item.title}</h3>
              <p className="sr-plan-price">
                <span className="sr-plan-figure">{head.figure}</span>
                {head.strike ? <s className="sr-plan-strike">{head.strike}</s> : null}
              </p>
              {head.note ? <p className="sr-plan-note">{head.note}</p> : null}
              {item.body ? (
                <div className="sr-plan-body">
                  <RichBody body={item.body} />
                </div>
              ) : null}
              {ctaEl}
              {save ? <p className="sr-plan-save">{save}</p> : null}
            </article>
          );
        })}
      </div>
    </>
  );
}
