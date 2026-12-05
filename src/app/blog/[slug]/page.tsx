import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Aperture, ArrowLeft, Clock } from "lucide-react";
import { BLOG_POSTS, getBlogPostBySlug } from "@/lib/blog-posts";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    return { title: "Yazı Bulunamadı | Kapsül Cam" };
  }
  return {
    title: `${post.title} | Kapsül Cam`,
    description: post.excerpt,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    notFound();
  }

  return (
    <div className="relative z-10 min-h-dvh bg-[#060607]">
      <main className="mx-auto max-w-2xl px-5 py-12">
        <Link
          href="/blog"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/30 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Tüm Yazılar
        </Link>

        <article className="space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-400">
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200">
                {post.category}
              </span>
              <span>·</span>
              <span>{post.date}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {post.readTime}
              </span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {post.title}
            </h1>
            <p className="text-base leading-relaxed text-zinc-300">
              {post.excerpt}
            </p>
          </header>

          <div className="space-y-6 border-t border-white/10 pt-8">
            {post.sections.map((section) => (
              <section
                key={section.heading}
                className="rounded-[24px] border border-white/[0.08] bg-white/[0.025] p-6"
              >
                <h2 className="mb-2.5 text-lg font-semibold text-white">
                  {section.heading}
                </h2>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="rounded-[24px] border border-white/15 bg-white/[0.05] p-6 text-center">
            <h3 className="text-base font-semibold text-white">
              Etkinliğin için hemen ücretsiz bir kapsül aç
            </h3>
            <p className="mt-1.5 text-xs text-zinc-400">
              Uygulama indirme yok, hesap açma yok — 10 saniyede QR kodun hazır.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Aperture className="h-4 w-4" />
              Kapsül Oluştur
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
