import type { Metadata } from "next";
import { PrivacyView } from "@/components/LegalPagesViews";

export const metadata: Metadata = {
  title: "Gizlilik Politikası (KVKK)",
  description:
    "Kapsül gizlilik politikası, saklama süresi ve KVKK uyarınca kişisel veri işleme bilgileri.",
  alternates: { canonical: "/gizlilik-politikasi" },
  openGraph: {
    title: "Gizlilik Politikası (KVKK) | Kapsül",
    description:
      "Kapsül gizlilik politikası, saklama süresi ve KVKK uyarınca kişisel veri işleme bilgileri.",
    url: "/gizlilik-politikasi",
  },
};

export default function PrivacyPage() {
  return <PrivacyView />;
}
