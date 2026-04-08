/**
 * Custom hooks for AsyncStorage persistence
 * Manages API key and verification history
 */

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { VerificationResult } from '@/services/gemini';

const STORAGE_KEYS = {
  API_KEY: '@FakeBuster/api_key',
  HISTORY: '@FakeBuster/history',
  SESSIONS: '@FakeBuster/sessions',
};

export type ChatMessage = {
  id: string;
  text: string;
  role: 'user' | 'bot';
  result?: any; 
  error?: string;
  loading?: boolean;
};

export type ChatSession = {
  id: string;
  title: string;
  timestamp: number;
  messages: ChatMessage[];
};

// ─── API Key Hook ────────────────────────────────────────

let apiKeyListeners: ((key: string) => void)[] = [];

export function useApiKey() {
  const [apiKey, setApiKeyState] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const notifyListeners = (key: string) => {
    apiKeyListeners.forEach((listener) => listener(key));
  };

  useEffect(() => {
    const updateLocalState = (key: string) => setApiKeyState(key);
    apiKeyListeners.push(updateLocalState);

    AsyncStorage.getItem(STORAGE_KEYS.API_KEY).then((value) => {
      if (value) setApiKeyState(value);
      setLoading(false);
    });

    return () => {
      apiKeyListeners = apiKeyListeners.filter((l) => l !== updateLocalState);
    };
  }, []);

  const setApiKey = useCallback(async (key: string) => {
    await AsyncStorage.setItem(STORAGE_KEYS.API_KEY, key);
    notifyListeners(key);
  }, []);

  const clearApiKey = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.API_KEY);
    notifyListeners('');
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

// ─── Sessions Hook ────────────────────────────────────────

export function useSessions() {
  const [sessions, setSessionsState] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
      if (raw) {
        setSessionsState(JSON.parse(raw));
      }
    } catch {
      setSessionsState([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const saveSession = useCallback(async (session: ChatSession) => {
    setSessionsState(prev => {
      const exists = prev.find(s => s.id === session.id);
      let updated;
      if (exists) {
        updated = prev.map(s => s.id === session.id ? session : s);
      } else {
        updated = [session, ...prev];
      }
      AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(updated.slice(0, 100)));
      return updated;
    });
  }, []);

  const deleteSession = useCallback(async (id: string) => {
    setSessionsState(prev => {
      const updated = prev.filter(s => s.id !== id);
      AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  return { sessions, saveSession, deleteSession, loading, refresh: loadSessions };
}
