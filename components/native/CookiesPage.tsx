import LegalDoc from "@/components/site/doc";
import type { NativeRouteProps } from "./registry";

// The cookie policy: a plain reading document with its last-updated date.
export default function CookiesPage(props: NativeRouteProps) {
  return <LegalDoc {...props} />;
}
