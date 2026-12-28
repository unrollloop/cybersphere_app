import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { blogApi } from '../services/api';
import { colors, fontSizes, radii, spacing } from '../theme/tokens';
import type { CommentWithUser, RootStackParamList } from '../types';
import { formatShortDate, getCoverImageUri } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Comments'>;

const c = colors.light;

export function CommentsScreen({ navigation, route }: Props) {
  const { blogId, title, slug, category, coverImage } = route.params;
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const loadComments = useCallback(async () => {
    setLoading(true);
    try {
      const list = await blogApi.getComments(blogId);
      setComments(list);
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [blogId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text) return;
    if (!user) {
      Alert.alert(
        'Sign in required',
        'Please sign in to join the discussion.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => navigation.navigate('SignInSignUp') },
        ]
      );
      return;
    }

    setSending(true);
    try {
      await blogApi.createComment(blogId, text);
      setDraft('');
      await loadComments();
    } catch (err: any) {
      Alert.alert('Unable to post', err?.message || 'Please try again.');
    } finally {
      setSending(false);
    }
  };

  const coverUri = getCoverImageUri(coverImage);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          accessibilityLabel="Back to article"
          onPress={() => navigation.goBack()}
          style={styles.circleBtn}
        >
          <Ionicons name="chevron-back" size={20} color={c.onSurface} />
        </Pressable>

        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>Discussion</Text>
          <Text style={styles.headerCount}>
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </Text>
        </View>

        <View style={{ width: 40 }} />
      </View>

      {/* Article Context Pill */}
      <View style={styles.contextWrap}>
        <Pressable
          onPress={() => navigation.navigate('ArticleDetail', { slug })}
          style={styles.contextCard}
        >
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={styles.contextThumb} />
          ) : (
            <View style={[styles.contextThumb, styles.thumbFallback]}>
              <Ionicons name="newspaper-outline" size={18} color={c.primary} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.contextCat}>{category || 'CyberSphere'}</Text>
            <Text style={styles.contextTitle} numberOfLines={1}>
              {title}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.onSurfaceVariant} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={c.primary} />
        </View>
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubbles-outline" size={34} color={c.onSurfaceVariant} />
              <Text style={styles.emptyText}>No comments yet. Start the discussion!</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.commentCard}>
              <View style={styles.commentHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarInitial}>
                    {(item.user?.name || 'R').slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.authorName}>{item.user?.name || 'Reader'}</Text>
                    {(item.user?.role === 'author' || item.user?.role === 'admin') && (
                      <View style={styles.authorBadge}>
                        <Text style={styles.authorBadgeText}>Author</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.timeText}>{formatShortDate(item.created_at)}</Text>
                </View>
              </View>
              <Text style={styles.commentBody}>{item.content}</Text>
            </View>
          )}
        />
      )}

      {/* Sticky Bottom Composer */}
      <View style={[styles.composer, { paddingBottom: Math.max(12, insets.bottom) }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={user ? 'Add a thoughtful comment...' : 'Sign in to leave a comment...'}
          placeholderTextColor={c.onSurfaceVariant}
          style={styles.input}
          returnKeyType="send"
          onSubmitEditing={handleSend}
        />
        <Pressable
          accessibilityLabel="Post comment"
          onPress={handleSend}
          disabled={sending || !draft.trim()}
          style={[styles.sendBtn, (!draft.trim() || sending) && { opacity: 0.55 }]}
        >
          {sending ? (
            <ActivityIndicator size="small" color={c.onPrimary} />
          ) : (
            <Ionicons name="send" size={18} color={c.onPrimary} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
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
  headerCount: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  contextWrap: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.md,
  },
  contextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: 12,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  contextThumb: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
  },
  thumbFallback: {
    backgroundColor: c.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextCat: {
    fontSize: 11,
    fontWeight: '600',
    color: c.primary,
  },
  contextTitle: {
    fontSize: fontSizes.titleMd,
    fontWeight: '600',
    color: c.onSurface,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  commentCard: {
    padding: spacing.md,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: c.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.primary,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authorName: {
    fontSize: fontSizes.labelMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  authorBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: radii.full,
    backgroundColor: c.secondaryContainer,
  },
  authorBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: c.onSecondaryContainer,
  },
  timeText: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  commentBody: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    lineHeight: 21,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 12,
    backgroundColor: c.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
