import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AcceptableUsePage from "./AcceptableUsePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import GeminiWatermarkRemoverPage from "./GeminiWatermarkRemoverPage";
import RemoveSynthidFromImagePage from "./RemoveSynthidFromImagePage";
import RemoveAiInfoFromInstagramStoryPage from "./RemoveAiInfoFromInstagramStoryPage";
import ReverseSynthidPage from "./ReverseSynthidPage";
import HowToRemoveSynthidPage from "./HowToRemoveSynthidPage";
import SynthidRemoverWorldwidePage from "./SynthidRemoverWorldwidePage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/gemini-watermark-remover/": GeminiWatermarkRemoverPage,
  "/acceptable-use/": AcceptableUsePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/remove-synthid-from-image/": RemoveSynthidFromImagePage,
  "/remove-ai-info-from-instagram-story/": RemoveAiInfoFromInstagramStoryPage,
  "/reverse-synthid/": ReverseSynthidPage,
  "/how-to-remove-synthid/": HowToRemoveSynthidPage,
  "/synthid-remover-worldwide/": SynthidRemoverWorldwidePage,
  "/terms/": TermsPage,
};

