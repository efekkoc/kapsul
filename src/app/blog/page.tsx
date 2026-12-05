import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Sparkles } from "lucide-react";
import { BLOG_POSTS } from "@/lib/blog-posts";

export const metadata: Metadata = {
  title: "Blog | Kapsül Cam",
  description:
    "Etkinlik fotoğrafçılığı, 35mm analog estetik ve Kapsül Cam rehberleri.",
};

export default function BlogPage() {
  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-3xl px-5 py-12">
        <section className="space-y-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[10px] tracking-widest text-zinc-300 uppercase">
              <Sparkles className="h-3 w-3" />
              35MM REHBER & İPUÇLARI
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Blog
            </h1>
            <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
              Etkinlik fotoğrafçılığı, 35mm analog estetik ve unutulmaz parti
              kapsülleri oluşturma rehberleri.
            </p>
          </div>

          <div className="space-y-5">
            {BLOG_POSTS.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group block rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6 transition hover:border-white/25 hover:bg-white/[0.055]"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                      <Clock className="h-3 w-3" />
                      {post.readTime}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500 uppercase">
                    {post.date}
                  </span>
                </div>

                <h2 className="mb-2 text-xl font-semibold text-white transition group-hover:text-zinc-100">
                  {post.title}
                </h2>
                <p className="mb-4 text-sm leading-relaxed text-zinc-400">
                  {post.excerpt}
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white transition group-hover:translate-x-0.5">
                  Yazıyı Oku
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
