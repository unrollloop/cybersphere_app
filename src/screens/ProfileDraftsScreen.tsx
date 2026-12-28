import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BottomNavBar, type NavTab } from '../components/BottomNavBar';
import { CurvedArch } from '../components/CurvedArch';
import { useAuth } from '../contexts/AuthContext';
import { blogApi, getBookmarkedIds } from '../services/api';
import { colors, fontSizes, radii, spacing } from '../theme/tokens';
import type { BlogWithAuthor, RootStackParamList } from '../types';
import {
  estimateReadTime,
  formatShortDate,
  getPrimaryCategory,
  getTotalLikes,
} from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileDrafts'>;

const c = colors.light;

export function ProfileDraftsScreen({ navigation }: Props) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const canPublish = !!user && (user.role === 'author' || user.role === 'admin');

  const [tab, setTab] = useState<'drafts' | 'published' | 'saved'>(
    canPublish ? 'drafts' : 'saved'
  );
  const [authorBlogs, setAuthorBlogs] = useState<BlogWithAuthor[]>([]);
  const [savedBlogs, setSavedBlogs] = useState<BlogWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [savedIds, allPublished] = await Promise.all([
        getBookmarkedIds().catch((): string[] => []),
        blogApi.getPublishedBlogs().catch((): BlogWithAuthor[] => []),
      ]);
      setSavedBlogs(allPublished.filter((b) => savedIds.includes(b.id)));
      if (user && canPublish) {
        const mine = await blogApi.getBlogsByAuthor(user.id).catch(() => []);
        setAuthorBlogs(mine);
      } else {
        setAuthorBlogs([]);
      }
    } finally {
      setLoading(false);
    }
  }, [user, canPublish]);

  useEffect(() => {
    loadData();
    const unsub = navigation.addListener('focus', loadData);
    return unsub;
  }, [loadData, navigation]);

  const drafts = authorBlogs.filter((b) => b.status === 'draft');
  const published = authorBlogs.filter((b) => b.status === 'published');
  const totalLikes = published.reduce((sum, b) => sum + getTotalLikes(b), 0);

  const handleNavSelect = (next: NavTab) => {
    if (next === 'feeds') navigation.navigate('AllFeeds', { tab: 'feeds' });
    else if (next === 'reader' && (published[0] || savedBlogs[0])) {
      const target = published[0] || savedBlogs[0];
      navigation.navigate('ArticleDetail', { slug: target.slug });
    } else if (next === 'saved') navigation.navigate('AllFeeds', { tab: 'saved' });
    else if (next === 'write') navigation.navigate('CreatePost');
  };

  if (!user) {
    return (
      <View style={styles.root}>
        <View style={styles.guestWrap}>
          <Ionicons name="person-circle-outline" size={64} color={c.primary} />
          <Text style={styles.guestTitle}>Your CyberSphere Profile</Text>
          <Text style={styles.guestSub}>
            Sign in to view your saved articles, author profile, and drafts.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => navigation.replace('SignInSignUp', { initialMode: 'signin' })}
          >
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </Pressable>
        </View>
        <BottomNavBar activeTab="account" onSelect={handleNavSelect} />
      </View>
    );
  }

  const activeList = tab === 'drafts' ? drafts : tab === 'published' ? published : savedBlogs;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 112 + insets.bottom }}>
        {/* Curved Arch Profile Hero */}
        <LinearGradient colors={['#2E2620', '#5D3B25']} style={styles.hero}>
          <View style={[styles.heroTopBar, { paddingTop: insets.top + 8 }]}>
            <Text style={styles.heroLabel}>
              {canPublish ? 'Author Profile' : 'Reader Profile'}
            </Text>
            <Pressable
              accessibilityLabel="Open settings"
              onPress={() => navigation.navigate('Settings')}
              style={styles.circleBtn}
            >
              <Ionicons name="settings-outline" size={20} color={c.onSurface} />
            </Pressable>
          </View>
          <CurvedArch fill={c.surface} height={32} />
        </LinearGradient>

        {/* Centered Identity Block */}
        <View style={styles.identity}>
          <View style={styles.avatarRing}>
            {user.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitial}>
                  {(user.name || user.email || 'U').slice(0, 1).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.name}>{user.name || 'CyberSphere Member'}</Text>
          <Text style={styles.handle}>
            {user.email || ''} • {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
          </Text>
          {!!user.bio && <Text style={styles.bio}>{user.bio}</Text>}

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{canPublish ? published.length : savedBlogs.length}</Text>
              <Text style={styles.statLabel}>{canPublish ? 'Published' : 'Saved'}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{canPublish ? drafts.length : 0}</Text>
              <Text style={styles.statLabel}>Drafts</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{totalLikes}</Text>
              <Text style={styles.statLabel}>Likes</Text>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.contentWrap}>
          <View style={styles.tabsRow}>
            {canPublish && (
              <>
                <Pressable
                  onPress={() => setTab('drafts')}
                  style={[styles.tabPill, tab === 'drafts' ? styles.tabActive : styles.tabIdle]}
                >
                  <Text style={[styles.tabText, tab === 'drafts' && styles.tabTextActive]}>
                    Drafts ({drafts.length})
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setTab('published')}
                  style={[styles.tabPill, tab === 'published' ? styles.tabActive : styles.tabIdle]}
                >
                  <Text style={[styles.tabText, tab === 'published' && styles.tabTextActive]}>
                    Published
                  </Text>
                </Pressable>
              </>
            )}
            <Pressable
              onPress={() => setTab('saved')}
              style={[styles.tabPill, tab === 'saved' ? styles.tabActive : styles.tabIdle]}
            >
              <Text style={[styles.tabText, tab === 'saved' && styles.tabTextActive]}>
                Saved ({savedBlogs.length})
              </Text>
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={c.primary} />
            </View>
          ) : activeList.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="document-text-outline" size={28} color={c.onSurfaceVariant} />
              <Text style={styles.emptyText}>
                {tab === 'drafts'
                  ? 'No drafts yet. Tap + to start writing.'
                  : tab === 'published'
                  ? 'No published articles yet.'
                  : 'No saved articles yet.'}
              </Text>
            </View>
          ) : (
            activeList.map((item) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  tab === 'drafts'
                    ? navigation.navigate('CreatePost')
                    : navigation.navigate('ArticleDetail', { slug: item.slug })
                }
                style={styles.card}
              >
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.badge,
                      tab === 'drafts' && { backgroundColor: c.surfaceVariant },
                    ]}
                  >
                    <Text style={styles.badgeText}>
                      {tab === 'drafts' ? `Draft • ${getPrimaryCategory(item)}` : getPrimaryCategory(item)}
                    </Text>
                  </View>
                  <Text style={styles.cardMeta}>
                    {tab === 'published'
                      ? `${getTotalLikes(item)} likes`
                      : formatShortDate(item.updated_at || item.created_at)}
                  </Text>
                </View>

                <Text style={styles.cardTitle}>{item.title}</Text>

                {!!item.excerpt && (
                  <Text style={styles.cardExcerpt} numberOfLines={2}>
                    {item.excerpt}
                  </Text>
                )}

                <View style={styles.cardFooter}>
                  <Text style={styles.cardFooterText}>
                    {tab === 'drafts'
                      ? 'Continue editing'
                      : `${formatShortDate(item.published_at || item.created_at)} • ${estimateReadTime(item.content)}`}
                  </Text>
                  <Ionicons
                    name={tab === 'drafts' ? 'create-outline' : 'chevron-forward'}
                    size={16}
                    color={c.primary}
                  />
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>

      <BottomNavBar activeTab="account" onSelect={handleNavSelect} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.surface,
  },
  hero: {
    height: 168,
    paddingHorizontal: spacing.pageMargin,
    position: 'relative',
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLabel: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.onPrimary,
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
  identity: {
    paddingHorizontal: spacing.pageMargin,
    alignItems: 'center',
    marginTop: -46,
    gap: 6,
  },
  avatarRing: {
    padding: 4,
    borderRadius: radii.full,
    backgroundColor: c.surface,
  },
  avatarImg: {
    width: 80,
    height: 80,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  avatarFallback: {
    width: 80,
    height: 80,
    borderRadius: radii.full,
    backgroundColor: c.surfaceVariant,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 28,
    fontWeight: '700',
    color: c.primary,
  },
  name: {
    fontSize: fontSizes.headlineMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  handle: {
    fontSize: fontSizes.monoSm,
    color: c.onSurfaceVariant,
  },
  bio: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.sm,
  },
  statCard: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.default,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
  },
  statVal: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  contentWrap: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: c.primary,
  },
  tabIdle: {
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  tabText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  tabTextActive: {
    color: c.onPrimary,
  },
  loadingBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyCard: {
    padding: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    textAlign: 'center',
  },
  card: {
    padding: spacing.md,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.primary,
  },
  cardMeta: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  cardTitle: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  cardExcerpt: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  cardFooterText: {
    fontSize: fontSizes.labelSm,
    fontWeight: '600',
    color: c.primary,
  },
  guestWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  guestTitle: {
    fontSize: fontSizes.headlineMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  guestSub: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    textAlign: 'center',
  },
  primaryBtn: {
    paddingHorizontal: spacing.xl * 1.5,
    paddingVertical: 13,
    borderRadius: radii.full,
    backgroundColor: c.primary,
  },
  primaryBtnText: {
    color: c.onPrimary,
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
  },
});
