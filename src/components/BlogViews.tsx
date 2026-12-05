"use client";

import Link from "next/link";
import { Aperture, ArrowLeft, ArrowRight, Clock, Sparkles } from "lucide-react";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog-posts";
import { useLanguage } from "@/components/LanguageProvider";

export function BlogIndexView() {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-3xl px-5 py-12">
        <section className="space-y-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[10px] tracking-widest text-zinc-300 uppercase">
              <Sparkles className="h-3 w-3" />
              {isEn ? "35MM GUIDES & TIPS" : "35MM REHBER & İPUÇLARI"}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Blog
            </h1>
            <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
              {isEn
                ? "Event photography tips, 35mm analog aesthetics, and guides to creating unforgettable party capsules."
                : "Etkinlik fotoğrafçılığı, 35mm analog estetik ve unutulmaz parti kapsülleri oluşturma rehberleri."}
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
                      {isEn ? post.enCategory : post.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                      <Clock className="h-3 w-3" />
                      {isEn ? post.enReadTime : post.readTime}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500 uppercase">
                    {isEn ? post.enDate : post.date}
                  </span>
                </div>

                <h2 className="mb-2 text-xl font-semibold text-white transition group-hover:text-zinc-100">
                  {isEn ? post.enTitle : post.title}
                </h2>
                <p className="mb-4 text-sm leading-relaxed text-zinc-400">
                  {isEn ? post.enExcerpt : post.excerpt}
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white transition group-hover:translate-x-0.5">
                  {isEn ? "Read Article" : "Yazıyı Oku"}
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

export function BlogArticleView({ post }: { post: BlogPost }) {
  const { lang } = useLanguage();
  const isEn = lang === "en";

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-2xl px-5 py-12">
        <Link
          href="/blog"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/30 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isEn ? "All Articles" : "Tüm Yazılar"}
        </Link>

        <article className="space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-400">
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200">
                {isEn ? post.enCategory : post.category}
              </span>
              <span>·</span>
              <span>{isEn ? post.enDate : post.date}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {isEn ? post.enReadTime : post.readTime}
              </span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {isEn ? post.enTitle : post.title}
            </h1>
            <p className="text-base leading-relaxed text-zinc-300">
              {isEn ? post.enExcerpt : post.excerpt}
            </p>
          </header>

          <div className="space-y-6 border-t border-white/10 pt-8">
            {post.sections.map((section) => (
              <section
                key={section.heading}
                className="rounded-[24px] border border-white/[0.08] bg-white/[0.025] p-6"
              >
                <h2 className="mb-2.5 text-lg font-semibold text-white">
                  {isEn ? section.enHeading : section.heading}
                </h2>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {isEn ? section.enBody : section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="rounded-[24px] border border-white/15 bg-white/[0.05] p-6 text-center">
            <h3 className="text-base font-semibold text-white">
              {isEn
                ? "Create a free capsule for your next event"
                : "Etkinliğin için hemen ücretsiz bir kapsül aç"}
            </h3>
            <p className="mt-1.5 text-xs text-zinc-400">
              {isEn
                ? "No app download, no sign-up — your QR code is ready in 10 seconds."
                : "Uygulama indirme yok, hesap açma yok — 10 saniyede QR kodun hazır."}
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Aperture className="h-4 w-4" />
              {isEn ? "Create Capsule" : "Kapsül Oluştur"}
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
