import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  ArticlePlugin,
  BlogReactions,
  BlogWithAuthor,
  Category,
  CommentWithUser,
  ParagraphAnnotation,
  Tag,
  User,
} from '../types';

export const API_BASE_URL = 'https://blog.unrollloop.com';

const TOKEN_KEY = 'cybersphere_mobile_token';
const USER_KEY = 'cybersphere_mobile_user';
const BOOKMARKS_KEY = 'cybersphere_mobile_bookmarks';

export async function getStoredToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setStoredAuth(token: string, user: User): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(TOKEN_KEY, token),
    AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
  ]);
}

export async function getStoredUser(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export async function clearStoredAuth(): Promise<void> {
  await Promise.all([AsyncStorage.removeItem(TOKEN_KEY), AsyncStorage.removeItem(USER_KEY)]);
}

export async function getBookmarkedIds(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(BOOKMARKS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleBookmarkId(blogId: string): Promise<string[]> {
  const ids = await getBookmarkedIds();
  const next = ids.includes(blogId) ? ids.filter((id) => id !== blogId) : [...ids, blogId];
  await AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  return next;
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const headers = new Headers(options.headers || {});

  const token = await getStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { message?: string; error?: string };
      message = data.message || data.error || message;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export interface AppSettings {
  swipeNavigation: boolean;
  doubleTapToLike: boolean;
  offlineCache: boolean;
  commentReplies: boolean;
  weeklyDigest: boolean;
}

const SETTINGS_KEY = 'cybersphere_mobile_settings';

export const DEFAULT_SETTINGS: AppSettings = {
  swipeNavigation: true,
  doubleTapToLike: true,
  offlineCache: false,
  commentReplies: true,
  weeklyDigest: true,
};

export async function getAppSettings(): Promise<AppSettings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  if (!raw) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveAppSettings(next: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
}

export const blogApi = {
  getPublishedBlogs: () => apiFetch<BlogWithAuthor[]>('/api/blogs'),
  getBlogsByAuthor: (authorId: string) =>
    apiFetch<BlogWithAuthor[]>(`/api/blogs/author/${encodeURIComponent(authorId)}`),
  getBlogBySlug: (slug: string) =>
    apiFetch<BlogWithAuthor>(`/api/blogs/slug/${encodeURIComponent(slug)}`),
  getCategories: () => apiFetch<Category[]>('/api/categories'),
  getTags: () => apiFetch<Tag[]>('/api/tags'),
  createTag: (name: string) =>
    apiFetch<Tag>('/api/tags', { method: 'POST', body: JSON.stringify({ name }) }),
  toggleReaction: (blogId: string, emoji: string) =>
    apiFetch<BlogReactions>(`/api/blogs/${encodeURIComponent(blogId)}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    }),
  getComments: (blogId: string) =>
    apiFetch<CommentWithUser[]>(`/api/comments/blog/${encodeURIComponent(blogId)}`),
  createComment: (blogId: string, content: string) =>
    apiFetch('/api/comments', {
      method: 'POST',
      body: JSON.stringify({ blog_id: blogId, content }),
    }),
  createBlog: (payload: {
    title: string;
    slug: string;
    content: string;
    excerpt?: string;
    cover_image?: string;
    status: 'draft' | 'published';
    categoryIds?: string[];
    tagIds?: string[];
  }) =>
    apiFetch<BlogWithAuthor>('/api/blogs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPlugins: (blogId: string) =>
    apiFetch<ArticlePlugin[]>(`/api/blogs/${encodeURIComponent(blogId)}/plugins`),
  savePlugins: (blogId: string, plugins: ArticlePlugin[]) =>
    apiFetch<ArticlePlugin[]>(`/api/blogs/${encodeURIComponent(blogId)}/plugins`, {
      method: 'POST',
      body: JSON.stringify({ plugins }),
    }),
  votePlugin: (blogId: string, pluginId: string, choice: string) =>
    apiFetch<ArticlePlugin[]>(
      `/api/blogs/${encodeURIComponent(blogId)}/plugins/${encodeURIComponent(pluginId)}/vote`,
      {
        method: 'POST',
        body: JSON.stringify({ choice }),
      }
    ),
  getParagraphNotes: (blogId: string) =>
    apiFetch<Record<string, ParagraphAnnotation>>(
      `/api/blogs/${encodeURIComponent(blogId)}/paragraph-notes`
    ),
  addParagraphNote: (blogId: string, paragraphIndex: string, content: string, excerpt: string) =>
    apiFetch<Record<string, ParagraphAnnotation>>(
      `/api/blogs/${encodeURIComponent(blogId)}/paragraph-notes`,
      {
        method: 'POST',
        body: JSON.stringify({ paragraphIndex, content, excerpt }),
      }
    ),
  toggleParagraphReaction: (
    blogId: string,
    paragraphIndex: string,
    emoji: string,
    excerpt: string
  ) =>
    apiFetch<Record<string, ParagraphAnnotation>>(
      `/api/blogs/${encodeURIComponent(blogId)}/paragraph-notes`,
      {
        method: 'POST',
        body: JSON.stringify({ paragraphIndex, emoji, excerpt }),
      }
    ),
};

export interface AegisLoginResponse {
  user?: User;
  token?: string;
  requiresRoleSelection?: boolean;
  tempToken?: string;
  userinfo?: { sub: string; email: string; name: string };
  message?: string;
}

export const authApi = {
  signIn: (email: string, password: string, turnstileToken?: string) =>
    apiFetch<{ user: User; token: string }>('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password, turnstileToken }),
    }),
  signUp: (
    name: string,
    email: string,
    password: string,
    role: 'reader' | 'author' = 'author',
    turnstileToken?: string
  ) =>
    apiFetch<{ user: User; token: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role, turnstileToken }),
    }),
  authConfig: () =>
    apiFetch<{ issuerUrl: string; clientId: string; turnstileSiteKey: string }>('/api/auth/config'),
  aegisConfig: () => apiFetch<{ issuerUrl: string; clientId: string }>('/api/auth/aegis/config'),
  aegisLogin: (payload: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
    role?: 'reader' | 'author';
  }) =>
    apiFetch<AegisLoginResponse>('/api/auth/aegis/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aegisCompleteSignup: (tempToken: string, role: 'reader' | 'author') =>
    apiFetch<{ user: User; token: string; message?: string }>('/api/auth/aegis/complete-signup', {
      method: 'POST',
      body: JSON.stringify({ tempToken, role }),
    }),
  me: () => apiFetch<{ user: User }>('/api/auth/me'),
};
