import type { Metadata } from "next";
import { TermsView } from "@/components/LegalPagesViews";

export const metadata: Metadata = {
  title: "Kullanım Şartları | Kapsül Cam",
  description: "Kapsül Cam kullanım şartları ve hizmet kullanım koşulları.",
};

export default function TermsPage() {
  return <TermsView />;
}
