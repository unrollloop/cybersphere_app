export type UserRole = 'reader' | 'author' | 'admin';
export type BlogStatus = 'draft' | 'published';

export interface User {
  aegis_sub?: string | null;
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface BlogReactions {
  counts: Record<string, number>;
  userReactions: string[];
}

export interface Blog {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  cover_image: string | null;
  author_id: string;
  status: BlogStatus;
  views_count: number;
  views_enabled: boolean;
  created_at: string;
  published_at: string | null;
  updated_at: string;
  category_ids?: string[];
  tag_ids?: string[];
}

export interface BlogWithAuthor extends Blog {
  author: User;
  categories?: Category[];
  tags?: Tag[];
  reactions?: BlogReactions;
}

export interface CommentWithUser {
  id: string;
  blog_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at?: string;
  user: User;
}

export type PluginType = 'debate' | 'poll' | 'quiz' | 'flip' | 'verification';

export interface VerificationSource {
  title: string;
  subtitle: string;
  url: string;
}

export interface ArticlePlugin {
  id: string;
  type: PluginType;
  prompt: string;
  // Debate Slider
  leftLabel?: string;
  rightLabel?: string;
  duration?: string;
  // Poll / Quiz
  options?: string[];
  correctOptionIndex?: number;
  explanation?: string;
  // Flip Card
  backText?: string;
  // Source Verification
  refId?: string;
  summary?: string;
  sources?: VerificationSource[];
  // Live server vote aggregates
  counts?: Record<string, number>;
  totalVotes?: number;
  userVote?: string | null;
}

export interface ParagraphNoteEntry {
  id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  content: string;
  created_at: string;
}

export interface ParagraphAnnotation {
  excerpt: string;
  notes: ParagraphNoteEntry[];
  reactions: BlogReactions;
}

export type RootStackParamList = {
  AllFeeds: { tab?: 'feeds' | 'saved' } | undefined;
  ArticleDetail: { slug: string; articles?: BlogWithAuthor[]; initialIndex?: number };
  CreatePost: undefined;
  SignInSignUp: { initialMode?: 'signin' | 'signup' } | undefined;
  ProfileDrafts: undefined;
  Comments: { blogId: string; title: string; slug: string; category?: string; coverImage?: string | null };
  Settings: undefined;
};
