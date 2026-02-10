import { GoogleGenAI, Type } from "@google/genai";
import { Verse } from "../types";

// Helper to get keys from env
// @ts-ignore
const envApiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
export const defaultApiKeys = envApiKey.split(',').map((k: string) => k.trim()).filter((k: string) => k !== '');

export interface AIResponse {
  verse: Verse;
  meta: {
    poolId: string;
    keyIndex: number;
    totalInPool: number;
    model: string;
  };
}

export interface KeyPool {
  id: string;
  label: string;
  keys: string[];
}

/**
 * Generic AI Fetcher that rotates through pools of keys
 */
export const fetchVerseFromAI = async (
  emotionLabel: string,
  history: string[] = [],
  pools: KeyPool[],
  model: string = 'gemini-flash-latest',
  onProgress?: (poolId: string, index: number, total: number) => void
): Promise<AIResponse | null> => {
  let lastError: any = null;

  for (const pool of pools) {
    if (!pool.keys || pool.keys.length === 0) continue;

    for (let i = 0; i < pool.keys.length; i++) {
      if (onProgress) onProgress(pool.id, i, pool.keys.length);
      const key = pool.keys[i];
      if (!key) continue;

      try {
        const ai = new GoogleGenAI({ apiKey: key });
        const historyContext = history.length > 0
          ? `\nÖNEMLİ: Daha önce şu ayetleri/hadisleri gördüm, lütfen bunlardan tamamen farklı ve özgün bir tane seç: ${history.join(", ")}`
          : "";

        const prompt = `Kullanıcı şu anda kendini şöyle ifade ediyor: "${emotionLabel}". 
        Bu duruma/hise hitap eden sahih bir Kuran ayeti veya Hadis bul. 
        Lütfen her seferinde farklı ve derinliği olan örnekler bulmaya gayret et. Ayetin veya hadisin Türkçe mealini ver. ${historyContext}
        'Note' kısmında; 'Huzur Kavanozu' üslubuyla; samimi, edebi, ve hikmetli bir teselli yaz. Eğer kullanıcı spesifik bir dert anlatıyorsa o dert hakkında peygamberlerin hayatından bir detay ver (örn: sabır için Hz. Eyyüb, iftira için Hz. Aişe veya Hz. Yusuf gibi). En fazla 3-4 cümle olsun.`;

        console.log(`[AI Request] Attempting with key ${i + 1}/${pool.keys.length} from pool: ${pool.label}`);

        const response = await ai.models.generateContent({
          model: model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                source: { type: Type.STRING },
                note: { type: Type.STRING },
              },
              required: ["text", "source", "note"],
            },
          },
        });

        if (response && response.text) {
          return {
            verse: JSON.parse(response.text) as Verse,
            meta: {
              poolId: pool.id,
              keyIndex: i,
              totalInPool: pool.keys.length,
              model: model
            }
          };
        }
      } catch (error: any) {
        lastError = error;
        const errorMsg = error.message?.toLowerCase() || '';

        console.error(`[AI Error] Pool: ${pool.label}, Key: ${i + 1}/${pool.keys.length}, Error:`, error.message);

        // Always try rotation for any error to be safe, except if it's the last key in all pools
        continue;
      }
    }
  }

  if (lastError) {
    const errorMsg = lastError.message?.toLowerCase() || '';
    const isQuota = errorMsg.includes('quota') ||
      errorMsg.includes('429') ||
      errorMsg.includes('resource exhausted') ||
      errorMsg.includes('too many requests');

    if (isQuota) {
      // Log full error for debugging
      console.error('[QUOTA ERROR] Full error details:', {
        message: lastError.message,
        errorMsg: errorMsg,
        matchedOn: {
          quota: errorMsg.includes('quota'),
          '429': errorMsg.includes('429'),
          resourceExhausted: errorMsg.includes('resource exhausted'),
          tooManyRequests: errorMsg.includes('too many requests')
        }
      });

      // System-wide capacity issue - throw a special error code
      throw new Error("SYSTEM_CAPACITY_FULL");
    }

    throw new Error(`AI meşgul (Hata: ${lastError.message})`);
  }

  return null;
};

/**
 * Generic Key Tester
 * Uses a minimal generateContent request to test the actual generation quota.
 */
export const testAIKey = async (key: string, model: string = 'gemini-flash-latest'): Promise<{ ok: boolean, message?: string }> => {
  try {
    const ai = new GoogleGenAI({ apiKey: key });

    // Use a real generateContent request with minimal tokens to test actual quota
    await ai.models.generateContent({
      model: model,
      contents: "test",
      config: { maxOutputTokens: 1 }
    });

    return { ok: true };
  } catch (err: any) {
    console.error("Key test failed:", err);
    let msg = err.message || "Bilinmeyen hata";

    // Try to extract cleaner message from JSON strings
    try {
      if (msg.startsWith('{')) {
        const parsed = JSON.parse(msg);
        msg = parsed.error?.message || msg;
      }
    } catch (e) { }

    return { ok: false, message: msg };
  }
};