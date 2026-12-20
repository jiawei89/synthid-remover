import LegalDoc from "@/components/site/doc";
import type { NativeRouteProps } from "./registry";

// The privacy policy: a plain reading document in the site's chrome.
export default function PrivacyPage(props: NativeRouteProps) {
  return <LegalDoc {...props} />;
}
