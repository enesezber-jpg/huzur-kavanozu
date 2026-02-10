import { useState, useCallback, useRef, useEffect } from 'react';
import { KeyPool, AIStatus, KeyTestResult } from './types';
import { executeSmartQuery, testKey } from './Engine';

export const useSmartAI = (systemKeys: string[] = []) => {
    const [status, setStatus] = useState<AIStatus>('idle');
    const [error, setError] = useState<string | null>(null);
    const [activeKeyInfo, setActiveKeyInfo] = useState<{
        poolLabel: string;
        current: number;
        total: number;
    } | null>(null);

    const [userKeys, setUserKeys] = useState<string[]>(() => {
        try {
            const saved = localStorage.getItem('smart_ai_user_keys');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    // Ref to avoid stale closures in askAI
    const userKeysRef = useRef(userKeys);
    useEffect(() => {
        userKeysRef.current = userKeys;
    }, [userKeys]);

    const systemKeysRef = useRef(systemKeys);
    useEffect(() => {
        systemKeysRef.current = systemKeys;
    }, [systemKeys]);

    const saveUserKeys = useCallback((keys: string[]) => {
        setUserKeys(keys);
        localStorage.setItem('smart_ai_user_keys', JSON.stringify(keys));
    }, []);

    const resetStatus = useCallback(() => {
        setStatus('idle');
        setError(null);
        setActiveKeyInfo(null);
    }, []);

    const askAI = useCallback(async <T>(
        prompt: string,
        schema: any,
        model: string = "gemini-2.0-flash"
    ): Promise<T | null> => {
        setStatus('loading');
        setError(null);
        setActiveKeyInfo(null);

        // Use refs to always get the latest keys (avoids stale closure)
        const pools: KeyPool[] = [
            { id: 'user', label: 'Özel', keys: userKeysRef.current },
            { id: 'system', label: 'Sistem', keys: systemKeysRef.current }
        ];

        try {
            const result = await executeSmartQuery<T>(
                prompt,
                pools,
                schema,
                model,
                (poolId, index, total) => {
                    setActiveKeyInfo({
                        poolLabel: poolId === 'user' ? 'Özel' : 'Sistem',
                        current: index + 1,
                        total
                    });
                }
            );

            setStatus('success');
            setActiveKeyInfo({
                poolLabel: result.meta.poolId === 'user' ? 'Özel' : 'Sistem',
                current: result.meta.keyIndex + 1,
                total: result.meta.totalInPool
            });
            return result.data;
        } catch (err: any) {
            console.error("[SmartAI Hook] Error:", err);
            setStatus('error');
            setError(err.message || "Bilinmeyen bir hata oluştu.");
            return null;
        }
    }, []); // No deps needed — uses refs

    const runKeyTests = useCallback(async (keysToTest: string[]): Promise<Record<string, KeyTestResult>> => {
        const results: Record<string, KeyTestResult> = {};

        // Initialize all as pending
        keysToTest.forEach(k => {
            results[k] = { status: 'pending' };
        });

        const promises = keysToTest.map(async (key) => {
            const res = await testKey(key);
            results[key] = {
                status: res.ok ? 'ok' : 'error',
                message: res.message
            };
        });

        await Promise.all(promises);
        return results;
    }, []);

    return {
        askAI,
        status,
        error,
        activeKeyInfo,
        userKeys,
        saveUserKeys,
        runKeyTests,
        resetStatus
    };
};
