import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Blog | Kapsül Cam",
  description: "Etkinlik fotoğrafçılığı, 35mm analog efekt ve Kapsül Cam haberleri.",
};

const POSTS = [
  {
    title: "Düğün Fotoğrafı Neden Önemli?",
    excerpt:
      "Düğününüzün en özel anlarını 35mm analog estetiğiyle yakalayın. Kapsül ile misafirlerinizin çektiği fotoğraflar birlikte yıkanır.",
    date: "15 Aralık 2024",
    href: "/blog/dugun-fotografi",
  },
  {
    title: "Doğum Günü Partisi İçin Fotoğraf Fikirleri",
    excerpt:
      "Doğum günü partinizde misafirlerinizin anı yakalaması için tek kullanımlık kamera kullanmanın avantajları.",
    date: "5 Aralık 2024",
    href: "/blog/dogum-gunu-fotografi",
  },
  {
    title: "Etkinliklerde Fotoğraf Kabini Alternatifi",
    excerpt:
      "Fotoğraf kabininin modern ve ekonomik alternatifi: Kapsül tek kullanımlık dijital kamera.",
    date: "20 Kasım 2024",
    href: "/blog/fotograf-kabini-alternatifi",
  },
];

export default function BlogPage() {
  return (
    <div className="min-h-dvh bg-[#060607]">
      <header className="border-b border-white/[0.06] bg-[#060607]/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="mx-auto max-w-4xl px-5 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight text-white">
              Kapsül
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:text-white hover:border-white/20"
          >
            ← Ana Sayfa
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12">
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-semibold tracking-tight text-white">
              Blog
            </h1>
            <p className="text-zinc-400 text-sm">
              Etkinlik fotoğrafçılığı ve 35mm analog estetiği hakkında yazılar
            </p>
          </div>

          <div className="space-y-6">
            {POSTS.map((post) => (
              <article
                key={post.href}
                className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-6 hover:border-white/20 transition"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-semibold text-zinc-400 uppercase">
                    {post.date}
                  </span>
                  <Link
                    href={post.href}
                    className="text-[10px] font-semibold text-zinc-200 hover:text-white underline underline-offset-4"
                  >
                    Oku →
                  </Link>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  {post.title}
                </h3>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  {post.excerpt}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}