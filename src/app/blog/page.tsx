import type { Metadata } from "next";
import { BlogIndexView } from "@/components/BlogViews";

export const metadata: Metadata = {
  title: "Blog | Kapsül Cam",
  description:
    "Etkinlik fotoğrafçılığı, 35mm analog estetik ve Kapsül Cam rehberleri.",
};

export default function BlogPage() {
  return <BlogIndexView />;
}
