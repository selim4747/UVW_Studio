# EvrenGezer Studio (v0.1)

2D harita çizip anında atmosferik 3D sokağa çeviren ve 60 saniyelik zaman çizelgesinde kamera açısı yönetmeni sunan mobil stüdyo prototipi.

## İçindekiler (v0.1)
- **2D Harita Editörü (`src/mapEditor2D.js`):** Parmağınla yol noktası koy, bina dikdörtgeni çiz (yükseklik ayarlı), sil veya örnek kasabayı yükle.
- **3D Kasaba Kurucu (`src/worldBuilder3D.js`):** Çizilen 2D haritayı otomatik pencereli binalar, sokak lambaları, sis ve asfalt yola dönüştürür.
- **Deterministik Simülasyon (`src/simulation.js`):** 60 saniyelik akışta zamanı ileri-geri sardığında karakterler her saniye milimi milimine aynı yerdedir.
- **Kamera Yönetmeni (`src/cameraDirector.js`):** Drone, Ön Takip, Omuz, Sokak Köşesi, Alt Açı ve Serbest kamera. İstediğin saniyeye `+ Bu Saniyeye Açı Ekle` ile kesme veya yumuşak geçişli açı kilitle.
- **Kayıt & Temiz Mod (`src/recorder.js`):** Dahili video kaydı + ekran kaydı için sıfır-HUD temiz oynatma modu.

## GitHub Actions ile APK Alma
1. Bu klasördeki tüm dosyaları yeni bir GitHub reposunun ana dizinine (`main` dalına) yükle.
2. GitHub'da **Actions** sekmesine gir.
3. **Build EvrenGezer Studio APK** akışının bitmesini bekle (~2-3 dakika).
4. En alttaki **Artifacts** bölümünden `evrengezer-studio-v0.1-apk` dosyasını indir, zip'ten çıkar ve telefonuna kur.

## Yerel / Web Testi
```bash
npm install
npm run dev
```
