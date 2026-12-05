import type { Metadata } from "next";
import { AboutView } from "@/components/InfoPagesViews";

export const metadata: Metadata = {
  title: "Hakkımızda | Kapsül Cam",
  description:
    "Kapsül Cam hakkında. Etkinlikler, düğünler ve partiler için tek kullanımlık 35mm dijital film kamerası hikayemiz.",
};

export default function AboutPage() {
  return <AboutView />;
}
