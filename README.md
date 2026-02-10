<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1CDvNPqP-sqaiPhjvSw3CMsLGjHEHKBm5

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`







API anahtarınızın (AIzaSyBiGCmr3VMlHog_cq8LeAai99IdeR1Q7yU) çalıştığından ve doğru olduğundan eminsek, şimdi bunu web uygulamanıza entegre edelim.

Gördüğüm kadarıyla 
.env.local
 dosyanız şu an Mac'te açık.

Adım 1: 
.env.local
 dosyasını güncelleyin
Dosyanın içeriğinin tam olarak şöyle olduğundan emin olun (başındaki VITE_ kısmı çok önemli):

env
VITE_GEMINI_API_KEY=AIzaSyBiGCmr3VMlHog_cq8LeAai99IdeR1Q7yU
(Not: Eğer kodda farklı bir değişken ismi kullandıysanız -örneğin VITE_GOOGLE_AI_KEY- o ismi kullanın ama mutlaka VITE_ ile başlamalıdır.)

Adım 2: Mac'te Build ve Deploy yapın
Bu değişikliğin Javascript dosyalarına işlenmesi için projeyi Mac'te tekrar build edip sunucuya göndermemiz gerekiyor. Mac terminalinizde şu komutu tek seferde yapıştırıp çalıştırın:

bash
npm run build && scp -r dist/* myserver:/var/www/huzur-kavanozu/
Adım 3: Test Edin
Dosyalar gönderildikten sonra tarayıcıda sayfanızı tamamen yenileyin (Cmd + Shift + R).

Hala çalışmazsa: Tarayıcıda boş bir yere sağ tıklayıp "İncele" (Inspect) -> "Console" sekmesini açın. Eğer orada kırmızı bir hata mesajı görüyorsanız, o mesajı buraya yapıştırın. Genellikle API anahtarı geçersizse veya VITE_ ön eki eksikse orada yazar.

Bir deneyin, kavanozdan yanıt gelince kutlayalım! :)