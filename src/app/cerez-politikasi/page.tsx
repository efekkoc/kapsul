import type { Metadata } from "next";
import { CookiePolicyView } from "@/components/LegalPagesViews";

export const metadata: Metadata = {
  title: "Çerez Politikası | Kapsül Cam",
  description: "Kapsül Cam çerez politikası ve çerez kullanım bilgileri.",
};

export default function CookiePolicyPage() {
  return <CookiePolicyView />;
}
