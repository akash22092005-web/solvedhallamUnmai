/**
 * Truli — Settings Screen
 * API key configuration, preferences, and about
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import { useColorScheme, useAppTheme, setTheme, type AppTheme } from '@/hooks/use-color-scheme';
import { useApiKey, useHistory } from '@/hooks/use-storage';
import { Colors, Brand, Verdict, Spacing, Radius, Shadows } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ─── Section Component ───────────────────────────────────

function Section({ title, children, colors }: { title: string; children: React.ReactNode; colors: typeof Colors.dark }) {
  return (
    <View style={sectionStyles.container}>
      <Text style={[sectionStyles.title, { color: colors.textSecondary }]}>{title}</Text>
      <View style={[sectionStyles.content, { backgroundColor: colors.surface, borderColor: colors.border }, Shadows.sm]}>
        {children}
      </View>
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  container: { marginBottom: Spacing.lg },
  title: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: Spacing.sm, paddingHorizontal: Spacing.xs },
  content: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
});

// ─── Row Component ───────────────────────────────────────

function Row({
  label,
  value,
  onPress,
  destructive,
  last,
  colors,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  last?: boolean;
  colors: typeof Colors.dark;
}) {
  const Comp = onPress ? TouchableOpacity : View;
  return (
    <Comp
      onPress={onPress}
      style={[
        rowStyles.container,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <Text
        style={[
          rowStyles.label,
          { color: destructive ? colors.text : colors.text },
        ]}
      >
        {label}
      </Text>
      {value !== undefined && (
        <Text style={[rowStyles.value, { color: colors.textSecondary }]}>{value}</Text>
      )}
    </Comp>
  );
}

const rowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  label: { fontSize: 15, fontWeight: '500' },
  value: { fontSize: 14 },
});

// ─── Settings Screen ─────────────────────────────────────

export default function SettingsScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const colors = Colors[colorScheme];
  const appTheme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { apiKey, setApiKey, clearApiKey } = useApiKey();
  const { history, clearHistory } = useHistory();

  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    setKeyInput(apiKey);
  }, [apiKey]);

  const handleSaveKey = async () => {
    if (keyInput.trim().length === 0) {
      Alert.alert('Invalid Key', 'Please enter a valid Gemini API key.');
      return;
    }
    setIsValidating(true);
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${keyInput.trim()}`);
      if (!response.ok) {
        setIsValidating(false);
        Alert.alert('Invalid API Key', 'The API key provided is not active or invalid.');
        return;
      }
    } catch (e) {
      setIsValidating(false);
      Alert.alert('Network Error', 'Could not verify the API key. Check your connection.');
      return;
    }
    setIsValidating(false);
    await setApiKey(keyInput.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClearKey = () => {
    Alert.alert('Remove API Key', 'Are you sure you want to remove your API key?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await clearApiKey();
          setKeyInput('');
        },
      },
    ]);
  };

  const handleClearHistory = () => {
    Alert.alert('Clear History', 'This will delete all your verification history. This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: clearHistory },
    ]);
  };

  const maskedKey = apiKey
    ? apiKey.substring(0, 8) + '•'.repeat(Math.max(0, apiKey.length - 12)) + apiKey.substring(apiKey.length - 4)
    : '';

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

        {/* Appearance Section */}
        <Section title="Appearance" colors={colors}>
          <Row
            label="System Default"
            value={appTheme === 'system' ? '✓' : ''}
            onPress={() => setTheme('system')}
            colors={colors}
          />
          <Row
            label="Light Theme"
            value={appTheme === 'light' ? '✓' : ''}
            onPress={() => setTheme('light')}
            colors={colors}
          />
          <Row
            label="Dark Theme"
            value={appTheme === 'dark' ? '✓' : ''}
            onPress={() => setTheme('dark')}
            colors={colors}
            last
          />
        </Section>

        {/* API Key Section */}
        <Section title="AI Configuration" colors={colors}>
          <View style={[styles.apiKeySection, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <Text style={[styles.apiLabel, { color: colors.text }]}>Gemini API Key</Text>
            <Text style={[styles.apiHint, { color: colors.textSecondary }]}>
              Required for news verification. Get one free at Google AI Studio.
            </Text>
            <View style={styles.apiInputRow}>
              <TextInput
                style={[
                  styles.apiInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: saved ? colors.text : colors.inputBorder,
                    color: colors.inputText,
                  },
                ]}
                placeholder="Enter your API key"
                placeholderTextColor={colors.placeholder}
                value={showKey ? keyInput : (keyInput ? maskedKey : keyInput)}
                onChangeText={setKeyInput}
                onFocus={() => setShowKey(true)}
                onBlur={() => setShowKey(false)}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <View style={styles.apiActions}>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.text, opacity: keyInput.trim().length === 0 ? 0.5 : 1 }]}
                onPress={handleSaveKey}
                disabled={keyInput.trim().length === 0}
              >
                <Text style={[styles.saveBtnText, { color: colors.background }]}>{isValidating ? 'CHECKING...' : (saved ? 'SAVED' : 'SAVE KEY')}</Text>
              </TouchableOpacity>
              {apiKey ? (
                <TouchableOpacity onPress={handleClearKey} style={styles.removeBtn}>
                  <Text style={[styles.removeBtnText, { color: colors.text }]}>DELETE</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
          <Row
            label="Get Free API Key"
            onPress={() => Linking.openURL('https://aistudio.google.com/apikey')}
            colors={colors}
            last
          />
        </Section>

        {/* Status Section */}
        <Section title="Status" colors={colors}>
          <Row
            label="API Key"
            value={apiKey ? '✓ Configured' : '✕ Not Set'}
            colors={colors}
          />
          <Row
            label="Verifications"
            value={String(history.length)}
            colors={colors}
            last
          />
        </Section>

        {/* Data Section */}
        <Section title="Data" colors={colors}>
          <Row
            label="Clear History"
            onPress={history.length > 0 ? handleClearHistory : undefined}
            destructive
            colors={colors}
            last
          />
        </Section>

        {/* About Section */}
        <Section title="About" colors={colors}>
          <Row label="App" value="Truli OS" colors={colors} />
          <Row label="Version" value="2.0.0 Nothing" colors={colors} />
          <Row label="AI Model" value="Gemini 1.5 Flash" colors={colors} last />
        </Section>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>
            Truli uses AI to analyze news claims.{'\n'}Always verify important news from multiple trusted sources.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl * 2 },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5, marginBottom: Spacing.lg, marginTop: Spacing.md },
  apiKeySection: { padding: Spacing.md },
  apiLabel: { fontSize: 15, fontWeight: '600', marginBottom: Spacing.xs },
  apiHint: { fontSize: 12, lineHeight: 18, marginBottom: Spacing.md },
  apiInputRow: { marginBottom: Spacing.md },
  apiInput: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    fontSize: 14,
  },
  apiActions: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  saveBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.full,
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  removeBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  removeBtnText: { fontSize: 14, fontWeight: '600' },
  footer: { alignItems: 'center', marginTop: Spacing.lg, paddingHorizontal: Spacing.lg },
  footerText: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
