# Ramazan sayfası ve yayın kontrolü

## Yönetim

Payload yönetim panelinde Ramadan grubunu açın.

1. **Tagesimpulse** bölümünde her gün için bir kayıt oluşturun. Gün numarasını, başlığı, kaynaklarıyla birlikte ayet ve hadisi, zengin metin makaleyi ve yayın zamanını belirtin. Published seçili olsa bile yayın saati gelmeden içerik gösterilmez. Yönetim tarayıcısının saat dilimini kontrol edin. Sitedeki tarihler Berlin saatidir. Son 30 yazı listelenir.
2. **Ramadan-Termine** içinde her program için yeni kayıt açın. Başlangıç, yer ve açıklamayı girin. İftarsa porsiyon sayısını tam sayı olarak yazın. Boş bırakırsanız etkinlik kayıtsız gösterilir. Published ile yayına alın. Anmeldung schließen ile erken kapatın. Başlangıçta program otomatik olarak gelecek programlar listesinden çıkar. Geçmiş program kaydını başka bir iftar için kullanmayın.
3. **Iftar-Anmeldungen** bölümünde etkinlik filtresiyle kod ve porsiyonları görün. Bir başvuruda çocuklar dahil 1–10 kişi bulunabilir. Toplam porsiyon sayısı esas alınır. Kodu girişte kontrol edin. İptalde ilgili kaydı silmek yer açar. Kapasiteyi mevcut toplamın altına düşürmeyin. Etkinlik mutabakatı sonunda kayıtları silin. Bu adım manueldir. Grup sorumlusunun adı, soyadı ve e-posta adresi zorunlu, telefonu isteğe bağlıdır. Eski kayıtlarda iletişim alanları boştur. Kişi başına tek kayıt veya otomatik kötüye kullanım engeli yoktur.
4. **Fotos und Videos** bölümünde etkinliği ve medyayı seçip açıklama ekleyin. MP4 ve WebM desteklenir. Medya kitaplığı herkese açıktır. Yüklemeden önce yayın izinlerini ve çocuklar için veli onayını belgeleyin, konum verilerini temizleyin. İzin geri çekilirse galeri kaydıyla birlikte asıl dosyayı ve kopyalarını da kaldırın.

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
