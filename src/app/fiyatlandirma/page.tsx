import type { Metadata } from "next";
import { PricingView } from "@/components/InfoPagesViews";

export const metadata: Metadata = {
  title: "Fiyatlandırma | Kapsül Cam",
  description:
    "Kapsül Cam fiyatlandırma paketleri. Etkinlik büyüklüğüne göre poz hakkı, kapsül sayısı ve özellikleri seçin.",
};

export default function PricingPage() {
  return <PricingView />;
}
