<div align="center">

# 🎞️ Kapsül

### *"Anı çek, filmi kilitle, zamanı gelince yıka."*
**Event-based, mobile-first 35mm disposable camera & shared time-locked photo capsule.**  
No app install. No sign-up. One link or QR code — everyone shoots live, and the entire roll develops together at reveal time.

<p align="center">
  <a href="https://www.kapsulcam.com.tr"><img src="https://img.shields.io/badge/LIVE%20APP-kapsulcam.com.tr-FFFFFF?style=for-the-badge&logo=vercel&logoColor=000000" alt="Live App" /></a>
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
        <br /><sub><b>2. Instant Link, Party QR Code & Calendar Reminder</b></sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="50%">
        <img src="docs/screenshots/desktop-camera.png" alt="Kapsül Desktop Camera Viewfinder" width="100%" />
        <br /><sub><b>3. Live 35mm Viewfinder, 5 Analog Stocks & Super 8 Video</b></sub>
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

### 1. Zero-Friction Event Capsules
- **Instant Creation:** Set event title, host name, per-guest shot limit (`5 / 10 / 15 / 20`), reveal time presets (`Yarın 12:00`, `6 Saat Sonra`, `12 Saat Sonra`, or custom date/time stepper), and an **optional 4-digit PIN lock**.
- **Party Sharing:** One-tap WhatsApp invite, copyable link, live **Party QR Code**, and native **`.ics` Calendar Reminder** so guests get notified the exact minute the film develops.
- **Device History (`Kapsüllerim`):** Locally persisted history of created and joined capsules without requiring accounts or logins.

### 2. Tactile 35mm Disposable Camera & Super 8 Video
- **Live Camera Only:** Direct `getUserMedia` viewfinder — **no gallery uploads**, keeping every frame authentic to the moment.
- **5 Real Analog Film Stocks (Client-Side Canvas Pipeline):**
  - `GOLD` — **Kodak Gold 200** (warm golden highlights, classic 35mm grain & retro glowing date stamp)
  - `PORTRA` — **Kodak Portra 400** (soft editorial skin tones & balanced contrast)
  - `B&W` — **Ilford HP5** (high-contrast monochrome film grain)
  - `800T` — **CineStill 800T** (tungsten night halation & cool cinema shadows)
  - `SIZINTI` — **35mm Light Leak** (authentic warm analog light leak overlay)
- **Super 8 Video Mode (`8sn`):** Capture 8-second retro video clips (`video/mp4` on iOS Safari, `video/webm` on Chrome/Android).
- **Precision Camera Controls:** Apple-style expandable arc zoom wheel (`1.0x – 4.0x` / `24MM – 96MM`) with hardware zoom detection, pinch-to-zoom, rear LED torch & front warm screen selfie flash, Web Audio mechanical shutter + film advance sound, and automatic single-camera flip hiding on desktop.
- **Optimistic Zero-Latency Approval:** Preview each frame (`Tekrar Çek` without spending a shot vs. `Zarfa Gönder`), with instant iOS-style corner docking animation and background upload.
- **Host-Only Darkroom Controls:** Verified via per-capsule `hostToken` to trigger **early film reveal (`Filmi Şimdi Yıka`)** or **extend deadline (`+2 Saat Uzat`)**.

### 3. Darkroom Reveal, Polaroids & Social Exports
- **Film Envelope Unboxing Ritual:** Full-screen 35mm film envelope animation with Canvas confetti reveal when `now >= reveal_at`.
- **Interactive Physical Polaroids:** Tilted, taped Polaroid cards with guest filters, per-guest serialized emoji reactions (`❤️`, `🔥`, `😂`), and author memory captions.
- **Darkroom Lab Report:** Automatic event summary featuring total shots, participant count, first/last capture timestamps, *"Gecenin Fotoğrafçısı"* MVP, and most-liked frame spotlight.
- **2K Lossless Story Maker (`1440×2560` PNG):** Pick 1–6 photos, choose from 3 editorial templates (`Polaroid`, `Film Şeridi`, `Dergi`) with live 9:16 preview, and save straight to Photos via Web Share API.
- **Gecenin Reels'i (9:16 Video Recap):** Client-side Canvas + `MediaRecorder` slideshow export with Ken Burns motion and 35mm flash transitions.
- **Bulk Export:** Native iOS/Android Save to Photos or full-roll `.zip` archive download.

---

## 🏗️ Architecture & Security

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS v4, Monochrome Editorial Glass UI, 720p Ping-Pong Bokeh Ambient Loop |
| **Database** | Supabase PostgreSQL with Row Level Security (RLS) & atomic DB trigger (`trg_enforce_photo_constraints`) |
| **Media Storage** | 3-tier hybrid storage adapter (Cloudflare R2 → Supabase Private Storage Bucket → Local dev fallback) with short-lived signed URLs |
| **Time-Lock Enforcement** | Server-side UTC timestamp validation; photo URLs are **never** exposed before `reveal_at` |
| **Client-Side Media Engine** | HTML5 Canvas 35mm film processor, Web Audio API shutter synth, `MediaRecorder`, `JSZip`, QR generator |
| **Deployment & SEO** | Vercel Production (`https://www.kapsulcam.com.tr`), dynamic `sitemap.xml`, `robots.txt`, Open Graph & JSON-LD |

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
