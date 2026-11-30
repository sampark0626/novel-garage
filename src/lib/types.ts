import type { CategorySlug } from "./categories";

export interface NovelDTO {
  id: number;
  slug: string;
  title: string;
  authorName: string | null;
  synopsis: string;
  genre: string | null;
  coverBlobKey: string | null;
  coverStylePrompt?: string | null;
  visibility: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  totalEpisodes?: number;
  publishedEpisodes?: number;
}

export interface EntryImageDTO {
  id: number;
  entryId: number;
  blobKey: string;
  caption: string | null;
  place: string | null;
  createdAt: string;
}

export interface EntryDTO {
  id: number;
  category: CategorySlug | "memo";
  novelId: number | null;
  title: string;
  content: string;
  series: string | null;
  episode: number | null;
  authorNote: string | null;
  wordCount: number;
  bookTitle: string | null;
  bookAuthor: string | null;
  coverBlobKey?: string | null;
  contentHash?: string | null;
  tags: string[];
  status: "draft" | "published";
  createdAt: string;
  updatedAt: string;
  images?: EntryImageDTO[];
}

export function getImageUrl(blobKey: string | null | undefined): string | null {
  if (!blobKey) return null;
  return `/api/images?key=${encodeURIComponent(blobKey)}`;
}
