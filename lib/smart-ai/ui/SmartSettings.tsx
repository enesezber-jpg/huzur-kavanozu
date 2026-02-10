import React, { useState } from 'react';
import {
    Settings, X, Key, HelpCircle, Activity, ShieldCheck, Lock,
    ChevronRight, Loader2, Cpu, Sparkles, AlertCircle, CheckCircle2
} from 'lucide-react';
import { KeyTestResult } from '../types';

interface SmartSettingsProps {
    userKeys: string[];
    onSaveKeys: (keys: string[]) => void;
    onTestKeys: (keys: string[]) => Promise<Record<string, KeyTestResult>>;
    isAdmin: boolean;
    onAdminLogin: (pass: string) => Promise<boolean>;
    onAdminLogout: () => void;
    onAdminDashboardOpen?: () => void;
}

export const SmartSettings: React.FC<SmartSettingsProps> = ({
    userKeys,
    onSaveKeys,
    onTestKeys,
    isAdmin,
    onAdminLogin,
    onAdminLogout,
    onAdminDashboardOpen
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [keyInput, setKeyInput] = useState(userKeys.join(', '));
    const [adminPass, setAdminPass] = useState('');
    const [adminError, setAdminError] = useState('');
    const [isTesting, setIsTesting] = useState(false);
    const [testResults, setTestResults] = useState<Record<string, KeyTestResult>>({});
    const [showApiHelp, setShowApiHelp] = useState(false);
    const [activeTestKey, setActiveTestKey] = useState<string | null>(null);

    const handleSave = () => {
        const keys = keyInput.split(',').map(k => k.trim()).filter(k => k);
        onSaveKeys(keys);
        setTestResults({});
    };

    const handleTest = async () => {
        // Test the keys currently in the input box (not stale prop)
        const keysToTest = keyInput.split(',').map(k => k.trim()).filter(k => k);
        if (keysToTest.length === 0) return;

        setIsTesting(true);
        setTestResults(
            keysToTest.reduce((acc, k) => ({ ...acc, [k]: { status: 'pending' as const } }), {})
        );

        const results = await onTestKeys(keysToTest);
        setTestResults(results);
        setIsTesting(false);
    };

    const handleAdminLogin = async () => {
        setAdminError('');
        const ok = await onAdminLogin(adminPass);
        if (ok) {
            setAdminPass('');
        } else {
            setAdminError('Hatalı şifre');
        }
    };

    const testEntries = Object.entries(testResults);

    return (
        <div className="relative">
            {/* Settings Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-3.5 rounded-2xl backdrop-blur-md border shadow-lg transition-all active:scale-95 ${isOpen
                    ? 'bg-slate-800 text-white border-slate-700'
                    : 'bg-white/60 border-white/40 text-slate-500 hover:bg-white/80'
                    }`}
            >
                <Settings size={20} className={isOpen ? 'animate-spin-slow' : ''} />
            </button>

            {/* Settings Panel */}
            {isOpen && (
                <div className="absolute bottom-14 right-0 w-80 bg-white/90 backdrop-blur-xl border border-white/40 rounded-3xl shadow-2xl p-6 origin-bottom-right z-50">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            <Key size={18} className="text-teal-500" />
                            AI Ayarları
                        </h3>
                        <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600">
                            <X size={18} />
                        </button>
                    </div>

                    <div className="space-y-5">
                        {/* API Key Input Section */}
                        <div>
                            <div className="flex items-center justify-between mb-2 px-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                    Gemini API Anahtarların
                                </label>
                                <button
                                    onClick={() => setShowApiHelp(!showApiHelp)}
                                    className="text-[10px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1 transition-colors"
                                >
                                    <HelpCircle size={12} />
                                    Nasıl Alınır?
                                </button>
                            </div>

                            <textarea
                                value={keyInput}
                                onChange={(e) => setKeyInput(e.target.value)}
                                placeholder="AI Studio'dan aldığınız anahtarları virgülle ayırarak yapıştırın..."
                                className="w-full p-3 bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-teal-500/20 rounded-xl text-xs min-h-[70px] outline-none transition-all resize-none"
                            />

                            {/* API Help Guide */}
                            {showApiHelp && (
                                <div className="mt-3 p-4 bg-teal-50 border border-teal-100 rounded-2xl">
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
                                <p className="mt-2 text-[10px] text-slate-400 leading-relaxed px-1">
                                    * Kendi anahtarınızı kullanarak sistem limitlerine takılmadan sınırsız bir deneyim yaşayabilirsiniz.
                                </p>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col gap-2">
                            <button
                                onClick={handleSave}
                                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-bold transition-all active:scale-95 shadow-lg"
                            >
                                Kaydet
                            </button>
                            <button
                                onClick={handleTest}
                                disabled={isTesting || !keyInput.trim()}
                                className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-2
                  ${isTesting
                                        ? 'bg-slate-100 border-slate-200 text-slate-400'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    } disabled:opacity-50`}
                            >
                                {isTesting ? <Loader2 size={14} className="animate-spin" /> : <Activity size={14} />}
                                Anahtarları Test Et
                            </button>
                        </div>

                        {/* Test Results */}
                        {testEntries.length > 0 && (
                            <div className="pt-4 border-t border-slate-100 space-y-3">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Test Sonuçları</p>
                                <div className="flex flex-wrap gap-1.5 px-1">
                                    {testEntries.map(([key, _result], idx) => {
                                        const result = _result as KeyTestResult;
                                        const label = `K${idx + 1}`;
                                        return (
                                            <div
                                                key={key}
                                                onMouseEnter={() => setActiveTestKey(key)}
                                                onMouseLeave={() => setActiveTestKey(null)}
                                                className={`px-2.5 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold min-w-[36px] cursor-help transition-all hover:scale-110
                          ${result.status === 'ok'
                                                        ? 'bg-teal-100 text-teal-700 shadow-sm shadow-teal-200/50'
                                                        : result.status === 'error'
                                                            ? 'bg-red-100 text-red-700 shadow-sm shadow-red-200/50'
                                                            : 'bg-slate-100 text-slate-400 animate-pulse'
                                                    }`}
                                            >
                                                {result.status === 'ok' && <CheckCircle2 size={10} className="mr-1" />}
                                                {result.status === 'error' && <AlertCircle size={10} className="mr-1" />}
                                                {label}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Detail Card on Hover */}
                                {activeTestKey && testResults[activeTestKey] && (
                                    <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-xl border border-white/10 overflow-hidden relative">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className={`w-2 h-2 rounded-full animate-pulse ${testResults[activeTestKey].status === 'ok' ? 'bg-teal-400' : 'bg-red-400'}`} />
                                                <span className="text-xs font-bold uppercase tracking-wider">
                                                    K{testEntries.findIndex(([k]) => k === activeTestKey) + 1} Durumu
                                                </span>
                                            </div>
                                            <span className="text-[9px] opacity-40 font-mono tracking-tighter">
                                                {activeTestKey.slice(0, 16)}...
                                            </span>
                                        </div>
                                        <p className="text-[11px] leading-relaxed opacity-90 font-medium">
                                            {testResults[activeTestKey].status === 'error'
                                                ? (testResults[activeTestKey].message || "Bilinmeyen bir hata oluştu.")
                                                : "Bu API anahtarı sorunsuz çalışıyor ve içerik üretmeye hazır ✓"}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Admin Section */}
                        <div className="pt-4 border-t border-slate-100">
                            <div className="flex items-center justify-between mb-3 px-1">
                                <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                    <ShieldCheck size={12} className={isAdmin ? 'text-teal-500' : 'text-slate-400'} />
                                    Yönetici Modu
                                </span>
                                {isAdmin && (
                                    <button onClick={onAdminLogout} className="text-[10px] text-red-500 font-bold hover:text-red-600">
                                        Çıkış Yap
                                    </button>
                                )}
                            </div>

                            {!isAdmin ? (
                                <div className="space-y-2">
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                            <input
                                                type="password"
                                                value={adminPass}
                                                onChange={(e) => { setAdminPass(e.target.value); setAdminError(''); }}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin()}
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
                                    {adminError && (
                                        <p className="text-[9px] text-red-500 px-1 font-bold flex items-center gap-1">
                                            <AlertCircle size={10} /> {adminError}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="p-3 bg-teal-50 border border-teal-100 rounded-2xl flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-600">
                                            <ShieldCheck size={16} />
                                        </div>
                                        <div>
                                            <p className="text-[11px] font-bold text-teal-900">Yönetici Girişi Yapıldı</p>
                                            <p className="text-[9px] text-teal-700/70">Kısıtlamalar kaldırıldı.</p>
                                        </div>
                                    </div>
                                    {onAdminDashboardOpen && (
                                        <button
                                            onClick={() => {
                                                setIsOpen(false);
                                                onAdminDashboardOpen();
                                            }}
                                            className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl flex items-center justify-between hover:bg-slate-800 transition-all group active:scale-[0.98]"
                                        >
                                            <div className="flex items-center gap-2">
                                                <Cpu size={14} className="text-teal-400" />
                                                <span className="text-[11px] font-bold">Sistem Stats & Kayıtlar</span>
                                            </div>
                                            <ChevronRight size={14} className="text-slate-500 group-hover:text-teal-400" />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
