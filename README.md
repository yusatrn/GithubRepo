# RepoZeka — Yapay Zeka Destekli GitHub Proje Keşif ve Zeka Platformu

RepoZeka; geliştiricilerin, girişimcilerin, öğrencilerin ve araştırmacıların binlerce GitHub deposu arasında kaybolmadan değerli açık kaynak projelerini **gerçek zamanlı keşfetmesini**, **yapay zeka ile analiz etmesini**, **0–100 arasında puanlamasını** ve **18 ana kategoride incelemesini** sağlayan Türkçe SaaS platformudur.

## Temel Özellikler

- **Gerçek Zamanlı GitHub Keşif Motoru**: GitHub REST & GraphQL API entegrasyonu, dil, yıldız, fork, konu, lisans, son güncelleme ve terk edilmiş/inaktif depo filtreleme, sıralama ve sayfalama.
- **Doğal Dil Arama (AI Search)**: *"İş süreçlerini otomatikleştiren yapay zeka projeleri bul"* veya *"Yeni başlayanlar için faydalı Python projeleri bul"* gibi Türkçe/İngilizce sorguları akıllı GitHub filtrelerine dönüştürür.
- **Derin Yapay Zeka Analizi**: Gerçek `README.md` dosyası ve GitHub meta verileri üzerinden amaç, çözdüğü problem, faydalar, özellikler, kurulum zorluğu, dokümantasyon/kod kalitesi göstergeleri, bakım durumu, topluluk aktivitesi, artılar/eksiler ve potansiyel risk analizi.
- **Şeffaf 0–100 Puanlama Sistemi**:
  - Kod Kalitesi Göstergeleri: **20 puan**
  - Dokümantasyon: **15 puan**
  - Topluluk Aktivitesi: **15 puan**
  - Bakım ve Güncellemeler: **15 puan**
  - Pratik Kullanışlılık: **20 puan**
  - Güvenlik ve Güvenilirlik Göstergeleri: **15 puan**
  - *Ölçülebilir GitHub metrikleri ile yapay zeka tahminleri arayüzde açıkça ayrılır.*
- **Prompt Injection Koruması**: Depo README ve açıklamaları güvenilmez girdi olarak temizlenir ve XML sınırları içinde izole edilir.
- **18 Otomatik Kategori & Alt Kategoriler**: Yapay Zeka, Makine Öğrenimi, Web Geliştirme, Mobil Geliştirme, Siber Güvenlik, Otomasyon, Geliştirici Araçları, SaaS Projeleri, API'ler, Veri Bilimi, Oyun Geliştirme, Blokzincir, DevOps, UI/UX, Açık Kaynak Araçlar, Eğitim, Üretkenlik ve İş Araçları.
- **Akıllı Keşif, Karşılaştırma ve Arka Plan Kuyruğu**: 2–4 projeyi radar grafiğiyle yan yana karşılaştırma, kişisel notlarla kaydetme, PostgreSQL tabanlı API önbellekleme ve toplu arka plan analiz kuyruğu.

## Teknoloji Yığını

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, `next-themes` (Koyu/Açık Mod)
- **Backend**: Next.js Route Handlers, PostgreSQL, Prisma ORM, GitHub REST & GraphQL API
- **Yapay Zeka**: OpenAI API (yapılandırılmış JSON çıktısı) + `OPENAI_API_KEY` girilmediğinde devreye giren gerçek README/metrik tabanlı yapısal analiz motoru

## Kurulum ve Çalıştırma

1. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```

2. `.env.example` dosyasını `.env` olarak kopyalayıp düzenleyin:
   ```bash
   cp .env.example .env
   ```
   - `DATABASE_URL`: PostgreSQL bağlantı adresi
   - `GITHUB_TOKEN`: (Önerilen) Saatte 5.000 GitHub API isteği ve GraphQL desteği
   - `OPENAI_API_KEY`: (Opsiyonel) OpenAI LLM tabanlı derin analiz ve doğal dil arama

3. Prisma veritabanı şemasını uygulayın:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```

## Kendi Bilgisayarınızdan Tek Komutla Canlı Yayın (Docker + Cloudflare Tunnel)

PostgreSQL veya Node.js kurmanıza gerek kalmadan, bilgisayarınızda [Docker Desktop](https://www.docker.com/products/docker-desktop/) yüklüyse:

1. Sadece yerel kullanım için (veritabanı + site otomatik başlar):
   ```bash
   docker compose up -d --build
   ```
   Site `http://localhost:3000` adresinde hazır olur.

2. **Ücretsiz herkese açık HTTPS linki ile canlı yayın yapmak için:**
   ```bash
   docker compose --profile tunnel up -d --build
   docker compose logs tunnel
   ```
   Log çıktısında görünen `https://....trycloudflare.com` adresini herkesle paylaşabilirsiniz!

*(İsteğe bağlı olarak `.env` dosyasına `GITHUB_TOKEN` ve `OPENAI_API_KEY` ekleyip yeniden başlatabilirsiniz.)*
