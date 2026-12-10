import type { Metadata } from "next";
import { DemoGalleryView } from "@/components/DemoGalleryView";

export const metadata: Metadata = {
  title: "Örnek Galeri (Demo)",
  description:
    "Kapsül ile yıkanmış 35mm analog efektli Polaroid galeri deneyimini canlı olarak inceleyin.",
  alternates: { canonical: "/demo" },
  openGraph: {
    title: "Örnek Galeri (Demo) | Kapsül",
    description:
      "Kapsül ile yıkanmış 35mm analog efektli Polaroid galeri deneyimini canlı olarak inceleyin.",
    url: "/demo",
  },
};

export default function DemoPage() {
  return <DemoGalleryView />;
}
