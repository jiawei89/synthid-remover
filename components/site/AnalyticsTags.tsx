"use client";

// The owner's analytics tags, from lib/site-config.json's analyticsTags
// (Shipsite keeps that field current; its ids are public identifiers). Mounted
// once in app/layout.tsx; it renders nothing and only touches document.head.
//
// Production builds only: the preview and the dev Worker must never send
// measurement to the owner's vendors, so everything below is gated on
// NEXT_PUBLIC_BUILD_ENV (inlined into the client bundle at build time).
//
// Each vendor's bootstrap is written as ordinary code here, never as script
// text, and appended with document.createElement("script"). Duplicate guard:
// a src already in the head (the site's or another mount's) is never added
// twice, so working tags are preserved without duplicates.

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type AnalyticsTagsConfig = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string } | null;
};

type GtagWindow = { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

export function AnalyticsTags(): null {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags as AnalyticsTagsConfig | undefined;
    if (!tags) return;

    const added = new Set<string>();
    const addScript = (src: string, attrs: Record<string, string> = {}) => {
      if (added.has(src)) return;
      // Preserve working tags: skip a script the page already carries.
      for (const existing of document.head.querySelectorAll<HTMLScriptElement>("script[src]")) {
        if (existing.src === src) return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
      document.head.appendChild(script);
      added.add(src);
    };

    // Google Analytics 4 (analyticsTags.ga4).
    const ga4 = typeof tags.ga4 === "string" ? tags.ga4.trim() : "";
    if (ga4) {
      const w = window as unknown as GtagWindow;
      w.dataLayer = w.dataLayer || [];
      w.gtag = w.gtag || function gtag() {
        w.dataLayer?.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    // Google Tag Manager (analyticsTags.gtm).
    const gtm = typeof tags.gtm === "string" ? tags.gtm.trim() : "";
    if (gtm) {
      const w = window as unknown as GtagWindow;
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    // Microsoft Clarity (analyticsTags.clarity).
    const clarity = typeof tags.clarity === "string" ? tags.clarity.trim() : "";
    if (clarity) {
      const w = window as unknown as { clarity?: ClarityFn };
      w.clarity = w.clarity || function clarity() {
        const fn = w.clarity as ClarityFn;
        fn.q = fn.q || [];
        fn.q.push(arguments);
      };
      addScript(`https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    }

    // Cloudflare Web Analytics (analyticsTags.cloudflare).
    const cloudflare = typeof tags.cloudflare === "string" ? tags.cloudflare.trim() : "";
    if (cloudflare) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: cloudflare }),
      });
    }

    // Plausible (analyticsTags.plausible: src is read from the config, never
    // written). An unparseable or non-https address is skipped.
    const plausible = tags.plausible;
    const plausibleSrc = typeof plausible?.src === "string" ? plausible.src.trim() : "";
    if (plausibleSrc) {
      try {
        if (new URL(plausibleSrc).protocol === "https:") {
          const attrs: Record<string, string> = {};
          const domain = typeof plausible?.domain === "string" ? plausible.domain.trim() : "";
          if (domain) attrs["data-domain"] = domain;
          addScript(plausibleSrc, attrs);
        }
      } catch {
        // Invalid URL: skip the tag, never break the page.
      }
    }
  }, []);

  return null;
}
