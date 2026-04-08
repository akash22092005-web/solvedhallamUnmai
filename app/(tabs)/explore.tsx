/**
 * Truli — History Screen
 * Shows past verification results with swipe-to-delete
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useHistory } from '@/hooks/use-storage';
import { Colors, Brand, Verdict, Spacing, Radius, Shadows, Fonts } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { VerificationResult, VerdictType } from '@/services/gemini';

// ─── Verdict Config ──────────────────────────────────────

function getVerdictConfig(verdict: VerdictType, colors: typeof Colors.dark) {
  return {
    real: { emoji: '✅', label: 'REAL', color: colors.text, bg: colors.surface },
    fake: { emoji: '❌', label: 'FAKE', color: colors.text, bg: colors.surface },
    uncertain: { emoji: '⚠️', label: 'UNCERTAIN', color: colors.text, bg: colors.surface },
  }[verdict];
}

// ─── History Item ────────────────────────────────────────

function HistoryItem({
  item,
  colors,
  onDelete,
}: {
  item: VerificationResult;
  colors: typeof Colors.dark;
  onDelete: () => void;
}) {
  const vc = getVerdictConfig(item.verdict, colors);
  const date = new Date(item.timestamp);
  const formattedDate = `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;

  const snippet =
    item.originalText.length > 100
      ? item.originalText.substring(0, 100) + '...'
      : item.originalText;

  return (
    <View style={[itemStyles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }, Shadows.sm]}>
      <View style={itemStyles.topRow}>
        <View style={[itemStyles.verdictPill, { backgroundColor: vc.bg }]}>
          <Text style={itemStyles.verdictEmoji}>{vc.emoji}</Text>
          <Text style={[itemStyles.verdictLabel, { color: vc.color }]}>{vc.label}</Text>
        </View>
        <View style={itemStyles.metaRow}>
          <Text style={[itemStyles.confidence, { color: vc.color }]}>{item.confidence}%</Text>
          <TouchableOpacity onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={[itemStyles.deleteBtn, { color: colors.textSecondary }]}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={[itemStyles.snippet, { color: colors.text }]} numberOfLines={3}>
        "{snippet}"
      </Text>

      <Text style={[itemStyles.explanation, { color: colors.textSecondary }]} numberOfLines={2}>
        {item.explanation}
      </Text>

      <Text style={[itemStyles.date, { color: colors.textSecondary }]}>{formattedDate}</Text>
    </View>
  );
}

const itemStyles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  verdictPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    gap: Spacing.xs,
  },
  verdictEmoji: { fontSize: 14 },
  verdictLabel: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5, fontFamily: Fonts.sans },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  confidence: { fontSize: 14, fontWeight: '700' },
  deleteBtn: { fontSize: 18, fontWeight: '300' },
  snippet: { fontSize: 14, fontStyle: 'italic', lineHeight: 20, marginBottom: Spacing.xs },
  explanation: { fontSize: 13, lineHeight: 18, marginBottom: Spacing.sm },
  date: { fontSize: 11, fontWeight: '500' },
});

// ─── Empty State ─────────────────────────────────────────

function EmptyState({ colors }: { colors: typeof Colors.dark }) {
  return (
    <View style={emptyStyles.container}>
      <Text style={emptyStyles.emoji}>📋</Text>
      <Text style={[emptyStyles.title, { color: colors.text }]}>No History Yet</Text>
      <Text style={[emptyStyles.subtitle, { color: colors.textSecondary }]}>
        Your verified news claims will appear here. Head to the Check tab to start verifying!
      </Text>
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  emoji: { fontSize: 56, marginBottom: Spacing.md },
  title: { fontSize: 20, fontWeight: '700', marginBottom: Spacing.sm },
  subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});

// ─── History Screen ──────────────────────────────────────

export default function HistoryScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  const { history, removeFromHistory, clearHistory, refresh } = useHistory();

  const handleClearAll = useCallback(() => {
    Alert.alert('Clear History', 'This will delete all your verification history. This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: clearHistory },
    ]);
  }, [clearHistory]);

  const handleDelete = useCallback(
    (timestamp: number) => {
      removeFromHistory(timestamp);
    },
    [removeFromHistory]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>History</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {history.length} verification{history.length !== 1 ? 's' : ''}
          </Text>
        </View>
        {history.length > 0 && (
          <TouchableOpacity onPress={handleClearAll} style={styles.clearAllBtn}>
            <Text style={[styles.clearAllText, { color: colors.text }]}>CLEAR ALL</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* List */}
      <FlatList
        data={history}
        keyExtractor={(item) => String(item.timestamp)}
        renderItem={({ item }) => (
          <HistoryItem item={item} colors={colors} onDelete={() => handleDelete(item.timestamp)} />
        )}
        contentContainerStyle={[
          styles.listContent,
          history.length === 0 && styles.emptyListContent,
        ]}
        ListEmptyComponent={<EmptyState colors={colors} />}
        showsVerticalScrollIndicator={false}
        onRefresh={refresh}
        refreshing={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, fontWeight: '500', marginTop: 2 },
  clearAllBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  clearAllText: { fontSize: 14, fontWeight: '600' },
  listContent: { padding: Spacing.lg, paddingTop: 0 },
  emptyListContent: { flex: 1 },
});
