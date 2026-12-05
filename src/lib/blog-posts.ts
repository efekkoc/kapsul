export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  date: string;
  sections: {
    heading: string;
    body: string;
  }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "dugun-fotografi",
    title: "Düğün Fotoğrafı Neden Misafir Gözünden Çekilmeli?",
    excerpt:
      "Düğününüzün en samimi anlarını 35mm analog estetiğiyle yakalayın. Kapsül ile misafirlerinizin çektiği fotoğraflar sabah hep birlikte yıkanır.",
    category: "Düğün & Nişan",
    readTime: "3 dk okuma",
    date: "15 Aralık 2024",
    sections: [
      {
        heading: "Profesyonel karelerin yanında gerçek anılar",
        body: "Profesyonel düğün fotoğrafçısı sahneyi ve pozları kusursuz yakalar; ancak masalardaki kahkahaları, pistteki sürpriz dansları ve kulis anlarını en iyi görenler davetlilerinizdir. Eskiden masalara bırakılan tek kullanımlık karton kameraların dijital karşılığı olan Kapsül, bu samimi bakışı telefonlara taşır.",
      },
      {
        heading: "Uygulama indirme derdi olmadan QR kodla katılım",
        body: "Misafirlerden uygulama indirmelerini veya hesap açmalarını istemek katılımı düşürür. Kapsül'de masalara koyacağınız tek bir QR kartı yeterlidir: kamerayı okutan herkes ismini yazıp saniyeler içinde Kodak Gold, Portra 400 veya CineStill 800T tonlarıyla çekime başlar.",
      },
      {
        heading: "Ertesi sabah hep birlikte açılan dijital zarf",
        body: "Gece boyunca çekilen tüm kareler sizin belirlediğiniz yıkanma saatine kadar kilitli kalır. Ertesi gün saat 12:00 olduğunda tüm misafirler aynı ortak galeride toplanır; Polaroid destelerini açar, tepki verir ve tüm arşivi tek tıkla ZIP olarak indirebilir.",
      },
    ],
  },
  {
    slug: "dogum-gunu-fotografi",
    title: "Doğum Günü Partisi İçin 5 Eğlenceli Fotoğraf Fikri",
    excerpt:
      "Doğum günü partinizde herkesin anı yakalamasını sağlamak için Kör Çekim Modu ve Parti Görevleri ile geceyi oyuna dönüştürün.",
    category: "Parti & Kutlama",
    readTime: "3 dk okuma",
    date: "5 Aralık 2024",
    sections: [
      {
        heading: "1. Kişi başı sınırlı poz hakkıyla her kareyi değerli kılın",
        body: "Herkese 10 veya 15 poz hakkı verdiğinizde insanlar aynı pozu 20 kez çekmek yerine gerçekten komik ve özel anları bekler. Bu da galeride çöpe atılacak kareler yerine hatırlanacak anılar biriktirir.",
      },
      {
        heading: "2. Parti Görevleri ile buzları kırın",
        body: "Kapsül oluştururken 'Masadaki en komik an', 'İlk kadeh' veya 'Gecenin kombini' gibi mini görevler ekleyebilirsiniz. Misafirler kamerada bu görevleri görerek daha yaratıcı kareler yakalar.",
      },
      {
        heading: "3. Kör Çekim Modu ve Photo Booth Şeridi",
        body: "Gerçek bir tek kullanımlık makine heyecanı için Kör Mod'u açabilirsiniz; kimse çektiği fotoğrafı yıkanma saatine kadar göremez. Ertesi gün ise en iyi 4 kareyi tek tıkla 4'lü Photo Booth şeridine dönüştürüp Story'de paylaşabilirsiniz.",
      },
    ],
  },
  {
    slug: "fotograf-kabini-alternatifi",
    title: "Etkinliklerde Fotoğraf Kabini (Photo Booth) Alternatifi",
    excerpt:
      "Fiziksel fotoğraf kabini kiralamak yerine tek link ve TV projeksiyon ekranıyla tüm mekanı canlı bir 35mm stüdyosuna çevirin.",
    category: "Etkinlik Rehberi",
    readTime: "4 dk okuma",
    date: "20 Kasım 2024",
    sections: [
      {
        heading: "Tek bir köşeye sıkışmadan her yerde çekim",
        body: "Klasik fotoğraf kabinleri yüksek kurulum maliyeti gerektirir ve misafirlerin tek bir noktada sıra beklemesine yol açar. Kapsül ile herkesin kendi telefonu 35mm analog bir kameraya dönüşür; çekimler salonun her köşesinde devam eder.",
      },
      {
        heading: "Canlı Parti Ekranı (TV / Projeksiyon Modu)",
        body: "Mekandaki bir ekranda veya projeksiyonda Canlı Parti Ekranı'nı açtığınızda dev QR kod, canlı katılımcı sayısı ve 'Efe az önce 1 kare yakaladı!' gibi anlık nabız bildirimleri görünür — fotoğraflar ise yıkanma saatine kadar sürpriz kalır.",
      },
      {
        heading: "Baskı kalitesinde dışa aktarım seçenekleri",
        body: "Film yıkandığında elinizde sadece ham fotoğraflar değil; 9:16 Instagram Story kolajları, 4'lü Photo Booth şeritleri, otomatik müzikli Reels videosu ve 35mm karanlık oda kontak baskısı hazır olur.",
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
