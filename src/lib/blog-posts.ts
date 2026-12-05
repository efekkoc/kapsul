export interface BlogPost {
  slug: string;
  title: string;
  enTitle: string;
  excerpt: string;
  enExcerpt: string;
  category: string;
  enCategory: string;
  readTime: string;
  enReadTime: string;
  date: string;
  enDate: string;
  sections: {
    heading: string;
    enHeading: string;
    body: string;
    enBody: string;
  }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "dugun-fotografi",
    title: "Düğün Fotoğrafı Neden Misafir Gözünden Çekilmeli?",
    enTitle: "Why Wedding Photos Should Be Captured Through Guest Eyes",
    excerpt:
      "Düğününüzün en samimi anlarını 35mm analog estetiğiyle yakalayın. Kapsül ile misafirlerinizin çektiği fotoğraflar sabah hep birlikte yıkanır.",
    enExcerpt:
      "Capture your wedding's most candid moments in 35mm analog style. With Kapsül, every guest photo develops together the next morning.",
    category: "Düğün & Nişan",
    enCategory: "Weddings",
    readTime: "3 dk okuma",
    enReadTime: "3 min read",
    date: "15 Aralık 2024",
    enDate: "Dec 15, 2024",
    sections: [
      {
        heading: "Profesyonel karelerin yanında gerçek anılar",
        enHeading: "Real candid moments alongside pro shots",
        body: "Profesyonel düğün fotoğrafçısı sahneyi ve pozları kusursuz yakalar; ancak masalardaki kahkahaları, pistteki sürpriz dansları ve kulis anlarını en iyi görenler davetlilerinizdir. Eskiden masalara bırakılan tek kullanımlık karton kameraların dijital karşılığı olan Kapsül, bu samimi bakışı telefonlara taşır.",
        enBody:
          "A professional photographer captures the stage flawlessly, but your guests see the table laughs, spontaneous dance-floor moments, and behind-the-scenes joy. Kapsül brings the magic of disposable table cameras directly to their phones.",
      },
      {
        heading: "Uygulama indirme derdi olmadan QR kodla katılım",
        enHeading: "Instant QR code join — zero app downloads",
        body: "Misafirlerden uygulama indirmelerini veya hesap açmalarını istemek katılımı düşürür. Kapsül'de masalara koyacağınız tek bir QR kartı yeterlidir: kamerayı okutan herkes ismini yazıp saniyeler içinde Kodak Gold, Portra 400 veya CineStill 800T tonlarıyla çekime başlar.",
        enBody:
          "Asking guests to install an app or create an account kills participation. With Kapsül, a single table QR card is all you need: guests scan, enter their name, and start shooting in Kodak Gold, Portra 400, or CineStill 800T within seconds.",
      },
      {
        heading: "Ertesi sabah hep birlikte açılan dijital zarf",
        enHeading: "A shared digital envelope revealed the next morning",
        body: "Gece boyunca çekilen tüm kareler sizin belirlediğiniz yıkanma saatine kadar kilitli kalır. Ertesi gün saat 12:00 olduğunda tüm misafirler aynı ortak galeride toplanır; Polaroid destelerini açar, tepki verir ve tüm arşivi tek tıkla ZIP olarak indirebilir.",
        enBody:
          "Every shot stays locked until the reveal time you set. When the roll develops at noon the next day, everyone opens the shared gallery together, flips through Polaroid stacks, reacts, and downloads the full ZIP archive.",
      },
    ],
  },
  {
    slug: "dogum-gunu-fotografi",
    title: "Doğum Günü Partisi İçin 5 Eğlenceli Fotoğraf Fikri",
    enTitle: "5 Fun Disposable Camera Ideas for Birthday Parties",
    excerpt:
      "Doğum günü partinizde herkesin anı yakalamasını sağlamak için Kör Çekim Modu ve Parti Görevleri ile geceyi oyuna dönüştürün.",
    enExcerpt:
      "Turn your birthday party into an unforgettable game with Blind Disposable Mode and Party Photo Challenges.",
    category: "Parti & Kutlama",
    enCategory: "Parties",
    readTime: "3 dk okuma",
    enReadTime: "3 min read",
    date: "5 Aralık 2024",
    enDate: "Dec 5, 2024",
    sections: [
      {
        heading: "1. Kişi başı sınırlı poz hakkıyla her kareyi değerli kılın",
        enHeading: "1. Make every frame count with limited shots per guest",
        body: "Herkese 10 veya 15 poz hakkı verdiğinizde insanlar aynı pozu 20 kez çekmek yerine gerçekten komik ve özel anları bekler. Bu da galeride çöpe atılacak kareler yerine hatırlanacak anılar biriktirir.",
        enBody:
          "Giving each guest 10 or 15 shots stops people from snapping 20 identical selfies and encourages them to wait for genuine, funny, and memorable moments.",
      },
      {
        heading: "2. Parti Görevleri ile buzları kırın",
        enHeading: "2. Break the ice with Party Photo Challenges",
        body: "Kapsül oluştururken 'Masadaki en komik an', 'İlk kadeh' veya 'Gecenin kombini' gibi mini görevler ekleyebilirsiniz. Misafirler kamerada bu görevleri görerek daha yaratıcı kareler yakalar.",
        enBody:
          "Add mini prompts like 'Funniest table moment', 'First toast', or 'Outfit of the night' when creating your capsule. Guests see these prompts right inside the viewfinder.",
      },
      {
        heading: "3. Kör Çekim Modu ve Photo Booth Şeridi",
        enHeading: "3. Blind Mode & 4-Frame Photo Booth Strip",
        body: "Gerçek bir tek kullanımlık makine heyecanı için Kör Mod'u açabilirsiniz; kimse çektiği fotoğrafı yıkanma saatine kadar göremez. Ertesi gün ise en iyi 4 kareyi tek tıkla 4'lü Photo Booth şeridine dönüştürüp Story'de paylaşabilirsiniz.",
        enBody:
          "Enable Blind Mode for true disposable-camera suspense — no previews until reveal time. Next day, export your best 4 shots into a classic vertical Photo Booth strip in one tap.",
      },
    ],
  },
  {
    slug: "fotograf-kabini-alternatifi",
    title: "Etkinliklerde Fotoğraf Kabini (Photo Booth) Alternatifi",
    enTitle: "A Modern Photo Booth Alternative for Events",
    excerpt:
      "Fiziksel fotoğraf kabini kiralamak yerine tek link ve TV projeksiyon ekranıyla tüm mekanı canlı bir 35mm stüdyosuna çevirin.",
    enExcerpt:
      "Skip bulky photo booth rentals — turn your entire venue into a live 35mm studio with a single link and TV projection board.",
    category: "Etkinlik Rehberi",
    enCategory: "Event Guide",
    readTime: "4 dk okuma",
    enReadTime: "4 min read",
    date: "20 Kasım 2024",
    enDate: "Nov 20, 2024",
    sections: [
      {
        heading: "Tek bir köşeye sıkışmadan her yerde çekim",
        enHeading: "Capture everywhere, not just in one corner",
        body: "Klasik fotoğraf kabinleri yüksek kurulum maliyeti gerektirir ve misafirlerin tek bir noktada sıra beklemesine yol açar. Kapsül ile herkesin kendi telefonu 35mm analog bir kameraya dönüşür; çekimler salonun her köşesinde devam eder.",
        enBody:
          "Traditional photo booths are expensive to rent and force guests to wait in line at one corner. With Kapsül, every guest's phone becomes a 35mm camera across the entire venue.",
      },
      {
        heading: "Canlı Parti Ekranı (TV / Projeksiyon Modu)",
        enHeading: "Live Party Screen (TV / Projector Mode)",
        body: "Mekandaki bir ekranda veya projeksiyonda Canlı Parti Ekranı'nı açtığınızda dev QR kod, canlı katılımcı sayısı ve 'Efe az önce 1 kare yakaladı!' gibi anlık nabız bildirimleri görünür — fotoğraflar ise yıkanma saatine kadar sürpriz kalır.",
        enBody:
          "Open the Live Party TV Screen on any venue display to show a giant QR code, live guest counters, and real-time activity pulses ('Alex just snapped a shot!') while keeping the photos secret until reveal.",
      },
      {
        heading: "Baskı kalitesinde dışa aktarım seçenekleri",
        enHeading: "Print-ready export formats",
        body: "Film yıkandığında elinizde sadece ham fotoğraflar değil; 9:16 Instagram Story kolajları, 4'lü Photo Booth şeritleri, otomatik müzikli Reels videosu ve 35mm karanlık oda kontak baskısı hazır olur.",
        enBody:
          "Once developed, you don't just get raw photos — you can export 9:16 Instagram Story cards, 4-strip Photo Booth prints, auto-synced Reels videos, and 35mm darkroom contact sheets.",
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
