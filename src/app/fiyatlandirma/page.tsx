import type { Metadata } from "next";
import { PricingView } from "@/components/InfoPagesViews";

export const metadata: Metadata = {
  title: "Fiyatlandırma",
  description:
    "Kapsül fiyatlandırma bilgileri. Etkinlikleriniz için tek kullanımlık 35mm dijital film kamerası seçeneklerini inceleyin.",
  alternates: { canonical: "/fiyatlandirma" },
  openGraph: {
    title: "Fiyatlandırma | Kapsül",
    description:
      "Kapsül fiyatlandırma bilgileri. Etkinlikleriniz için tek kullanımlık 35mm dijital film kamerası seçeneklerini inceleyin.",
    url: "/fiyatlandirma",
  },
};

export default function PricingPage() {
  return <PricingView />;
}
