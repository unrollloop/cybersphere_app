import type { BlogWithAuthor } from '../types';

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function estimateReadTime(content: string | null | undefined): string {
  const text = typeof content === 'string' ? content : '';
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export function getTotalLikes(blog: BlogWithAuthor): number {
  const counts = blog.reactions?.counts;
  if (!counts) return 0;
  return Object.values(counts).reduce((sum, val) => sum + (Number(val) || 0), 0);
}

export function toSlug(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function getPrimaryCategory(blog: BlogWithAuthor): string {
  return blog.categories?.[0]?.name || 'Technology';
}

export function getCoverImageUri(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/')) return `https://blog.unrollloop.com${url}`;
  return null;
}

export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]/g, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}
