import type { Metadata } from "next";
import { AboutView } from "@/components/InfoPagesViews";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description:
    "Kapsül hakkında. Etkinlikler, düğünler ve partiler için tek kullanımlık 35mm dijital film kamerası hikayemiz.",
  alternates: { canonical: "/hakkimizda" },
  openGraph: {
    title: "Hakkımızda | Kapsül",
    description:
      "Kapsül hakkında. Etkinlikler, düğünler ve partiler için tek kullanımlık 35mm dijital film kamerası hikayemiz.",
    url: "/hakkimizda",
  },
};

export default function AboutPage() {
  return <AboutView />;
}
