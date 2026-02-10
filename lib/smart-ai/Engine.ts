import { GoogleGenAI, Type } from "@google/genai";
import { KeyPool, SmartAIResponse } from "./types";

/**
 * Core Engine for Smart AI: Handles failover, key rotation, and structured JSON output.
 * Uses the correct @google/genai SDK pattern (ai.models.generateContent).
 */
export const executeSmartQuery = async <T>(
    prompt: string,
    pools: KeyPool[],
    schema: any,
    modelName: string = "gemini-2.0-flash",
    onProgress?: (poolId: string, index: number, total: number) => void
): Promise<SmartAIResponse<T>> => {
    let lastError: any = null;

    for (const pool of pools) {
        if (!pool.keys || pool.keys.length === 0) continue;

        for (let i = 0; i < pool.keys.length; i++) {
            const key = pool.keys[i];
            if (!key) continue;

            if (onProgress) onProgress(pool.id, i, pool.keys.length);

            try {
                const ai = new GoogleGenAI({ apiKey: key });

                console.log(`[SmartAI] Attempting key ${i + 1}/${pool.keys.length} from pool: ${pool.label}`);

                const response = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: schema,
                    },
                });

                if (response && response.text) {
                    return {
                        data: JSON.parse(response.text) as T,
                        meta: {
                            poolId: pool.id,
                            keyIndex: i,
                            totalInPool: pool.keys.length,
                            poolLabel: pool.label,
                            model: modelName,
                        },
                    };
                }

                throw new Error("Empty response from AI");
            } catch (err: any) {
                lastError = err;
                console.error(
                    `[SmartAI] Key ${i + 1}/${pool.keys.length} in pool '${pool.label}' failed:`,
                    err.message
                );
                // Try next key
                continue;
            }
        }
    }

    // All keys exhausted — check if quota error
    if (lastError) {
        const errorMsg = (lastError.message || "").toLowerCase();
        const isQuota =
            errorMsg.includes("quota") ||
            errorMsg.includes("429") ||
            errorMsg.includes("resource exhausted") ||
            errorMsg.includes("too many requests");

        if (isQuota) {
            console.error("[SmartAI] QUOTA ERROR — all keys exhausted:", {
                message: lastError.message,
                matched: {
                    quota: errorMsg.includes("quota"),
                    "429": errorMsg.includes("429"),
                    resourceExhausted: errorMsg.includes("resource exhausted"),
                    tooManyRequests: errorMsg.includes("too many requests"),
                },
            });
            throw new Error("SYSTEM_CAPACITY_FULL");
        }

        throw new Error(`AI meşgul (Hata: ${lastError.message})`);
    }

    throw new Error("No API keys available.");
};

/**
 * Key Tester: Validates a single API key with a minimal generateContent request.
 * Tests both key validity AND remaining quota.
 */
export const testKey = async (
    key: string,
    modelName: string = "gemini-2.0-flash"
): Promise<{ ok: boolean; message?: string }> => {
    try {
        const ai = new GoogleGenAI({ apiKey: key });

        await ai.models.generateContent({
            model: modelName,
            contents: "test",
            config: { maxOutputTokens: 1 },
        });

        return { ok: true };
    } catch (err: any) {
        console.error("[SmartAI] Key test failed:", err);
        let msg = err.message || "Bilinmeyen hata";

        // Try to extract cleaner message from JSON error strings
        try {
            if (msg.startsWith("{")) {
                const parsed = JSON.parse(msg);
                msg = parsed.error?.message || msg;
            }
        } catch (_e) {
            /* ignore parse errors */
        }

        return { ok: false, message: msg };
    }
};
