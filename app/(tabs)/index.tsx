/**
 * Truli — Main Check Screen
 * Users paste/type a news claim and get an AI-powered verification verdict
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  ActivityIndicator,
  Keyboard,
  Platform,
  Linking,
  KeyboardAvoidingView,
  FlatList,
} from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useApiKey, useHistory, useSessions, type ChatMessage, type ChatSession } from '@/hooks/use-storage';
import { verifyNews, type VerificationResult, type VerdictType } from '@/services/gemini';
import { Colors, Brand, Verdict, Spacing, Radius, Shadows, Fonts } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ─── Animated Credibility Meter ──────────────────────────

function CredibilityMeter({ confidence, verdict, colors }: { confidence: number; verdict: VerdictType; colors: typeof Colors.dark }) {
  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animValue, {
      toValue: confidence / 100,
      duration: 1200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [confidence]);

  const barColor = colors.text;
  const width = animValue.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={meterStyles.container}>
      <View style={meterStyles.labelRow}>
        <Text style={[meterStyles.label, { color: colors.textSecondary }]}>Credibility Score</Text>
        <Text style={[meterStyles.value, { color: barColor }]}>{confidence}%</Text>
      </View>
      <View style={[meterStyles.track, { backgroundColor: colors.border }]}>
        <Animated.View style={[meterStyles.fill, { width, backgroundColor: barColor }]} />
      </View>
    </View>
  );
}

const meterStyles = StyleSheet.create({
  container: { marginVertical: Spacing.md },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.xs },
  label: { fontSize: 13, fontWeight: '500' },
  value: { fontSize: 15, fontWeight: '700' },
  track: { height: 8, borderRadius: Radius.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.full },
});

// ─── Verdict Badge ───────────────────────────────────────

function VerdictBadge({ verdict, colors }: { verdict: VerdictType; colors: typeof Colors.dark }) {
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, []);

  const config = {
    real: { emoji: '✅', label: 'LIKELY REAL', bg: colors.surface, color: colors.text },
    fake: { emoji: '❌', label: 'LIKELY FAKE', bg: colors.surface, color: colors.text },
    uncertain: { emoji: '⚠️', label: 'UNCERTAIN', bg: colors.surface, color: colors.text },
  }[verdict];

  return (
    <Animated.View
      style={[
        badgeStyles.container,
        { backgroundColor: config.bg, transform: [{ scale: scaleAnim }] },
      ]}
    >
      <Text style={badgeStyles.emoji}>{config.emoji}</Text>
      <Text style={[badgeStyles.label, { color: config.color }]}>{config.label}</Text>
    </Animated.View>
  );
}

const badgeStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.full,
    gap: Spacing.sm,
  },
  emoji: { fontSize: 24 },
  label: { fontSize: 18, fontWeight: '700', letterSpacing: 1, fontFamily: Fonts.sans },
});

// ─── Result Card ─────────────────────────────────────────

function ResultCard({ result, colors }: { result: VerificationResult; colors: typeof Colors.dark }) {
  const slideAnim = useRef(new Animated.Value(50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        resultStyles.card,
        {
          backgroundColor: colors.cardBg,
          borderColor: colors.cardBorder,
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
        Shadows.md,
      ]}
    >
      <VerdictBadge verdict={result.verdict} colors={colors} />

      <CredibilityMeter confidence={result.confidence} verdict={result.verdict} colors={colors} />

      {/* Explanation */}
      <View style={resultStyles.section}>
        <Text style={[resultStyles.sectionTitle, { color: colors.text }]}>Analysis</Text>
        <Text style={[resultStyles.explanation, { color: colors.textSecondary }]}>
          {result.explanation}
        </Text>
      </View>

      {/* Key Findings */}
      {result.keyFindings.length > 0 && (
        <View style={resultStyles.section}>
          <Text style={[resultStyles.sectionTitle, { color: colors.text }]}>Key Findings</Text>
          {result.keyFindings.map((finding, i) => (
            <View key={i} style={resultStyles.findingRow}>
              <Text style={[resultStyles.findingBullet, { color: colors.text }]}>•</Text>
              <Text style={[resultStyles.findingText, { color: colors.textSecondary }]}>
                {finding}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Sources */}
      {result.sources.length > 0 && (
        <View style={resultStyles.section}>
          <Text style={[resultStyles.sectionTitle, { color: colors.text }]}>Sources</Text>
          {result.sources.map((source, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => source.url && Linking.openURL(source.url)}
              style={[resultStyles.sourceChip, { backgroundColor: colors.overlay }]}
            >
              <Text style={[resultStyles.sourceText, { color: colors.text }]}>
                {source.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </Animated.View>
  );
}

const resultStyles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  section: { marginTop: Spacing.md },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginBottom: Spacing.xs, letterSpacing: 0.5, textTransform: 'uppercase' },
  explanation: { fontSize: 15, lineHeight: 22 },
  findingRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  findingBullet: { fontSize: 16, fontWeight: '700', lineHeight: 22 },
  findingText: { flex: 1, fontSize: 14, lineHeight: 22 },
  sourceChip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.full, marginTop: Spacing.xs, alignSelf: 'flex-start' },
  sourceText: { fontSize: 13, fontWeight: '600' },
});

// ─── Loading Skeleton ────────────────────────────────────

function LoadingSkeleton({ colors }: { colors: typeof Colors.dark }) {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const SkeletonLine = ({ width: w, height = 14, marginTop = 0 }: { width: string | number; height?: number; marginTop?: number }) => (
    <Animated.View
      style={{
        width: w as any,
        height,
        borderRadius: Radius.sm,
        backgroundColor: colors.shimmer,
        opacity: pulseAnim,
        marginTop,
      }}
    />
  );

  return (
    <View style={[resultStyles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }, Shadows.sm]}>
      <View style={{ alignItems: 'center', paddingVertical: Spacing.md }}>
        <SkeletonLine width={160} height={40} />
      </View>
      <View style={{ marginTop: Spacing.md }}>
        <SkeletonLine width={120} height={12} />
        <SkeletonLine width="100%" height={8} marginTop={Spacing.sm} />
      </View>
      <View style={{ marginTop: Spacing.lg }}>
        <SkeletonLine width={80} height={12} />
        <SkeletonLine width="100%" height={14} marginTop={Spacing.sm} />
        <SkeletonLine width="85%" height={14} marginTop={Spacing.xs} />
        <SkeletonLine width="70%" height={14} marginTop={Spacing.xs} />
      </View>
      <View style={{ alignItems: 'center', marginTop: Spacing.lg }}>
        <ActivityIndicator size="small" color={colors.text} />
        <Text style={{ color: colors.textSecondary, marginTop: Spacing.sm, fontSize: 13 }}>
          Cross-checking with AI...
        </Text>
      </View>
    </View>
  );
}

// ─── Main Chat Screen ────────────────────────────────────

export default function CheckScreen() {
  const colorScheme = useColorScheme() ?? 'dark';
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  
  const { apiKey } = useApiKey();
  const { addToHistory } = useHistory();
  const { sessions, saveSession, deleteSession } = useSessions();

  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeTab, setActiveTab] = useState<'chat' | 'sessions'>('chat');
  const [currentSessionId, setCurrentSessionId] = useState<string>(Date.now().toString());
  const listRef = useRef<FlatList>(null);

  // Persist messages to active session whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      const title = messages[0].text.substring(0, 30) + (messages[0].text.length > 30 ? '...' : '');
      saveSession({
        id: currentSessionId,
        title,
        timestamp: parseInt(currentSessionId),
        messages,
      });
    }
  }, [messages, currentSessionId, saveSession]);

  const startNewChat = () => {
    setCurrentSessionId(Date.now().toString());
    setMessages([]);
    setActiveTab('chat');
  };

  const loadSession = (session: ChatSession) => {
    setCurrentSessionId(session.id);
    setMessages(session.messages);
    setActiveTab('chat');
  };

  const handleVerify = async () => {
    const currentText = inputText.trim();
    setInputText('');
    const id = Date.now().toString();

    // Add user message to state immediately (this triggers persistence)
    const newUserMsg: ChatMessage = { id: 'u-' + id, text: currentText, role: 'user' };
    setMessages(prev => [...prev, newUserMsg]);

    if (!apiKey) {
      const errorMsg: ChatMessage = { 
        id: 'err-' + id, 
        text: '', 
        role: 'bot',
        error: 'Please add your Gemini API key in the Settings tab first.' 
      };
      setMessages(prev => {
        // Replace or Append? Usually we append the error as a response to that message
        const last = prev[prev.length - 1];
        if (last && last.text === currentText && !last.error && !last.result) {
           return [...prev, errorMsg];
        }
        return prev;
      });
      return;
    }

    if (currentText.length < 10) {
      const errorMsg: ChatMessage = { 
        id: 'err-' + id, 
        text: '', 
        role: 'bot',
        error: 'Please enter a longer news claim (at least 10 characters).' 
      };
      setMessages(prev => [...prev, errorMsg]);
      return;
    }

    const botId = 'b-' + id;
    setMessages(prev => [...prev, { id: botId, text: '', role: 'bot', loading: true }]);

    try {
      const res = await verifyNews(currentText, apiKey);
      setMessages(prev => prev.map(m => m.id === botId ? { ...m, result: res, loading: false } : m));
      await addToHistory(res);
    } catch (e: any) {
      setMessages(prev => prev.map(m => m.id === botId ? { ...m, error: e.message || 'Something went wrong.', loading: false } : m));
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    return (
      <View style={styles.messageWrapper}>
        {/* User Bubble */}
        {item.role === 'user' && (
          <View style={styles.userBubbleContainer}>
            <View style={[styles.userBubble, { backgroundColor: colors.text }]}>
              <Text style={[styles.userText, { color: colors.background }]}>{item.text}</Text>
            </View>
          </View>
        )}
 
        {/* Bot Response Wrapper */}
        {item.role === 'bot' && (
          <View style={styles.botBubbleContainer}>
            {item.loading && <LoadingSkeleton colors={colors} />}
            {item.error && (
              <View style={[styles.errorBox, { borderColor: colors.text, borderWidth: 1 }]}>
                <Text style={[styles.errorText, { color: colors.text }]}>{item.error}</Text>
              </View>
            )}
            {item.result && <ResultCard result={item.result} colors={colors} />}
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.background }]} 
      behavior={Platform.OS === 'android' ? 'padding' : 'padding'}
      keyboardVerticalOffset={Platform.OS === 'android' ? 0 : 60}
    >
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <View style={styles.header}>
          <Text style={[styles.logo, { color: colors.text }]}>FakeBuster</Text>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>Chat to verify news</Text>
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            onPress={() => setActiveTab('chat')}
            style={[styles.tab, activeTab === 'chat' && { borderBottomColor: colors.text }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'chat' ? colors.text : colors.textSecondary }]}>Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setActiveTab('sessions')}
            style={[styles.tab, activeTab === 'sessions' && { borderBottomColor: colors.text }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'sessions' ? colors.text : colors.textSecondary }]}>Sessions</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'chat' ? (
          <>
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={item => item.id}
              renderItem={renderMessage}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
              onLayout={() => listRef.current?.scrollToEnd({ animated: true })}
              ListEmptyComponent={
                <View style={styles.emptyHint}>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>Ask FakeBuster</Text>
                  <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                    Paste any news claim below and our AI will cross-check it against known facts and reliable sources.
                  </Text>
                </View>
              }
            />

            {/* Chat Input Bar */}
            <View style={[styles.inputBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
              <TextInput
                style={[styles.chatInput, { backgroundColor: colors.inputBg, color: colors.inputText, borderColor: colors.inputBorder }]}
                placeholder="Type or paste a claim..."
                placeholderTextColor={colors.placeholder}
                value={inputText}
                onChangeText={setInputText}
                multiline
                maxLength={2000}
              />
              <TouchableOpacity 
                style={[styles.sendButton, { backgroundColor: colors.text, opacity: inputText.trim() ? 1 : 0.5 }]}
                onPress={handleVerify}
                disabled={!inputText.trim()}
              >
                <Text style={{ color: colors.background, fontWeight: '700', fontSize: 20 }}>↑</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.sessionsPlaceholder}>
           <TouchableOpacity 
             style={[styles.newChatBtn, { borderColor: colors.text }]}
             onPress={startNewChat}
           >
             <Text style={[styles.newChatText, { color: colors.text }]}>+ NEW CHAT</Text>
           </TouchableOpacity>

           {sessions.length === 0 ? (
             <>
               <Text style={[styles.emptyTitle, { color: colors.text, marginTop: Spacing.xl }]}>No Recent Sessions</Text>
               <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                 Your active chat sessions will be archived here for easy access.
               </Text>
             </>
           ) : (
             <FlatList
               data={sessions}
               keyExtractor={s => s.id}
               style={{ width: '100%', marginTop: Spacing.lg }}
               renderItem={({ item }) => (
                 <View style={[styles.sessionItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                   <TouchableOpacity 
                    style={{ flex: 1 }}
                    onPress={() => loadSession(item)}
                   >
                     <Text style={[styles.sessionTitle, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
                     <Text style={[styles.sessionMeta, { color: colors.textSecondary }]}>
                       {item.messages.length} messages · {new Date(item.timestamp).toLocaleDateString()}
                     </Text>
                   </TouchableOpacity>
                   <TouchableOpacity onPress={() => deleteSession(item.id)}>
                     <Text style={{ color: colors.textSecondary, fontSize: 18 }}>✕</Text>
                   </TouchableOpacity>
                 </View>
               )}
             />
           )}
        </View>
      )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(150,150,150,0.1)'
  },
  logo: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '500',
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl * 2,
    flexGrow: 1,
  },
  messageWrapper: {
    marginBottom: Spacing.xl,
  },
  userBubbleContainer: {
    alignItems: 'flex-end',
    marginBottom: Spacing.md,
    marginLeft: '15%',
  },
  userBubble: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.lg,
    borderBottomRightRadius: Radius.sm,
  },
  userText: {
    fontSize: 16,
    lineHeight: 22,
  },
  botBubbleContainer: {
    alignItems: 'flex-start',
    marginRight: '5%',
  },
  errorBox: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    width: '100%',
  },
  errorText: { 
    fontSize: 14, 
    fontWeight: '700', 
    fontFamily: Fonts.mono, 
    textAlign: 'center', 
    textTransform: 'uppercase' 
  },
  emptyHint: {
    alignItems: 'center',
    marginTop: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  emptyEmoji: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: { fontSize: 20, fontWeight: '700', marginBottom: Spacing.sm },
  emptySubtext: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: Spacing.md,
    borderTopWidth: 1,
  },
  chatInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 15,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Spacing.md,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    backgroundColor: 'transparent',
  },
  tab: {
    paddingVertical: Spacing.md,
    marginRight: Spacing.xl,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sessionsPlaceholder: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  newChatBtn: {
    width: '100%',
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  newChatText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  sessionMeta: {
    fontSize: 12,
    fontWeight: '500',
  },
});
