import type { Metadata } from "next";
import { PrivacyView } from "@/components/LegalPagesViews";

export const metadata: Metadata = {
  title: "Gizlilik Politikası (KVKK) | Kapsül Cam",
  description:
    "Kapsül Cam gizlilik politikası ve KVKK uyarınca kişisel veri işleme bilgileri.",
};

export default function PrivacyPage() {
  return <PrivacyView />;
}
