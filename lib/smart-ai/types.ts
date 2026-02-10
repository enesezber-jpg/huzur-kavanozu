export interface KeyPool {
    id: string;
    label: string;
    keys: string[];
}

export interface SmartAIResponse<T> {
    data: T;
    meta: {
        poolId: string;
        keyIndex: number;
        totalInPool: number;
        poolLabel: string;
        model: string;
    };
}

export type AIStatus = 'idle' | 'loading' | 'success' | 'error';

export interface KeyTestResult {
    status: 'ok' | 'error' | 'pending';
    message?: string;
}
