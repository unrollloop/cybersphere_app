import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CurvedArch } from '../components/CurvedArch';
import { BottomNavBar, type NavTab } from '../components/BottomNavBar';
import { SphereLogo } from '../components/SphereLogo';
import { useAuth } from '../contexts/AuthContext';
import { blogApi, getBookmarkedIds } from '../services/api';
import { colors, fontSizes, radii, shadows, spacing } from '../theme/tokens';
import type { BlogWithAuthor, Category, RootStackParamList } from '../types';
import {
  estimateReadTime,
  formatShortDate,
  getCoverImageUri,
  getPrimaryCategory,
  getTotalLikes,
} from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'AllFeeds'>;

const c = colors.light;

export function AllFeedsScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const canPublish = !!user && (user.role === 'author' || user.role === 'admin');
  const [activeTab, setActiveTab] = useState<'feeds' | 'saved'>(route.params?.tab || 'feeds');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [articles, setArticles] = useState<BlogWithAuthor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.tab) {
      setActiveTab(route.params.tab);
    }
  }, [route.params?.tab]);

  const loadFeed = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [blogs, cats, savedIds] = await Promise.all([
        blogApi.getPublishedBlogs(),
        blogApi.getCategories().catch(() => []),
        getBookmarkedIds().catch(() => []),
      ]);
      setArticles(blogs);
      setCategories(cats);
      setBookmarkedIds(savedIds);
    } catch (err: any) {
      setError(err?.message || 'Unable to load articles right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      getBookmarkedIds().then(setBookmarkedIds).catch(() => {});
    });
    return unsub;
  }, [navigation]);

  const categoryTabs = useMemo(() => {
    const names = categories.map((cat) => cat.name);
    const unique = Array.from(new Set(['All', ...names]));
    return unique.length > 1 ? unique : ['All', 'Technology', 'Design', 'Business', 'Cybersecurity'];
  }, [categories]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((item) => {
      if (activeTab === 'saved' && !bookmarkedIds.includes(item.id)) {
        return false;
      }
      const catMatch =
        selectedCategory === 'All' ||
        (item.categories || []).some(
          (cat) => cat.name.toLowerCase() === selectedCategory.toLowerCase()
        );
      if (!catMatch) return false;
      if (!q) return true;
      const hay = [
        item.title,
        item.excerpt || '',
        item.author?.name || '',
        ...(item.tags || []).map((t) => t.name),
        ...(item.categories || []).map((cat) => cat.name),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [articles, activeTab, bookmarkedIds, selectedCategory, searchQuery]);

  const handleNavSelect = (tab: NavTab) => {
    if (tab === 'feeds') setActiveTab('feeds');
    else if (tab === 'reader' && articles.length > 0) openArticle(articles[0]);
    else if (tab === 'saved') setActiveTab('saved');
    else if (tab === 'write') navigation.navigate('CreatePost');
    else if (tab === 'account') navigation.navigate(user ? 'ProfileDrafts' : 'SignInSignUp');
  };

  const featuredArticle = filteredArticles[0] || null;
  const listArticles = featuredArticle ? filteredArticles.slice(1) : [];

  const openArticle = (blog: BlogWithAuthor) => {
    const idx = filteredArticles.findIndex((a) => a.id === blog.id);
    navigation.navigate('ArticleDetail', {
      slug: blog.slug,
      articles: filteredArticles,
      initialIndex: Math.max(0, idx),
    });
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      {/* Top App Header */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <SphereLogo size={40} />
          <View>
            <Text style={styles.brandTitle}>CyberSphere</Text>
            <Text style={styles.brandSub}>Unroll Loop Tech</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          {canPublish && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create post"
              onPress={() => navigation.navigate('CreatePost')}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="create-outline" size={20} color={c.onSurface} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={user ? 'Profile' : 'Sign in'}
            onPress={() => navigation.navigate(user ? 'ProfileDrafts' : 'SignInSignUp')}
            style={({ pressed }) => [styles.avatarBtn, pressed && styles.pressed]}
          >
            {user?.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarInitial}>
                {(user?.name || 'C').slice(0, 1).toUpperCase()}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Searchbar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={c.onSurfaceVariant} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search articles, #ZeroTrust, authors..."
          placeholderTextColor={c.onSurfaceVariant}
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Search articles, tags, or authors"
        />
        {searchQuery.length > 0 && (
          <Pressable
            accessibilityLabel="Clear search"
            onPress={() => setSearchQuery('')}
            style={styles.clearBtn}
          >
            <Ionicons name="close" size={15} color={c.onSurfaceVariant} />
          </Pressable>
        )}
      </View>

      {/* Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {categoryTabs.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Featured Story Card */}
      {featuredArticle && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured Story</Text>
            <Text style={styles.editorsPick}>Editor&apos;s Pick</Text>
          </View>

          <Pressable
            onPress={() => openArticle(featuredArticle)}
            style={({ pressed }) => [styles.featuredCard, pressed && styles.cardPressed]}
          >
            <View style={styles.featuredHero}>
              {getCoverImageUri(featuredArticle.cover_image) ? (
                <Image
                  source={{ uri: getCoverImageUri(featuredArticle.cover_image)! }}
                  style={styles.featuredImg}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.featuredImg, styles.coverFallback]}>
                  <Ionicons name="shield-half-outline" size={44} color={c.primary} />
                </View>
              )}
              <CurvedArch fill={c.surfaceContainerLowest} height={24} />
            </View>

            <View style={styles.featuredBody}>
              <View style={styles.featuredCatPill}>
                <Ionicons name="lock-closed-outline" size={13} color={c.primary} />
                <Text style={styles.featuredCatText}>{getPrimaryCategory(featuredArticle)}</Text>
              </View>

              <Text style={styles.featuredTitle} numberOfLines={2}>
                {featuredArticle.title}
              </Text>

              {!!featuredArticle.excerpt && (
                <Text style={styles.featuredExcerpt} numberOfLines={2}>
                  {featuredArticle.excerpt}
                </Text>
              )}

              <View style={styles.featuredMeta}>
                <Text style={styles.metaText}>{featuredArticle.author?.name || 'CyberSphere'}</Text>
                <Text style={styles.metaDot}>•</Text>
                <Text style={styles.metaText}>
                  {formatShortDate(featuredArticle.published_at || featuredArticle.created_at)}
                </Text>
                <Text style={styles.metaDot}>•</Text>
                <Text style={styles.metaText}>{estimateReadTime(featuredArticle.content)}</Text>
              </View>
            </View>
          </Pressable>
        </View>
      )}

      {/* Latest Articles Section Header */}
      <View style={[styles.sectionHeader, { marginTop: spacing.lg, marginBottom: spacing.sm }]}>
        <Text style={styles.sectionTitle}>
          {activeTab === 'saved' ? 'Saved Articles' : 'Latest Articles'}
        </Text>
        <Text style={styles.countText}>
          {filteredArticles.length} {filteredArticles.length === 1 ? 'article' : 'articles'}
        </Text>
      </View>
    </View>
  );

  const renderArticle = ({ item }: { item: BlogWithAuthor }) => {
    const coverUri = getCoverImageUri(item.cover_image);
    const likes = getTotalLikes(item);

    return (
      <Pressable
        onPress={() => openArticle(item)}
        style={({ pressed }) => [styles.articleCard, pressed && styles.cardPressed]}
      >
        {coverUri ? (
          <Image source={{ uri: coverUri }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.coverFallback]}>
            <Ionicons name="newspaper-outline" size={24} color={c.primary} />
          </View>
        )}

        <View style={styles.articleBody}>
          <View style={styles.articleTopRow}>
            <View style={styles.smallCatPill}>
              <Text style={styles.smallCatText}>{getPrimaryCategory(item)}</Text>
            </View>
            <View style={styles.likesRow}>
              <Ionicons name="heart" size={13} color={c.secondary} />
              <Text style={styles.likesText}>{likes}</Text>
            </View>
          </View>

          <Text style={styles.articleTitle} numberOfLines={2}>
            {item.title}
          </Text>

          <Text style={styles.metaText}>
            {formatShortDate(item.published_at || item.created_at)} • {estimateReadTime(item.content)}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={c.primary} />
          <Text style={styles.loadingText}>Loading CyberSphere feeds...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={c.onSurfaceVariant} />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => loadFeed()}>
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={listArticles}
          keyExtractor={(item) => item.id}
          renderItem={renderArticle}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            !featuredArticle ? (
              <View style={styles.emptyBox}>
                <Ionicons name="search-outline" size={32} color={c.onSurfaceVariant} />
                <Text style={styles.emptyText}>No matching articles found.</Text>
              </View>
            ) : null
          }
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadFeed(true)}
              tintColor={c.primary}
            />
          }
        />
      )}

      {/* Full Bottom Navigation Bar (Publish '+' only shown for Authors/Admins) */}
      <BottomNavBar activeTab={activeTab} onSelect={handleNavSelect} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: c.surface,
  },
  listContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingBottom: 112,
  },
  headerBlock: {
    paddingTop: spacing.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
    lineHeight: 21,
  },
  brandSub: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: c.surfaceVariant,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontSize: fontSizes.labelLg,
    fontWeight: '700',
    color: c.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    padding: 0,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.full,
  },
  chipActive: {
    backgroundColor: c.primary,
  },
  chipIdle: {
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  chipText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  chipTextActive: {
    color: c.onPrimary,
  },
  section: {
    marginBottom: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  sectionTitle: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  editorsPick: {
    fontSize: fontSizes.labelSm,
    fontWeight: '600',
    color: c.primary,
  },
  countText: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  featuredCard: {
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    overflow: 'hidden',
    ...shadows.subtle,
  },
  featuredHero: {
    height: 176,
    width: '100%',
    position: 'relative',
  },
  featuredImg: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    backgroundColor: c.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredBody: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: 4,
    alignItems: 'center',
    gap: spacing.sm,
  },
  featuredCatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  featuredCatText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.primary,
  },
  featuredTitle: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
    textAlign: 'center',
    lineHeight: 24,
  },
  featuredExcerpt: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 20,
  },
  featuredMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  metaText: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  metaDot: {
    fontSize: fontSizes.labelSm,
    color: c.outline,
  },
  articleCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    marginBottom: spacing.md,
  },
  thumb: {
    width: 80,
    height: 80,
    borderRadius: radii.md,
  },
  articleBody: {
    flex: 1,
    gap: 6,
  },
  articleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  smallCatPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
  },
  smallCatText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.primary,
  },
  likesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  likesText: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  articleTitle: {
    fontSize: fontSizes.titleMd,
    fontWeight: '600',
    color: c.onSurface,
    lineHeight: 21,
  },
  cardPressed: {
    backgroundColor: c.surfaceContainerLow,
  },
  pressed: {
    opacity: 0.75,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  loadingText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  errorText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radii.full,
    backgroundColor: c.primary,
  },
  retryText: {
    color: c.onPrimary,
    fontWeight: '600',
    fontSize: fontSizes.labelLg,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: spacing.section,
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  bottomDock: {
    position: 'absolute',
    left: spacing.pageMargin,
    right: spacing.pageMargin,
    bottom: 18,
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
  dockItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 64,
  },
  dockLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  dockFab: {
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
