import type { Metadata } from "next";
import { BlogIndexView } from "@/components/BlogViews";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Etkinlik fotoğrafçılığı, 35mm analog estetik ve Kapsül rehberleri.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog | Kapsül",
    description:
      "Etkinlik fotoğrafçılığı, 35mm analog estetik ve Kapsül rehberleri.",
    url: "/blog",
  },
};

export default function BlogPage() {
  return <BlogIndexView />;
}
