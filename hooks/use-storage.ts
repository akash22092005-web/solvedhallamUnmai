/**
 * Custom hooks for AsyncStorage persistence
 * Manages API key and verification history
 */

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { VerificationResult } from '@/services/gemini';

const STORAGE_KEYS = {
  API_KEY: '@truli/api_key',
  HISTORY: '@truli/history',
};

// ─── API Key Hook ────────────────────────────────────────

export function useApiKey() {
  const [apiKey, setApiKeyState] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEYS.API_KEY).then((value) => {
      if (value) setApiKeyState(value);
      setLoading(false);
    });
  }, []);

  const setApiKey = useCallback(async (key: string) => {
    await AsyncStorage.setItem(STORAGE_KEYS.API_KEY, key);
    setApiKeyState(key);
  }, []);

  const clearApiKey = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.API_KEY);
    setApiKeyState('');
  }, []);

  return { apiKey, setApiKey, clearApiKey, loading };
}

// ─── History Hook ────────────────────────────────────────

export function useHistory() {
  const [history, setHistoryState] = useState<VerificationResult[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.HISTORY);
      if (raw) {
        setHistoryState(JSON.parse(raw));
      }
    } catch {
      setHistoryState([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const addToHistory = useCallback(
    async (result: VerificationResult) => {
      const updated = [result, ...history].slice(0, 50); // keep last 50
      await AsyncStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
      setHistoryState(updated);
    },
    [history]
  );

  const removeFromHistory = useCallback(
    async (timestamp: number) => {
      const updated = history.filter((item) => item.timestamp !== timestamp);
      await AsyncStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
      setHistoryState(updated);
    },
    [history]
  );

  const clearHistory = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.HISTORY);
    setHistoryState([]);
  }, []);

  return { history, addToHistory, removeFromHistory, clearHistory, loading, refresh: loadHistory };
}
