<div align="center">

# 🎞️ Kapsül

### *"Anı çek, filmi kilitle, zamanı gelince yıka."*
**Event-based, mobile-first 35mm disposable camera & shared time-locked photo capsule.**  
No app install. No sign-up. One link or QR code — everyone shoots live, and the entire roll develops together at reveal time.

<p align="center">
  <a href="https://www.kapsulcam.com.tr"><img src="https://img.shields.io/badge/LIVE%20APP-kapsulcam.com.tr-FFFFFF?style=for-the-badge&logo=vercel&logoColor=000000" alt="Live App" /></a>
  <a href="https://instagram.com/kapsulcam"><img src="https://img.shields.io/badge/Instagram-@kapsulcam-18181B?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram" /></a>
  <a href="https://x.com/kapsulcam"><img src="https://img.shields.io/badge/X-@kapsulcam-18181B?style=for-the-badge&logo=x&logoColor=white" alt="X" /></a>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
</p>

</div>

---

## ✨ Visual Showcase

### 💻 Desktop Experience
<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/desktop-home.jpg" alt="Kapsül Desktop Home" width="100%" />
        <br /><sub><b>1. Capsule Creation & Monochrome Editorial UI</b></sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/screenshots/desktop-share.jpg" alt="Kapsül Desktop Share & QR" width="100%" />
        <br /><sub><b>2. Instant Link, Party QR Code & Printable A5 Table Card</b></sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/desktop-camera.png" alt="Kapsül Desktop Camera Viewfinder" width="100%" />
        <br /><sub><b>3. 60fps 35mm Viewfinder, 5 Analog Stocks & Super 8 Video</b></sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/screenshots/desktop-gallery.jpg" alt="Kapsül Desktop Developed Roll" width="100%" />
        <br /><sub><b>4. Time-Locked Darkroom Reveal & Shared Roll</b></sub>
      </td>
    </tr>
  </table>
</div>

### 📱 Mobile Experience (iOS & Android PWA)
<div align="center">
  <table>
    <tr>
      <td align="center" width="25%">
        <img src="docs/screenshots/mobile-home.jpg" alt="Kapsül Mobile Home" width="100%" />
        <br /><sub><b>Create Capsule</b></sub>
      </td>
      <td align="center" width="25%">
        <img src="docs/screenshots/mobile-share.jpg" alt="Kapsül Mobile Share & QR" width="100%" />
        <br /><sub><b>Share & QR Invite</b></sub>
      </td>
      <td align="center" width="25%">
        <img src="docs/screenshots/mobile-camera.png" alt="Kapsül Mobile 35mm Camera" width="100%" />
        <br /><sub><b>35mm Viewfinder</b></sub>
      </td>
      <td align="center" width="25%">
        <img src="docs/screenshots/mobile-gallery.jpg" alt="Kapsül Mobile Revealed Roll" width="100%" />
        <br /><sub><b>Developed Roll</b></sub>
      </td>
    </tr>
  </table>
</div>

---

## 🚀 Key Features

### 1. Zero-Friction Event Capsules & Sharing
- **Instant Creation:** Event title, host name, per-guest shot limit (`5 / 10 / 15 / 20`), reveal time presets (`Yarın 12:00`, `6 Saat Sonra`, `12 Saat Sonra`, or custom 1-by-1 date/time stepper), and **optional 4-digit PIN lock**.
- **Dynamic WhatsApp / Social OG Cards:** Every `/c/[slug]` link generates a custom `1200×630` Monochrome Editorial preview image featuring the event title, host name, shot limit, and reveal time.
- **Printable A5 QR Table Card (`1240×1754` PNG) & Live Party TV Screen (`/c/[slug]/tv`):** One-click printable wedding/party poster plus a dedicated live kiosk/TV screen showing a giant QR code, countdown, and real-time shot counter during the event.
- **Party Sharing, Join by Code & PWA:** One-tap WhatsApp invite, **Join with Capsule Code** on the home screen, native `.ics` calendar reminder, `Kapsüllerim` device history, `TR / EN` instant language switcher, and full **iOS/Android PWA** install guide with custom PNG app icons.

### 2. 60fps 35mm Disposable Camera, Double Exposure & Offline Mode
- **Live Camera Only (60fps GPU Viewfinder):** Direct `getUserMedia` viewfinder — **no gallery uploads**, keeping every frame authentic to the moment.
- **5 Optical Analog Film Stocks:**
  - `GOLD` — **Kodak Gold 200** (warm golden highlights, amber glow & retro date stamp)
  - `PORTRA` — **Kodak Portra 400** (editorial matte blacks & creamy pastel skin tones)
  - `B&W` — **Ilford HP5 Plus** (high-contrast silver monochrome grain)
  - `800T` — **CineStill 800T** (tungsten cyan shadows & red-orange halation)
  - `SIZINTI` — **35mm Işık Sızıntısı** (authentic warm analog light leak)
- **35mm Double Exposure (`ÇİFT POZ / 2X`):** Shoot frame 1 (displayed as a translucent viewfinder ghost), compose frame 2 on top, and blend both into a single artistic 35mm frame (uses only 1 shot).
- **Super 8 Video (`8sn`) & Pro Controls:** 8-second video clips (`video/mp4` / `video/webm`), **`4:3` / `1:1` / `9:16` Aspect Ratio** framing, **Retro Date Stamp (`ON/OFF`)**, Apple-style `1.0x–4.0x` arc zoom wheel (`24MM–96MM`), pinch-to-zoom, tap-to-focus reticle, **iPhone-style Sun EV exposure slider (`-2.0` to `+2.0`)**, **3s / 10s Self-Timer**, `3×3` grid, rear LED torch & front warm screen selfie flash, Web Audio shutter sound, and `Space` / Volume key shutter support.
- **Offline IndexedDB Queue:** Captures taken in clubs, basements, or festivals without signal are safely queued in IndexedDB and auto-uploaded the instant connectivity returns.
- **Host Live Dashboard & Lock Screen:** Live roll counter (`X kişi · Y poz`), interactive **"Shake Darkroom Envelope"** waiting experience when shots run out, and host-only controls to view **live per-guest shot counts**, trigger **early reveal**, **extend +2 hours**, or **permanently delete** the capsule.

### 3. Darkroom Reveal, Voice Memories, TV Mode & Exports
- **Film Envelope Unboxing Ritual:** Full-screen 35mm film envelope animation with Canvas silver confetti burst when `now >= reveal_at`.
- **Interactive Physical Polaroids + Voice Memory Notes:** Tilted, taped Polaroid cards with guest filters, serialized emoji reactions (`❤️`, `🔥`, `😂`), author captions, and **8-second Voice Memory Notes (`🎙️`)** playable directly on each Polaroid.
- **Host Photo Moderation:** Hosts can remove unwanted/accidental frames individually from the revealed gallery and storage.
- **Fullscreen TV / Cinema Slideshow:** Auto-advancing dark cinema slideshow player with blurred ambient backdrop, progress bar, video playback, keyboard shortcuts, and fullscreen mode for living-room TVs & projectors.
- **Darkroom Lab Report & Exports:** Event MVP stats, **2K Lossless Story Maker (`1440×2560` PNG)** with 3 templates & single-photo Lightbox Story export, **Gecenin Reels'i (9:16 video recap)**, **35mm Darkroom Contact Sheet (`1600px` sprocketed film strip poster)**, and native Save to Photos / `.zip` archive download.

---

## 🏗️ Architecture & Security

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, Monochrome Editorial Glass UI, 720p Ping-Pong Bokeh Ambient Loop |
| **Database** | Supabase PostgreSQL with Row Level Security (RLS) & atomic DB trigger (`trg_enforce_photo_constraints`) |
| **Media Storage** | 3-tier hybrid storage adapter (Cloudflare R2 → Supabase Private Storage Bucket → Local dev fallback) with short-lived signed URLs for photos, videos & voice notes |
| **Offline Resilience** | IndexedDB persistent shot queue with automatic online sync |
| **Client-Side Media Engine** | HTML5 Canvas 35mm film processor & double exposure compositor, Web Audio API shutter synth, `MediaRecorder`, `JSZip`, QR & Contact Sheet generators |
| **API & PIN Security** | IP-based API rate limiting (`verify-pin`, `capsules`, `upload-url`, `photos`), HMAC-SHA256 signed `HttpOnly` PIN access cookies, and `noindex` privacy isolation on `/c/[slug]` |
| **Deployment, A11y & SEO** | Vercel Production (`https://www.kapsulcam.com.tr`), pinch-zoom & `prefers-reduced-motion` support, dynamic OG images, `sitemap.xml`, `robots.txt` & JSON-LD (`WebApplication`, `FAQPage`) |

---

## 🛠️ Local Development

```bash
# 1. Clone the repository
git clone https://github.com/efekkoc/kapsul.git
cd kapsul

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Add your NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and optional R2 credentials

# 4. Run the development server
npm run dev
```

Open `http://localhost:3000` in your browser.  
*(Without Supabase credentials, Kapsül automatically falls back to its local JSON & disk storage mode for instant local testing.)*

---

<div align="center">
  <sub>Designed & engineered by <a href="https://github.com/efekkoc"><b>@efekkoc</b></a> · Live at <a href="https://www.kapsulcam.com.tr"><b>kapsulcam.com.tr</b></a></sub>
</div>
