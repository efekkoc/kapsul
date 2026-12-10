import type { Metadata } from "next";
import { ContactView } from "@/components/InfoPagesViews";

export const metadata: Metadata = {
  title: "İletişim",
  description:
    "Kapsül ile iletişime geçin. Etkinlikleriniz için tek kullanımlık 35mm dijital kamera hakkında bilgi alabilir, destek talep edebilirsiniz.",
  alternates: { canonical: "/iletisim" },
  openGraph: {
    title: "İletişim | Kapsül",
    description:
      "Kapsül ile iletişime geçin. Etkinlikleriniz için tek kullanımlık 35mm dijital kamera hakkında bilgi alabilir, destek talep edebilirsiniz.",
    url: "/iletisim",
  },
};

export default function ContactPage() {
  return <ContactView />;
}
