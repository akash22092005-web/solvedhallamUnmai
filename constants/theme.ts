/**
 * Truli — Fake News Detection App
 * Design tokens: colors, spacing, typography, shadows
 * Nothing UI purely Black & White Theme
 */

import { Platform } from 'react-native';

export const Brand = {
  primary: '#000000',
  primaryLight: '#FFFFFF',
  accent: '#000000',
  accentLight: '#FFFFFF',
};

// Verdict colors keeping to B&W strictly
export const Verdict = {
  real: '#000000',
  realBg: '#F0F0F0',
  fake: '#000000',
  fakeBg: '#F0F0F0',
  uncertain: '#000000',
  uncertainBg: '#F0F0F0',
};

export const Colors = {
  light: {
    text: '#000000',
    textSecondary: '#666666',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    border: '#000000',
    tint: '#000000',
    icon: '#000000',
    tabBar: '#FFFFFF',
    tabBarBorder: '#000000',
    tabIconDefault: '#666666',
    tabIconSelected: '#000000',
    inputBg: '#FFFFFF',
    inputBorder: '#000000',
    inputText: '#000000',
    placeholder: '#888888',
    cardBg: '#FFFFFF',
    cardBorder: '#000000',
    shimmer: '#DDDDDD',
    shimmerHighlight: '#FFFFFF',
    overlay: 'rgba(0,0,0,0.1)',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#999999',
    background: '#000000',
    surface: '#000000',
    surfaceElevated: '#000000',
    border: '#FFFFFF',
    tint: '#FFFFFF',
    icon: '#FFFFFF',
    tabBar: '#000000',
    tabBarBorder: '#FFFFFF',
    tabIconDefault: '#666666',
    tabIconSelected: '#FFFFFF',
    inputBg: '#000000',
    inputBorder: '#FFFFFF',
    inputText: '#FFFFFF',
    placeholder: '#888888',
    cardBg: '#000000',
    cardBorder: '#FFFFFF',
    shimmer: '#222222',
    shimmerHighlight: '#444444',
    overlay: 'rgba(255,255,255,0.1)',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  full: 9999,
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 8, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 12, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 0,
  }),
};

export const Fonts = Platform.select({
  ios: {
    sans: 'Courier',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'Courier',
  },
  default: {
    sans: 'monospace',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "monospace",
    serif: "serif",
    rounded: "sans-serif",
    mono: "monospace",
  },
});
