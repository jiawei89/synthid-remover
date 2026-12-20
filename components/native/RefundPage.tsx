import LegalDoc from "@/components/site/doc";
import type { NativeRouteProps } from "./registry";

// The refund policy: the reading document plus its own billing questions.
export default function RefundPage(props: NativeRouteProps) {
  return <LegalDoc {...props} />;
}
