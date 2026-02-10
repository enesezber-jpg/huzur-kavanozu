import React from 'react';
import { Cpu, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { AIStatus } from '../types';

interface StatusIndicatorProps {
    status: AIStatus;
    keyInfo: { current: number; total: number; poolLabel: string } | null;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status, keyInfo }) => {
    return (
        <div className={`
      flex items-center gap-3 px-4 py-2.5 rounded-2xl backdrop-blur-md border shadow-lg transition-all
      ${status === 'loading' ? 'bg-blue-50/80 border-blue-200 text-blue-700' :
                status === 'success' ? 'bg-teal-50/80 border-teal-200 text-teal-700' :
                    status === 'error' ? 'bg-red-50/80 border-red-200 text-red-700' :
                        'bg-white/60 border-white/40 text-slate-500'}
    `}>
            <div className="relative">
                <Cpu className={`w-5 h-5 ${status === 'loading' ? 'animate-pulse' : ''}`} />
                {status === 'loading' && <Loader2 className="w-3 h-3 absolute -top-1 -right-1 animate-spin" />}
            </div>
            <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                    AI Bağlantısı {keyInfo ? `(${keyInfo.poolLabel}: ${keyInfo.current}/${keyInfo.total})` : ''}
                </span>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="text-xs font-semibold">
                        {status === 'idle' && 'Beklemede'}
                        {status === 'loading' && 'Sorgulanıyor...'}
                        {status === 'success' && 'Başarılı'}
                        {status === 'error' && 'Hata Oluştu'}
                    </span>
                    {status === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {status === 'error' && <AlertCircle className="w-3.5 h-3.5" />}
                </div>
            </div>
        </div>
    );
};
