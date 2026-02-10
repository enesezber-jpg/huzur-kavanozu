# 🏺 Huzur Kavanozu - Kapsamlı Teknik Geliştirici Kılavuzu

Bu doküman, Huzur Kavanozu projesinin A'dan Z'ye tüm teknik detaylarını, veri akışını, kod mantığını ve API kullanımını içerir. Projeye yeni başlayan bir geliştirici veya sistemi derinlemesine anlamak isteyenler için **tek doğruluk kaynağıdır (Single Source of Truth).**

---

## 📚 İçindekiler
1. [Proje Mimarisi ve Teknoloji Yığını](#1-proje-mimarisi-ve-teknoloji-yığını)
2. [Backend API Endpoint'leri (Detaylı)](#2-backend-api-endpointleri-detaylı)
   - [Limit Kontrol Sistemi](#limit-kontrol-sistemi)
   - [İstatistik ve Loglama](#istatistik-ve-loglama)
   - [Veri Yönetimi](#veri-yönetimi)
3. [Gemini AI Entegrasyonu ve Algoritmalar](#3-gemini-ai-entegrasyonu-ve-algoritmalar)
   - [Prompt Mühendisliği](#prompt-mühendisliği)
   - [Anahtar Rotasyonu (Key Rotation)](#anahtar-rotasyonu-key-rotation)
4. [Veritabanı Yapısı (JSON tabanlı)](#4-veritabanı-yapısı-json-tabanlı)
5. [Frontend Entegrasyon Örnekleri](#5-frontend-entegrasyon-örnekleri)
6. [Hata Kodları ve Çözümler](#6-hata-kodları-ve-çözümler)

---

## 1. Proje Mimarisi ve Teknoloji Yığını

Proje, modern bir Full-Stack yapıya sahiptir ancak basitlik adına veritabanı yerine dosya sistemi (JSON) kullanır.

*   **Frontend:** React (TypeScript ile), Vite (Build Tool), Tailwind CSS (Styling).
*   **Backend:** Node.js, Express.js.
*   **AI Engine:** Google Gemini (Generative AI).
*   **İletişim:** REST API üzerinden JSON veri alışverişi.

### 🔄 Veri Akış Diyagramı
```
[ Kullanıcı (Browser) ]
       |
       | (1. Tıkla: "Yalnızım")
       v
[ Frontend (React App) ] ---(2. Limit Var mı?)---> [ Backend API ]
       |                                                 |
(4. Evet, İzin Verildi) <---(3. Yanıt: OK)---------------|
       |
       | (5. AI İsteği)
       v
[ Gemini AI Servisi ] <=== (6. Prompt Gönderimi)
       |
(7. Yanıt: Ayet JSON) ===> [ Frontend ]
       |
       | (8. Ekranda Göster)
       |
       +---(9. Arka planda kaydet)---> [ Backend API ] ---(10. Yaz)---> [ verses.json ]
```

---

## 2. Backend API Endpoint'leri (Detaylı)

Backend sunucusu `server.js` dosyasında çalışır. Varsayılan olarak `http://localhost:3001` adresini dinler. Frontend tarafında `vite.config.ts` içinde `/huzur-api` prefix'i ile bu adrese proxy yapılır.

### � Limit Kontrol Sistemi

Kullanıcıların sistemi suistimal etmesini ve maliyetleri/kotaları aşmasını engellemek için IP tabanlı limit sistemi vardır.

#### A. Limit Durumu Sorgulama
Kullanıcının o günkü hakkını kontrol eder.

*   **Endpoint:** `GET /huzur-api/ai-limit/check`
*   **Kullanım Amacı:** Butona basılmadan önce veya basıldığı anda kontrol etmek için.
*   **Request Header:** (Otomatik) Client IP adresi.
*   **Başarılı Yanıt (200 OK):**
    ```json
    {
      "allowed": true,          // İzin var mı?
      "remaining": 4,           // Kalan hak
      "total": 5                // Toplam günlük hak
    }
    ```
*   **Limit Dolu Yanıtı (200 OK - allowed: false):**
    ```json
    {
      "allowed": false,
      "remaining": 0,
      "total": 5
    }
    ```

#### B. Limit Düşme (Increment)
Başarılı bir AI üretimi gerçekleştiğinde çağrılır. "Başarısız" denemeler limiti düşürmez.

*   **Endpoint:** `POST /huzur-api/ai-limit/increment`
*   **Body Parametreleri:**
    ```json
    {
      "emotionLabel": "Yalnızlık",  // Hangi duygu için istendi (Loglama için)
      "poolId": "system",           // Hangi anahtar havuzu kullanıldı? ('system' veya 'user')
      "keyIndex": 0,                // Hangi anahtar kullanıldı (İstatistik için)
      "keySnippet": "AIzaSy..."     // (Sadece User Pool ise) Anahtarın başı
    }
    ```
*   **Mantık:** Backend, isteği yapan IP adresini `limits.json` dosyasında bulur, sayacı 1 artırır ve dosyayı kaydeder.

### 📊 İstatistik ve Loglama

#### C. Admin İstatistikleri
Yönetici paneli için detaylı verileri döner.

*   **Endpoint:** `GET /huzur-api/admin/stats`
*   **Güvenlik:** Sadece admin panelinden çağrılmalıdır (Basit şifre korumalıdır).
*   **Yanıt Örneği:**
    ```json
    {
      "onlineCount": 12,              // Son 5 dk içindeki aktif IP'ler
      "totalUniqueVisitors": 1540,    // Toplam tekil IP sayısı
      "ipLimits": { ... },            // Tüm IP tablosu
      "keyUsage": {                   // Hangi anahtar ne kadar kullanıldı
          "system": { "AIza...5d2a": 150, "AIza...9kL1": 45 },
          "user": { ... }
      },
      "logs": [                       // Son aktiviteler
          { "time": "2024-02-06T10:00:00Z", "type": "VISIT", "message": "..." }
      ]
    }
    ```

### 💾 Veri Yönetimi

#### D. Ayetleri Getirme (Sync)
*   **Endpoint:** `GET /huzur-api/verses`
*   **İşlev:** Sunucudaki `verses.json` dosyasını okur ve döner.
*   **Yanıt:** `Record<EmotionID, Verse[]>` formatında bir dev JSON nesnesi.

#### E. Ayet Kaydetme
*   **Endpoint:** `POST /huzur-api/verses`
*   **İşlev:** AI tarafından üretilen veriyi sunucuya "önbellek" olarak ekler.
*   **Body:**
    ```json
    {
      "emotionId": "lonely",
      "verse": {
        "text": "Kalpler ancak Allah'ı anmakla huzur bulur.",
        "source": "Rad Suresi, 28. Ayet",
        "note": "Unutma ki en iyi dost O'dur..."
      }
    }
    ```
*   **Önemli Mantık (Backend - Dublikasyon Kontrolü):**
    Backend gelen ayetin metnini (`text` alanı) o kategorideki mevcut ayetlerle karşılaştırır. Eşleşme varsa kaydetmez (`saved: false` döner), yoksa listeye ekleyip dosyaya yazar.

---

## 3. Gemini AI Entegrasyonu ve Algoritmalar

AI işlemleri Frontend (`services/geminiService.ts`) tarafında yürütülür.

### �️ Prompt Mühendisliği
AI'dan doğru formatta yanıt almak için "System Instruction" benzeri bir prompt yapısı kullanılır.

**Kullanılan Prompt Şablonu:**
```text
Kullanıcı şu anda kendini şöyle ifade ediyor: "${emotionLabel}".
Bu duruma/hise hitap eden sahih bir Kuran ayeti veya Hadis bul.
Lütfen her seferinde farklı ve derinliği olan örnekler bulmaya gayret et. Ayetin veya hadisin Türkçe mealini ver.
Daha önce şu ayetleri gördüm, bunlardan FARKLI bir tane ver: [History Listesi]

'Note' kısmında; 'Huzur Kavanozu' üslubuyla; samimi, edebi, ve hikmetli bir teselli yaz.
Eğer kullanıcı spesifik bir dert anlatıyorsa o dert hakkında peygamberlerin hayatından bir detay ver.
En fazla 3-4 cümle olsun.
```

**JSON Schema (Yapılandırma):**
Gemini API'ye `responseSchema` parametresi gönderilerek çıktının **kesinlikle** şu formatta olması zorlanır:
```json
{
  "type": "OBJECT",
  "properties": {
    "text": { "type": "STRING" },
    "source": { "type": "STRING" },
    "note": { "type": "STRING" }
  },
  "required": ["text", "source", "note"]
}
```

### 🔄 Anahtar Rotasyonu (Key Rotation)
Sistemin en kritik özelliği, kotası dolan anahtarı atlayıp diğerine geçmesidir.

**Algoritma Adımları:**
1.  Frontend `fetchVerseFromAI` fonksiyonunu çağırır.
2.  Fonksiyon `KeyPool[]` listesini alır (Önce Kullanıcı Anahtarları, sonra Sistem Anahtarları).
3.  İç içe döngü başlar:
    *   **Döngü 1 (Havuzlar):** Önce User Pool, sonra System Pool.
    *   **Döngü 2 (Anahtarlar):** Havuz içindeki her anahtar sırayla denenir.
4.  `GoogleGenAI` kütüphanesi ile istek atılır.
5.  **Hata Yakalama (Try-Catch):**
    *   Eğer hata `429 (Resource Exhausted)` veya `Quota` içeriyorsa -> Hata loglanır ve `continue` ile bir sonraki anahtara geçilir.
    *   Eğer başarılıysa -> Sonuç döner ve döngü kırılır.
6.  Hiçbir anahtar çalışmazsa -> Kullanıcıya "Sistem Kapasitesi Dolu" hatası gösterilir.

---

## 4. Veritabanı Yapısı (JSON tabanlı)

Proje veritabanı kurulumu gerektirmez, tüm veriler `backend/` klasöründeki JSON dosyalarında tutulur.

| Dosya Adı | Yapı Örneği | Açıklama |
| :--- | :--- | :--- |
| **`verses.json`** | `{"lonely": [{"text": "...", "source": "..."}], "happy": [...]}` | Kalıcı içerik deposu. Kategori bazlı ayetler. |
| **`limits.json`** | `{"192.168.1.1": {"date": "2024-02-06", "count": 3}}` | IP bazlı günlük sayaçlar. Her gün sıfırlanır. |
| **`keys.json`** | `["AIzaSy...", "AIzaSy..."]` | Sistem anahtarları. Bu dosya Git'e gönderilmemelidir (`.gitignore`dadır). |
| **`activity.json`** | `[{"type": "VISIT", "message": "...", "time": "..."}]` | Son 2000 işlemin kaydı. Admin panelinde gösterilir. |

---

## 5. Frontend Entegrasyon Örnekleri

React bileşeninizde bu API'leri nasıl kullanacağınıza dair gerçek hayat örnekleri.

### Örnek 1: Backend İle Limit Kontrolü ve AI İsteği
```typescript
import { fetchVerseFromAI } from './services/geminiService';

const handleGetVerse = async (emotion) => {
  // 1. Backend'den İzin İste
  const limitResp = await fetch('/huzur-api/ai-limit/check');
  const limitData = await limitResp.json();

  if (!limitData.allowed) {
    alert("Günlük limitiniz doldu! Yarın tekrar bekleriz.");
    return;
  }

  // 2. AI Servisini Çağır (Anahtar Rotasyonu Otomatik Yapılır)
  // 'seenVerses' daha önce görülenleri tekrar etmesin diye gönderilir
  const aiResult = await fetchVerseFromAI(
    emotion.label, 
    seenVersesList, 
    keyPools
  );

  if (aiResult) {
    // 3. Başarılı! Ekrana bas
    setVerse(aiResult.verse);

    // 4. Backend'e Bilgi Ver (Sayacı Düş ve Kaydet)
    await fetch('/huzur-api/ai-limit/increment', {
      method: 'POST',
      body: JSON.stringify({ 
        emotionLabel: emotion.label,
        poolId: aiResult.meta.poolId
      })
    });
    
    // 5. İçeriği Gelecek İçin Kaydet
    await fetch('/huzur-api/verses', {
        method: 'POST',
        body: JSON.stringify({
            emotionId: emotion.id,
            verse: aiResult.verse
        })
    });
  }
};
```

---

## 6. Hata Kodları ve Çözümler

Geliştirme sırasında karşılaşabileceğiniz olası hatalar ve anlamları.

| Hata Mesajı / Kod | Anlamı | Çözüm |
| :--- | :--- | :--- |
| **429 Too Many Requests** | O an kullanılan API anahtarının dakikalık veya günlük kotası doldu. | Sistem otomatik olarak sonraki anahtara geçer. Hepsi dolarsa kullanıcıya uyarı çıkar. |
| **500 Internal Server Error** | Backend tarafında dosya okuma/yazma hatası olabilir. | `server.js` loglarını kontrol edin. Dosya yazma izinlerini (`fs`) kontrol edin. |
| **POOL_EXHAUSTED** | Yerel ve sunucudaki havuzda kullanıcıya göstermediğimiz yeni bir ayet kalmadı. | Bu durumda sistem otomatik olarak AI moduna geçer. |
| **SYSTEM_CAPACITY_FULL** | Sistem anahtarlarının tamamının kotası doldu. | Admin panelinden yeni anahtarlar eklenmeli veya gece 00:00'da kotaların sıfırlanması beklenmeli. |
| **Network Error** | Backend sunucusuna erişilemiyor. | Backend'in (`node server.js`) çalıştığından ve aynı ağda olduğunuzdan emin olun. |

---

*Bu doküman Huzur Kavanozu Projesi için özel olarak hazırlanmıştır.*
