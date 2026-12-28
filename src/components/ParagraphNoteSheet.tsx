import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSizes, radii, spacing } from '../theme/tokens';
import type { ParagraphAnnotation } from '../types';
import { formatShortDate } from '../utils/format';

const c = colors.light;
const EMOJI_OPTIONS = ['👍', '❤️', '🔥', '💡', '👏', '🚀'];

interface ParagraphNoteSheetProps {
  visible: boolean;
  paragraphNumber: number;
  excerpt: string;
  annotation?: ParagraphAnnotation;
  submitting: boolean;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onSubmitNote: (content: string) => void;
}

export function ParagraphNoteSheet({
  visible,
  paragraphNumber,
  excerpt,
  annotation,
  submitting,
  onClose,
  onReact,
  onSubmitNote,
}: ParagraphNoteSheetProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');

  const handleSend = () => {
    const text = draft.trim();
    if (!text || submitting) return;
    onSubmitNote(text);
    setDraft('');
  };

  const notes = annotation?.notes || [];
  const counts = annotation?.reactions?.counts || {};
  const userReactions = annotation?.reactions?.userReactions || [];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <View style={[styles.sheet, { paddingBottom: Math.max(16, insets.bottom) }]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>Paragraph Note</Text>
              <View style={styles.sectionChip}>
                <Text style={styles.sectionChipText}>§ {paragraphNumber}</Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close note sheet">
              <Ionicons name="close" size={18} color={c.onSurface} />
            </Pressable>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
            {/* Quoted Excerpt */}
            <View style={styles.quoteBox}>
              <Text style={styles.quoteText} numberOfLines={4}>
                “{excerpt}”
              </Text>
            </View>

            {/* Quick Inline Reactions */}
            <View style={styles.emojiRow}>
              {EMOJI_OPTIONS.map((emoji) => {
                const active = userReactions.includes(emoji);
                const count = counts[emoji] || 0;
                return (
                  <Pressable
                    key={emoji}
                    onPress={() => onReact(emoji)}
                    style={[styles.emojiPill, active && styles.emojiPillActive]}
                  >
                    <Text style={{ fontSize: 14 }}>{emoji}</Text>
                    <Text style={styles.emojiCount}>{count}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Community Notes */}
            <View style={styles.notesHeader}>
              <Text style={styles.notesLabel}>Community Notes</Text>
              <Text style={styles.notesCount}>{notes.length} public</Text>
            </View>

            {notes.length === 0 ? (
              <Text style={styles.emptyText}>No notes on this paragraph yet. Share the first thought!</Text>
            ) : (
              notes.map((n) => (
                <View key={n.id} style={styles.noteCard}>
                  <View style={styles.noteTop}>
                    <Text style={styles.noteAuthor}>{n.user_name}</Text>
                    {(n.user_role === 'author' || n.user_role === 'admin') && (
                      <View style={styles.authorTag}>
                        <Text style={styles.authorTagText}>Author</Text>
                      </View>
                    )}
                    <Text style={styles.noteTime}>· {formatShortDate(n.created_at)}</Text>
                  </View>
                  <Text style={styles.noteContent}>{n.content}</Text>
                </View>
              ))
            )}
          </ScrollView>

          {/* Composer */}
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Add a note to this paragraph..."
              placeholderTextColor={c.onSurfaceVariant}
              style={styles.input}
              returnKeyType="send"
              onSubmitEditing={handleSend}
            />
            <Pressable
              onPress={handleSend}
              disabled={!draft.trim() || submitting}
              style={[styles.sendBtn, (!draft.trim() || submitting) && { opacity: 0.5 }]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={c.onPrimary} />
              ) : (
                <Ionicons name="send" size={17} color={c.onPrimary} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28,28,26,0.45)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    maxHeight: '72%',
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 10,
  },
  handleWrap: {
    alignItems: 'center',
    marginBottom: 8,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: c.outlineVariant,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.outlineVariant,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: fontSizes.headlineMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  sectionChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
  },
  sectionChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    marginTop: 12,
  },
  quoteBox: {
    borderLeftWidth: 4,
    borderLeftColor: c.primary,
    backgroundColor: c.surfaceContainerLow,
    borderTopRightRadius: radii.default,
    borderBottomRightRadius: radii.default,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  quoteText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    lineHeight: 20,
  },
  emojiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  emojiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  emojiPillActive: {
    backgroundColor: 'rgba(207,234,154,0.5)',
    borderColor: c.secondary,
    borderWidth: 1.5,
  },
  emojiCount: {
    fontSize: 11,
    fontWeight: '700',
    color: c.onSurface,
    fontVariant: ['tabular-nums'],
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notesLabel: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  notesCount: {
    fontSize: 11,
    color: c.onSurfaceVariant,
  },
  emptyText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    paddingVertical: 8,
  },
  noteCard: {
    padding: 12,
    borderRadius: radii.default,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    gap: 4,
  },
  noteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteAuthor: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  authorTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radii.full,
    backgroundColor: c.secondaryContainer,
  },
  authorTagText: {
    fontSize: 10,
    fontWeight: '600',
    color: c.onSecondaryContainer,
  },
  noteTime: {
    fontSize: 11,
    color: c.onSurfaceVariant,
  },
  noteContent: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    lineHeight: 20,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
