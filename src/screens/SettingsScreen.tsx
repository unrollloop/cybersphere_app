import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  getAppSettings,
  saveAppSettings,
} from '../services/api';
import { colors, fontSizes, radii, spacing } from '../theme/tokens';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const c = colors.light;

export function SettingsScreen({ navigation }: Props) {
  const { user, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    getAppSettings().then(setSettings).catch(() => {});
  }, []);

  const updateToggle = (key: keyof AppSettings) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    saveAppSettings(next).catch(() => {});
  };

  const handleSignOut = async () => {
    await signOut();
    Alert.alert('Signed out', 'You have been signed out of CyberSphere.');
    navigation.navigate('AllFeeds', { tab: 'feeds' });
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          accessibilityLabel="Back"
          onPress={() => navigation.goBack()}
          style={styles.circleBtn}
        >
          <Ionicons name="chevron-back" size={20} color={c.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: 40 + insets.bottom }]}>
        {/* Account */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Account</Text>
          <View style={styles.accountCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarInitial}>
                {(user?.name || user?.email || 'G').slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.accountName}>{user?.name || 'Guest Reader'}</Text>
              <Text style={styles.accountEmail} numberOfLines={1}>
                {user?.email || 'Sign in to sync reactions and drafts'}
              </Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('SignInSignUp')}
              style={styles.managePill}
            >
              <Text style={styles.manageText}>{user ? 'Manage' : 'Sign In'}</Text>
            </Pressable>
          </View>
        </View>

        {/* Reading Experience */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Reading Experience</Text>
          <View style={styles.groupCard}>
            <View style={styles.row}>
              <Ionicons name="swap-horizontal-outline" size={20} color={c.primary} />
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Swipe Navigation</Text>
                <Text style={styles.rowDesc}>Swipe left/right for next &amp; previous article</Text>
              </View>
              <Switch
                value={settings.swipeNavigation}
                onValueChange={() => updateToggle('swipeNavigation')}
                trackColor={{ false: c.surfaceContainerHigh, true: c.secondary }}
                thumbColor={c.surfaceContainerLowest}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <Ionicons name="heart-outline" size={20} color={c.primary} />
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Double-Tap to Like</Text>
                <Text style={styles.rowDesc}>Quickly like articles while reading</Text>
              </View>
              <Switch
                value={settings.doubleTapToLike}
                onValueChange={() => updateToggle('doubleTapToLike')}
                trackColor={{ false: c.surfaceContainerHigh, true: c.secondary }}
                thumbColor={c.surfaceContainerLowest}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <Ionicons name="cloud-download-outline" size={20} color={c.primary} />
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Offline Reading Cache</Text>
                <Text style={styles.rowDesc}>Save latest feeds for offline access</Text>
              </View>
              <Switch
                value={settings.offlineCache}
                onValueChange={() => updateToggle('offlineCache')}
                trackColor={{ false: c.surfaceContainerHigh, true: c.secondary }}
                thumbColor={c.surfaceContainerLowest}
              />
            </View>
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Notifications</Text>
          <View style={styles.groupCard}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Comment Replies</Text>
                <Text style={styles.rowDesc}>Notify when readers reply to your posts</Text>
              </View>
              <Switch
                value={settings.commentReplies}
                onValueChange={() => updateToggle('commentReplies')}
                trackColor={{ false: c.surfaceContainerHigh, true: c.secondary }}
                thumbColor={c.surfaceContainerLowest}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>Weekly CyberSphere Digest</Text>
                <Text style={styles.rowDesc}>Curated top stories every Sunday</Text>
              </View>
              <Switch
                value={settings.weeklyDigest}
                onValueChange={() => updateToggle('weeklyDigest')}
                trackColor={{ false: c.surfaceContainerHigh, true: c.secondary }}
                thumbColor={c.surfaceContainerLowest}
              />
            </View>
          </View>
        </View>

        {/* Sign Out */}
        {user && (
          <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
            <Ionicons name="log-out-outline" size={18} color={c.primary} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.surface,
  },
  header: {
    paddingHorizontal: spacing.pageMargin,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: c.outlineVariant,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
  },
  body: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.lg,
    gap: spacing.xl,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurfaceVariant,
    paddingHorizontal: 4,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    backgroundColor: c.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.primary,
  },
  accountName: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  accountEmail: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  managePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  manageText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.primary,
  },
  groupCard: {
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.onSurface,
  },
  rowDesc: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  divider: {
    height: 1,
    backgroundColor: c.outlineVariant,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  signOutText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.primary,
  },
});
