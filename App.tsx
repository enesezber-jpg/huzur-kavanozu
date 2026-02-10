import React, { useState, useCallback, useEffect } from 'react';
import {
  HelpCircle, CloudRain, Activity, Anchor, Moon, Flame,
  Split, BatteryLow, Sun, HeartHandshake, ShieldAlert, Wind,
  BookHeart, AlertCircle, CheckCircle2, Cpu, Loader2, Settings, Key, X, MessageSquare, Sparkles, Lock, ShieldCheck, ChevronRight
} from 'lucide-react';
import { Emotion, Verse } from './types';
import { INITIAL_VERSES, EMOTIONS_LIST } from './constants';
import { fetchVerseFromAI, testAIKey, KeyPool } from './services/geminiService';
import FlashcardModal from './components/FlashcardModal';
import AdminDashboard from './components/AdminDashboard';

// Icon mapping helper
const IconMap: Record<string, React.ElementType> = {
  HelpCircle, CloudRain, Activity, Anchor, Moon, Flame,
  Split, BatteryLow, Sun, HeartHandshake, ShieldAlert, Wind
};

const App: React.FC = () => {
  const [selectedEmotion, setSelectedEmotion] = useState<Emotion | null>(null);
  const [currentVerse, setCurrentVerse] = useState<Verse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isAiMode, setIsAiMode] = useState(false);
  const [seenVerses, setSeenVerses] = useState<Record<string, Set<string>>>({});
  const [remoteVerses, setRemoteVerses] = useState<Record<string, Verse[]>>({});

  // Settings & API Key
  const [userApiKeys, setUserApiKeys] = useState<string[]>(() => {
    const saved = localStorage.getItem('huzur_gemini_api_keys');
    return saved ? JSON.parse(saved) : [];
  });
  const [systemKeys, setSystemKeys] = useState<string[]>([]);
  const [apiKeyInput, setApiKeyInput] = useState(userApiKeys.join(', '));
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [showApiHelp, setShowApiHelp] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => localStorage.getItem('huzur_admin') === 'true');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');
  const [isTestingKeys, setIsTestingKeys] = useState(false);
  const [activeTestInfo, setActiveTestInfo] = useState<{ poolId: string, status: string, message?: string, key: string, label: string } | null>(null);
  const [testResults, setTestResults] = useState<Record<string, Record<string, { status: 'ok' | 'error' | 'pending', message?: string }>>>({
    system: {},
    user: {}
  });
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);

  // Derived Key Pools
  const keyPools: KeyPool[] = [
    { id: 'user', label: 'Senin Anahtarların', keys: userApiKeys },
    { id: 'system', label: 'Sistem Anahtarları', keys: systemKeys }
  ];

  const fetchSystemKeys = useCallback(async () => {
    try {
      const resp = await fetch('/huzur-api/keys/system');
      if (resp.ok) {
        const data = await resp.json();
        setSystemKeys(data);
      }
    } catch (err) {
      console.warn("Sistem anahtarları çekilemedi.");
    }
  }, []);

  useEffect(() => {
    fetchSystemKeys();
  }, [fetchSystemKeys]);

  const handleTestPool = async (poolId: string) => {
    const pool = keyPools.find(p => p.id === poolId);
    if (!pool) return;

    setIsTestingKeys(true);

    // Initialize results for this pool
    setTestResults(prev => ({
      ...prev,
      [poolId]: pool.keys.reduce((acc, k) => ({ ...acc, [k]: { status: 'pending' } }), {})
    }));

    // Run tests for this pool in parallel
    const testPromises = pool.keys.map(async (key) => {
      const result = await testAIKey(key);
      setTestResults(prev => ({
        ...prev,
        [poolId]: { ...prev[poolId], [key]: { status: result.ok ? 'ok' : 'error', message: result.message } }
      }));
    });

    await Promise.all(testPromises);
    setIsTestingKeys(false);
  };

  // AI Status tracking
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiKeyInfo, setAiKeyInfo] = useState<{ current: number, total: number, poolLabel: string } | null>(null);

  const handleAdminLogin = async () => {
    try {
      const resp = await fetch('/huzur-api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPass })
      });
      const data = await resp.json();
      if (data.success) {
        setIsAdmin(true);
        localStorage.setItem('huzur_admin', 'true');
        setAdminPass('');
        setAdminError('');
      } else {
        setAdminError('Hatalı şifre');
      }
    } catch (err) {
      setAdminError('Sunucu hatası');
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    localStorage.removeItem('huzur_admin');
  };

  // Sunucudaki kayıtlı ayetleri çek
  const fetchRemoteVerses = useCallback(async () => {
    try {
      const resp = await fetch('/huzur-api/verses');
      if (resp.ok) {
        const data = await resp.json();
        setRemoteVerses(data);
        return data;
      }
    } catch (err) {
      console.warn("Sunucu bağlantısı kurulamadı, yerel modda devam ediliyor.");
    }
    return null;
  }, []);

  useEffect(() => {
    fetchRemoteVerses();
  }, [fetchRemoteVerses]);

  const handleEmotionClick = useCallback(async (emotion: Emotion) => {
    setSelectedEmotion(emotion);
    setIsModalOpen(true);
    await loadVerseForEmotion(emotion, 'local');
  }, []);

  const handleResetSeen = (emotionId: string) => {
    setSeenVerses(prev => ({ ...prev, [emotionId]: new Set() }));
  };

  const loadVerseForEmotion = async (emotion: Emotion, searchMode: 'local' | 'ai' = 'local') => {
    setIsLoading(true);
    setIsAiMode(searchMode === 'ai');
    let currentSearchMode = searchMode;

    // Only reset verse if we are switching from local to AI or vice versa
    if (searchMode === 'ai' || !currentVerse) {
      setCurrentVerse(null);
    }
    setAiError(null);
    if (searchMode === 'ai') setAiKeyInfo(null);

    try {
      const seenSet = seenVerses[emotion.id] || new Set();
      const localList = INITIAL_VERSES[emotion.id] || [];
      const remoteList = remoteVerses[emotion.id] || [];
      const allSavedList = [...localList, ...remoteList];

      // 1. LOCAL SEARCH
      if (currentSearchMode === 'local') {
        let currentAll = [...localList, ...(remoteVerses[emotion.id] || [])];
        let currentAvailable = currentAll.filter(v => !seenSet.has(v.text));

        // If nothing new in cache, try one quick refresh from server
        if (currentAvailable.length === 0) {
          const freshData = await fetchRemoteVerses();
          const freshRemote = freshData ? (freshData[emotion.id] || []) : (remoteVerses[emotion.id] || []);
          currentAll = [...localList, ...freshRemote];
          currentAvailable = currentAll.filter(v => !seenSet.has(v.text));
        }

        if (currentAvailable.length > 0) {
          const selected = currentAvailable[Math.floor(Math.random() * currentAvailable.length)];
          setSeenVerses(prev => ({
            ...prev,
            [emotion.id]: new Set([...(prev[emotion.id] || []), selected.text])
          }));
          setCurrentVerse(selected);
          setIsLoading(false);
          return;
        } else {
          // Both library exhausted OR library initially empty -> show selection UI
          throw new Error("POOL_EXHAUSTED");
        }
      }

      // 2. AI SEARCH (either directly requested or fallen back from local)
      if (currentSearchMode === 'ai') {
        // Limit Check for guests (using system keys AND not admin)
        if (userApiKeys.length === 0 && !isAdmin) {
          try {
            const limitRest = await fetch('/huzur-api/ai-limit/check');
            const limitData = await limitRest.json();
            if (!limitData.allowed) {
              throw new Error("USER_DAILY_LIMIT_EXCEEDED");
            }
          } catch (e: any) {
            // If it's the user daily limit error we just threw, re-throw it with the full message
            if (e.message === 'USER_DAILY_LIMIT_EXCEEDED') {
              throw new Error("Kavanozumuzun bugünlük dermanı tükendi... Sizin için ayırdığımız günlük ücretsiz kullanım limitine ulaştık. Huzur Kavanozu'nu tamamen karşılıksız sunduğumuz için kaynaklarımız maalesef sınırlı. Beklemek istemezseniz, ayarlardan kendi ücretsiz API anahtarınızı ekleyerek sınırsızca devam edebilirsiniz! ✨");
            }
            // Otherwise ignore server check failure and let it try (fail-safe)
          }
        }

        setAiStatus('loading');
        const history = Array.from(seenSet as Set<string>);

        // Remove duplicates across pools for efficiency
        const seenKeys = new Set<string>();
        const uniquePools = keyPools.map(p => ({
          ...p,
          keys: p.keys.filter(k => {
            if (seenKeys.has(k)) return false;
            seenKeys.add(k);
            return true;
          })
        })).filter(p => p.keys.length > 0);

        try {
          const aiResp = await fetchVerseFromAI(
            emotion.label,
            history,
            uniquePools,
            'gemini-flash-latest',
            (poolId, index, total) => {
              setAiKeyInfo({
                current: index + 1,
                total: total,
                poolLabel: poolId === 'system' ? 'Molla' : 'Özel'
              });
            }
          );

          if (aiResp) {
            const { verse: aiVerse, meta } = aiResp;
            setAiStatus('success');

            const activePool = keyPools.find(p => p.id === meta.poolId);
            setAiKeyInfo({
              current: meta.keyIndex + 1,
              total: meta.totalInPool,
              poolLabel: meta.poolId === 'system' ? 'Molla' : 'Özel'
            });

            // Increment limit on backend if guest/system keys were used
            // We also track key usage for admin insights
            const keySnippet = meta.poolId === 'user' ? uniquePools.find(p => p.id === 'user')?.keys[meta.keyIndex]?.slice(0, 8) : undefined;

            fetch('/huzur-api/ai-limit/increment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                emotionLabel: emotion.label,
                poolId: meta.poolId,
                keyIndex: meta.keyIndex,
                keySnippet: keySnippet
              })
            }).catch(() => { });

            try {
              await fetch('/huzur-api/verses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ emotionId: emotion.id, verse: aiVerse })
              });
              setRemoteVerses(prev => ({
                ...prev,
                [emotion.id]: [...(prev[emotion.id] || []), aiVerse]
              }));
            } catch (serverErr) {
              console.warn("Sunucuya kaydedilemedi:", serverErr);
            }

            setSeenVerses(prev => ({
              ...prev,
              [emotion.id]: new Set([...(prev[emotion.id] || []), aiVerse.text])
            }));
            setCurrentVerse(aiVerse);
          } else {
            throw new Error("Gemini içerik üretemedi.");
          }
        } catch (err: any) {
          if (err.message === "POOL_EXHAUSTED") {
            setAiStatus('error');
            setAiError("POOL_EXHAUSTED");
            setIsLoading(false);
            return;
          }

          // Handle system capacity error
          if (err.message === "SYSTEM_CAPACITY_FULL") {
            setAiStatus('error');

            // Check if user's daily limit is also full
            if (userApiKeys.length === 0 && !isAdmin) {
              try {
                const limitResp = await fetch('/huzur-api/ai-limit/check');
                const limitData = await limitResp.json();

                if (!limitData.allowed) {
                  // Both system and user limit are full
                  setAiError("Hem sistem kapasitesi hem de senin günlük ücretsiz hakkın (5/5) doldu. Kotalar her gün sabah saat 10:00'da yenilenir. O zamana kadar bekleyebilir veya ayarlardan kendi ücretsiz API anahtarını ekleyerek hemen devam edebilirsin! ✨");
                } else {
                  // Only system is full, user still has quota
                  setAiError("Kavanoz şu an çok yoğun... Sistem kapasitesi geçici olarak doldu. Kotalar her gün sabah 10:00'da yenilenir. Biraz bekleyip tekrar deneyebilir veya ayarlardan kendi ücretsiz anahtarını ekleyerek beklemeden devam edebilirsin! ✨");
                }
              } catch (limitErr) {
                // Fallback if we can't check limit
                setAiError("Kavanoz şu an çok yoğun... Sistem kapasitesi geçici olarak doldu. Kotalar her gün sabah 10:00'da yenilenir. Biraz bekleyip tekrar deneyebilir veya ayarlardan kendi ücretsiz anahtarını ekleyerek beklemeden devam edebilirsin! ✨");
              }
            } else {
              // User has their own keys, just show system full message
              setAiError("Kavanoz şu an çok yoğun... Sistem kapasitesi geçici olarak doldu. Kotalar her gün sabah 10:00'da yenilenir.");
            }

            setAiKeyInfo(null);
            setIsLoading(false);
            return;
          }

          console.error("AI Search failed, falling back to local:", err);

          // Re-calculate local list for fallback
          const currentAll = [...localList, ...(remoteVerses[emotion.id] || [])];

          if (currentAll.length > 0) {
            const fallback = currentAll[Math.floor(Math.random() * currentAll.length)];
            setCurrentVerse(fallback);
            setAiStatus('error');
            setAiError(err.message || "AI hizmetine şu an ulaşılamıyor. Arşivden bir teselli seçildi.");
          } else {
            setAiStatus('error');
            setAiError(err.message || "AI Hatası");
            setAiKeyInfo(null);
          }
        }
      }
    } catch (error: any) {
      console.error("Hata:", error);
      if (error.message === "POOL_EXHAUSTED") {
        setAiStatus('error');
        setAiError("POOL_EXHAUSTED");
        setCurrentVerse(null);
      } else {
        setAiStatus('error');
        setAiError(error.message || "Bir hata oluştu");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = (mode: 'local' | 'ai' = 'local') => {
    if (selectedEmotion) {
      loadVerseForEmotion(selectedEmotion, mode);
    }
  };

  const handleSaveApiKeys = (input: string) => {
    const keys = input.split(',').map(k => k.trim()).filter(k => k !== '');
    setUserApiKeys(keys);
    localStorage.setItem('huzur_gemini_api_keys', JSON.stringify(keys));
    setIsSettingsOpen(false);
    alert(`✨ ${keys.length} adet API anahtarı kaydedildi. Limit dolduğunda otomatik geçiş yapılacaktır.`);
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;

    const pseudoEmotion: Emotion = {
      id: 'confused', // fallback id
      label: customText,
      colorClass: 'bg-slate-50',
      iconName: 'MessageSquare'
    };

    setSelectedEmotion(pseudoEmotion);
    setIsModalOpen(true);
    await loadVerseForEmotion(pseudoEmotion, 'ai');
    setCustomText('');
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-teal-200/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-200/20 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none"></div>

      <div className="max-w-6xl mx-auto px-4 py-12 sm:py-20 relative z-10">
        {/* Header */}
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center justify-center p-4 bg-white/60 backdrop-blur-sm rounded-full shadow-sm mb-4">
            <BookHeart className="w-8 h-8 text-teal-600" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-serif font-medium text-slate-800 tracking-tight">Huzur Kavanozu</h1>
          <p className="text-slate-500 font-sans text-lg max-w-lg mx-auto leading-relaxed">
            Ruh halinize dokunan ayetler ve manevi teselliler. <br />
            Şu an kalbinizden ne geçiyor?
          </p>
        </div>

        {/* Emotion Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 mb-20">
          {EMOTIONS_LIST.map((emotion) => {
            const Icon = IconMap[emotion.iconName] || HelpCircle;
            return (
              <button
                key={emotion.id}
                onClick={() => handleEmotionClick(emotion)}
                className="group relative flex flex-col items-center justify-center p-6 h-40 sm:h-48 rounded-3xl transition-all duration-300 ease-out hover:scale-[1.03] hover:-translate-y-1 active:scale-95 bg-white/70 backdrop-blur-sm border border-white/60 shadow-sm hover:shadow-xl"
              >
                <div className={`mb-4 p-4 rounded-full transition-colors duration-300 ${emotion.colorClass}`}>
                  <Icon className="w-6 h-6 sm:w-8 sm:h-8 text-slate-700 opacity-80 group-hover:opacity-100" />
                </div>
                <span className="font-sans font-medium text-slate-700 text-base sm:text-lg group-hover:text-slate-900">
                  {emotion.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Manual Input Section */}
        <div className="max-w-2xl mx-auto">
          <div className="bg-white/40 backdrop-blur-md rounded-[2.5rem] p-8 sm:p-10 border border-white/60 shadow-xl relative overflow-hidden group">
            {/* Subtle light effect on hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl">
                  <MessageSquare size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-serif font-semibold text-slate-800">Derdini Anlat, Şifasını Bul</h2>
                  <p className="text-sm text-slate-500">Hazır seçeneklerde yoksa buraya gönlünden geçeni yazabilirsin...</p>
                </div>
              </div>

              <form onSubmit={handleCustomSubmit} className="space-y-4">
                <textarea
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Şu an ne hissediyorsun veya seni ne huzursuz ediyor? Kısaca bahset..."
                  className="w-full h-32 p-5 bg-white/50 border border-slate-100 focus:bg-white focus:ring-4 focus:ring-teal-500/10 rounded-3xl text-slate-700 placeholder:text-slate-400 transition-all outline-none resize-none text-lg font-sans"
                />
                <button
                  type="submit"
                  disabled={!customText.trim() || isLoading}
                  className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold text-lg shadow-lg hover:shadow-teal-900/10 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  <Sparkles size={20} className="text-teal-400" />
                  <span>Kavanozdan Cevap Al</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full text-center py-8 text-slate-400 text-sm font-sans relative z-10">
        <p>&copy; {new Date().getFullYear()} Huzur Kavanozu. Kalbe şifa niyetine. </p>
      </footer>

      {/* Bottom Right Controls */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
        {/* Settings Panel */}
        {isSettingsOpen && (
          <div className="w-72 sm:w-80 bg-white/90 backdrop-blur-xl border border-white/40 rounded-3xl shadow-2xl p-6 animate-scale-in origin-bottom-right mb-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-sans font-bold text-slate-800 flex items-center gap-2">
                <Settings size={18} className="text-slate-500" />
                Ayarlar
              </h3>
              <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2 px-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Gemini API Anahtarın
                  </label>
                  <button
                    onClick={() => setShowApiHelp(!showApiHelp)}
                    className="text-[10px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1 transition-colors"
                  >
                    <HelpCircle size={12} />
                    Nasıl Alınır?
                  </button>
                </div>
                <div className="relative">
                  <Key size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Anahtarınızı buraya yapıştırın..."
                    className="w-full pl-10 pr-10 py-3 bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-teal-500/20 rounded-xl text-sm transition-all outline-none"
                  />
                  {apiKeyInput && (
                    <button
                      onClick={() => setApiKeyInput('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {showApiHelp && (
                  <div className="mt-4 p-4 bg-teal-50 border border-teal-100 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-300">
                    <h4 className="text-xs font-bold text-teal-800 mb-3 flex items-center gap-2">
                      <Sparkles size={14} />
                      3 Adımda Ücretsiz Anahtar Al
                    </h4>
                    <div className="space-y-3">
                      <div className="flex gap-3">
                        <span className="flex-shrink-0 w-5 h-5 bg-teal-200 text-teal-700 rounded-full flex items-center justify-center text-[10px] font-bold">1</span>
                        <p className="text-[11px] text-teal-900/80 leading-snug">
                          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline font-bold text-teal-700">Google AI Studio</a>'ya gidin ve Google hesabınızla giriş yapın.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="flex-shrink-0 w-5 h-5 bg-teal-200 text-teal-700 rounded-full flex items-center justify-center text-[10px] font-bold">2</span>
                        <p className="text-[11px] text-teal-900/80 leading-snug">
                          <span className="font-bold">"Create API key"</span> butonuna tıklayın ve anahtarınızı kopyalayın.
                        </p>
                      </div>
                      <div className="flex gap-3">
                        <span className="flex-shrink-0 w-5 h-5 bg-teal-200 text-teal-700 rounded-full flex items-center justify-center text-[10px] font-bold">3</span>
                        <p className="text-[11px] text-teal-900/80 leading-snug">
                          Kopyaladığınız kodu yukarıdaki kutuya yapıştırıp <span className="font-bold">Kaydet</span>'e basın.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {!showApiHelp && (
                  <p className="mt-3 text-[10px] text-slate-400 leading-relaxed px-1">
                    * Kendi anahtarınızı kullanarak sistem limitlerine takılmadan daha hızlı ve sınırsız bir deneyim yaşayabilirsiniz.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <button
                  onClick={() => handleSaveApiKeys(apiKeyInput)}
                  className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-bold transition-all active:scale-95 shadow-lg"
                >
                  Kaydet
                </button>
                <button
                  onClick={() => handleTestPool('user')}
                  disabled={isTestingKeys || !apiKeyInput.trim()}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-2
                    ${isTestingKeys ? 'bg-slate-100 border-slate-200 text-slate-400' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  {isTestingKeys ? <Loader2 size={14} className="animate-spin" /> : <Activity size={14} />}
                  Kendi Anahtarlarını Test Et
                </button>
                {isAdmin && (
                  <button
                    onClick={() => handleTestPool('system')}
                    disabled={isTestingKeys}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-2
                      ${isTestingKeys ? 'bg-slate-100 border-slate-200 text-slate-400' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    {isTestingKeys ? <Loader2 size={14} className="animate-spin" /> : <ShieldAlert size={14} />}
                    Sistem Anahtarlarını Test Et
                  </button>
                )}
              </div>

              {(Object.values(testResults).some(pool => Object.keys(pool).length > 0)) && (
                <div className="pt-4 border-t border-slate-100 space-y-4 max-h-52 overflow-y-auto custom-scrollbar px-1">
                  {keyPools.map(pool => (
                    (pool.id === 'user' || isAdmin) && Object.keys(testResults[pool.id] || {}).length > 0 && (
                      <div key={pool.id}>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-1">{pool.label}</p>
                        <div className="flex flex-wrap gap-1.5 px-1">
                          {Object.entries(testResults[pool.id] || {}).map(([key, result], idx) => {
                            const res = result as { status: string, message?: string };
                            const label = `${pool.id[0].toUpperCase()}${idx + 1}`;
                            return (
                              <div
                                key={idx}
                                onMouseEnter={() => setActiveTestInfo({ poolId: pool.id, status: res.status, message: res.message, key: key, label })}
                                className={`px-2 h-6 rounded-md flex items-center justify-center text-[10px] font-bold min-w-[32px] cursor-help transition-all hover:scale-110 active:scale-95
                                  ${res.status === 'ok' ? 'bg-teal-100 text-teal-700 shadow-sm shadow-teal-200/50' :
                                    res.status === 'error' ? 'bg-red-100 text-red-700 shadow-sm shadow-red-200/50' :
                                      'bg-slate-100 text-slate-400 animate-pulse'}`}
                              >
                                {label}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )
                  ))}
                </div>
              )}

              {/* Fixed Detail Panel for API Keys (Outside Scroll Area) */}
              <div className={`mt-4 pt-4 border-t border-slate-100 transition-all duration-300 ${activeTestInfo ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}>
                {activeTestInfo && (
                  <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-xl border border-white/10 overflow-hidden relative group">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full animate-pulse ${activeTestInfo.status === 'ok' ? 'bg-teal-400' : 'bg-red-400'}`}></span>
                        <span className="text-xs font-bold uppercase tracking-wider">{activeTestInfo.label} Durumu</span>
                      </div>
                      <span className="text-[9px] opacity-40 font-mono tracking-tighter">{activeTestInfo.key.slice(0, 16)}...</span>
                    </div>
                    <p className="text-[11px] leading-relaxed opacity-90 font-medium">
                      {activeTestInfo.status === 'error'
                        ? (activeTestInfo.message || "Bilinmeyen bir hata oluştu.")
                        : "Bu API anahtarı şu an sorunsuz çalışıyor ve içerik üretmeye hazır."}
                    </p>
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl pointer-events-none"></div>
                  </div>
                )}
              </div>

              {/* Admin Mode Section */}
              <div className="pt-4 border-t border-slate-100 mt-4">
                <div className="flex items-center justify-between mb-3 px-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <ShieldCheck size={12} className={isAdmin ? 'text-teal-500' : 'text-slate-400'} />
                    Yönetici Modu
                  </label>
                  {isAdmin && (
                    <button
                      onClick={handleAdminLogout}
                      className="text-[10px] font-bold text-red-500 hover:text-red-600"
                    >
                      Çıkış Yap
                    </button>
                  )}
                </div>

                {!isAdmin ? (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="password"
                        value={adminPass}
                        onChange={(e) => setAdminPass(e.target.value)}
                        placeholder="Admin Şifresi"
                        className="w-full pl-9 pr-4 py-2 bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-slate-500/20 rounded-xl text-xs outline-none transition-all"
                      />
                    </div>
                    <button
                      onClick={handleAdminLogin}
                      className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
                    >
                      Giriş
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 bg-teal-50 border border-teal-100 rounded-2xl flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-600">
                        <ShieldCheck size={16} />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-teal-900">Yönetici Girişi Yapıldı</p>
                        <p className="text-[9px] text-teal-700/70">Kısıtlamalar sizin için kaldırıldı.</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setIsSettingsOpen(false);
                        setIsAdminDashboardOpen(true);
                      }}
                      className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl flex items-center justify-between hover:bg-slate-800 transition-all group active:scale-[0.98]"
                    >
                      <div className="flex items-center gap-2">
                        <Cpu size={14} className="text-teal-400" />
                        <span className="text-[11px] font-bold">Sistem Stats & Kayıtlar</span>
                      </div>
                      <ChevronRight size={14} className="text-slate-500 group-hover:text-teal-400" />
                    </button>
                  </div>
                )}
                {adminError && <p className="mt-2 text-[9px] text-red-500 px-1 font-bold">{adminError}</p>}
              </div>

            </div>
          </div>
        )}

        <div className="flex gap-2">
          {/* Settings Toggle Button */}
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className={`p-3.5 rounded-2xl backdrop-blur-md border shadow-lg transition-all active:scale-95 ${isSettingsOpen ? 'bg-slate-800 text-white border-slate-700' : 'bg-white/60 border-white/40 text-slate-500 hover:bg-white/80'}`}
          >
            <Settings size={20} className={isSettingsOpen ? 'animate-spin-slow' : ''} />
          </button>

          {/* Status Indicator */}
          <div className={`
            flex items-center gap-3 px-4 py-2.5 rounded-2xl backdrop-blur-md border shadow-lg transition-all
            ${aiStatus === 'loading' ? 'bg-blue-50/80 border-blue-200 text-blue-700' :
              aiStatus === 'success' ? 'bg-teal-50/80 border-teal-200 text-teal-700' :
                aiStatus === 'error' ? 'bg-red-50/80 border-red-200 text-red-700' :
                  'bg-white/60 border-white/40 text-slate-500'}
          `}>
            <div className="relative">
              <Cpu className={`w-5 h-5 ${aiStatus === 'loading' ? 'animate-pulse' : ''}`} />
              {aiStatus === 'loading' && <Loader2 className="w-3 h-3 absolute -top-1 -right-1 animate-spin" />}
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                Molla Bağlantısı {aiKeyInfo ? `(${aiKeyInfo.poolLabel}: ${aiKeyInfo.current}/${aiKeyInfo.total})` : ''}
              </span>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-xs font-semibold">
                  {aiStatus === 'idle' && 'Beklemede'}
                  {aiStatus === 'loading' && 'Bağlanıyor...'}
                  {aiStatus === 'success' && 'Bağlantı Başarılı'}
                  {aiStatus === 'error' && 'Bağlantı Hatası'}
                </span>
                {aiStatus === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                {aiStatus === 'error' && <AlertCircle className="w-3.5 h-3.5" />}
              </div>
            </div>
          </div>
        </div>
      </div>

      <FlashcardModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        verse={currentVerse}
        emotionLabel={selectedEmotion?.label || ''}
        onRefresh={handleRefresh}
        isLoading={isLoading}
        isAiMode={isAiMode}
        error={aiError}
        onOpenSettings={() => {
          setIsModalOpen(false);
          setIsSettingsOpen(true);
        }}
        id={selectedEmotion?.id || ''}
        onResetSeen={handleResetSeen}
      />

      <AdminDashboard
        isOpen={isAdminDashboardOpen}
        onClose={() => setIsAdminDashboardOpen(false)}
      />
    </div>
  );
};

export default App;