import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Image,
  Linking,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CurvedArch } from '../components/CurvedArch';
import { InteractivePluginCard } from '../components/InteractivePluginCard';
import { ParagraphNoteSheet } from '../components/ParagraphNoteSheet';
import { useAuth } from '../contexts/AuthContext';
import {
  API_BASE_URL,
  blogApi,
  getBookmarkedIds,
  toggleBookmarkId,
} from '../services/api';
import { colors, fontSizes, radii, shadows, spacing } from '../theme/tokens';
import type {
  ArticlePlugin,
  BlogWithAuthor,
  ParagraphAnnotation,
  RootStackParamList,
} from '../types';
import {
  estimateReadTime,
  formatShortDate,
  getCoverImageUri,
  getPrimaryCategory,
  getTotalLikes,
  stripMarkdown,
} from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'ArticleDetail'>;

const c = colors.light;
const EMOJI_OPTIONS = ['👍', '❤️', '🔥', '💡', '👏', '🚀'];
const SCREEN_WIDTH = Dimensions.get('window').width;

export function ArticleDetailScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const articleList = route.params.articles || [];
  const [currentIndex, setCurrentIndex] = useState(route.params.initialIndex ?? 0);
  const [currentSlug, setCurrentSlug] = useState(route.params.slug);

  const [article, setArticle] = useState<BlogWithAuthor | null>(
    articleList[route.params.initialIndex ?? 0] || null
  );
  const [loading, setLoading] = useState(!article);
  const [bookmarked, setBookmarked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [plugins, setPlugins] = useState<ArticlePlugin[]>([]);
  const [paragraphNotes, setParagraphNotes] = useState<Record<string, ParagraphAnnotation>>({});
  const [activePara, setActivePara] = useState<{ index: number; text: string } | null>(null);
  const [noteSubmitting, setNoteSubmitting] = useState(false);

  const lastTapRef = useRef<number>(0);
  const heartScale = useRef(new Animated.Value(0)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;
  const dragX = useRef(new Animated.Value(0)).current;
  const articleListRef = useRef(articleList);
  const currentIndexRef = useRef(currentIndex);
  articleListRef.current = articleList;
  currentIndexRef.current = currentIndex;

  // Tinder-style interpolated transforms & stamps
  const cardRotate = dragX.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ['-14deg', '0deg', '14deg'],
    extrapolate: 'clamp',
  });
  const nextCardScale = dragX.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.6, 0, SCREEN_WIDTH * 0.6],
    outputRange: [1, 0.94, 1],
    extrapolate: 'clamp',
  });
  const nextCardTranslateY = dragX.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.6, 0, SCREEN_WIDTH * 0.6],
    outputRange: [0, 14, 0],
    extrapolate: 'clamp',
  });
  const nextCardOpacity = dragX.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.5, 0, SCREEN_WIDTH * 0.5],
    outputRange: [1, 0.72, 1],
    extrapolate: 'clamp',
  });
  const nextStampOpacity = dragX.interpolate({
    inputRange: [-130, -35, 0],
    outputRange: [1, 0.35, 0],
    extrapolate: 'clamp',
  });
  const prevStampOpacity = dragX.interpolate({
    inputRange: [0, 35, 130],
    outputRange: [0, 0.35, 1],
    extrapolate: 'clamp',
  });

  const loadArticle = useCallback(async (slug: string) => {
    setLoading(true);
    try {
      const [full, savedIds] = await Promise.all([
        blogApi.getBlogBySlug(slug),
        getBookmarkedIds(),
      ]);
      setArticle(full);
      setBookmarked(savedIds.includes(full.id));
      Promise.all([
        blogApi.getPlugins(full.id).catch(() => []),
        blogApi.getParagraphNotes(full.id).catch(() => ({})),
      ]).then(([plgs, pNotes]) => {
        setPlugins(plgs);
        setParagraphNotes(pNotes);
      });
    } catch {
      // Keep fallback article from list if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArticle(currentSlug);
  }, [currentSlug, loadArticle]);

  const goToIndex = useCallback((nextIdx: number, direction?: 'left' | 'right') => {
    const list = articleListRef.current;
    if (list.length === 0) return;
    const bounded = (nextIdx + list.length) % list.length;
    const dir = direction ?? (nextIdx >= currentIndexRef.current ? 'left' : 'right');
    const throwX = dir === 'left' ? -SCREEN_WIDTH * 1.25 : SCREEN_WIDTH * 1.25;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    Animated.timing(dragX, {
      toValue: throwX,
      duration: 240,
      useNativeDriver: true,
    }).start(() => {
      setCurrentIndex(bounded);
      const target = list[bounded];
      setArticle(target);
      setCurrentSlug(target.slug);
      dragX.setValue(0);
    });
  }, [dragX]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gs) =>
        articleListRef.current.length > 1 &&
        Math.abs(gs.dx) > 16 &&
        Math.abs(gs.dx) > Math.abs(gs.dy) * 1.4,
      onPanResponderMove: (_evt, gs) => {
        dragX.setValue(gs.dx);
      },
      onPanResponderRelease: (_evt, gs) => {
        if (gs.dx < -95 || gs.vx < -0.55) {
          goToIndex(currentIndexRef.current + 1, 'left');
        } else if (gs.dx > 95 || gs.vx > 0.55) {
          goToIndex(currentIndexRef.current - 1, 'right');
        } else {
          Animated.spring(dragX, {
            toValue: 0,
            useNativeDriver: true,
            speed: 18,
            bounciness: 8,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragX, {
          toValue: 0,
          useNativeDriver: true,
          speed: 18,
          bounciness: 8,
        }).start();
      },
    })
  ).current;

  const triggerHeartBurst = () => {
    heartScale.setValue(0.4);
    heartOpacity.setValue(1);
    Animated.parallel([
      Animated.spring(heartScale, {
        toValue: 1.15,
        useNativeDriver: true,
        speed: 22,
        bounciness: 10,
      }),
      Animated.timing(heartOpacity, {
        toValue: 0,
        duration: 650,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleReact = async (emoji: string) => {
    if (!article) return;
    if (!user) {
      Alert.alert(
        'Sign in required',
        'Please sign in to react to this article.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => navigation.navigate('SignInSignUp') },
        ]
      );
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const prev = article.reactions || { counts: {}, userReactions: [] };
    const isSelected = prev.userReactions.includes(emoji);
    const nextUserReactions = isSelected
      ? prev.userReactions.filter((e) => e !== emoji)
      : [...prev.userReactions, emoji];
    const nextCounts = {
      ...prev.counts,
      [emoji]: Math.max(0, (prev.counts[emoji] || 0) + (isSelected ? -1 : 1)),
    };

    setArticle({
      ...article,
      reactions: { counts: nextCounts, userReactions: nextUserReactions },
    });

    try {
      const server = await blogApi.toggleReaction(article.id, emoji);
      setArticle((cur) => (cur ? { ...cur, reactions: server } : cur));
    } catch {
      setArticle((cur) => (cur ? { ...cur, reactions: prev } : cur));
    }
  };

  const handleDoubleTapLike = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 400) {
      lastTapRef.current = 0;
      triggerHeartBurst();
      handleReact('❤️');
      return;
    }
    lastTapRef.current = now;
  };

  const handlePluginVote = async (pluginId: string, choice: string) => {
    if (!article) return;
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to vote or interact.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('SignInSignUp') },
      ]);
      return;
    }
    try {
      const updated = await blogApi.votePlugin(article.id, pluginId, choice);
      setPlugins(updated);
    } catch (err: any) {
      Alert.alert('Unable to vote', err?.message || 'Please try again.');
    }
  };

  const handleParagraphReact = async (emoji: string) => {
    if (!article || !activePara) return;
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to react to this paragraph.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('SignInSignUp') },
      ]);
      return;
    }
    try {
      const updated = await blogApi.toggleParagraphReaction(
        article.id,
        String(activePara.index),
        emoji,
        activePara.text
      );
      setParagraphNotes(updated);
    } catch {
      // ignore
    }
  };

  const handleParagraphNoteSubmit = async (content: string) => {
    if (!article || !activePara) return;
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to add a paragraph note.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('SignInSignUp') },
      ]);
      return;
    }
    setNoteSubmitting(true);
    try {
      const updated = await blogApi.addParagraphNote(
        article.id,
        String(activePara.index),
        content,
        activePara.text
      );
      setParagraphNotes(updated);
    } catch (err: any) {
      Alert.alert('Unable to post note', err?.message || 'Please try again.');
    } finally {
      setNoteSubmitting(false);
    }
  };

  const handleBookmark = async () => {
    if (!article) return;
    const ids = await toggleBookmarkId(article.id);
    setBookmarked(ids.includes(article.id));
    Haptics.selectionAsync().catch(() => {});
  };

  const articleUrl = article ? `${API_BASE_URL}/blog/${article.slug}` : API_BASE_URL;

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(articleUrl);
    setShareFeedback('Link copied to clipboard!');
    setTimeout(() => setShareFeedback(null), 2000);
  };

  const handleLinkedInShare = async () => {
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`;
    try {
      await Linking.openURL(url);
      setShareOpen(false);
    } catch {
      await handleNativeShare();
    }
  };

  const handleWhatsAppShare = async () => {
    if (!article) return;
    const text = encodeURIComponent(`${article.title}\n${articleUrl}`);
    const url = `https://api.whatsapp.com/send?text=${text}`;
    try {
      await Linking.openURL(url);
      setShareOpen(false);
    } catch {
      await handleNativeShare();
    }
  };

  const handleNativeShare = async () => {
    if (!article) return;
    try {
      await Share.share({
        title: article.title,
        message: `${article.title}\n${articleUrl}`,
        url: articleUrl,
      });
    } catch {
      // dismissed
    }
  };

  const coverUri = getCoverImageUri(article?.cover_image);
  const totalLikes = article ? getTotalLikes(article) : 0;
  const isHearted = (article?.reactions?.userReactions || []).includes('❤️');
  const paragraphs = article
    ? stripMarkdown(typeof article.content === 'string' ? article.content : '')
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const nextArticle =
    articleList.length > 1
      ? articleList[(currentIndex + 1) % articleList.length]
      : null;
  const nextCoverUri = getCoverImageUri(nextArticle?.cover_image);

  return (
    <View style={styles.root}>
      {/* Peeking Next Article Card (Tinder Deck Depth) */}
      {nextArticle && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.deckBehind,
            {
              opacity: nextCardOpacity,
              transform: [
                { scale: nextCardScale },
                { translateY: nextCardTranslateY },
              ],
            },
          ]}
        >
          <View style={styles.heroWrap}>
            {nextCoverUri ? (
              <Image source={{ uri: nextCoverUri }} style={styles.heroImg} resizeMode="cover" />
            ) : (
              <View style={[styles.heroImg, styles.heroFallback]}>
                <Ionicons name="shield-half-outline" size={56} color={c.primary} />
              </View>
            )}
            <CurvedArch fill={c.surface} height={34} />
          </View>
          <View style={styles.peekBody}>
            <Text style={styles.catText}>{getPrimaryCategory(nextArticle)}</Text>
            <Text style={styles.title} numberOfLines={2}>
              {nextArticle.title}
            </Text>
          </View>
        </Animated.View>
      )}

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.deckFront,
          {
            transform: [{ translateX: dragX }, { rotate: cardRotate }],
          },
        ]}
      >
        {/* Tinder Stamp Overlays */}
        <Animated.View
          pointerEvents="none"
          style={[styles.stamp, styles.stampPrev, { opacity: prevStampOpacity, top: insets.top + 68 }]}
        >
          <Ionicons name="arrow-back" size={16} color={c.secondary} />
          <Text style={styles.stampPrevText}>PREV</Text>
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[styles.stamp, styles.stampNext, { opacity: nextStampOpacity, top: insets.top + 68 }]}
        >
          <Text style={styles.stampNextText}>NEXT</Text>
          <Ionicons name="arrow-forward" size={16} color={c.primary} />
        </Animated.View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}
        >
        {/* Full-Bleed Hero Header with Signature Convex Arch */}
        <View style={styles.heroWrap}>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={styles.heroImg} resizeMode="cover" />
          ) : (
            <View style={[styles.heroImg, styles.heroFallback]}>
              <Ionicons name="shield-half-outline" size={56} color={c.primary} />
            </View>
          )}

          <LinearGradient
            colors={['rgba(28,28,26,0.85)', 'rgba(28,28,26,0.45)', 'transparent']}
            style={styles.heroScrim}
          />

          {/* Top Bar */}
          <View style={[styles.heroTopBar, { paddingTop: insets.top + 8 }]}>
            <Pressable
              accessibilityLabel="Back to feeds"
              onPress={() => navigation.goBack()}
              style={styles.circleBtn}
            >
              <Ionicons name="chevron-back" size={20} color={c.onSurface} />
            </Pressable>

            <Text style={styles.topBarTitle}>Article Details</Text>

            <Pressable
              accessibilityLabel="Bookmark article"
              onPress={handleBookmark}
              style={styles.circleBtn}
            >
              <Ionicons
                name={bookmarked ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={bookmarked ? c.primary : c.onSurface}
              />
            </Pressable>
          </View>

          {/* Prev / Next Pills + Dots */}
          {articleList.length > 1 && (
            <View style={styles.heroNavRow}>
              <Pressable
                onPress={() => goToIndex(currentIndex - 1, 'right')}
                style={styles.navPill}
              >
                <Ionicons name="chevron-back" size={14} color={c.onPrimary} />
                <Text style={styles.navPillText}>Prev</Text>
              </Pressable>

              <View style={styles.dotsRow}>
                {articleList.slice(0, 5).map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.dot,
                      idx === currentIndex % 5 ? styles.dotActive : styles.dotIdle,
                    ]}
                  />
                ))}
              </View>

              <Pressable
                onPress={() => goToIndex(currentIndex + 1, 'left')}
                style={styles.navPill}
              >
                <Text style={styles.navPillText}>Next</Text>
                <Ionicons name="chevron-forward" size={14} color={c.onPrimary} />
              </Pressable>
            </View>
          )}

          <CurvedArch fill={c.surface} height={34} />
        </View>

        {loading && !article ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={c.primary} />
          </View>
        ) : article ? (
          <Pressable onPressIn={handleDoubleTapLike} style={styles.bodyWrap}>
            {/* Centered Header */}
            <View style={styles.centeredHeader}>
              <View style={styles.catPill}>
                <Ionicons name="lock-closed-outline" size={14} color={c.primary} />
                <Text style={styles.catText}>{getPrimaryCategory(article)}</Text>
              </View>

              <Text style={styles.title}>{article.title}</Text>

              <Text style={styles.meta}>
                {formatShortDate(article.published_at || article.created_at)} •{' '}
                {estimateReadTime(article.content)}
              </Text>

              <View style={styles.authorRow}>
                <View style={styles.authorAvatar}>
                  <Text style={styles.authorInitial}>
                    {(article.author?.name || 'C').slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.authorName}>{article.author?.name || 'CyberSphere Author'}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Gesture Hint Banner */}
            <View style={styles.hintBanner}>
              <View style={styles.hintItem}>
                <Ionicons name="heart-outline" size={15} color={c.secondary} />
                <Text style={styles.hintText}>Double-tap article to like</Text>
              </View>
              {articleList.length > 1 && (
                <View style={styles.hintItem}>
                  <Ionicons name="swap-horizontal-outline" size={15} color={c.primary} />
                  <Text style={styles.hintText}>Use Prev/Next</Text>
                </View>
              )}
            </View>

            {/* Article Prose */}
            <View style={styles.prose}>
              {!!article.excerpt && (
                <Text style={styles.lead}>{article.excerpt}</Text>
              )}
              {paragraphs.map((p, idx) => {
                const ann = paragraphNotes[String(idx)];
                const noteCount = ann?.notes?.length || 0;
                const reactionCount = Object.values(ann?.reactions?.counts || {}).reduce(
                  (a, b) => a + (b || 0),
                  0
                );
                const hasActivity = noteCount > 0 || reactionCount > 0;
                return (
                  <Pressable
                    key={idx}
                    onLongPress={() => setActivePara({ index: idx, text: p })}
                    onPress={() => {
                      if (hasActivity) setActivePara({ index: idx, text: p });
                      else handleDoubleTapLike();
                    }}
                    style={[styles.paragraphWrap, hasActivity && styles.paragraphHighlighted]}
                  >
                    <Text style={styles.paragraph}>{p}</Text>
                    {hasActivity && (
                      <Pressable
                        onPress={() => setActivePara({ index: idx, text: p })}
                        style={styles.paraBadge}
                      >
                        <Ionicons name="chatbubble-ellipses" size={11} color={c.onSecondary} />
                        <Text style={styles.paraBadgeText}>
                          {noteCount > 0 ? `${noteCount} ${noteCount === 1 ? 'note' : 'notes'}` : `${reactionCount}`}
                        </Text>
                      </Pressable>
                    )}
                  </Pressable>
                );
              })}
            </View>

            {/* Interactive Author Plugins (Debate Slider, Poll, Quiz, Flip, Source Verification) */}
            {plugins.length > 0 && (
              <View style={{ gap: spacing.md }}>
                {plugins.map((plg) => (
                  <InteractivePluginCard
                    key={plg.id}
                    plugin={plg}
                    onVote={handlePluginVote}
                    onOpenDiscussion={() =>
                      navigation.navigate('Comments', {
                        blogId: article.id,
                        title: article.title,
                        slug: article.slug,
                        category: getPrimaryCategory(article),
                        coverImage: article.cover_image,
                      })
                    }
                  />
                ))}
              </View>
            )}

            {/* Tags */}
            {article.tags && article.tags.length > 0 && (
              <View style={styles.tagsWrap}>
                {article.tags.map((t) => (
                  <View key={t.id} style={styles.tagChip}>
                    <Text style={styles.tagText}>#{t.name}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Emoji Reactions */}
            <View style={styles.reactionsCard}>
              <Text style={styles.reactionsHeading}>Reactions</Text>
              <View style={styles.reactionsRow}>
                {EMOJI_OPTIONS.map((emoji) => {
                  const selected = (article.reactions?.userReactions || []).includes(emoji);
                  const count = article.reactions?.counts?.[emoji] || 0;
                  return (
                    <Pressable
                      key={emoji}
                      onPress={() => handleReact(emoji)}
                      style={[
                        styles.emojiBtn,
                        selected ? styles.emojiBtnActive : styles.emojiBtnIdle,
                      ]}
                    >
                      <Text style={styles.emojiChar}>{emoji}</Text>
                      <Text style={[styles.emojiCount, selected && styles.emojiCountActive]}>
                        {count}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Open Comments Discussion */}
            <Pressable
              onPress={() =>
                navigation.navigate('Comments', {
                  blogId: article.id,
                  title: article.title,
                  slug: article.slug,
                  category: getPrimaryCategory(article),
                  coverImage: article.cover_image,
                })
              }
              style={styles.discussionBtn}
            >
              <Ionicons name="chatbubbles-outline" size={20} color={c.primary} />
              <Text style={styles.discussionBtnText}>Open Discussion &amp; Comments</Text>
              <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
            </Pressable>
          </Pressable>
        ) : null}
        </ScrollView>
      </Animated.View>

      {/* Double-tap heart burst */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.heartBurstWrap,
          { opacity: heartOpacity, transform: [{ scale: heartScale }] },
        ]}
      >
        <View style={styles.heartBurstCircle}>
          <Ionicons name="heart" size={44} color={c.onSecondary} />
        </View>
      </Animated.View>

      {/* Bottom Floating Action Dock */}
      <View style={[styles.actionDock, { paddingBottom: Math.max(14, insets.bottom) }]}>
        <Pressable
          accessibilityLabel="Share article"
          onPress={() => setShareOpen(true)}
          style={styles.dockCircle}
        >
          <Ionicons name="share-social-outline" size={22} color={c.onSurface} />
        </Pressable>

        <View style={styles.likeWrap}>
          <Pressable
            accessibilityLabel="Like article"
            onPress={() => {
              triggerHeartBurst();
              handleReact('❤️');
            }}
            style={styles.likeFab}
          >
            <Ionicons
              name={isHearted ? 'heart' : 'heart-outline'}
              size={26}
              color={c.onSecondary}
            />
          </Pressable>
          <Text style={styles.likeCount}>{totalLikes} reactions</Text>
        </View>

        <Pressable
          accessibilityLabel="Next article"
          onPress={() => goToIndex(currentIndex + 1, 'left')}
          style={styles.dockCircle}
        >
          <Ionicons name="arrow-forward" size={22} color={c.onSurface} />
        </Pressable>
      </View>

      {/* Paragraph Highlight & Note Sheet */}
      <ParagraphNoteSheet
        visible={!!activePara}
        paragraphNumber={(activePara?.index ?? 0) + 1}
        excerpt={activePara?.text || ''}
        annotation={activePara ? paragraphNotes[String(activePara.index)] : undefined}
        submitting={noteSubmitting}
        onClose={() => setActivePara(null)}
        onReact={handleParagraphReact}
        onSubmitNote={handleParagraphNoteSubmit}
      />

      {/* Share Modal Sheet */}
      <Modal
        visible={shareOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setShareOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShareOpen(false)}>
          <Pressable style={styles.shareSheet} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Share Article</Text>
              <Pressable onPress={() => setShareOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={18} color={c.onSurface} />
              </Pressable>
            </View>

            <View style={styles.shareGrid}>
              <Pressable style={styles.shareItem} onPress={handleCopyLink}>
                <View style={[styles.shareIconCircle, { backgroundColor: c.surfaceContainerLow }]}>
                  <Ionicons name="link" size={22} color={c.primary} />
                </View>
                <Text style={styles.shareLabel}>Copy Link</Text>
              </Pressable>

              <Pressable style={styles.shareItem} onPress={handleWhatsAppShare}>
                <View style={[styles.shareIconCircle, { backgroundColor: c.secondaryContainer }]}>
                  <Ionicons name="chatbubble-ellipses-outline" size={22} color={c.onSecondaryContainer} />
                </View>
                <Text style={styles.shareLabel}>WhatsApp</Text>
              </Pressable>

              <Pressable style={styles.shareItem} onPress={handleLinkedInShare}>
                <View style={[styles.shareIconCircle, { backgroundColor: c.tertiaryContainer }]}>
                  <Ionicons name="briefcase-outline" size={22} color={c.onTertiaryContainer} />
                </View>
                <Text style={styles.shareLabel}>LinkedIn</Text>
              </Pressable>

              <Pressable style={styles.shareItem} onPress={handleNativeShare}>
                <View style={[styles.shareIconCircle, { backgroundColor: c.surfaceVariant }]}>
                  <Ionicons name="ellipsis-horizontal" size={22} color={c.primary} />
                </View>
                <Text style={styles.shareLabel}>More Apps</Text>
              </Pressable>
            </View>

            {shareFeedback && <Text style={styles.shareFeedback}>{shareFeedback}</Text>}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.surface,
  },
  heroWrap: {
    height: 290,
    width: '100%',
    position: 'relative',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroFallback: {
    backgroundColor: c.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  heroTopBar: {
    position: 'absolute',
    top: 0,
    left: spacing.pageMargin,
    right: spacing.pageMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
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
  topBarTitle: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.onPrimary,
  },
  heroNavRow: {
    position: 'absolute',
    bottom: 44,
    left: spacing.pageMargin,
    right: spacing.pageMargin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(28,28,26,0.5)',
  },
  navPillText: {
    fontSize: fontSizes.labelSm,
    color: c.onPrimary,
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    borderRadius: radii.full,
  },
  dotActive: {
    width: 8,
    height: 8,
    backgroundColor: c.onPrimary,
  },
  dotIdle: {
    width: 6,
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  loaderBox: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  bodyWrap: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.lg,
  },
  centeredHeader: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  catText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.primary,
  },
  title: {
    fontSize: fontSizes.headlineLg,
    fontWeight: '700',
    color: c.onSurface,
    textAlign: 'center',
    lineHeight: 30,
  },
  meta: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: 2,
  },
  authorAvatar: {
    width: 28,
    height: 28,
    borderRadius: radii.full,
    backgroundColor: c.surfaceVariant,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorInitial: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.primary,
  },
  authorName: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurface,
  },
  divider: {
    height: 1,
    backgroundColor: c.outlineVariant,
  },
  hintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
  },
  hintItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  hintText: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  prose: {
    gap: spacing.md,
  },
  lead: {
    fontSize: fontSizes.bodyLg,
    fontWeight: '500',
    color: c.onSurface,
    lineHeight: 26,
  },
  paragraph: {
    fontSize: fontSizes.bodyLg,
    color: c.onSurfaceVariant,
    lineHeight: 26,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  tagText: {
    fontSize: fontSizes.monoSm,
    color: c.tertiary,
  },
  reactionsCard: {
    borderRadius: radii.xl,
    padding: spacing.md,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    gap: spacing.sm,
  },
  reactionsHeading: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  emojiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  emojiBtnIdle: {
    backgroundColor: c.surface,
    borderColor: c.outlineVariant,
  },
  emojiBtnActive: {
    backgroundColor: c.secondaryContainer,
    borderColor: c.secondary,
  },
  emojiChar: {
    fontSize: 16,
  },
  emojiCount: {
    fontSize: fontSizes.labelSm,
    fontWeight: '600',
    color: c.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  emojiCountActive: {
    color: c.onSecondaryContainer,
  },
  heartBurstWrap: {
    position: 'absolute',
    top: '42%',
    left: '50%',
    marginLeft: -46,
    marginTop: -46,
  },
  heartBurstCircle: {
    width: 92,
    height: 92,
    borderRadius: radii.full,
    backgroundColor: 'rgba(80,102,37,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.floating,
  },
  actionDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dockCircle: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeWrap: {
    alignItems: 'center',
    marginTop: -34,
  },
  likeFab: {
    width: 58,
    height: 58,
    borderRadius: radii.full,
    backgroundColor: c.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.floating,
  },
  likeCount: {
    marginTop: 4,
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
    fontVariant: ['tabular-nums'],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28,28,26,0.45)',
    justifyContent: 'flex-end',
  },
  shareSheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    padding: spacing.xl,
    gap: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  shareItem: {
    alignItems: 'center',
    gap: 6,
    width: 72,
  },
  shareIconCircle: {
    width: 50,
    height: 50,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareLabel: {
    fontSize: fontSizes.labelSm,
    color: c.onSurface,
  },
  shareFeedback: {
    textAlign: 'center',
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.secondary,
  },
  discussionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  discussionBtnText: {
    flex: 1,
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.onSurface,
  },
  paragraphWrap: {
    borderRadius: radii.sm,
    position: 'relative',
  },
  paragraphHighlighted: {
    backgroundColor: 'rgba(207,234,154,0.32)',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  paraBadge: {
    alignSelf: 'flex-end',
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: c.secondary,
  },
  paraBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: c.onSecondary,
    fontVariant: ['tabular-nums'],
  },
  deckBehind: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: c.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  deckFront: {
    flex: 1,
    backgroundColor: c.surface,
  },
  peekBody: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
  },
  stamp: {
    position: 'absolute',
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.default,
    borderWidth: 2.5,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  stampPrev: {
    left: 22,
    borderColor: c.secondary,
    transform: [{ rotate: '-12deg' }],
  },
  stampNext: {
    right: 22,
    borderColor: c.primary,
    transform: [{ rotate: '12deg' }],
  },
  stampPrevText: {
    fontSize: fontSizes.titleMd,
    fontWeight: '800',
    color: c.secondary,
    letterSpacing: 1.2,
  },
  stampNextText: {
    fontSize: fontSizes.titleMd,
    fontWeight: '800',
    color: c.primary,
    letterSpacing: 1.2,
  },
});
