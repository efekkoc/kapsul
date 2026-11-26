# Kapsül — Etkinlik Bazlı Tek Kullanımlık Dijital Film Kamerası

**Kapsül**, uygulama indirme veya hesap açma zahmeti olmadan arkadaşlarınla tek bir link üzerinden paylaştığın, 35mm analog film hissiyatlı ve zaman kilitli bir dijital fotoğraf kapsülüdür.

## Mimari Özeti
- **Frontend & API:** Next.js 15 (App Router, TypeScript, Tailwind CSS) — PWA hazır
- **Veritabanı:** Supabase (PostgreSQL) — `capsules` ve `photos` tabloları + eşzamanlılık korumalı veritabanı tetikleyicisi (`trg_enforce_photo_constraints`)
- **Görsel Depolama:** Cloudflare R2 (sıfır egress maliyeti) — tarayıcıdan doğrudan kısa ömürlü Presigned PUT URL ile yükleme, yalnızca `server_time >= reveal_at` sonrasında kısa ömürlü Presigned GET URL ile görüntüleme
- **Analog İşleme:** Off-screen HTML5 Canvas üzerinde 35mm Kodak tarzı sıcak renk derecelendirmesi, hafif vinyet, film greni, sağ alt köşede retro turuncu `GG.AA.YYYY` tarih damgası ve ~300–450 KB WebP/JPEG sıkıştırma

---

## Kurulum

### 1. Bağımlılıkları Yükle
```bash
npm install
```

### 2. Supabase Veritabanını Kur
1. Supabase Dashboard → **SQL Editor** ekranını aç.
2. `supabase/schema.sql` dosyasının içeriğini yapıştırıp çalıştır.
3. **Project Settings → API** bölümünden `Project URL` ve `service_role` anahtarını kopyala.

### 3. Cloudflare R2 Bucket ve CORS Ayarı
1. Cloudflare Dashboard → **R2** bölümünde bir bucket oluştur (örn. `kapsul-photos`).
2. **Manage R2 API Tokens** üzerinden Object Read & Write yetkili bir API token oluştur.
3. Bucket → **Settings → CORS Policy** bölümüne aşağıdaki kuralı ekle (tarayıcıdan doğrudan `PUT` yükleme ve ZIP indirirken `GET` erişimi için gereklidir):

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "https://senin-domainin.com"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

### 4. Ortam Değişkenlerini Tanımla
`.env.example` dosyasını `.env.local` olarak kopyala ve kendi değerlerinle doldur:
```bash
cp .env.example .env.local
```

### 5. Geliştirme Sunucusunu Başlat
```bash
npm run dev
```

> **Not:** Mobil cihazlarda `getUserMedia` kamera erişimi yalnızca `localhost` veya **HTTPS** üzerinde çalışır. Telefondan test ederken Vercel/Cloudflare Tunnel veya HTTPS tüneli kullan.
