import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Kapsül — Etkinlikler İçin Tek Kullanımlık 35mm Dijital Kamera";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "radial-gradient(circle at 20% 25%, #232730 0%, #0d0e12 45%, #060607 100%)",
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
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "54px",
                height: "54px",
                borderRadius: "9999px",
                border: "2px solid rgba(255,255,255,0.22)",
                background: "rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "26px",
              }}
            >
              <svg
                width="26"
                height="26"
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
                fontSize: "30px",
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
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(255,255,255,0.06)",
              fontSize: "18px",
              letterSpacing: "0.22em",
              color: "#d4d4d8",
            }}
          >
            35MM ANALOG
          </div>
        </div>

        {/* Center headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "76px",
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Anı çek, filmi kilitle, zamanı gelince yıka.
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.4,
              color: "#a1a1aa",
            }}
          >
            Uygulama yok, hesap yok. Tek linkle herkes katılsın; 35mm analog
            kareler belirlediğin saatte hep birlikte açılsın.
          </div>
        </div>

        {/* Bottom footer bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", gap: "14px" }}>
            {["KODAK GOLD 200", "PORTRA 400", "ILFORD HP5", "SUPER 8"].map(
              (tag) => (
                <div
                  key={tag}
                  style={{
                    display: "flex",
                    padding: "8px 16px",
                    borderRadius: "9999px",
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "rgba(255,255,255,0.05)",
                    fontSize: "15px",
                    letterSpacing: "0.14em",
                    color: "#e4e4e7",
                  }}
                >
                  {tag}
                </div>
              )
            )}
          </div>
          <div
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: "#ffffff",
              letterSpacing: "0.02em",
            }}
          >
            kapsulcam.com.tr
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
