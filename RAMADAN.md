# Ramazan sayfası ve yayın kontrolü

## Yönetim

Payload’da Ramadan grubunu açın.

1. Ramadan-Termine içinde tarih, saat, yer ve kontenjanı girip programı yayımlayın. Tek program için yalnızca bir gelecek tarih yayımlayın. Birden fazla tarihte ziyaretçi programı seçer. Closed yeni kayıtları durdurur. Değişiklik için son tarih isteğe bağlıdır.
2. Ramazan başlangıcını girin. Sayfadaki 29 Almanca ayet ve hadis özeti kaynaklarıyla src/lib/impulses.ts içinde yer alır. Yayından önce anlam ve kaynakları kontrol edin. Günlük metin ve kaynakları Koranverse und Hadithe tablosundan düzenleyin. Eski Tagesimpulse ve galeri koleksiyonları panelden kaldırıldı. Sabit onay metni için değişiklik süresini Berlin saatine göre 31.01.2027 gün sonuna ayarlayın.
3. Her kişi bir yer kullanır. Bir kayıt en fazla 10 kişiliktir. Bekleme listesi açıksa dolulukta listeye katılım sunulur. Grup için yer açıldığında bildirim gönderilir. Yer ayrılmaz, katılımcı kişisel bağlantıdan onaylamalıdır.
4. Iftar-Anmeldungen listesinden /ramadan/team ekranına geçin. Yönetici oturumu gerekir. Excel dosyalarını koruyun. Sağlık verileri ve çocuk bilgileri dahil gereksiz kayıtları ve dışa aktarımları etkinlikten sonra silin.

## Yayın

- PostgreSQL yedeğini depo dışında şifreli saklayın. Önce hazırlık ortamında deneyin. Node 22 veya 24 ve pnpm 10.34.7 ile `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm start` çalıştırın. Mevcut veritabanına seed veya restore uygulamayın. Yeni geçişin geri alınması yeni tabloları siler.
- DATABASE_URI ve PAYLOAD_SECRET sunucuya özel olmalı. NEXT_PUBLIC_SERVER_URL hem derlemede hem çalışırken gerçek HTTPS kök adresi olmalı. Kalıcı public/media birimi ve video boyutuna uygun ters vekil yükleme sınırı ayarlayın. API ve kişisel sayfaları ortak önbelleğe almayın.
- Bülten için SMTP_HOST ve gönderici ayarlarını tanımlayın. Mailjet API tek başına bülteni etkinleştirmez. Gerçek adresle onay, geçersiz bağlantı ve abonelikten çıkış testi yapın. Onay bağlantısı 24 saat geçerlidir. Eski kayıtların onay kanıtını ayrıca inceleyin. Gönderim listesinde yalnızca status=active ve source alanında “Website DOI v1” ve UTC onay zamanı bulunan kayıtlar kullanın. Her iletide /#newsletter bağlantısını verin. Toplu gönderim bu değişiklikte yoktur.
- Ayrı ve boş bir test veritabanına geçişleri uyguladıktan sonra TEST_DATABASE_URI tanımlayıp Node 24 ile `node --test tests/iftar.mjs` çalıştırın. Test geçici etkinlik ve kayıtlar oluşturur.
- Impressum sayfasının yayınlanan metninde yönetim kurulu, tam unvan, kayıt mahkemesi ve sicil numarasını doğrulayın. Örnek seed metninde yer tutucular var. İletişim alanları bu sayfadaki standart biçimleri okur, bulunamazsa src/lib/site.ts değerlerini kullanır. Serbest CMS metinlerini ve e-posta yazımını ayrıca kontrol edin. Eski OS bağlantısını CMS içeriğinden de silin. Sunumdaki dönüşüm özgün CMS kaydını değiştirmez.
- Gizlilik sayfası artık kaynak kodunda yönetilir. Gerçek barındırma ve posta hizmetlerini, saklama sürelerini, veri işleme sözleşmelerini, yurt dışı aktarımları, üyelik sürecini ve bağış alıcısını hukuken doğrulayın. PayPal hedefinin derneğe ait olduğunu teyit edin.

## Güvenlik

- Git geçmişinde veritabanı yedeği ve tarayıcı profili var. Bunları gizli kabul edin. Erişim geçmişini değerlendirin, etkilenmiş olabilecek oturumları iptal edin, ilgili anahtarları yenileyin ve kontrollü geçmiş temizliği planlayın. Docker imajına SQL yedeği artık kopyalanmaz. Eski yedekleme betiği kullanılacaksa dosyayı yalnızca kurtarma ortamına güvenli şekilde bağlayın.
- Yönetim kullanıcılarının tamamı kayıtları okuyabilir. Hesapları ve yetkileri sınırlayın, yönetim panelinde ek kimlik doğrulama uygulayın. Ters vekilde giriş, iftar, bülten ve iletişim uçları için istek sınırları uygulayın. SMTP adres limiti işlem başınadır.
- Canlı TLS sertifika zinciri, yenileme, DNS kayıtları, MX, SPF, DKIM ve DMARC için sağlayıcı panelinde doğrulama yapın. Uygulama başlıkları bu kontrollerin yerine geçmez.

## Coolify derlemesi

`pnpm build` önce `payload migrate` çalıştırır. Başarılı olursa Next.js derlenir. Uygulama açılışında otomatik migration çalışmaz. DATABASE_URI ve PAYLOAD_SECRET değerleri derleme ve çalışma ortamında bulunmalıdır. Compose bunları BuildKit secret olarak kullanır. Dockerfile doğrudan Coolify build argümanlarını da destekler. Veritabanına ağ erişimi, yeni tablolar için şemada CREATE ve media için REFERENCES yetkisi gerekir. Aynı veritabanına eşzamanlı dağıtım yapmayın. Önbellekten tamamen dönen Docker katmanı yeniden çalışmaz. Yeni bir veritabanına geçerken önbelleksiz derleyin. Derleme daha sonra başarısız olsa bile uygulanmış migration geri alınmaz.

Yeni Ramadan koleksiyonlarında eşzamanlı editör kilidi kapalıdır. Aynı kaydı aynı anda iki editör düzenlememelidir. İftar kapasitesi PostgreSQL satır kilidiyle korunur.

## İftar e-postası

Kayıt sırasında işaretsiz gelen iletişim kutusu zorunludur. Yalnızca seçilen iftara ait kayıt onayı ve organizasyon bilgilerini kapsar. Bülten aboneliği oluşturulmaz. Etkinlik açıklamasına yazdığınız bilgiler tarih, adres, kişi sayısı ve kodla birlikte tek e-postada gönderilir. Güncelleme yeni onay gönderir. Kişisel bağlantı kayıt bilgilerine erişim verir, paylaşmayın. Sürekli çalışan üretim Node süreci dakikada bir kuyruğu denetler. Berlin saatine göre etkinliğe 3 ve 1 gün kala hatırlatma gönderilir. Süreç kapalıyken kaçırılan günler sonradan gönderilmez.

Mailjet API anahtarları tanımlıysa Mailjet, aksi halde SMTP kullanılır. Gönderen adresini SMTP_FROM_ADDRESS ile doğrulanmış bir adres olarak ayarlayın. Iftar-Anmeldungen listesinde izin zamanı ve gönderim zamanı ayrı gösterilir. İzin olup gönderim zamanı boşsa teslimi kontrol edin ve gerekirse ilgili kişiye ayrıca ulaşın. Posta hizmeti aksarsa rezervasyon korunur. Gönderim zamanı sağlayıcının kabulünü gösterir, gelen kutusuna teslimi garanti etmez.

Eski şemalarda Payload giriş sorgusu users.reset_password_requested_at sütununu gerektirir. Geçiş bu sütunu eklemeye çalışır. Yetki uyarısı alınırsa tablo sahibi olarak `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_requested_at timestamptz;` uygulayın.

## Cloudflare Turnstile

Coolify çalışma ortamına TURNSTILE_SITE_KEY ve TURNSTILE_SECRET_KEY ekleyin. Cloudflare Managed widget için mosaik-russelsheim.de ve www.mosaik-russelsheim.de alanlarını tanımlayın. Gizli anahtarı yalnızca sunucuda saklayın. İki değer de boşsa doğrulama kapalıdır. Tek değer eksikse yeni kayıtlar ve bekleme listesi başvuruları reddedilir. Yönetim bağlantısı etkilenmez. Dağıtımdan sonra son adımda doğrulamayı ve anahtarsız başvurunun reddedildiğini kontrol edin.
