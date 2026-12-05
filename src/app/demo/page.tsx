import type { Metadata } from "next";
import { DemoGalleryView } from "@/components/DemoGalleryView";

export const metadata: Metadata = {
  title: "Örnek Galeri (Demo) | Kapsül Cam",
  description:
    "Kapsül Cam ile yıkanmış 35mm Polaroid galeri deneyimini canlı olarak inceleyin.",
};

export default function DemoPage() {
  return <DemoGalleryView />;
}
