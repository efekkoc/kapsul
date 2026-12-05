import type { Metadata } from "next";
import { ContactView } from "@/components/InfoPagesViews";

export const metadata: Metadata = {
  title: "İletişim | Kapsül Cam",
  description:
    "Kapsül Cam ile iletişime geçin. Etkinlikleriniz için tek kullanımlık 35mm dijital kamera hakkında bilgi alabilir, destek talep edebilirsiniz.",
};

export default function ContactPage() {
  return <ContactView />;
}
