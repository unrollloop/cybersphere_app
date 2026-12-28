import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PluginBuilderModal } from '../components/PluginBuilderModal';
import { useAuth } from '../contexts/AuthContext';
import { blogApi } from '../services/api';
import { colors, fontSizes, radii, spacing } from '../theme/tokens';
import type { ArticlePlugin, Category, RootStackParamList } from '../types';
import { toSlug } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'CreatePost'>;

const c = colors.light;
const FALLBACK_CATEGORIES = ['Technology', 'Design', 'Business', 'Cybersecurity'];

export function CreatePostScreen({ navigation }: Props) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const canPublish = !!user && (user.role === 'author' || user.role === 'admin');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverUrl, setCoverUrl] = useState<string>('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('Technology');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['ZeroTrust', 'Cloudflare']);
  const [plugins, setPlugins] = useState<ArticlePlugin[]>([]);
  const [pluginModalOpen, setPluginModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    blogApi
      .getCategories()
      .then((list) => {
        if (list.length > 0) {
          setCategories(list);
          setSelectedCategory(list[0].name);
        }
      })
      .catch(() => {});
  }, []);

  const categoryNames =
    categories.length > 0 ? categories.map((cat) => cat.name) : FALLBACK_CATEGORIES;

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setCoverUrl(result.assets[0].uri);
    }
  };

  const addTag = () => {
    const clean = tagInput.trim().replace(/^#+/, '').replace(/\s+/g, '');
    if (clean && !tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const applySnippet = (snippet: string) => {
    setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    if (!user) {
      Alert.alert(
        'Sign in required',
        'Please sign in with an author account to publish articles.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => navigation.navigate('SignInSignUp') },
        ]
      );
      return;
    }

    if (!title.trim() || !content.trim()) {
      Alert.alert('Missing fields', 'Please add both a title and article content.');
      return;
    }

    setSubmitting(true);
    try {
      const catMatch = categories.find(
        (cat) => cat.name.toLowerCase() === selectedCategory.toLowerCase()
      );
      const validCover =
        coverUrl.startsWith('http://') || coverUrl.startsWith('https://')
          ? coverUrl
          : undefined;

      const created = await blogApi.createBlog({
        title: title.trim(),
        slug: `${toSlug(title)}-${Date.now().toString(36).slice(-4)}`,
        content: content.trim(),
        excerpt: excerpt.trim() || content.trim().slice(0, 160),
        cover_image: validCover,
        status,
        categoryIds: catMatch ? [catMatch.id] : [],
      });

      if (plugins.length > 0) {
        await blogApi.savePlugins(created.id, plugins).catch(() => {});
      }

      Alert.alert(
        status === 'published' ? 'Published!' : 'Draft saved',
        status === 'published'
          ? 'Your article is now live on CyberSphere.'
          : 'Your draft has been saved.',
        [
          {
            text: 'View Article',
            onPress: () =>
              navigation.replace('ArticleDetail', { slug: created.slug }),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Unable to save', err?.message || 'Check your account role and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user || !canPublish) {
    return (
      <View style={styles.root}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Pressable
            accessibilityLabel="Back to feeds"
            onPress={() => navigation.goBack()}
            style={styles.circleBtn}
          >
            <Ionicons name="chevron-back" size={20} color={c.onSurface} />
          </Pressable>
          <Text style={styles.headerTitle}>Author Studio</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.gateBox}>
          <View style={styles.gateIcon}>
            <Ionicons name="lock-closed-outline" size={30} color={c.primary} />
          </View>
          <Text style={styles.gateTitle}>
            {!user ? 'Sign in to publish' : 'Author access required'}
          </Text>
          <Text style={styles.gateDesc}>
            {!user
              ? 'You need to sign in with an Author or Admin account to write and publish articles on CyberSphere.'
              : 'Your current account role is Reader. Switch to an Author or Admin account to publish articles.'}
          </Text>
          {!user ? (
            <Pressable
              style={styles.gateBtn}
              onPress={() => navigation.replace('SignInSignUp', { initialMode: 'signin' })}
            >
              <Text style={styles.primaryBtnText}>Sign In</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.gateBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.primaryBtnText}>Back to Feeds</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          accessibilityLabel="Back to feeds"
          onPress={() => navigation.goBack()}
          style={styles.circleBtn}
        >
          <Ionicons name="chevron-back" size={20} color={c.onSurface} />
        </Pressable>

        <Text style={styles.headerTitle}>Create Post</Text>

        <Pressable
          onPress={() => handleSubmit('draft')}
          disabled={submitting}
          style={styles.draftPill}
        >
          <Text style={styles.draftText}>Save Draft</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollBody, { paddingBottom: 110 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Cover Image Picker */}
        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Cover Image</Text>
            <Pressable onPress={pickImage}>
              <Text style={styles.linkText}>{coverUrl ? 'Change cover' : 'Choose image'}</Text>
            </Pressable>
          </View>
          <Pressable onPress={pickImage} style={styles.coverBox}>
            {coverUrl ? (
              <Image source={{ uri: coverUrl }} style={styles.coverImg} resizeMode="cover" />
            ) : (
              <View style={styles.coverPlaceholder}>
                <Ionicons name="image-outline" size={28} color={c.primary} />
                <Text style={styles.coverPlaceholderText}>Tap to pick a 16:9 cover</Text>
              </View>
            )}
            <View style={styles.coverBadge}>
              <Ionicons name="camera-outline" size={14} color={c.onSurface} />
              <Text style={styles.coverBadgeText}>16:9 Cover</Text>
            </View>
          </Pressable>
        </View>

        {/* Article Title */}
        <View style={styles.section}>
          <Text style={styles.label}>Article Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Enter a clear, compelling headline"
            placeholderTextColor={c.onSurfaceVariant}
            style={styles.pillInput}
          />
        </View>

        {/* Summary / Excerpt */}
        <View style={styles.section}>
          <Text style={styles.label}>Summary (optional)</Text>
          <TextInput
            value={excerpt}
            onChangeText={setExcerpt}
            placeholder="One sentence preview shown in Feeds"
            placeholderTextColor={c.onSurfaceVariant}
            style={styles.pillInput}
          />
        </View>

        {/* Category Selector */}
        <View style={styles.section}>
          <Text style={styles.label}>Category</Text>
          <View style={styles.wrapRow}>
            {categoryNames.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.catChip, active ? styles.catChipActive : styles.catChipIdle]}
                >
                  <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Tags Input & Chips */}
        <View style={styles.section}>
          <Text style={styles.label}>Tags</Text>
          <View style={styles.iconInput}>
            <Ionicons name="pricetag-outline" size={18} color={c.onSurfaceVariant} />
            <TextInput
              value={tagInput}
              onChangeText={setTagInput}
              onSubmitEditing={addTag}
              placeholder="Add tag and press Return..."
              placeholderTextColor={c.onSurfaceVariant}
              returnKeyType="done"
              style={styles.innerInput}
            />
            {tagInput.trim().length > 0 && (
              <Pressable onPress={addTag}>
                <Ionicons name="add-circle" size={22} color={c.primary} />
              </Pressable>
            )}
          </View>

          {tags.length > 0 && (
            <View style={styles.wrapRow}>
              {tags.map((tag) => (
                <View key={tag} style={styles.tagChip}>
                  <Text style={styles.tagChipText}>#{tag}</Text>
                  <Pressable onPress={() => removeTag(tag)} accessibilityLabel={`Remove ${tag}`}>
                    <Ionicons name="close" size={14} color={c.onSurfaceVariant} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Article Body Editor */}
        <View style={styles.section}>
          <Text style={styles.label}>Article Content</Text>
          <View style={styles.editorCard}>
            <View style={styles.toolbar}>
              <Pressable onPress={() => applySnippet('**bold text**')} style={styles.toolBtn}>
                <Text style={styles.toolBold}>B</Text>
              </Pressable>
              <Pressable onPress={() => applySnippet('*italic text*')} style={styles.toolBtn}>
                <Text style={styles.toolItalic}>I</Text>
              </Pressable>
              <Pressable onPress={() => applySnippet('## Section Heading')} style={styles.toolBtn}>
                <Text style={styles.toolBold}>H2</Text>
              </Pressable>
              <Pressable onPress={() => applySnippet('`inline code`')} style={styles.toolBtn}>
                <Ionicons name="code-slash" size={16} color={c.onSurfaceVariant} />
              </Pressable>
              <Pressable onPress={() => applySnippet('> Key takeaway')} style={styles.toolBtn}>
                <Ionicons name="chatbox-outline" size={16} color={c.onSurfaceVariant} />
              </Pressable>
            </View>
            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder="Write your article in Markdown or plain text..."
              placeholderTextColor={c.onSurfaceVariant}
              multiline
              textAlignVertical="top"
              style={styles.textArea}
            />
          </View>
        </View>

        {/* Interactive Author Plugins */}
        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Interactive Plugins ({plugins.length})</Text>
            <Pressable
              onPress={() => setPluginModalOpen(true)}
              style={styles.addPluginPill}
            >
              <Ionicons name="add-circle-outline" size={15} color={c.primary} />
              <Text style={styles.linkText}>Add Plugin</Text>
            </Pressable>
          </View>

          {plugins.length === 0 ? (
            <Pressable
              onPress={() => setPluginModalOpen(true)}
              style={styles.pluginEmpty}
            >
              <Ionicons name="sparkles-outline" size={18} color={c.primary} />
              <Text style={styles.pluginEmptyText}>
                Add a Debate Slider, Poll, Quiz, Flip Card, or Verify Source callout
              </Text>
            </Pressable>
          ) : (
            plugins.map((plg) => (
              <View key={plg.id} style={styles.pluginItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pluginTypeTag}>{plg.type.toUpperCase()}</Text>
                  <Text style={styles.pluginPrompt} numberOfLines={1}>
                    {plg.prompt}
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="Remove plugin"
                  onPress={() => setPlugins((prev) => prev.filter((p) => p.id !== plg.id))}
                >
                  <Ionicons name="trash-outline" size={18} color={c.error} />
                </Pressable>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <PluginBuilderModal
        visible={pluginModalOpen}
        onClose={() => setPluginModalOpen(false)}
        onInsert={(plugin) => setPlugins((prev) => [...prev, plugin])}
      />

      {/* Sticky Bottom Publish Bar */}
      <View style={[styles.footer, { paddingBottom: Math.max(14, insets.bottom) }]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.secondaryBtn}
        >
          <Text style={styles.secondaryBtnText}>Cancel</Text>
        </Pressable>

        <Pressable
          onPress={() => handleSubmit('published')}
          disabled={submitting}
          style={[styles.primaryBtn, submitting && { opacity: 0.65 }]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={c.onPrimary} />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={18} color={c.onPrimary} />
              <Text style={styles.primaryBtnText}>Publish Article</Text>
            </>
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
  draftPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  draftText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.primary,
  },
  scrollBody: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  section: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurface,
  },
  linkText: {
    fontSize: fontSizes.labelSm,
    fontWeight: '600',
    color: c.primary,
  },
  coverBox: {
    height: 152,
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: c.outlineVariant,
    backgroundColor: c.surfaceContainerLow,
    position: 'relative',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  coverPlaceholderText: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  coverBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  coverBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: c.onSurface,
  },
  pillInput: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
  },
  iconInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  innerInput: {
    flex: 1,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    padding: 0,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  catChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.full,
  },
  catChipActive: {
    backgroundColor: c.primary,
  },
  catChipIdle: {
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  catChipText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  catChipTextActive: {
    color: c.onPrimary,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  tagChipText: {
    fontSize: fontSizes.monoSm,
    color: c.onSurface,
  },
  editorCard: {
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    overflow: 'hidden',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: c.surfaceContainerLow,
    borderBottomWidth: 1,
    borderBottomColor: c.outlineVariant,
  },
  toolBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolBold: {
    fontSize: 13,
    fontWeight: '700',
    color: c.onSurfaceVariant,
  },
  toolItalic: {
    fontSize: 14,
    fontStyle: 'italic',
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  textArea: {
    minHeight: 150,
    padding: spacing.md,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    lineHeight: 22,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 12,
    backgroundColor: c.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: c.outlineVariant,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    backgroundColor: c.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.primary,
  },
  primaryBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.onPrimary,
  },
  gateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  gateIcon: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    backgroundColor: c.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateTitle: {
    fontSize: fontSizes.headlineMd,
    fontWeight: '700',
    color: c.onSurface,
    textAlign: 'center',
  },
  gateDesc: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
  },
  gateBtn: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.xl * 1.5,
    paddingVertical: 13,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPluginPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  pluginEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.outlineVariant,
    backgroundColor: c.surfaceContainerLowest,
  },
  pluginEmptyText: {
    flex: 1,
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  pluginItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  pluginTypeTag: {
    fontSize: 10,
    fontWeight: '700',
    color: c.tertiary,
  },
  pluginPrompt: {
    fontSize: fontSizes.bodyMd,
    fontWeight: '600',
    color: c.onSurface,
  },
});
