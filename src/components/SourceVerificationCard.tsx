import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSizes, radii, spacing } from '../theme/tokens';
import type { ArticlePlugin } from '../types';

const c = colors.light;

interface SourceVerificationCardProps {
  plugin: ArticlePlugin;
  onVoteHelpful: (pluginId: string) => void;
}

export function SourceVerificationCard({ plugin, onVoteHelpful }: SourceVerificationCardProps) {
  const [expanded, setExpanded] = useState(false);
  const sources = plugin.sources || [];
  const helpfulCount = plugin.counts?.helpful || 0;
  const isHelpful = plugin.userVote === 'helpful';

  if (!expanded) {
    return (
      <Pressable
        onPress={() => setExpanded(true)}
        style={styles.pill}
        accessibilityRole="button"
        accessibilityLabel="Expand source verification"
      >
        <Ionicons name="shield-checkmark" size={16} color={c.tertiary} />
        <Text style={styles.pillText}>
          Verify{plugin.refId ? ` · ${plugin.refId}` : ''} · {sources.length || 1}{' '}
          {sources.length === 1 ? 'source' : 'sources'}
        </Text>
        <Ionicons name="chevron-down" size={16} color={c.tertiary} />
      </Pressable>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badges}>
          <View style={styles.verifiedBadge}>
            <Ionicons name="shield-checkmark" size={13} color={c.onTertiary} />
            <Text style={styles.verifiedText}>Verified Context</Text>
          </View>
          {!!plugin.refId && (
            <View style={styles.refChip}>
              <Text style={styles.refText}>{plugin.refId}</Text>
            </View>
          )}
        </View>
        <Pressable onPress={() => setExpanded(false)} style={styles.collapseBtn}>
          <Ionicons name="chevron-up" size={18} color={c.onSurfaceVariant} />
        </Pressable>
      </View>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryLabel}>Why this matters</Text>
        <Text style={styles.summaryText}>{plugin.summary || plugin.prompt}</Text>
      </View>

      {sources.length > 0 && (
        <View style={styles.sourceList}>
          {sources.map((src, idx) => (
            <Pressable
              key={idx}
              onPress={() => {
                if (src.url && /^https?:\/\//i.test(src.url)) {
                  Linking.openURL(src.url).catch(() => {});
                }
              }}
              style={[styles.sourceRow, idx > 0 && styles.sourceDivider]}
            >
              <View style={styles.sourceIcon}>
                <Ionicons
                  name={idx === 0 ? 'shield-outline' : 'document-text-outline'}
                  size={16}
                  color={c.tertiary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sourceTitle} numberOfLines={1}>
                  {src.title}
                </Text>
                {!!src.subtitle && <Text style={styles.sourceSub}>{src.subtitle}</Text>}
              </View>
              <Ionicons name="open-outline" size={16} color={c.tertiary} />
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerHint}>Author verified source</Text>
        <Pressable
          onPress={() => onVoteHelpful(plugin.id)}
          style={[styles.helpfulBtn, isHelpful && styles.helpfulActive]}
        >
          <Ionicons
            name={isHelpful ? 'thumbs-up' : 'thumbs-up-outline'}
            size={14}
            color={isHelpful ? c.onTertiary : c.onSurface}
          />
          <Text style={[styles.helpfulText, isHelpful && { color: c.onTertiary }]}>
            Helpful ({helpfulCount})
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: 'rgba(177,218,223,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(33,73,77,0.3)',
  },
  pillText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.tertiary,
  },
  card: {
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    padding: spacing.md,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: c.tertiary,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.onTertiary,
  },
  refChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: 'rgba(177,218,223,0.4)',
  },
  refText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.tertiary,
  },
  collapseBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBox: {
    borderRadius: radii.default,
    backgroundColor: c.surfaceContainerLow,
    padding: 12,
    gap: 4,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: c.tertiary,
  },
  summaryText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    lineHeight: 20,
  },
  sourceList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: c.outlineVariant,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  sourceDivider: {
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
  },
  sourceIcon: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: 'rgba(177,218,223,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceTitle: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurface,
  },
  sourceSub: {
    fontSize: 11,
    color: c.onSurfaceVariant,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerHint: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  helpfulBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  helpfulActive: {
    backgroundColor: c.tertiary,
    borderColor: c.tertiary,
  },
  helpfulText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.onSurface,
    fontVariant: ['tabular-nums'],
  },
});
