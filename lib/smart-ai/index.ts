// Smart AI Manager — Barrel Export
// Import everything from this single file:
//   import { useSmartAI, StatusIndicator, SmartSettings } from './lib/smart-ai';

// Core Engine
export { executeSmartQuery, testKey } from './Engine';

// React Hook
export { useSmartAI } from './useSmartAI';

// UI Components
export { StatusIndicator } from './ui/StatusIndicator';
export { SmartSettings } from './ui/SmartSettings';

// Types
export type { KeyPool, SmartAIResponse, AIStatus, KeyTestResult } from './types';
