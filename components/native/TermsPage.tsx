import LegalDoc from "@/components/site/doc";
import type { NativeRouteProps } from "./registry";

// The terms of service: a plain reading document; its schema date shows at
// the top, as the copy promises.
export default function TermsPage(props: NativeRouteProps) {
  return <LegalDoc {...props} />;
}
