import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Line } from 'react-native-svg';
import { colors, fontSizes, radii, shadows, spacing } from '../theme/tokens';
import type { ArticlePlugin } from '../types';
import { SourceVerificationCard } from './SourceVerificationCard';
import { SphereLogo } from './SphereLogo';

const c = colors.light;

interface InteractivePluginCardProps {
  plugin: ArticlePlugin;
  onVote: (pluginId: string, choice: string) => void;
  onOpenDiscussion?: () => void;
}

export function InteractivePluginCard({
  plugin,
  onVote,
  onOpenDiscussion,
}: InteractivePluginCardProps) {
  const [flipped, setFlipped] = useState(false);

  if (plugin.type === 'verification') {
    return (
      <SourceVerificationCard
        plugin={plugin}
        onVoteHelpful={(id) => onVote(id, 'helpful')}
      />
    );
  }

  if (plugin.type === 'flip') {
    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          setFlipped((prev) => !prev);
        }}
        style={[styles.card, flipped && { backgroundColor: c.surfaceVariant }]}
      >
        <View style={styles.metaRow}>
          <View style={styles.badge}>
            <Ionicons name="sync-outline" size={13} color={c.secondary} />
            <Text style={styles.badgeText}>{flipped ? 'Reality / Take' : 'Myth vs. Reality'}</Text>
          </View>
          <Text style={styles.hint}>Tap to flip</Text>
        </View>
        <Text style={styles.question}>{flipped ? plugin.backText || plugin.prompt : plugin.prompt}</Text>
      </Pressable>
    );
  }

  if (plugin.type === 'debate') {
    const leftLabel = plugin.leftLabel || 'Strongly Agree';
    const rightLabel = plugin.rightLabel || 'Needs Review';
    const leftCount = plugin.counts?.left || 0;
    const rightCount = plugin.counts?.right || 0;
    const total = leftCount + rightCount;
    const leftPct = total > 0 ? Math.round((leftCount / total) * 100) : 50;
    const rightPct = total > 0 ? 100 - leftPct : 50;
    const voted = plugin.userVote === 'left' || plugin.userVote === 'right';

    return (
      <View style={styles.card}>
        <View style={styles.metaRow}>
          <View style={styles.debateBadgeRow}>
            <SphereLogo size={24} />
            <Text style={styles.metaText}>
              {voted ? 'Voted' : 'Live debate'}
              {plugin.duration ? ` · ${plugin.duration}` : ''}
              {total > 0 ? ` · ${total} votes` : ''}
            </Text>
          </View>
          <Text style={styles.tagMono}>Tug-of-war</Text>
        </View>

        <Text style={styles.question}>{plugin.prompt}</Text>

        {!voted && (
          <View style={styles.illustrationBox}>
            <Svg width="100%" height={70} viewBox="0 0 310 88">
              <Circle cx="52" cy="44" r="22" fill={c.surfaceVariant} stroke={c.outlineVariant} strokeWidth={1.5} />
              <Circle cx="155" cy="44" r="28" fill="rgba(207,234,154,0.7)" stroke={c.secondary} strokeWidth={1.5} />
              <Circle cx="258" cy="44" r="22" fill={c.surfaceContainerHigh} stroke={c.outlineVariant} strokeWidth={1.5} />
              <Line x1="74" y1="44" x2="127" y2="44" stroke={c.outline} strokeWidth={1.5} strokeDasharray="4 3" />
              <Line x1="183" y1="44" x2="236" y2="44" stroke={c.outline} strokeWidth={1.5} strokeDasharray="4 3" />
              <Circle cx="52" cy="44" r="7" fill={c.primary} />
              <Circle cx="155" cy="44" r="9" fill={c.secondary} />
              <Circle cx="258" cy="44" r="7" fill={c.tertiary} />
            </Svg>
          </View>
        )}

        {!voted ? (
          <View style={{ gap: 8 }}>
            <View style={styles.track}>
              <Pressable
                style={[styles.trackHalf, { backgroundColor: c.surfaceVariant, alignItems: 'flex-start', paddingRight: 26 }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  onVote(plugin.id, 'left');
                }}
              >
                <Text style={styles.leftText} numberOfLines={2}>
                  {leftLabel}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.trackHalf, { backgroundColor: 'rgba(207,234,154,0.65)', alignItems: 'flex-end', paddingLeft: 26 }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  onVote(plugin.id, 'right');
                }}
              >
                <Text style={styles.rightText} numberOfLines={2}>
                  {rightLabel}
                </Text>
              </Pressable>

              <View pointerEvents="none" style={styles.knob}>
                <Ionicons name="swap-horizontal" size={18} color={c.primary} />
              </View>
            </View>
            <Text style={styles.caption}>Tap a side to cast your stance</Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <View style={styles.splitBar}>
              <View style={[styles.splitLeft, { flex: Math.max(leftPct, 12) }]}>
                {plugin.userVote === 'left' && (
                  <Ionicons name="checkmark-circle" size={15} color={c.onPrimary} />
                )}
                <Text style={styles.splitLeftText}>{leftPct}%</Text>
              </View>
              <View style={[styles.splitRight, { flex: Math.max(rightPct, 12) }]}>
                <Text style={styles.splitRightText}>{rightPct}%</Text>
                {plugin.userVote === 'right' && (
                  <Ionicons name="checkmark-circle" size={15} color={c.secondary} />
                )}
              </View>
            </View>

            <View style={styles.splitLabels}>
              <Text style={styles.leftStance}>
                {plugin.userVote === 'left' ? 'Your stance: ' : ''}
                {leftLabel}
              </Text>
              <Text style={styles.rightStance}>
                {plugin.userVote === 'right' ? 'Your stance: ' : ''}
                {rightLabel}
              </Text>
            </View>

            <View style={styles.postVoteFooter}>
              <Pressable
                onPress={() => onVote(plugin.id, plugin.userVote === 'left' ? 'right' : 'left')}
              >
                <Text style={styles.changeText}>Switch stance</Text>
              </Pressable>
              {onOpenDiscussion && (
                <Pressable style={styles.threadPill} onPress={onOpenDiscussion}>
                  <Ionicons name="chatbubbles-outline" size={14} color={c.primary} />
                  <Text style={styles.threadText}>Join debate thread</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      </View>
    );
  }

  // Poll & Quiz
  const options = plugin.options || [];
  const totalVotes = plugin.totalVotes || 0;
  const userVote = plugin.userVote;

  return (
    <View style={styles.card}>
      <View style={styles.metaRow}>
        <View style={styles.badge}>
          <Ionicons
            name={plugin.type === 'quiz' ? 'help-circle-outline' : 'stats-chart-outline'}
            size={13}
            color={plugin.type === 'quiz' ? c.tertiary : c.primary}
          />
          <Text style={styles.badgeText}>
            {plugin.type === 'quiz' ? 'Mini quiz' : `Quick poll · ${options.length} options`}
          </Text>
        </View>
        {totalVotes > 0 && <Text style={styles.metaText}>{totalVotes} votes</Text>}
      </View>

      <Text style={styles.question}>{plugin.prompt}</Text>

      <View style={{ gap: 8 }}>
        {options.map((opt, idx) => {
          const key = String(idx);
          const count = plugin.counts?.[key] || 0;
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const selected = userVote === key;
          const isCorrect = plugin.type === 'quiz' && plugin.correctOptionIndex === idx;

          return (
            <Pressable
              key={key}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onVote(plugin.id, key);
              }}
              style={[
                styles.pollOption,
                selected && { borderColor: c.primary, borderWidth: 1.5 },
                userVote !== null && userVote !== undefined && isCorrect && { borderColor: c.secondary },
              ]}
            >
              {userVote !== null && userVote !== undefined && (
                <View
                  style={[
                    styles.pollFill,
                    {
                      width: `${pct}%`,
                      backgroundColor: isCorrect
                        ? 'rgba(207,234,154,0.75)'
                        : selected
                        ? 'rgba(241,223,214,0.9)'
                        : c.surfaceContainerLow,
                    },
                  ]}
                />
              )}
              <View style={styles.pollContent}>
                <Text style={styles.pollLabel} numberOfLines={2}>
                  {opt}
                </Text>
                {userVote !== null && userVote !== undefined && (
                  <View style={styles.pollPctRow}>
                    {selected && (
                      <Ionicons name="checkmark-circle" size={15} color={c.primary} />
                    )}
                    <Text style={styles.pollPct}>{pct}%</Text>
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      {plugin.type === 'quiz' && userVote !== null && userVote !== undefined && !!plugin.explanation && (
        <View style={styles.explanationBox}>
          <Text style={styles.explanationText}>{plugin.explanation}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    padding: spacing.md,
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  debateBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shieldDot: {
    width: 22,
    height: 22,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaText: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  tagMono: {
    fontSize: 11,
    fontWeight: '600',
    color: c.tertiary,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.primary,
  },
  hint: {
    fontSize: 11,
    color: c.onSurfaceVariant,
  },
  question: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
    lineHeight: 24,
  },
  illustrationBox: {
    borderRadius: radii.default,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    paddingVertical: 8,
  },
  track: {
    height: 50,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    overflow: 'hidden',
    flexDirection: 'row',
    position: 'relative',
  },
  trackHalf: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  leftText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.primary,
  },
  rightText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.secondary,
    textAlign: 'right',
  },
  knob: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 38,
    height: 38,
    marginLeft: -19,
    marginTop: -19,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  caption: {
    textAlign: 'center',
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  splitBar: {
    height: 44,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  splitLeft: {
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 5,
  },
  splitLeftText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  splitRight: {
    backgroundColor: 'rgba(207,234,154,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    gap: 5,
  },
  splitRightText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.onSurface,
    fontVariant: ['tabular-nums'],
  },
  splitLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
  },
  leftStance: {
    fontSize: fontSizes.labelSm,
    fontWeight: '600',
    color: c.primary,
    flex: 1,
  },
  rightStance: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
    flex: 1,
    textAlign: 'right',
  },
  postVoteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
  },
  changeText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.primary,
  },
  threadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  threadText: {
    fontSize: fontSizes.labelSm,
    fontWeight: '600',
    color: c.primary,
  },
  pollOption: {
    minHeight: 44,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    backgroundColor: c.surface,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  pollFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  pollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  pollLabel: {
    flex: 1,
    fontSize: fontSizes.bodyMd,
    fontWeight: '600',
    color: c.onSurface,
  },
  pollPctRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pollPct: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.onSurface,
    fontVariant: ['tabular-nums'],
  },
  explanationBox: {
    borderRadius: radii.default,
    backgroundColor: c.surfaceContainerLow,
    padding: 12,
  },
  explanationText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
});
