import React, { useState } from 'react';
import {
  Modal,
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
import type { ArticlePlugin, PluginType } from '../types';

const c = colors.light;

const PLUGIN_TYPES: { id: PluginType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'debate', label: 'Debate Slider', icon: 'swap-horizontal' },
  { id: 'poll', label: 'Quick Poll', icon: 'stats-chart' },
  { id: 'quiz', label: 'Mini Quiz', icon: 'help-circle' },
  { id: 'flip', label: 'Flip Card', icon: 'sync' },
  { id: 'verification', label: 'Verify Source', icon: 'shield-checkmark' },
];

const DURATIONS = ['12h', '24h', '48h', '7d', 'No limit'];

interface PluginBuilderModalProps {
  visible: boolean;
  onClose: () => void;
  onInsert: (plugin: ArticlePlugin) => void;
}

export function PluginBuilderModal({ visible, onClose, onInsert }: PluginBuilderModalProps) {
  const insets = useSafeAreaInsets();
  const [type, setType] = useState<PluginType>('debate');
  const [prompt, setPrompt] = useState('Should AI agents deploy security patches automatically?');
  const [leftLabel, setLeftLabel] = useState('Yes, speed beats risk');
  const [rightLabel, setRightLabel] = useState('No, humans must approve');
  const [duration, setDuration] = useState('24h');
  const [optionsText, setOptionsText] = useState('mTLS Certificates\nShort-lived JWT + PKCE\nPasskeys / WebAuthn');
  const [backText, setBackText] = useState('');
  const [refId, setRefId] = useState('CVE-2026-4182');
  const [sourceTitle, setSourceTitle] = useState('NVD Advisory');
  const [sourceUrl, setSourceUrl] = useState('https://nvd.nist.gov');

  const handleInsert = () => {
    const id = `plg-${Date.now().toString(36)}`;
    const trimmedPrompt = prompt.trim() || 'Share your stance';

    if (type === 'debate') {
      onInsert({
        id,
        type: 'debate',
        prompt: trimmedPrompt,
        leftLabel: leftLabel.trim() || 'Agree',
        rightLabel: rightLabel.trim() || 'Disagree',
        duration: duration === 'No limit' ? undefined : `${duration} left`,
      });
    } else if (type === 'poll' || type === 'quiz') {
      const options = optionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5);
      onInsert({
        id,
        type,
        prompt: trimmedPrompt,
        options: options.length >= 2 ? options : ['Option A', 'Option B'],
        correctOptionIndex: type === 'quiz' ? 0 : undefined,
      });
    } else if (type === 'flip') {
      onInsert({
        id,
        type: 'flip',
        prompt: trimmedPrompt,
        backText: backText.trim() || 'Tap to reveal the author take.',
      });
    } else {
      onInsert({
        id,
        type: 'verification',
        prompt: trimmedPrompt,
        refId: refId.trim() || undefined,
        summary: trimmedPrompt,
        sources: sourceTitle.trim()
          ? [{ title: sourceTitle.trim(), subtitle: 'Reference Source', url: sourceUrl.trim() }]
          : [],
      });
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: Math.max(16, insets.bottom) }]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Add Interactive Plugin</Text>
              <Text style={styles.subtitle}>Readers can vote, slide, or verify inline</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={18} color={c.onSurface} />
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={{ gap: 14, paddingBottom: 16 }}>
            {/* Type Selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {PLUGIN_TYPES.map((item) => {
                const active = type === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setType(item.id)}
                    style={[styles.typeCard, active && styles.typeCardActive]}
                  >
                    <View style={[styles.typeIcon, active && { backgroundColor: c.primary }]}>
                      <Ionicons
                        name={item.icon}
                        size={17}
                        color={active ? c.onPrimary : c.primary}
                      />
                    </View>
                    <Text style={styles.typeLabel}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Prompt / Summary */}
            <View style={styles.field}>
              <Text style={styles.label}>
                {type === 'verification' ? 'Why this matters' : 'Prompt Question'}
              </Text>
              <TextInput
                value={prompt}
                onChangeText={setPrompt}
                placeholder="Ask a sharp, debatable question..."
                placeholderTextColor={c.onSurfaceVariant}
                style={styles.pillInput}
              />
            </View>

            {type === 'debate' && (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>Left Stance</Text>
                  <TextInput
                    value={leftLabel}
                    onChangeText={setLeftLabel}
                    style={[styles.pillInput, { backgroundColor: 'rgba(241,223,214,0.4)' }]}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Right Stance</Text>
                  <TextInput
                    value={rightLabel}
                    onChangeText={setRightLabel}
                    style={[styles.pillInput, { backgroundColor: 'rgba(207,234,154,0.35)' }]}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Countdown</Text>
                  <View style={styles.wrapRow}>
                    {DURATIONS.map((d) => (
                      <Pressable
                        key={d}
                        onPress={() => setDuration(d)}
                        style={[styles.durChip, duration === d && styles.durChipActive]}
                      >
                        <Text style={[styles.durText, duration === d && { color: c.onPrimary }]}>
                          {d}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </>
            )}

            {(type === 'poll' || type === 'quiz') && (
              <View style={styles.field}>
                <Text style={styles.label}>Options (one per line)</Text>
                <TextInput
                  value={optionsText}
                  onChangeText={setOptionsText}
                  multiline
                  style={styles.textArea}
                />
              </View>
            )}

            {type === 'flip' && (
              <View style={styles.field}>
                <Text style={styles.label}>Back / Reveal Text</Text>
                <TextInput
                  value={backText}
                  onChangeText={setBackText}
                  placeholder="Write the reality, proof, or takeaway..."
                  placeholderTextColor={c.onSurfaceVariant}
                  multiline
                  style={styles.textArea}
                />
              </View>
            )}

            {type === 'verification' && (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>Reference ID (CVE / RFC)</Text>
                  <TextInput
                    value={refId}
                    onChangeText={setRefId}
                    placeholder="CVE-2026-4182"
                    placeholderTextColor={c.onSurfaceVariant}
                    style={styles.pillInput}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Source Title</Text>
                  <TextInput
                    value={sourceTitle}
                    onChangeText={setSourceTitle}
                    placeholder="NVD Advisory"
                    placeholderTextColor={c.onSurfaceVariant}
                    style={styles.pillInput}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Source URL</Text>
                  <TextInput
                    value={sourceUrl}
                    onChangeText={setSourceUrl}
                    placeholder="https://nvd.nist.gov"
                    placeholderTextColor={c.onSurfaceVariant}
                    autoCapitalize="none"
                    style={styles.pillInput}
                  />
                </View>
              </>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.insertBtn} onPress={handleInsert}>
              <Text style={styles.insertText}>Insert Plugin</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28,28,26,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    backgroundColor: c.surface,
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.outlineVariant,
  },
  title: {
    fontSize: fontSizes.headlineMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  subtitle: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    marginTop: 14,
  },
  typeCard: {
    width: 104,
    padding: 10,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    gap: 6,
  },
  typeCardActive: {
    backgroundColor: c.surfaceVariant,
    borderColor: c.primary,
    borderWidth: 2,
  },
  typeIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: c.onSurface,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurface,
  },
  pillInput: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
  },
  textArea: {
    minHeight: 88,
    padding: 12,
    borderRadius: radii.default,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    textAlignVertical: 'top',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  durChipActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  durText: {
    fontSize: fontSizes.labelSm,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    backgroundColor: c.surfaceContainerLowest,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.primary,
  },
  insertBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
  },
  insertText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.onPrimary,
  },
});
