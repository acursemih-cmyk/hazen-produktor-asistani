# Hazen Prodüktör Asistanı

Android + bilgisayar uyumlu, kurulabilir PWA tabanlı kontrollü içerik üretim paneli.

## Neler çalışıyor?

- Mobil ve masaüstü uyumlu arayüz.
- Haftada 5 Reels için ilk hafta içerik planı.
- İçerik fikirleri, senaryo editörü, yerel taslak arşivi.
- Taslak / onay bekliyor / onaylandı durumları.
- Markdown senaryo dışa aktarma.
- OpenAI API bağlandığında Türkçe senaryo üretimi.
- OpenAI TTS bağlandığında Türkçe erkek anlatıcı sesi (ses seçimi modele göre değişebilir).
- Video/görsel dosyasını yerel proje klasörüne yükleme.
- Manuel performans verisi girişi ve temel etkileşim hesabı.
- Instagram Graph API için açık onay kontrolü bulunan Reels yayınlama uç noktası.

## Gereksinimler

- Node.js 20 veya üzeri
- OpenAI API anahtarı (AI senaryo ve ses için)
- Instagram yayınlama için profesyonel Instagram hesabı, Meta geliştirici uygulaması ve gerekli Graph API izinleri

## Bilgisayarda çalıştırma

1. ZIP'i klasöre çıkar.
2. Bu klasörde terminal aç.
3. `npm install` çalıştır.
4. `.env.example` dosyasını `.env` olarak kopyala.
5. `.env` içindeki `OPENAI_API_KEY` alanına kendi anahtarını gir.
6. `npm start` çalıştır.
7. Tarayıcıdan `http://localhost:3000` adresini aç.

Windows PowerShell'de:
```powershell
Copy-Item .env.example .env
npm install
npm start
```

macOS/Linux:
```bash
cp .env.example .env
npm install
npm start
```

## Android'e kurma

Uygulamayı bir HTTPS sunucusuna dağıt. Android Chrome'da siteyi açıp menüden **Uygulamayı yükle / Ana ekrana ekle** seçeneğini kullan. Sadece bilgisayarında `localhost` üzerinden çalıştırmak, başka telefondan erişim sağlamaz.

## Instagram bağlantısı – önemli

Instagram Graph API yayınlama akışı:
- Profesyonel Instagram hesabı (Creator veya Business) ve Meta tarafında uygun uygulama/izinler gerekir.
- `.env` dosyasına `META_ACCESS_TOKEN` ve `INSTAGRAM_USER_ID` girilir.
- `/api/instagram/publish` uç noktası `approved: true` şartı uygular ve ikinci bir tarayıcı onayı ister.
- `videoUrl`, Meta sunucularının erişebildiği herkese açık HTTPS URL olmalıdır. Bu proje yerel dosyaları otomatik olarak internete yükleyen bir CDN/depolama servisi içermez. S3, Cloudinary veya benzeri güvenli bir depolama servisi eklenmelidir.
- Meta API sürümü/izinleri ve hesap uygunluğu zamanla değişebilir; canlıya almadan önce Meta'nın güncel Instagram Platform belgelerini kontrol et.

## Bilinçli olarak henüz tamamlanmamış kısımlar

Bu teslim, çalışan bir uygulama iskeleti ve içerik iş akışıdır; tek tıkla profesyonel video montajı, otomatik yayın takvimi, Instagram Insights verilerinin otomatik çekilmesi ve bulut depolama entegrasyonu henüz ekli değildir. Görsel yükleme dosyayı sunucunun `uploads/` klasörüne alır; videoyu kendiliğinden 9:16 MP4'e dönüştürmez. Bunlar için FFmpeg ve depolama/analitik servisleri eklenmelidir.

## Güvenlik

- `.env` dosyasını kimseyle paylaşma ve GitHub'a yükleme.
- Gerçek API anahtarlarını frontend dosyalarına yazma.
- Bu başlangıç sürümünde kullanıcı girişi/çok kullanıcılı yetkilendirme yoktur; herkese açık internete koymadan önce kimlik doğrulama, HTTPS, oran sınırlama ve güvenli dosya saklama ekle.
