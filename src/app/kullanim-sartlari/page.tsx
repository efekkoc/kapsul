import type { Metadata } from "next";
import { TermsView } from "@/components/LegalPagesViews";

export const metadata: Metadata = {
  title: "Kullanım Şartları",
  description: "Kapsül kullanım şartları ve hizmet kullanım koşulları.",
  alternates: { canonical: "/kullanim-sartlari" },
  openGraph: {
    title: "Kullanım Şartları | Kapsül",
    description: "Kapsül kullanım şartları ve hizmet kullanım koşulları.",
    url: "/kullanim-sartlari",
  },
};

export default function TermsPage() {
  return <TermsView />;
}
