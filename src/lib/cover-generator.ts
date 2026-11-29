import { GoogleGenAI } from "@google/genai";
import { getImageStore } from "@/lib/blobs";

const COVER_MODELS = ["gemini-3.1-flash-image", "gemini-2.5-flash-image"] as const;

type ContentPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

function extensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("png")) return "png";
  if (lower.includes("webp")) return "webp";
  return "jpg";
}

function assertGatewayAvailable() {
  if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_GEMINI_BASE_URL) {
    throw new Error(
      "AI 표지 자동 생성은 Netlify 프로덕션 환경(또는 netlify dev)에서 자동으로 동작합니다."
    );
  }
}

async function generateImageWithFallback(
  contents: string | ContentPart[],
  aspectRatio: "3:4" | "16:9"
): Promise<{ buffer: Buffer; mimeType: string; modelUsed: string }> {
  assertGatewayAvailable();

  const ai = new GoogleGenAI({});
  let lastError: string | null = null;

  for (const model of COVER_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          responseModalities: ["IMAGE", "TEXT"],
          imageConfig: {
            aspectRatio,
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts;
      if (!parts || parts.length === 0) {
        lastError = `${model}: 응답 이미지 파트가 비어 있습니다.`;
        continue;
      }

      const imagePart = parts.find((part) =>
        part.inlineData?.mimeType?.toLowerCase().startsWith("image/")
      );

      const base64Data = imagePart?.inlineData?.data;
      const mimeType = imagePart?.inlineData?.mimeType ?? "image/png";

      if (!base64Data) {
        lastError = `${model}: 이미지 바이너리를 받지 못했습니다.`;
        continue;
      }

      return {
        buffer: Buffer.from(base64Data, "base64"),
        mimeType,
        modelUsed: model,
      };
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : `${model}: 알 수 없는 오류`;
      console.warn(`Cover generation failed with ${model}:`, lastError);
    }
  }

  throw new Error(lastError ?? "AI 표지 이미지 생성에 실패했습니다.");
}

export interface GenerateNovelCoverParams {
  title: string;
  authorName?: string | null;
  genre?: string | null;
  synopsis?: string | null;
  styleNote?: string | null;
}

export async function generateNovelCoverImage({
  title,
  authorName,
  genre,
  synopsis,
  styleNote,
}: GenerateNovelCoverParams): Promise<{
  blobKey: string;
  url: string;
  modelUsed: string;
}> {
  const prompt = `Create a cohesive, atmospheric vertical book cover illustration (3:4 aspect ratio) for a Korean serialized novel.

NOVEL DETAILS:
- Title: ${title}
${authorName ? `- Author Pen Name: ${authorName}` : ""}
${genre ? `- Genre / Mood: ${genre}` : ""}
- Author's Story Synopsis & World Description:
${synopsis?.trim() || "A warm, imaginative story full of mystery and adventure."}

ART DIRECTION:
- Visual Style Preference: ${styleNote?.trim() || "Refined modern literary book-cover illustration blending delicate ink linework with atmospheric watercolor and luminous focal lighting"}
- Establish an unmistakable color palette, signature lighting mood, and world-building aesthetic so future chapter illustrations can stay visually consistent with this cover.
- Focus on an evocative central motif, setting, or protagonist silhouette faithful to the synopsis.
- Rich composition suitable as a standalone novel cover artwork.

CRITICAL RESTRICTIONS:
- DO NOT render ANY text, letters, numbers, Hangul, English titles, book spines, borders, or watermarks inside the image.
- Full-bleed artwork only with zero typography.`;

  const { buffer, mimeType, modelUsed } = await generateImageWithFallback(
    prompt,
    "3:4"
  );

  const ext = extensionFromMime(mimeType);
  const blobKey = `covers/ai-${crypto.randomUUID()}.${ext}`;
  const store = getImageStore();

  await store.set(blobKey, new Blob([new Uint8Array(buffer)], { type: mimeType }), {
    metadata: {
      contentType: mimeType,
      purpose: "novel-cover",
      title,
      modelUsed,
      generatedAt: new Date().toISOString(),
    },
  });

  return {
    blobKey,
    url: `/api/images?key=${encodeURIComponent(blobKey)}`,
    modelUsed,
  };
}

export interface GenerateEpisodeCoverParams {
  novelTitle: string;
  novelGenre?: string | null;
  novelSynopsis?: string | null;
  styleNote?: string | null;
  novelCoverBlobKey?: string | null;
  episodeNumber?: number | null;
  episodeTitle?: string | null;
  episodeContent?: string | null;
  authorNote?: string | null;
}

export async function generateEpisodeCoverImage({
  novelTitle,
  novelGenre,
  novelSynopsis,
  styleNote,
  novelCoverBlobKey,
  episodeNumber,
  episodeTitle,
  episodeContent,
  authorNote,
}: GenerateEpisodeCoverParams): Promise<{
  blobKey: string;
  url: string;
  modelUsed: string;
  usedNovelCoverReference: boolean;
}> {
  const store = getImageStore();
  let referencePart: { inlineData: { mimeType: string; data: string } } | null =
    null;

  if (novelCoverBlobKey) {
    try {
      const existing = await store.getWithMetadata(novelCoverBlobKey, {
        type: "arrayBuffer",
      });
      if (existing?.data) {
        const mime =
          typeof existing.metadata?.contentType === "string" &&
          existing.metadata.contentType.startsWith("image/")
            ? existing.metadata.contentType
            : "image/png";
        referencePart = {
          inlineData: {
            mimeType: mime,
            data: Buffer.from(existing.data).toString("base64"),
          },
        };
      }
    } catch (err) {
      console.warn("Could not load parent novel cover reference:", err);
    }
  }

  const excerpt = (episodeContent ?? "").trim().slice(0, 3500);

  const prompt = `Create a wide cinematic chapter header illustration (16:9 aspect ratio) for an episode of the Korean serialized novel "${novelTitle}".

${
  referencePart
    ? `STYLE & WORLD CONTINUITY (CRITICAL):
- The attached image is the official OVERALL BOOK COVER of "${novelTitle}".
- Strictly preserve the exact same artistic medium, brushwork / ink line aesthetic, color palette, atmospheric lighting temperature, and character/world visual language as the attached book cover so both belong seamlessly to the same series.
- Do NOT copy the book cover composition verbatim — depict a fresh scene specific to this episode while keeping 100% visual continuity.`
    : `ART DIRECTION:
- Visual Style: ${styleNote?.trim() || "Refined modern literary book-cover illustration blending delicate ink linework with atmospheric watercolor"}`
}

OVERALL NOVEL CONTEXT:
- Novel Title: ${novelTitle}
${novelGenre ? `- Genre: ${novelGenre}` : ""}
${novelSynopsis ? `- Overall Synopsis: ${novelSynopsis}` : ""}

THIS EPISODE DETAILS:
- Episode: ${episodeNumber ? `Episode ${episodeNumber}` : "Current Episode"}${episodeTitle ? ` — "${episodeTitle}"` : ""}
${authorNote?.trim() ? `- Author's Note: ${authorNote.trim()}` : ""}
- Episode Story Text:
${excerpt || "(No full prose yet — illustrate the mood implied by the episode title and novel world.)"}

COMPOSITION & RESTRICTIONS:
- Depict the most emotionally resonant visual moment, location, or dramatic turning point from THIS episode's text.
- 16:9 widescreen composition suited for the top of a chapter reading page.
- DO NOT include ANY text, Hangul, English letters, chapter numbers, speech bubbles, panels, borders, or watermarks.`;

  const contents: string | ContentPart[] = referencePart
    ? [referencePart, { text: prompt }]
    : prompt;

  const { buffer, mimeType, modelUsed } = await generateImageWithFallback(
    contents,
    "16:9"
  );

  const ext = extensionFromMime(mimeType);
  const blobKey = `episode-covers/ai-${crypto.randomUUID()}.${ext}`;

  await store.set(blobKey, new Blob([new Uint8Array(buffer)], { type: mimeType }), {
    metadata: {
      contentType: mimeType,
      purpose: "episode-cover",
      novelTitle,
      episodeTitle: episodeTitle ?? "",
      modelUsed,
      usedNovelCoverReference: Boolean(referencePart),
      generatedAt: new Date().toISOString(),
    },
  });

  return {
    blobKey,
    url: `/api/images?key=${encodeURIComponent(blobKey)}`,
    modelUsed,
    usedNovelCoverReference: Boolean(referencePart),
  };
}
