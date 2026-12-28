import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { colors, radii, shadows, spacing } from '../theme/tokens';

const c = colors.light;

export type NavTab = 'feeds' | 'saved' | 'write' | 'account';

interface BottomNavBarProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
}

export function BottomNavBar({ activeTab, onSelect }: BottomNavBarProps) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const canPublish = !!user && (user.role === 'author' || user.role === 'admin');

  return (
    <View style={[styles.dock, { bottom: Math.max(14, insets.bottom + 4) }]}>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'feeds' }}
        style={styles.item}
        onPress={() => onSelect('feeds')}
      >
        <Ionicons
          name={activeTab === 'feeds' ? 'compass' : 'compass-outline'}
          size={22}
          color={activeTab === 'feeds' ? c.primary : c.onSurfaceVariant}
        />
        <Text style={[styles.label, activeTab === 'feeds' && styles.labelActive]}>Feeds</Text>
      </Pressable>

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
        <Text style={[styles.label, activeTab === 'saved' && styles.labelActive]}>Saved</Text>
      </Pressable>

      {canPublish && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create new article"
          style={styles.fab}
          onPress={() => onSelect('write')}
        >
          <Ionicons name="add" size={26} color={c.onSecondary} />
        </Pressable>
      )}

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
          size={22}
          color={activeTab === 'account' ? c.primary : c.onSurfaceVariant}
        />
        <Text style={[styles.label, activeTab === 'account' && styles.labelActive]}>
          {user ? 'Account' : 'Sign In'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: spacing.pageMargin,
    right: spacing.pageMargin,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    ...shadows.floating,
  },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 64,
    paddingVertical: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  labelActive: {
    color: c.primary,
  },
  fab: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    backgroundColor: c.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    ...shadows.floating,
  },
});
