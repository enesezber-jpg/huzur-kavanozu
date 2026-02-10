import React, { useState, useEffect } from 'react';
import {
    BarChart3, Database, ClipboardList, ShieldCheck,
    X, RefreshCw, ChevronRight, ChevronDown, Clock, MousePointer2, Key
} from 'lucide-react';
import { Verse, Emotion } from '../types';
import { EMOTIONS_LIST, INITIAL_VERSES } from '../constants';

interface AdminDashboardProps {
    isOpen: boolean;
    onClose: () => void;
}

interface AdminStats {
    ipLimits: Record<string, { date: string, count: number, ua?: string, city?: string, region?: string, firstSeen?: string, totalRequests?: number }>;
    totalVerses: number;
    verseBreakdown: Record<string, number>;
    keyUsage: {
        system: Record<string, number>;
        user: Record<string, number>;
    };
    logs: Array<{ time: string, type: string, message: string }>;
    cityBreakdown?: Record<string, number>;
    onlineCount: number;
    totalUniqueVisitors: number;
}

import TURKEY_MAP from './turkey-map.json';

// Şehir isimlerini normalize ederek eşleştirme yapalım
const normalizeCityName = (name: string) => {
    return name.toLowerCase()
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
        .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/â/g, 'a').replace(/ê/g, 'e').replace(/î/g, 'i').replace(/ô/g, 'o').replace(/û/g, 'u')
        .trim();
};

const CITY_COORDS: Record<string, { x: number, y: number }> = TURKEY_MAP.reduce((acc, city) => {
    acc[normalizeCityName(city.name)] = { x: city.cx, y: city.cy };
    return acc;
}, {} as Record<string, { x: number, y: number }>);


const AdminDashboard: React.FC<AdminDashboardProps> = ({ isOpen, onClose }) => {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [remoteVerses, setRemoteVerses] = useState<Record<string, Verse[]>>({});
    const [activeTab, setActiveTab] = useState<'stats' | 'archive' | 'logs' | 'api'>('stats');
    const [expandedEmotions, setExpandedEmotions] = useState<Set<string>>(new Set());
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [existingKeys, setExistingKeys] = useState<string[]>([]);
    const [newKeysInput, setNewKeysInput] = useState('');
    const [isSavingKeys, setIsSavingKeys] = useState(false);
    const [isDirty, setIsDirty] = useState(false);

    const fetchData = async () => {
        setIsRefreshing(true);
        try {
            const statsResp = await fetch('/huzur-api/admin/stats');
            const statsData = await statsResp.json();

            // Merge remote counts with local counts for display
            const localTotal = Object.values(INITIAL_VERSES).flat().length;
            statsData.totalVerses += localTotal;

            setStats(statsData);

            const versesResp = await fetch('/huzur-api/verses');
            const versesData = await versesResp.json();
            setRemoteVerses(versesData);

            const keysResp = await fetch('/huzur-api/admin/system-keys');
            if (keysResp.ok) {
                const keysData = await keysResp.json();
                setExistingKeys(keysData);
                setIsDirty(false);
            }
        } catch (err) {
            console.error('Admin veri çekme hatası:', err);
        }
        setIsRefreshing(false);
    };

    const handleKeyAdd = () => {
        if (!newKeysInput.trim()) return;
        const keysToAdd = newKeysInput.split(/[\n,]+/).map(k => k.trim()).filter(k => k !== '');

        // Avoid duplicates
        const uniqueNewKeys = keysToAdd.filter(k => !existingKeys.includes(k));

        if (uniqueNewKeys.length > 0) {
            setExistingKeys([...existingKeys, ...uniqueNewKeys]);
            setNewKeysInput('');
            setIsDirty(true);
        }
    };

    const handleKeyDelete = (index: number) => {
        const next = [...existingKeys];
        next.splice(index, 1);
        setExistingKeys(next);
        setIsDirty(true);
    };

    const saveKeys = async () => {
        setIsSavingKeys(true);
        try {
            const resp = await fetch('/huzur-api/admin/system-keys', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ keys: existingKeys })
            });
            if (resp.ok) {
                // alert('Sistem anahtarları güncellendi!');
                await fetchData();
            }
        } catch (err) {
            alert('Kaydedilirken hata oluştu.');
        }
        setIsSavingKeys(false);
    };

    useEffect(() => {
        if (isOpen) {
            fetchData();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const toggleEmotion = (id: string) => {
        const next = new Set(expandedEmotions);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setExpandedEmotions(next);
    };

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            day: '2-digit',
            month: '2-digit'
        });
    };

    return (
        <div className="fixed inset-0 z-[60] bg-white/80 backdrop-blur-2xl flex flex-col animate-in fade-in duration-300">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-white/50">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500 flex items-center justify-center text-white shadow-lg shadow-teal-200">
                        <ShieldCheck size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Molla Kontrol Paneli</h2>
                        <p className="text-xs text-slate-500 font-medium">Sistem durumu ve yerel arşiv yönetimi</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchData}
                        disabled={isRefreshing}
                        className="p-2.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-all active:scale-95 disabled:opacity-50"
                    >
                        <RefreshCw size={20} className={isRefreshing ? 'animate-spin' : ''} />
                    </button>
                    <button
                        onClick={onClose}
                        className="p-2.5 rounded-xl hover:bg-red-50 text-red-500 transition-all active:scale-95"
                    >
                        <X size={20} />
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="px-6 border-b border-slate-100 flex gap-4 bg-white/30">
                {[
                    { id: 'stats', label: 'İstatistikler', icon: BarChart3 },
                    { id: 'api', label: 'API Yönetimi', icon: Key },
                    { id: 'archive', label: 'Yerel Arşiv', icon: Database },
                    { id: 'logs', label: 'Aktivite Günlüğü', icon: ClipboardList },
                ].map((tab) => (activeTab === tab.id
                    ? (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className="flex items-center gap-2 py-4 px-2 border-b-2 border-teal-500 text-teal-600 transition-all font-medium text-sm"
                        >
                            <tab.icon size={18} />
                            {tab.label}
                        </button>
                    ) : (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className="flex items-center gap-2 py-4 px-2 border-b-2 border-transparent text-slate-500 hover:text-slate-700 transition-all font-medium text-sm"
                        >
                            <tab.icon size={18} />
                            {tab.label}
                        </button>
                    )
                ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                {activeTab === 'stats' && stats && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                        {/* Summary Cards */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Şu An Online</p>
                            <div className="flex items-center gap-3">
                                <h3 className="text-3xl font-bold text-slate-800">{stats.onlineCount}</h3>
                                <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></div>
                            </div>
                            <div className="mt-4 flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full w-fit text-xs font-bold">
                                <Clock size={14} />
                                Son 5 Dakika
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 font-bold">
                            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Toplam Ziyaretçi</p>
                            <h3 className="text-3xl font-bold text-slate-800">{stats.totalUniqueVisitors || 0}</h3>
                            <div className="mt-4 flex items-center gap-2 text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full w-fit text-xs font-bold">
                                <MousePointer2 size={14} />
                                Tüm Zamanlar (IP)
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Günlük Sorgu</p>
                            <h3 className="text-3xl font-bold text-slate-800">
                                {Object.values(stats.ipLimits).reduce((acc: number, curr: any) => acc + (curr.count || 0), 0)}
                            </h3>
                            <div className="mt-4 flex items-center gap-2 text-amber-600 bg-amber-50 px-3 py-1 rounded-full w-fit text-xs font-bold">
                                <RefreshCw size={14} />
                                Bugün Yapılan AI Sorguları
                            </div>
                        </div>

                        {/* Turkey Map Section */}
                        <div className="md:col-span-2 lg:col-span-3 bg-white p-6 rounded-3xl shadow-sm border border-slate-100 relative overflow-hidden min-h-[400px]">
                            <div className="flex flex-col md:flex-row gap-8">
                                <div className="flex-1 relative">
                                    <div className="flex items-center gap-2 mb-6">
                                        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                                            <MousePointer2 size={16} />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 text-sm">Ziyaretçi Dağılımı</h4>
                                            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Şehir Bazlı Canlı Takip</p>
                                        </div>
                                    </div>

                                    {/* Turkey SVG Map dynamically rendered from GeoJSON */}
                                    <div className="relative w-full aspect-[1000/426] bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden group">
                                        <svg viewBox="0 0 1000 426" className="w-full h-full transition-all">
                                            <defs>
                                                <linearGradient id="mapGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                                    <stop offset="0%" stopColor="#134e4a" stopOpacity="0.8" />
                                                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0.8" />
                                                </linearGradient>
                                                <filter id="mapGlow">
                                                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                                                    <feMerge>
                                                        <feMergeNode in="coloredBlur" />
                                                        <feMergeNode in="SourceGraphic" />
                                                    </feMerge>
                                                </filter>
                                            </defs>

                                            {/* Decorative grid pattern */}
                                            <pattern id="dotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                                                <circle cx="10" cy="10" r="1" fill="white" opacity="0.1" />
                                            </pattern>
                                            <rect width="1000" height="426" fill="url(#dotGrid)" />

                                            {TURKEY_MAP.map((city) => {
                                                const hasVisitors = (stats.cityBreakdown?.[city.name] as number) > 0;
                                                return (
                                                    <path
                                                        key={city.id}
                                                        d={city.path}
                                                        fill={hasVisitors ? "rgba(20, 184, 166, 0.2)" : "url(#mapGradient)"}
                                                        stroke={hasVisitors ? "#14b8a6" : "#1e293b"}
                                                        strokeWidth="1"
                                                        className="transition-all duration-500 hover:fill-teal-500/30 hover:stroke-teal-400 cursor-default"
                                                    >
                                                        <title>{city.name}</title>
                                                    </path>
                                                );
                                            })}
                                        </svg>

                                        <div className="absolute inset-0 bg-gradient-to-tr from-teal-500/10 via-transparent to-blue-500/5 pointer-events-none"></div>

                                        {/* City Bubbles */}
                                        {Object.entries(stats.cityBreakdown || {}).map(([city, count]) => {
                                            const normalized = normalizeCityName(city);
                                            const coords = CITY_COORDS[normalized] || { x: Math.random() * 80 + 10, y: Math.random() * 60 + 20 };
                                            const countNum = count as number;
                                            const size = Math.min(45, 20 + countNum * 5);
                                            return (
                                                <div
                                                    key={city}
                                                    className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center cursor-help group/city"
                                                    style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                                                >
                                                    <div className="absolute inset-0 bg-white/20 rounded-full animate-ping duration-[4000ms]"></div>
                                                    <div
                                                        className="bg-white/10 backdrop-blur-md text-white rounded-full flex items-center justify-center font-bold text-[10px] shadow-2xl border border-white/30 relative z-10 hover:scale-125 hover:bg-teal-500/40 transition-all duration-300"
                                                        style={{ width: size, height: size }}
                                                    >
                                                        {countNum}
                                                    </div>
                                                    {/* Tooltip */}
                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-slate-800 text-white text-[10px] py-1 px-2 rounded-lg opacity-0 group-hover/city:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none">
                                                        {city}: {count} kişi
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="w-full md:w-64 space-y-4">
                                    <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-2">Şehir Listesi</h5>
                                    <div className="max-h-[300px] overflow-y-auto pr-2 space-y-1 custom-scrollbar">
                                        {Object.entries(stats.cityBreakdown || {}).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([city, count]) => (
                                            <div key={city} className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-colors group">
                                                <span className="text-xs font-semibold text-slate-600 group-hover:text-teal-600 transition-colors">{city}</span>
                                                <span className="text-xs font-bold bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full group-hover:bg-teal-50 group-hover:text-teal-600 transition-all">{count}</span>
                                            </div>
                                        ))}
                                        {(!stats.cityBreakdown || Object.keys(stats.cityBreakdown).length === 0) && (
                                            <p className="text-[10px] text-slate-400 italic p-4 text-center">Henüz konum verisi toplanıyor...</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* IP Limit List */}
                        <div className="md:col-span-2 lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                            <div className="p-4 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between">
                                <h4 className="font-bold text-slate-700 text-sm">Ziyaretçi Limitleri</h4>
                                <div className="flex flex-col items-end">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase">Yönetici kullanımı sayılmaz</span>
                                    <span className="text-[9px] text-slate-300 italic">Sunucu restartta bellek silinir</span>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="text-slate-400 font-medium border-b border-slate-50">
                                            <th className="px-6 py-3">IP Adresi</th>
                                            <th className="px-6 py-3">Lokasyon</th>
                                            <th className="px-6 py-3">Cihaz</th>
                                            <th className="px-6 py-3">Tarih</th>
                                            <th className="px-6 py-3 text-right">Molla Sorgu</th>
                                            <th className="px-6 py-3 text-center">İşlemler</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {Object.entries<any>(stats.ipLimits).map(([ip, data]) => (
                                            <tr key={ip} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-6 py-3 font-mono text-xs text-slate-600">{ip}</td>
                                                <td className="px-6 py-3">
                                                    <div className="flex flex-col">
                                                        <span className="text-xs font-bold text-slate-700">{data.city || 'Bilinmiyor'}</span>
                                                        <span className="text-[9px] text-slate-400">{data.region || '-'}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-3 text-[10px] text-slate-500 max-w-[200px] truncate" title={data.ua}>
                                                    {data.ua || 'Bilinmiyor'}
                                                </td>
                                                <td className="px-6 py-3 text-slate-500 whitespace-nowrap">{data.date}</td>
                                                <td className="px-6 py-3 text-right">
                                                    <span className={`font-bold ${data.count >= 5 ? 'text-red-500' : 'text-teal-600'}`}>
                                                        {data.count}
                                                    </span>
                                                    <span className="text-slate-300 mx-1">/</span>
                                                    <span className="text-slate-400">5</span>
                                                </td>
                                                <td className="px-6 py-3 text-center">
                                                    <button
                                                        onClick={async () => {
                                                            if (!confirm(`${ip} için limiti sıfırlamak istediğinize emin misiniz?`)) return;
                                                            try {
                                                                const resp = await fetch('/huzur-api/admin/reset-ip-limit', {
                                                                    method: 'POST',
                                                                    headers: { 'Content-Type': 'application/json' },
                                                                    body: JSON.stringify({ ip })
                                                                });
                                                                if (resp.ok) {
                                                                    await fetchData();
                                                                } else {
                                                                    alert('Sıfırlama başarısız oldu.');
                                                                }
                                                            } catch (err) {
                                                                alert('Hata oluştu.');
                                                            }
                                                        }}
                                                        className="px-3 py-1.5 text-xs font-bold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-600 transition-colors active:scale-95"
                                                        title="Limiti Sıfırla"
                                                    >
                                                        Sıfırla
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {Object.keys(stats.ipLimits).length === 0 && (
                                            <tr>
                                                <td colSpan={3} className="px-6 py-8 text-center text-slate-400 italic">
                                                    Henüz hiçbir ziyaretçi sorgusu bulunmuyor.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'api' && stats && (
                    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 italic">
                                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Molla (Sistem) Kullanımı</p>
                                <div className="space-y-2 mt-4">
                                    {Object.entries<number>(stats.keyUsage.system).map(([idx, count]) => (
                                        <div key={idx} className="flex items-center justify-between text-sm">
                                            <span className="text-slate-600 font-mono text-xs">System Key #{parseInt(idx) + 1}</span>
                                            <span className="bg-teal-50 text-teal-600 px-2 py-0.5 rounded-full font-bold text-[10px]">{count} İstek</span>
                                        </div>
                                    ))}
                                    {Object.keys(stats.keyUsage.system).length === 0 && <p className="text-xs text-slate-400">Henüz kullanım yok.</p>}
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Özel (Ziyaretçi) Kullanımı</p>
                                <div className="space-y-2 mt-4 max-h-[150px] overflow-y-auto custom-scrollbar">
                                    {Object.entries<number>(stats.keyUsage.user).map(([key, count]) => (
                                        <div key={key} className="flex items-center justify-between text-sm">
                                            <span className="text-slate-600 font-mono text-xs">{key}***</span>
                                            <span className="bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full font-bold text-[10px]">{count} İstek</span>
                                        </div>
                                    ))}
                                    {Object.keys(stats.keyUsage.user).length === 0 && <p className="text-xs text-slate-400">Henüz özel anahtar kullanımı yok.</p>}
                                </div>
                            </div>
                        </div>

                        {/* Management Section */}
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-teal-100 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-5">
                                <Key size={80} />
                            </div>
                            <div className="relative z-10 space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="font-bold text-slate-800">Sistem API Anahtarları</h4>
                                        <p className="text-xs text-slate-500 mt-1">Mevcut anahtarları yönetin veya yenilerini ekleyin.</p>
                                    </div>
                                    {isDirty && <span className="text-amber-600 bg-amber-50 px-3 py-1 text-xs font-bold rounded-full animate-pulse">Kaydedilmemiş Değişiklikler Var</span>}
                                </div>

                                {/* Existing Keys List */}
                                <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar bg-slate-50 p-4 rounded-xl border border-slate-100">
                                    {existingKeys.map((key, idx) => {
                                        const masked = key.length > 8 ? key.slice(0, 4) + '...' + key.slice(-4) : '****';
                                        const usage = stats.keyUsage.system?.[masked] || 0;
                                        return (
                                            <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200 shadow-sm group hover:border-teal-200 transition-all">
                                                <div className="flex items-center gap-3">
                                                    <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-[10px] font-bold">
                                                        {idx + 1}
                                                    </span>
                                                    <div className="flex flex-col">
                                                        <span className="font-mono text-xs text-slate-600 font-bold tracking-wider">{masked}</span>
                                                        <span className="text-[10px] text-teal-600 font-bold">{usage} Kullanım</span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleKeyDelete(idx)}
                                                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Anahtarı Sil"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                    {existingKeys.length === 0 && (
                                        <p className="text-center text-xs text-slate-400 italic py-4">Henüz kayıtlı anahtar yok.</p>
                                    )}
                                </div>

                                {/* Add New Keys */}
                                <div className="space-y-3 pt-4 border-t border-slate-100">
                                    <h5 className="font-bold text-slate-700 text-xs">Yeni Anahtar Ekle</h5>
                                    <div className="flex gap-2">
                                        <textarea
                                            value={newKeysInput}
                                            onChange={(e) => setNewKeysInput(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleKeyAdd();
                                                }
                                            }}
                                            placeholder="AI Studio anahtarlarını yapıştırın (virgül veya yeni satır ile ayırın)"
                                            className="flex-1 h-20 p-3 bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-teal-500/20 rounded-xl text-slate-700 font-mono text-xs transition-all outline-none resize-none"
                                        />
                                        <button
                                            onClick={handleKeyAdd}
                                            disabled={!newKeysInput.trim()}
                                            className="px-4 bg-teal-50 text-teal-600 hover:bg-teal-100 disabled:opacity-50 disabled:hover:bg-teal-50 rounded-xl font-bold text-xs transition-all flex flex-col items-center justify-center gap-1 min-w-[80px]"
                                        >
                                            <Key size={16} />
                                            Ekle
                                        </button>
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 pt-2">
                                    <button
                                        onClick={fetchData}
                                        disabled={!isDirty}
                                        className="px-6 py-2.5 rounded-xl border border-slate-200 text-slate-500 font-bold text-xs hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Değişiklikleri Geri Al
                                    </button>
                                    <button
                                        onClick={saveKeys}
                                        disabled={isSavingKeys || !isDirty}
                                        className="px-8 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs shadow-lg transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                                    >
                                        {isSavingKeys ? <RefreshCw size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                                        Tümünü Kaydet
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'archive' && (
                    <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
                        <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start gap-3">
                            <Database className="text-blue-500 mt-1 shrink-0" size={20} />
                            <div>
                                <h4 className="font-bold text-blue-800 text-sm">Arşiv Hakkında</h4>
                                <p className="text-blue-600 text-xs leading-relaxed mt-1">
                                    Burada hem "Sabit" (kod içinde kayıtlı olanlar) hem de "AI Arşivi" (Molla'nın bulup kaydettikleri) bir arada listelenir.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-3">
                            {EMOTIONS_LIST.map((emo) => {
                                const localVerses = INITIAL_VERSES[emo.id] || [];
                                const userVerses = remoteVerses[emo.id] || [];
                                const allVerses = [
                                    ...localVerses.map(v => ({ ...v, type: 'sabit' })),
                                    ...userVerses.map(v => ({ ...v, type: 'user' }))
                                ];
                                const isExpanded = expandedEmotions.has(emo.id);

                                return (
                                    <div key={emo.id} className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                                        <button
                                            onClick={() => toggleEmotion(emo.id)}
                                            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-2 h-2 rounded-full ${allVerses.length > 0 ? 'bg-teal-500' : 'bg-slate-200'}`} />
                                                <span className="font-bold text-slate-700">{emo.label}</span>
                                                <div className="flex gap-1.5">
                                                    {localVerses.length > 0 && (
                                                        <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-bold">
                                                            {localVerses.length} Sabit
                                                        </span>
                                                    )}
                                                    {userVerses.length > 0 && (
                                                        <span className="text-[10px] bg-teal-50 text-teal-600 px-2 py-0.5 rounded-full font-bold border border-teal-100">
                                                            {userVerses.length} AI Arşivi
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                        </button>

                                        {isExpanded && (
                                            <div className="p-4 pt-0 space-y-3 bg-slate-50/30">
                                                {allVerses.length > 0 ? (
                                                    allVerses.map((v, idx) => (
                                                        <div key={idx} className="bg-white border border-slate-100 p-4 rounded-xl shadow-sm relative overflow-hidden">
                                                            <div className={`absolute top-0 left-0 w-1 h-full ${v.type === 'sabit' ? 'bg-slate-200' : 'bg-teal-400'}`} />
                                                            <p className="text-slate-800 text-sm italic mb-2 leading-relaxed">"{v.text}"</p>
                                                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-50">
                                                                <div className="flex items-center gap-2">
                                                                    <span className={`text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ${v.type === 'sabit' ? 'bg-slate-100 text-slate-400' : 'bg-teal-50 text-teal-500'}`}>
                                                                        {v.type === 'sabit' ? 'SABİT' : 'AI KAYDI'}
                                                                    </span>
                                                                    <span className="text-xs font-bold text-slate-500">{v.source}</span>
                                                                </div>
                                                                <span className="text-[10px] text-slate-400 italic">"{v.note?.slice(0, 30)}..."</span>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="text-xs text-slate-400 italic text-center py-4">Bu kategori boş.</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {activeTab === 'logs' && stats && (
                    <div className="bg-slate-900 rounded-2xl shadow-xl overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
                        <div className="p-4 bg-slate-800/50 border-b border-slate-700 flex items-center gap-2">
                            <Clock size={16} className="text-teal-400" />
                            <h4 className="font-bold text-slate-300 text-sm">Sistem Olayları (Son 100)</h4>
                        </div>
                        <div className="divide-y divide-slate-800">
                            {stats.logs.map((log, idx) => (
                                <div key={idx} className="p-4 hover:bg-slate-800/30 transition-colors flex items-start gap-4">
                                    <span className="text-[10px] font-mono text-slate-500 pt-1 shrink-0">{formatDate(log.time)}</span>
                                    <div>
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase mr-2 ${log.type === 'AI_REQUEST' ? 'bg-blue-900 text-blue-300' :
                                            log.type === 'VERSE_SAVED' ? 'bg-teal-900 text-teal-300' :
                                                log.type === 'ADMIN_LOGIN' ? 'bg-purple-900 text-purple-300' :
                                                    log.type === 'SERVER_ERROR' ? 'bg-red-900 text-red-300' :
                                                        'bg-slate-700 text-slate-300'
                                            }`}>
                                            {log.type}
                                        </span>
                                        <span className="text-slate-300 text-sm">{log.message}</span>
                                    </div>
                                </div>
                            ))}
                            {stats.logs.length === 0 && (
                                <div className="p-12 text-center text-slate-500 italic text-sm">
                                    Henüz bir aktivite kaydedilmedi.
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;
