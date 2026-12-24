# PathoVision — Tıbbi Görüntü Segmentasyon Sistemi

**PathoVision**, medikal görüntüler üzerinde yapay zekâ destekli analiz yapmayı sağlayan uçtan uca bir web uygulamasıdır. Yalnızca bir yapay zekâ modeli geliştirmek yerine; modelin doktorlar tarafından sade bir web arayüzü üzerinden kullanılabildiği, hasta ve randevu takibinin yapılabildiği bütünleşik bir sistem olarak tasarlanmıştır.

---

## 🧠 Model Geliştirme Süreci

PathoVision’da beyin ve böbrek görüntüleri üzerinde sorunlu (patolojik) bölgeleri tespit etmek için **U-Net** ve **U-Net++** yapay zekâ modelleri geliştirilmiştir.

Model geliştirme süreci temel olarak şu aşamalardan oluşmuştur:

1. **Veri Hazırlama:** Medikal görüntüler ve karşılık gelen işaretlemeler (maskeler) eğitim için düzenli hâle getirildi, görüntüler boyut ve kontrast açısından standartlaştırıldı.
2. **Model Eğitimi:** Aynı veriler üzerinde **U-Net** ve **U-Net++** modelleri ayrı ayrı eğitilerek sorunlu bölgeyi ne kadar doğru ayırabildikleri test edildi.
3. **Karşılaştırma ve İyileştirme:** Modellerin doğruluk ve örtüşme başarımı karşılaştırıldı; en kararlı sonuç veren ağırlıklar seçilerek sisteme entegre edildi.
4. **Ölçüm Üretimi:** Model çıktısı olan maske yalnızca görsel olarak değil, patoloji oranı, güven skoru, alan ve çevre gibi sayısal bilgilere dönüştürülerek anlamlı hâle getirildi.

Bu yapı sayesinde farklı modeller sistem içinde bağımsız olarak seçilebilir ve aynı görüntü üzerindeki sonuçları karşılaştırılabilir.

---

## 💻 Web Arayüzü Hakkında

Web arayüzü, teknik bilgisi olmayan kullanıcıların da rahatça işlem yapabileceği sade ve anlaşılır bir düzende hazırlanmıştır:

- **Rolüne Özel Ekranlar:** Yönetici, doktor ve hasta giriş yaptığında yalnızca kendi iş akışına uygun menü ve sayfaları görür.
- **Kolay Görüntü Yükleme ve İnceleme:** Doktor birkaç adımda görüntü yükleyip analizi başlatabilir; sonuçlar özet bilgi kartları hâlinde sunulur.
- **Kaydırıcı (Slider) ile Karşılaştırma:** Orijinal medikal görüntü ile yapay zekânın işaretlediği bölge üst üste bindirilebilir; kaydırıcı yardımıyla iki görüntü arasında yumuşak geçiş yapılabilir.
- **Anlaşılır Bildirimler ve Raporlama:** Önemli işlemler kullanıcıya renkli durum bildirimleriyle iletilir; analiz sonuçlarına doktor notu eklenip yazdırılabilir veya PDF olarak dışa aktarılabilir.

---

## 🔬 Analiz Sonuçları

Bir medikal görüntü analiz edildiğinde ekranda şu bilgiler birlikte gösterilir:

- Orijinal medikal görüntü
- Yapay zekâ tarafından oluşturulan maske görüntüsü
- Orijinal görüntü ile maskenin üst üste bindirilmiş hâli
- Patoloji / tümör yüzdesi
- Güven skoru
- Patolojik alanın büyüklüğü
- Çevre uzunluğu ölçümü
- Kullanılan yapay zekâ modeli
- Analiz tarihi
- Doktor değerlendirmesi

---

## 👥 Kullanıcı Rolleri ve Paneller

PathoVision üç farklı kullanıcı rolü üzerine kuruludur ve her rol yalnızca yetkili olduğu verilere erişebilir.

### 🛡️ Super Admin Paneli
Sistemin genel yönetiminden sorumludur. Bu panel üzerinden:

- Kullanıcı, doktor ve hasta hesapları yönetilir
- Klinik tanımları ve kullanıcı rolleri kontrol edilir
- Sistem genelindeki randevu, analiz ve güvenlik kayıtları takip edilir

### 👨‍⚕️ Doktor Paneli
Sistemin aktif olarak kullanılan ana çalışma alanıdır:

- **Özet Ekranı (Dashboard):** Toplam hasta ve analiz sayısı, tamamlanan/bekleyen analizler ile bugünkü ve yaklaşan randevular tek bakışta görünür.
- **Yeni Analiz:** Hasta TC Kimlik numarası girilir, organ ve yapay zekâ modeli seçilip görüntü yüklenir; analiz sonucu ekrana gelir ve kayıt altına alınır.
- **Hasta Yönetimi:** Doktor kendi hastalarının temel bilgilerine, geçmiş analizlerine, kullanılan modellere ve raporlarına ulaşabilir.
- **Randevu Yönetimi:** Hasta, tarih, saat, süre, randevu nedeni, not ve durum bilgileriyle randevu oluşturulabilir ve güncellenebilir.
- **Analiz Detayı ve Raporlama:** Her analiz kendi detay ekranında incelenebilir; doktor değerlendirme notu eklenerek rapor kaydedilebilir ve PDF olarak alınabilir.
- **Bildirimler:** Randevu, hesap güvenliği, şifre değişikliği ve önemli sistem olayları kullanıcıya bilgilendirme, başarı, uyarı veya kritik durum olarak bildirilir; tek tek ya da toplu olarak okundu işaretlenebilir.
- **Profil ve Ayarlar:** Ad, soyad, e-posta, telefon, şifre, profil fotoğrafı ve çalışma saatleri bu ekrandan düzenlenir.

### 🧑 Hasta Paneli
Hastaların kendi hesaplarına ve sağlık kayıtlarına kontrollü biçimde ulaşabilmesi için tasarlanmıştır. Kişisel bilgiler, bildirimler ve ayarlar aktif olup randevular, analiz geçmişi ve klinik raporların da tek çatı altında sunulması hedeflenmektedir.

---

## 🔄 Sistem Nasıl Çalışır?

1. Doktor web arayüzünden hastaya ait medikal görüntüyü seçer ve analizi başlatır.
2. Görüntü arka plandaki sunucu üzerinden ayrı olarak çalışan yapay zekâ servisine iletilir.
3. Yapay zekâ servisi görüntüyü uygun hâle getirir, seçilen **U-Net** veya **U-Net++** modeliyle analiz eder ve ölçümleri hesaplar.
4. Üretilen maske ve sayısal sonuçlar veritabanına kaydedilir.
5. Sonuçlar doktor panelinde görsel ve anlaşılır kartlar hâlinde sunulur.

---

## 🛠️ Kullanılan Teknolojiler

- **Web Arayüzü:** React, JavaScript
- **Sunucu Tarafı:** Node.js, Express
- **Veritabanı:** PostgreSQL
- **Yapay Zekâ:** Python, TensorFlow, U-Net, U-Net++
- **Çalıştırma Ortamı:** Docker

---

## 🔐 Güvenlik

Kullanıcı ve sağlık verilerini korumak için temel güvenlik önlemleri uygulanmıştır:

- Şifreler açık metin olarak değil, güvenli şekilde şifrelenerek saklanır
- Yetkisiz kullanıcıların korumalı sayfalara ve diğer rollerin verilerine erişmesi engellenir
- Oturumlar belirli süre sonunda ve tarayıcı sekmesi kapatıldığında otomatik olarak sonlanır
- Yüklenen dosyalar format ve boyut açısından kontrol edilir

---

## 🚀 Projenin Amacı

PathoVision; **yapay zekâ**, **web geliştirme** ve **sağlık bilişimi** alanlarını bir araya getiren kapsamlı bir yazılım projesidir. Amaç, geliştirilen derin öğrenme modellerinin yalnızca deney ortamında kalmayıp doktorların kullanabileceği, düzenli ve güvenilir bir web uygulaması içinde uçtan uca çalıştığını göstermektir.

---

## ⚠️ Uyarı

Bu proje eğitim ve araştırma amacıyla geliştirilmiştir. PathoVision tarafından üretilen yapay zekâ sonuçları profesyonel tıbbi değerlendirme veya kesin tanı yerine geçmez.