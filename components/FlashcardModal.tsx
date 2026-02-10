import React, { useState, useEffect, useRef } from 'react';
import { X, Share2, Sparkles, RefreshCw, Search, Image as ImageIcon, FileText, Loader2, Settings, BookHeart } from 'lucide-react';
import html2canvas from 'html2canvas';
import { Verse } from '../types';

interface FlashcardModalProps {
  verse: Verse | null;
  emotionLabel: string;
  isOpen: boolean;
  onClose: () => void;
  onRefresh: (mode: 'local' | 'ai') => void;
  isLoading: boolean;
  id: string; // emotion id
  isAiMode: boolean;
  error?: string | null;
  onOpenSettings?: () => void;
  onResetSeen?: (id: string) => void;
}

const FlashcardModal: React.FC<FlashcardModalProps> = ({
  verse,
  emotionLabel,
  id,
  isOpen,
  onClose,
  onRefresh,
  isLoading,
  isAiMode,
  error,
  onOpenSettings,
  onResetSeen
}) => {
  const [showContent, setShowContent] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => setShowContent(true), 100);
    } else {
      document.body.style.overflow = 'unset';
      setShowContent(false);
      setShowShareMenu(false);
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleShareText = async () => {
    if (!verse) return;
    const shareText = `"${verse.text}"\n\n${verse.source}\n\nNot: ${verse.note}\n\n- Huzur Kavanozu`;

    // Web Share API support check
    if (navigator.share && window.isSecureContext) {
      try {
        await navigator.share({
          title: 'Huzur Kavanozu',
          text: shareText,
        });
      } catch (err) {
        console.log('Share canceled', err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        alert('✨ Metin kopyalandı! Dilediğin yerde paylaşabilirsin.');
      } catch (err) {
        console.error('Failed to copy', err);
        alert('Kopyalama yapılamadı.');
      }
    }
    setShowShareMenu(false);
  };

  const handleShareImage = async () => {
    if (!cardRef.current) return;
    setIsCapturing(true);
    setShowShareMenu(false);

    try {
      // Capture the card
      const canvas = await html2canvas(cardRef.current, {
        scale: 2, // High resolution
        backgroundColor: '#f8fafc', // Light slate bg for image
        useCORS: true,
        logging: false
      });

      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Blob creation failed');

      const file = new File([blob], 'huzur-kavanozu-kart.png', { type: 'image/png' });

      // Share using Web Share API
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] }) && window.isSecureContext) {
        await navigator.share({
          files: [file],
          title: 'Huzur Kavanozu',
        });
      } else {
        // Fallback: Download the image
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = 'huzur-kavanozu-kart.png';
        link.click();
        alert('✨ Kart resmi indirildi!');
      }

    } catch (err) {
      console.error('Image capture failed:', err);
      alert('Resim oluşturulurken bir hata oluştu.');
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity duration-300"
        onClick={onClose}
      ></div>

      {/* Modal Content */}
      <div
        className={`
          relative w-full max-w-lg overflow-hidden rounded-3xl 
          bg-white/90 backdrop-blur-xl border border-white/40 shadow-2xl
          transform transition-all duration-500 ease-out flex flex-col max-h-[90vh]
          ${showContent ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-8'}
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/20">
          <h3 className="font-sans text-sm font-medium tracking-widest uppercase text-slate-500">
            {emotionLabel}
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-black/5 transition-colors text-slate-600"
          >
            <X size={20} />
          </button>
        </div>

        {/* Capturable Card Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar relative">
          <div
            ref={cardRef}
            className="p-8 flex flex-col items-center text-center transition-colors duration-300"
            style={{ backgroundColor: isCapturing ? '#f8fafc' : 'transparent' }} // Add solid bg for capture
          >
            {/* Watermark for image capture */}
            {isCapturing && (
              <div className="absolute top-4 right-6 text-teal-600/40 font-serif text-xs italic pointer-events-none">
                huzur kavanozu
              </div>
            )}

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4 animate-pulse">
                <Sparkles className={`w-10 h-10 animate-spin-slow ${isAiMode ? 'text-teal-500' : 'text-amber-400'}`} />
                <p className="font-serif text-slate-500 italic">
                  {isAiMode ? "Hikmet aranıyor..." : "Kavanoz karıştırılıyor..."}
                </p>
              </div>
            ) : verse ? (
              <div className="space-y-8 animate-fade-in w-full">
                {/* Verse Section */}
                <div className="space-y-4">
                  <span className="inline-block text-4xl text-teal-500/30 font-serif">“</span>
                  <p className="font-sans text-xl sm:text-2xl leading-relaxed text-slate-800 font-medium">
                    {verse.text}
                  </p>
                  <div className="w-16 h-0.5 bg-teal-500/30 mx-auto rounded-full mt-4"></div>
                  <p className="font-sans text-sm font-semibold text-teal-700 tracking-wide">
                    {verse.source}
                  </p>
                </div>

                {/* Note Section */}
                <div className="bg-white/60 rounded-2xl p-6 border border-teal-100/50 shadow-sm relative">
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-teal-100/80 text-teal-800 text-[10px] font-bold px-3 py-1 rounded-full tracking-wider uppercase backdrop-blur-sm">
                    Kavanozdan Not
                  </div>
                  <p className="font-sans text-slate-600 leading-relaxed text-lg">
                    {verse.note}
                  </p>
                </div>
              </div>
            ) : error === "POOL_EXHAUSTED" ? (
              <div className="py-12 flex flex-col items-center justify-center space-y-6 animate-fade-in w-full">
                <div className="p-4 bg-amber-50 rounded-full shadow-inner">
                  <BookHeart className="text-amber-500 w-8 h-8" />
                </div>

                <div className="space-y-3 px-4 text-center">
                  <p className="font-sans font-bold text-lg text-slate-800">
                    Kütüphanedekiler Bitti
                  </p>
                  <p className="font-sans text-slate-600 text-sm leading-relaxed mx-auto max-w-xs">
                    Bu his için arşivdeki tüm hikmetleri okudun. Molla'ya sorarak yeni bir tane aramak ister misin? Yoksa kütüphaneyi baştan mı karıştıralım?
                  </p>
                </div>

                <div className="flex flex-col gap-3 w-full max-w-[240px]">
                  <button
                    onClick={() => onRefresh('ai')}
                    className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl text-sm font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Search size={16} />
                    Molla'ya Soralım
                    <Sparkles size={12} className="text-amber-300" />
                  </button>
                  <button
                    onClick={() => {
                      if (onResetSeen) onResetSeen(id);
                      onRefresh('local');
                    }}
                    className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <RefreshCw size={14} />
                    Baştan Başla
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center space-y-6 animate-fade-in w-full">
                <div className={`p-4 rounded-full ${error?.includes('limit') || error?.includes('kavanoz') ? 'bg-teal-50 shadow-inner' : 'bg-red-50'}`}>
                  <Sparkles className={`${error?.includes('limit') || error?.includes('kavanoz') ? 'text-teal-500' : 'text-red-400'} w-8 h-8`} />
                </div>

                <div className="space-y-3 px-4">
                  <p className={`font-sans font-bold text-lg ${error?.includes('limit') || error?.includes('kavanoz') ? 'text-teal-800' : 'text-red-800'}`}>
                    {error?.includes('limit') || error?.includes('kavanoz') ? 'Küçük Bir Mola' : 'Bir Yol Bulunamadı'}
                  </p>
                  <p className="font-sans text-slate-600 text-sm leading-relaxed mx-auto max-w-sm">
                    {error || "Şu an bu hisse uygun bir teselli ararken bir sorunla karşılaştık."}
                  </p>
                </div>

                <div className="flex flex-col gap-3 w-full max-w-[240px]">
                  {onOpenSettings && (error?.includes('limit') || error?.includes('kavanoz')) && (
                    <button
                      onClick={onOpenSettings}
                      className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-bold transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Settings size={16} />
                      Kendi Anahtarını Ekle
                    </button>
                  )}
                  <button
                    onClick={() => onRefresh('ai')}
                    className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95"
                  >
                    Tekrar Denemeyi Dene
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-5 bg-white/40 border-t border-white/30 flex flex-wrap justify-between items-center gap-4 relative">
          <div className="flex flex-1 gap-2">
            {/* BUTTON 1: Başka Var Mı? (Local/Saved) */}
            <button
              onClick={() => onRefresh('local')}
              disabled={isLoading || isCapturing}
              className={`
                flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl 
                bg-white shadow-sm hover:shadow-md border border-slate-100
                text-slate-700 font-medium text-xs sm:text-sm transition-all active:scale-95
                ${(isLoading || isCapturing) ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              <RefreshCw size={16} className={isLoading && !isAiMode ? 'animate-spin' : ''} />
              <span>Başka Var Mı?</span>
            </button>

            {/* BUTTON 2: Başka Var Mı Ara? (AI) */}
            <button
              onClick={() => onRefresh('ai')}
              disabled={isLoading || isCapturing}
              className={`
                flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl 
                bg-teal-50 shadow-sm hover:shadow-md border border-teal-100/50
                text-teal-700 font-medium text-xs sm:text-sm transition-all active:scale-95
                ${(isLoading || isCapturing) ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {isLoading && isAiMode ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              <span>Başka Var Mı Ara?</span>
              <Sparkles size={12} className="text-amber-500" />
            </button>
          </div>

          <div className="relative">
            {/* Share Button */}
            <button
              onClick={() => setShowShareMenu(!showShareMenu)}
              disabled={isLoading || !verse || isCapturing}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 text-white font-medium text-sm shadow-lg hover:bg-slate-700 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCapturing ? <Loader2 size={18} className="animate-spin" /> : <Share2 size={18} />}
              <span>Paylaş</span>
            </button>

            {/* Share Menu Popup */}
            {showShareMenu && (
              <div className="absolute bottom-full right-0 mb-3 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 animate-scale-in origin-bottom-right z-50">
                <button
                  onClick={handleShareImage}
                  className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-slate-50 text-slate-700 transition-colors text-left"
                >
                  <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
                    <ImageIcon size={18} />
                  </div>
                  <span className="font-medium text-sm">Resim Olarak</span>
                </button>
                <div className="h-px bg-slate-100 my-1"></div>
                <button
                  onClick={handleShareText}
                  className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-slate-50 text-slate-700 transition-colors text-left"
                >
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                    <FileText size={18} />
                  </div>
                  <span className="font-medium text-sm">Yazı Olarak</span>
                </button>
              </div>
            )}

            {/* Close menu backdrop */}
            {showShareMenu && (
              <div className="fixed inset-0 z-40" onClick={() => setShowShareMenu(false)}></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlashcardModal;