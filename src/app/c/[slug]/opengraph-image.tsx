import { ImageResponse } from "next/og";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isSupabaseConfigured, localGetCapsuleBySlug } from "@/lib/local-store";
import { formatTurkishDateTime } from "@/lib/time";

export const runtime = "nodejs";
export const alt = "Kapsül Etkinlik Daveti";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadCapsule(slug: string) {
  const cleanSlug = slug?.trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) return null;

  if (!isSupabaseConfigured()) {
    return localGetCapsuleBySlug(cleanSlug);
  }

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("capsules")
    .select("title, max_shots, reveal_at, created_by")
    .eq("slug", cleanSlug)
    .maybeSingle();

  return data;
}

export default async function CapsuleOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const capsule = await loadCapsule(slug).catch(() => null);

  const title = capsule?.title || "35mm Film Kapsülü";
  const host = capsule?.created_by || "Kapsül";
  const maxShots = capsule?.max_shots ?? 10;
  const revealLabel = capsule?.reveal_at
    ? formatTurkishDateTime(capsule.reveal_at)
    : "Yakında";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background:
            "radial-gradient(circle at 80% 20%, #262b36 0%, #0d0e12 48%, #060607 100%)",
          color: "#ffffff",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "9999px",
                border: "2px solid rgba(255,255,255,0.22)",
                background: "rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="3.5" />
              </svg>
            </div>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
              }}
            >
              Kapsül
            </span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "9999px",
              border: "1px solid rgba(255,255,255,0.2)",
              background: "rgba(255,255,255,0.08)",
              fontSize: "17px",
              letterSpacing: "0.2em",
              color: "#e4e4e7",
            }}
          >
            35MM ETKİNLİK DAVETİ
          </div>
        </div>

        {/* Main Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            padding: "42px 48px",
            borderRadius: "32px",
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(18,18,22,0.78)",
          }}
        >
          <div
            style={{
              fontSize: "22px",
              color: "#a1a1aa",
              letterSpacing: "0.02em",
            }}
          >
            {host} seni tek kullanımlık film kapsülüne davet etti
          </div>
          <div
            style={{
              fontSize: title.length > 26 ? "56px" : "70px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            {title}
          </div>

          <div style={{ display: "flex", gap: "18px", marginTop: "10px" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "14px 24px",
                borderRadius: "18px",
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(255,255,255,0.06)",
              }}
            >
              <span
                style={{
                  fontSize: "13px",
                  letterSpacing: "0.18em",
                  color: "#a1a1aa",
                }}
              >
                KİŞİ BAŞI POZ
              </span>
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 700,
                  marginTop: "4px",
                }}
              >
                {maxShots} poz
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "14px 24px",
                borderRadius: "18px",
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(255,255,255,0.06)",
              }}
            >
              <span
                style={{
                  fontSize: "13px",
                  letterSpacing: "0.18em",
                  color: "#a1a1aa",
                }}
              >
                YIKANMA SAATİ
              </span>
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 700,
                  marginTop: "4px",
                }}
              >
                {revealLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <span style={{ fontSize: "20px", color: "#a1a1aa" }}>
            Uygulama indirmeden tıkla, kamerayı aç ve anı yakala
          </span>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: "#ffffff",
            }}
          >
            kapsulcam.com.tr
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
