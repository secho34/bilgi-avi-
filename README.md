# 🦉 Bilgi Avı — Türkçe Bilgi Yarışması

Tek koddan **iOS (App Store)** ve **Android (Google Play)** uygulaması çıkan bir bilgi yarışması oyunu.
HTML5 ile yazıldı, [Capacitor](https://capacitorjs.com) ile yerel uygulamaya dönüştürülüyor.

## Oyun özellikleri
- **10 kategori, 375 soru** (3 tanesi altınla açılan paket: 🎬 Film & Dizi, 🏳️ Bayraklar, 🌟 Ünlüler). Ücretsiz kategoriler: Genel Kültür, Coğrafya, Tarih, Bilim, Spor, 🎵 Müzik, ⚽ Futbol Kulüpleri. Ayrıca hepsini karıştıran bir mod var.
- Her turda 10 soru sorulur, her soru için 15 saniye süre vardır. Oyun önce daha önce görülmemiş soruları sorar, böylece tekrar azalır.
- **Puan:** Doğru cevap 100 puan getirir, artan her saniye için +10 eklenir. Üst üste 3 doğrudan sonra her doğruya +50 seri bonusu verilir.
- **3 joker:** ✂️ Yarı yarıya, ⏱️ +10 saniye, ⏭️ Pas geç. Her biri turda bir kez ücretsizdir. Sonrasında 🎬 reklam izleyerek ya da 🪙 30 altınla tekrar kullanılabilir.
- **🪙 Altın ekonomisi:** Turlardan, görevlerden ve başarımlardan altın kazanılır. Altınla joker alınır. Başlangıçta 100 altın hediye edilir.
- **🎯 Günlük görevler:** Her gün 3 yeni görev gelir, 3'ü bitince bonus sandık açılır. Gece yarısı yenilenir.
- **🏆 16 başarım:** Kalıcı hedeflerdir, her biri altın ödülü verir.
- **🎬 Ödüllü reklamlar (AdMob):**
  1. Tur sonunda kazanılan altını 2 katına çıkarma
  2. Kullanılmış bir jokeri geri alma (turda 1 kez)
  3. Görevler ekranında +25 altın (günde 3 kez)

  Reklam yalnızca oyuncu isterse açılır. Zorla gösterilen reklam yok, bu da oyuncuların yorumlarına iyi yansır.
- Ses efektleri, titreşim, rekorlar, çentikli ekran desteği. Uygulama arka plana alınınca süre durur.

## Klasör yapısı
```
www/index.html        → Ekranlar (HTML)
www/css/style.css     → Görünüm
www/js/questions.js   → Soru bankası  ← YENİ SORU BURAYA EKLENİR
www/js/game.js        → Oyun akışı, jokerler, ekranlar
www/js/progress.js    → Altın, günlük görevler, başarımlar
www/js/ads.js         → AdMob ödüllü reklamlar  ← REKLAM KİMLİKLERİ BURADA
assets/               → İkon ve açılış ekranı kaynak görselleri
android/  ios/        → Android Studio ve Xcode projeleri
gizlilik.html         → Gizlilik politikası
```

## Soru eklemek
`www/js/questions.js` dosyasında ilgili kategoriye şu formatta satır ekle. **İlk cevap her zaman doğru olandır.** Oyun cevapları kendisi karıştırır.
```js
{ q: "Soru metni?", a: ["Doğru cevap", "Yanlış 1", "Yanlış 2", "Yanlış 3"] },
```
Yeni kategori eklemek için `CATEGORIES` listesine bir satır, `QUESTIONS` içine de aynı `id` ile bir liste ekle.
> Her değişiklikten sonra `npx cap sync` çalıştır.

## Görev, başarım ve ekonomi ayarları
- Görev listesi, ödüller ve günlük reklam hakkı: `www/js/progress.js` dosyasındaki `QUEST_POOL`, `AD_COINS`, `AD_DAILY_LIMIT` ve `ACHIEVEMENTS`.
- Joker fiyatı (`JOKER_PRICE`) ve tur sonu altın formülü: `www/js/game.js`.
- Soru paketi fiyatları: `www/js/questions.js` → `PREMIUM_CATEGORIES`. Satın alma ürünleri: `www/js/iap.js`.

## Kurulum (bir kez)
1. [Node.js](https://nodejs.org) LTS sürümünü kur.
2. Proje klasöründe `npm install` çalıştır.
3. Tarayıcıda test etmek için `npm run serve` çalıştır ve http://localhost:8080 adresini aç. Tarayıcıda reklamlar 5 saniyelik bir **simülasyon** olarak görünür.

---

## 🛒 Uygulama içi satın almalar
Kod: `www/js/iap.js` (eklenti: `@capgo/native-purchases`). Ürünler mağazalarda **aynı kimliklerle** oluşturulmalı:

| Ürün kimliği | Google Play türü | App Store türü | Verdiği | Önerilen fiyat |
|---|---|---|---|---|
| `baslangic_paketi` | Tek seferlik ürün | Consumable (Tüketilebilir) | 1.500 altın (oyunda 1 kez gösterilir) | 14,99 ₺ |
| `altin_500` | Tek seferlik ürün | Consumable | 500 altın | 19,99 ₺ |
| `altin_1500` | Tek seferlik ürün | Consumable | 1.500 altın | 49,99 ₺ |
| `altin_5000` | Tek seferlik ürün | Consumable | 5.000 altın | 129,99 ₺ |
| `vip` | Tek seferlik ürün | Non-Consumable (Tüketilemez) | VIP: 2 kat altın, ücretsiz ekstra joker, reklamsız ödüller | 79,99 ₺ |

**Google Play:**
1. Play Console → Ayarlar → **Ödeme profili** oluştur (banka hesabı, vergi bilgisi).
2. Ürün oluşturabilmek için önce **satın alma izni içeren bir sürüm** yüklenmiş olmalı. 1.1.0 sürümünde bu izin var.
3. Uygulama → **Para kazanma → Ürünler → Uygulama içi ürünler → Ürün oluştur**. Yukarıdaki kimlikleri ve fiyatları gir, ürünleri **Etkinleştir**.
4. Test: Ayarlar → **Lisans testi** bölümüne kendi Gmail adresini ekle. Test satın almaları ücretsizdir.

**App Store:**
1. App Store Connect → **İş (Business) / Anlaşmalar** → "Paid Apps" anlaşmasını imzala, banka ve vergi bilgilerini gir.
2. Uygulama → **Uygulama İçi Satın Almalar** → (+) ile ürünleri oluştur; her birine ad, açıklama, fiyat ve **inceleme ekran görüntüsü** (mağaza ekranından bir görüntü) ekle.
3. İlk ürünler, uygulamanın bir sürümüyle **birlikte** incelemeye gönderilir (sürüm sayfasında "Uygulama İçi Satın Almalar" bölümünden ekle).
4. TestFlight'tan yapılan satın almalar ücretsizdir (sandbox).

Fiyatı değiştirmek için kod değişmez, sadece mağaza panelinden fiyat güncellenir. Oyun fiyatı mağazadan okur.

## 💰 AdMob kurulumu (para kazanmak için)
Şu an projede Google'ın resmi **test** reklam kimlikleri var. Test kimlikleri para kazandırmaz ama güvenle test edilebilir.

> ⚠️ **Kendi gerçek reklamlarına kendin tıklama, onları kendin izleme.** Google bunu sahtekârlık sayar ve hesabını kapatabilir. Test ederken her zaman test modunu kullan.

1. [admob.google.com](https://admob.google.com) adresinden hesap aç ve ödeme bilgilerini gir.
2. **Uygulamalar → Uygulama ekle** bölümünden Android ve iOS için ayrı ayrı uygulama oluştur. Her birinin **Uygulama kimliği** (`ca-app-pub-XXXX~YYYY`) olur.
3. Her uygulamada **Reklam birimi → Ödüllü** türünde bir birim oluştur. Her birimin **reklam birimi kimliği** (`ca-app-pub-XXXX/ZZZZ`) olur.
4. Kimlikleri şu dosyalara yaz:
   | Ne | Nereye |
   |---|---|
   | Android uygulama kimliği | `android/app/src/main/AndroidManifest.xml` → `APPLICATION_ID` |
   | iOS uygulama kimliği | `ios/App/App/Info.plist` → `GADApplicationIdentifier` |
   | İki ödüllü birim kimliği | `www/js/ads.js` → `REWARDED_IDS` |
5. Mağazaya göndermeden önce `www/js/ads.js` içindeki `TEST_MODE` değerini `false` yap ve `npx cap sync` çalıştır.
6. AdMob panelinde **Gizlilik ve mesajlaşma** bölümünden **GDPR (Avrupa) onay mesajını** oluştur. Oyun bu formu Avrupa'daki oyunculara otomatik gösterir.
7. Uygulama mağazada yayınlanınca AdMob'da uygulamayı mağaza sayfasına bağla. Gerçek reklamlar ancak bundan sonra tam olarak dolar.
8. AdMob ayrıca `app-ads.txt` dosyası ister. Bu dosyayı bir web sitesinde (GitHub Pages olabilir) yayınlayıp site adresini mağaza sayfasına yazman gerekir. AdMob panelindeki talimatları izle.

**iOS notu:** iOS'ta oyuncuya bir kez "Takip izni" (ATT) sorulur, izin metni `Info.plist` dosyasında. Google ayrıca `Info.plist` içine kendi **SKAdNetwork listesinin** tamamının eklenmesini önerir. Projede yalnızca Google'ın ana kimliği var; tam listeyi AdMob'un iOS kurulum belgesinden ekleyebilirsin.

---

## 📱 Sadece telefonla yayınlama
- **Android dosyası hazır:** `android/app/build/outputs/bundle/release/app-release.aab` (imzalı, sürüm 1.1.0 / kod 2). Bir sonraki sürümde `android/app/build.gradle` içinde `versionCode` değerini artırıp yeniden derlemek gerekir.
- **İmza anahtarı:** `imza/` klasöründe. Bu klasör projeyle birlikte paylaşılmaz, ayrıca yedekle.
- **iOS:** `codemagic.yaml` ile Codemagic bulutunda Mac olmadan derlenir. Proje bir GitHub deposuna yüklenmeli; Codemagic'e App Store Connect API anahtarı `BilgiAviASC` adıyla eklenmeli.
- **Mağaza metinleri ve görseller:** `magaza/` klasöründe.

## 🤖 Google Play'de yayınlama
**Gerekenler:** [Android Studio](https://developer.android.com/studio) ve [Google Play Console](https://play.google.com/console) hesabı (bir kerelik 25 $).

1. `npx cap sync android` ve ardından `npx cap open android` çalıştır.
2. Telefonunu USB ile bağla ve ▶️ **Run** düğmesine bas. Test reklamları "Test Ad" etiketiyle görünür.
3. **Build → Generate Signed App Bundle / APK → Android App Bundle** ile yayın dosyasını oluştur.
   ⚠️ Oluşturduğun **keystore** dosyasını ve şifresini **kaybetme**, yedekle. Kaybedersen uygulamayı güncelleyemezsin.
4. Play Console'da uygulamayı oluştur ve `.aab` dosyasını yükle.
5. ⚠️ Yeni kişisel hesaplarda yayından önce **kapalı testte en az 12 test kullanıcısı 14 gün boyunca** uygulamaya katılmış olmalı.
6. Formlar (reklam olduğu için önemli):
   - **Reklamlar:** "Uygulamam reklam içeriyor → **Evet**".
   - **Reklam kimliği:** "Uygulamam reklam kimliği kullanıyor → **Evet**", amaç olarak **Reklam veya pazarlama** seç.
   - **Veri güvenliği:** "Cihaz veya diğer kimlikler" (reklam kimliği) toplanıyor ve **reklam amacıyla** paylaşılıyor. Ayrıca AdMob tarafından "Uygulama etkileşimleri" ve "Kilitlenme günlükleri" toplanır. Google'ın güncel "AdMob veri açıklaması" sayfasına göre doldur.
   - **İçerik derecelendirmesi:** Anketi doldur.
   - **Hedef kitle:** 13 yaş ve üzeri seç. Çocukları hedeflersen reklam kuralları çok daha sıkılaşır.
   - **Gizlilik politikası URL'si:** `gizlilik.html` dosyasını yayınla ve adresini gir.
7. Mağaza görselleri: 512×512 ikon, 1024×500 tanıtım görseli ve en az 2 ekran görüntüsü.

## 🍎 App Store'da yayınlama
**Gerekenler:** Mac, Xcode ve [Apple Developer Program](https://developer.apple.com/programs/) üyeliği (yıllık 99 $).

1. Mac'te `npm install`, ardından `npx cap sync ios`, ardından `npx cap open ios` çalıştır. Xcode, AdMob paketini (Swift Package) ilk açılışta otomatik indirir.
2. **Signing & Capabilities** sekmesinde **Team** olarak Apple hesabını seç ve ▶️ ile çalıştır.
3. **Product → Archive → Distribute App → App Store Connect** adımlarıyla yükle, önce **TestFlight** ile dene.
4. **App Privacy** formu (reklam olduğu için):
   - **Identifiers → Device ID:** Third-party advertising, kullanıcıyı **takip için kullanılıyor (tracking)**.
   - **Usage Data → Advertising Data** ve **Diagnostics → Crash Data:** Google'ın güncel açıklamasına göre doldur.
5. Yaş derecelendirmesini ve gizlilik politikası URL'sini gir, incelemeye gönder.

---

## Yayınlamadan önce kontrol listesi
- [ ] `capacitor.config.json` içindeki `appId` değerini sana özgü yap (örnek: `com.seninadin.bilgiavi`). **Yayından sonra değiştirilemez.** Değiştirince `android` ve `ios` klasörlerini silip `npx cap add android` / `npx cap add ios` ile yeniden oluştur. Ardından `npm run icons` çalıştır ve AdMob kimliklerini manifest ile Info.plist dosyalarına tekrar ekle.
- [ ] AdMob kimliklerini gir ve `TEST_MODE = false` yap. Bunu yalnızca mağazaya gönderilecek sürümde yap.
- [ ] `gizlilik.html` içindeki e-postayı değiştir ve dosyayı yayınla.
- [ ] Her güncellemede sürüm numarasını artır. Android'de `android/app/build.gradle` içindeki `versionCode` ve `versionName`, iOS'ta Xcode → General → Version / Build.

## Sık kullanılan komutlar
| Komut | Ne yapar |
|---|---|
| `npm run serve` | Oyunu tarayıcıda açar |
| `npx cap sync` | `www` içindeki değişiklikleri Android/iOS projelerine kopyalar |
| `npm run android` / `npm run ios` | Android Studio / Xcode'u açar |
| `npm run icons` | İkon ve açılış ekranlarını yeniden üretir |
