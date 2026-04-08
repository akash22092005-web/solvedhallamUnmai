import { useState, useEffect } from 'react';
import { useColorScheme as useNativeColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppTheme = 'light' | 'dark' | 'system';

let currentTheme: AppTheme = 'system';
let listeners: Array<(theme: AppTheme) => void> = [];

export const setTheme = async (theme: AppTheme) => {
  currentTheme = theme;
  await AsyncStorage.setItem('@truli/theme', theme);
  listeners.forEach(l => l(theme));
};

AsyncStorage.getItem('@truli/theme').then(val => {
  if (val) {
    currentTheme = val as AppTheme;
    listeners.forEach(l => l(currentTheme));
  }
});

export function useAppTheme(): AppTheme {
  const [theme, setLocalTheme] = useState<AppTheme>(currentTheme);
  useEffect(() => {
    listeners.push(setLocalTheme);
    return () => {
      listeners = listeners.filter(l => l !== setLocalTheme);
    };
  }, []);
  return theme;
}

export function useColorScheme(): 'light' | 'dark' {
  const system = useNativeColorScheme() ?? 'dark';
  const theme = useAppTheme();
  return theme === 'system' ? system : theme;
}
