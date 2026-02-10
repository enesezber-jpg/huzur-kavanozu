# 🧠 Smart AI Manager (Gemini Edition)

Çoklu API anahtar yönetimi, otomatik failover/rotasyon ve premium UI bileşenleri içeren modüler kütüphane.

## 🚀 Özellikler

| Özellik | Açıklama |
|---------|----------|
| **Multi-Key Failover** | Bir anahtar hata verdiğinde otomatik bir sonrakine geçer |
| **Havuz Sistemi** | Kullanıcı (Özel) ve Sistem anahtarları ayrı havuzlarda yönetilir |
| **Kota Algılama** | Tüm havuz dolmuşsa `SYSTEM_CAPACITY_FULL` hatası fırlatır |
| **Structured JSON** | AI çıktısını verdiğiniz şemaya göre parse eder |
| **Premium UI** | Glassmorphism ayarlar paneli + animasyonlu status bar |
| **Key Tester** | Her anahtarın kotasını gerçek bir mini-sorgu ile doğrular |
| **Admin Gate** | Şifre korumalı yönetici modülü |

## 📦 Kurulum

```bash
# 1. Klasörü projenize kopyalayın
cp -r lib/smart-ai /yeni-proje/lib/smart-ai

# 2. Bağımlılıkları yükleyin
npm install @google/genai lucide-react

# 3. .env.local dosyanızı oluşturun
cp lib/smart-ai/env.example .env.local
```

## 🛠 Kullanım

### Tek Satırda Import
```tsx
import { useSmartAI, StatusIndicator, SmartSettings } from './lib/smart-ai';
```

### Hook Entegrasyonu
```tsx
const systemKeys = (import.meta.env.VITE_GEMINI_API_KEY || '').split(',').filter(Boolean);

function App() {
  const { askAI, status, error, activeKeyInfo, userKeys, saveUserKeys, runKeyTests } = useSmartAI(systemKeys);

  const handleFetch = async () => {
    // 1. Beklediğiniz veri yapısının şemasını tanımlayın
    const schema = {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        content: { type: "STRING" },
      },
      required: ["title", "content"],
    };

    // 2. Sorguyu gönderin — rotasyon ve hata yönetimi otomatiktir
    const data = await askAI<{ title: string; content: string }>(
      "Bana bir hikaye anlat.",
      schema
    );

    if (data) {
      console.log(data.title, data.content);
    }
  };

  return <button onClick={handleFetch}>Sorgula</button>;
}
```

### UI Bileşenleri
```tsx
function App() {
  const { status, activeKeyInfo, userKeys, saveUserKeys, runKeyTests } = useSmartAI(systemKeys);
  const [isAdmin, setIsAdmin] = useState(false);

  const handleLogin = async (pass: string): Promise<boolean> => {
    // Kendi backend doğrulamanız
    const resp = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pass })
    });
    const data = await resp.json();
    if (data.success) { setIsAdmin(true); return true; }
    return false;
  };

  return (
    <>
      {/* Sağ alt köşe kontrolleri */}
      <div className="fixed bottom-6 right-6 z-50 flex items-end gap-3">
        <SmartSettings
          userKeys={userKeys}
          onSaveKeys={saveUserKeys}
          onTestKeys={runKeyTests}
          isAdmin={isAdmin}
          onAdminLogin={handleLogin}
          onAdminLogout={() => setIsAdmin(false)}
          onAdminDashboardOpen={() => console.log('Dashboard aç')}
        />
        <StatusIndicator status={status} keyInfo={activeKeyInfo} />
      </div>
    </>
  );
}
```

## 📁 Dosya Yapısı
```
lib/smart-ai/
├── index.ts          ← Barrel export (tek import noktası)
├── Engine.ts         ← Gemini sorgu motoru + failover + kota algılama
├── useSmartAI.ts     ← React hook (state yönetimi)
├── types.ts          ← TypeScript tip tanımları
├── ui/
│   ├── StatusIndicator.tsx  ← AI durum göstergesi
│   └── SmartSettings.tsx    ← Ayarlar paneli + key test + admin gate
├── env.example       ← Ortam değişkeni şablonu
├── .env.local        ← Gerçek anahtarlar (git'e eklemeyin!)
└── README.md         ← Bu dosya
```

## 🔐 Ortam Değişkenleri (.env.local)
```env
# Birden fazla anahtar virgülle ayrılır
VITE_GEMINI_API_KEY=AIzaSyA...key1,AIzaSyB...key2,AIzaSyC...key3
```

## ⚙️ API Referansı

### `useSmartAI(systemKeys: string[])`
| Dönen Değer | Tip | Açıklama |
|-------------|-----|----------|
| `askAI(prompt, schema, model?)` | `Promise<T \| null>` | AI sorgusu gönderir, rotasyon otomatik |
| `status` | `'idle' \| 'loading' \| 'success' \| 'error'` | Anlık AI durumu |
| `error` | `string \| null` | Son hata mesajı |
| `activeKeyInfo` | `{ poolLabel, current, total } \| null` | Hangi havuzun kaçıncı anahtarı |
| `userKeys` | `string[]` | Kullanıcının kayıtlı anahtarları |
| `saveUserKeys(keys)` | `void` | Anahtarları localStorage'a kaydeder |
| `runKeyTests(keys)` | `Promise<Record<string, KeyTestResult>>` | Her anahtarı paralel test eder |
| `resetStatus()` | `void` | Durumu `idle`'a sıfırlar |

---
*Huzur Kavanozu Mimarisinden Çıkarılmıştır.*
