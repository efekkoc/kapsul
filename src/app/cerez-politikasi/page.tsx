import type { Metadata } from "next";
import { CookiePolicyView } from "@/components/LegalPagesViews";

export const metadata: Metadata = {
  title: "Çerez Politikası",
  description: "Kapsül çerez politikası ve çerez kullanım bilgileri.",
  alternates: { canonical: "/cerez-politikasi" },
  openGraph: {
    title: "Çerez Politikası | Kapsül",
    description: "Kapsül çerez politikası ve çerez kullanım bilgileri.",
    url: "/cerez-politikasi",
  },
};

export default function CookiePolicyPage() {
  return <CookiePolicyView />;
}
