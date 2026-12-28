import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '../contexts/AuthContext';
import { colors, radii, shadows, spacing } from '../theme/tokens';

const c = colors.light;

export type NavTab = 'feeds' | 'reader' | 'write' | 'saved' | 'account';

interface BottomNavBarProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
}

/**
 * Detached floating pill bottom navigation bar with a smooth center arch bump
 * matching the updated Stitch design on All Feeds and Profile & My Drafts.
 * The Create (+) button is shown only to signed-in Authors and Admins.
 */
export function BottomNavBar({ activeTab, onSelect }: BottomNavBarProps) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const canPublish = !!user && (user.role === 'author' || user.role === 'admin');

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(16, insets.bottom + 6) }]}
    >
      <View style={styles.dock}>
        {/* Smooth Center Arch Bump (shown when Create button is present) */}
        {canPublish && (
          <View pointerEvents="none" style={styles.archBump}>
            <Svg width={86} height={18} viewBox="0 0 84 18">
              <Path
                d="M2,18 C20,18 24,2 42,2 C60,2 64,18 82,18 Z"
                fill={c.surfaceContainerLowest}
              />
              <Path
                d="M2,17.5 C20,17.5 24,2 42,2 C60,2 64,17.5 82,17.5"
                fill="none"
                stroke={c.outlineVariant}
                strokeWidth={1}
              />
            </Svg>
          </View>
        )}

        {/* Feeds */}
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'feeds' }}
          style={styles.item}
          onPress={() => onSelect('feeds')}
        >
          <Ionicons
            name={activeTab === 'feeds' ? 'home' : 'home-outline'}
            size={21}
            color={activeTab === 'feeds' ? c.primary : c.onSurfaceVariant}
          />
          <Text style={[styles.label, activeTab === 'feeds' && styles.labelActive]}>
            Feeds
          </Text>
        </Pressable>

        {/* Reader */}
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'reader' }}
          style={styles.item}
          onPress={() => onSelect('reader')}
        >
          <Ionicons
            name={activeTab === 'reader' ? 'book' : 'book-outline'}
            size={21}
            color={activeTab === 'reader' ? c.primary : c.onSurfaceVariant}
          />
          <Text style={[styles.label, activeTab === 'reader' && styles.labelActive]}>
            Reader
          </Text>
        </Pressable>

        {/* Raised Center Create (+) Button — Authors & Admins only */}
        {canPublish && (
          <View style={styles.createSlot}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create new article"
              style={({ pressed }) => [styles.createBtn, pressed && { transform: [{ scale: 0.92 }] }]}
              onPress={() => onSelect('write')}
            >
              <Ionicons name="add" size={24} color={c.onPrimary} />
            </Pressable>
            <Text style={[styles.label, { color: c.primary }]}>Create</Text>
          </View>
        )}

        {/* Saved */}
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'saved' }}
          style={styles.item}
          onPress={() => onSelect('saved')}
        >
          <Ionicons
            name={activeTab === 'saved' ? 'bookmark' : 'bookmark-outline'}
            size={21}
            color={activeTab === 'saved' ? c.primary : c.onSurfaceVariant}
          />
          <Text style={[styles.label, activeTab === 'saved' && styles.labelActive]}>
            Saved
          </Text>
        </Pressable>

        {/* Profile / Sign In */}
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'account' }}
          style={styles.item}
          onPress={() => onSelect('account')}
        >
          <Ionicons
            name={
              user
                ? activeTab === 'account'
                  ? 'person'
                  : 'person-outline'
                : 'log-in-outline'
            }
            size={21}
            color={activeTab === 'account' ? c.primary : c.onSurfaceVariant}
          />
          <Text style={[styles.label, activeTab === 'account' && styles.labelActive]}>
            {user ? 'Profile' : 'Sign In'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.pageMargin,
    right: spacing.pageMargin,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    position: 'relative',
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    ...shadows.floating,
  },
  archBump: {
    position: 'absolute',
    top: -15,
    left: '50%',
    marginLeft: -43,
    width: 86,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  labelActive: {
    color: c.primary,
  },
  createSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    gap: 2,
    zIndex: 2,
  },
  createBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.floating,
  },
});
