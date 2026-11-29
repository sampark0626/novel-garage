import { GoogleGenAI } from "@google/genai";
import { getImageStore } from "@/lib/blobs";

const COVER_MODELS = ["gemini-3.1-flash-image", "gemini-2.5-flash-image"] as const;
const MAX_REF_IMAGE_BYTES = 45_000;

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

async function compressReferenceImage(
  buffer: Buffer
): Promise<{ data: string; mimeType: string } | null> {
  try {
    const { default: sharp } = await import("sharp");
    let compressed = await sharp(buffer)
      .resize({
        width: 288,
        height: 384,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 65, mozjpeg: true })
      .toBuffer();

    if (compressed.length > 40_000) {
      compressed = await sharp(buffer)
        .resize({
          width: 224,
          height: 300,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality: 52, mozjpeg: true })
        .toBuffer();
    }

    if (compressed.length <= MAX_REF_IMAGE_BYTES) {
      return {
        mimeType: "image/jpeg",
        data: compressed.toString("base64"),
      };
    }
    return null;
  } catch (err) {
    console.warn("Reference image compression via sharp failed:", err);
    if (buffer.length <= MAX_REF_IMAGE_BYTES) {
      return {
        mimeType: "image/png",
        data: buffer.toString("base64"),
      };
    }
    return null;
  }
}

function buildRepresentativeExcerpt(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 1400) return trimmed;

  const head = trimmed.slice(0, 550).trim();
  const midStart = Math.max(0, Math.floor(trimmed.length / 2) - 225);
  const middle = trimmed.slice(midStart, midStart + 450).trim();
  const tail = trimmed.slice(-400).trim();
  return `[도입부]\n${head}\n\n[중반부]\n${middle}\n\n[후반부]\n${tail}`;
}

async function generateImageWithFallback(
  contents: string | ContentPart[],
  aspectRatio: "3:4" | "16:9"
): Promise<{
  buffer: Buffer;
  mimeType: string;
  modelUsed: string;
  textSummary: string | null;
}> {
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
      const textParts = parts
        .map((part) => (typeof part.text === "string" ? part.text.trim() : ""))
        .filter(Boolean);
      const textSummary =
        textParts.length > 0 ? textParts.join(" ").slice(0, 400) : null;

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
        textSummary,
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
${synopsis?.trim().slice(0, 1200) || "A warm, imaginative story full of mystery and adventure."}

ART DIRECTION:
- Visual Style Preference: ${styleNote?.trim() || "Refined modern literary book-cover illustration blending delicate ink linework with atmospheric watercolor and luminous focal lighting"}
- Establish an unmistakable color palette, signature lighting mood, and world-building aesthetic so future chapter illustrations can stay visually consistent with this cover.
- Focus on an evocative central motif, setting, or protagonist silhouette faithful to the synopsis.

CRITICAL RESTRICTIONS:
- DO NOT render ANY text, letters, numbers, Hangul, English titles, book spines, borders, or watermarks inside the image.
- Full-bleed artwork only with zero typography.
- Also output a concise 1-2 sentence English visual style summary (color palette, medium, lighting mood, setting) in your text response so future episode illustrations can match it.`;

  const { buffer, mimeType, modelUsed, textSummary } =
    await generateImageWithFallback(prompt, "3:4");

  const ext = extensionFromMime(mimeType);
  const blobKey = `covers/ai-${crypto.randomUUID()}.${ext}`;
  const store = getImageStore();

  await store.set(blobKey, new Blob([new Uint8Array(buffer)], { type: mimeType }), {
    metadata: {
      contentType: mimeType,
      purpose: "novel-cover",
      title,
      modelUsed,
      ...(textSummary ? { visualStyleDna: textSummary } : {}),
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
  let visualStyleDna: string | null = null;

  if (novelCoverBlobKey) {
    try {
      const existing = await store.getWithMetadata(novelCoverBlobKey, {
        type: "arrayBuffer",
      });
      if (typeof existing?.metadata?.visualStyleDna === "string") {
        visualStyleDna = existing.metadata.visualStyleDna.slice(0, 400);
      }
      if (existing?.data) {
        const compressedRef = await compressReferenceImage(
          Buffer.from(existing.data)
        );
        if (compressedRef) {
          referencePart = { inlineData: compressedRef };
        }
      }
    } catch (err) {
      console.warn("Could not load parent novel cover reference:", err);
    }
  }

  const excerpt = buildRepresentativeExcerpt(episodeContent ?? "");
  const condensedSynopsis = (novelSynopsis ?? "").trim().slice(0, 400);
  const styleSummaryLine = [visualStyleDna, styleNote?.trim()]
    .filter(Boolean)
    .join(" / ");

  const buildPrompt = (withAttachedImage: boolean) =>
    `Create a wide cinematic chapter illustration (16:9) for an episode of the Korean serialized novel "${novelTitle}".

${
  withAttachedImage
    ? `STYLE CONTINUITY:
- The attached image is the overall novel cover of "${novelTitle}".
- Strictly match its medium, brushwork/ink line style, color palette, lighting temperature, and world aesthetic.${styleSummaryLine ? `\n- Established visual style notes: ${styleSummaryLine}` : ""}
- Illustrate a fresh scene specific to this episode rather than copying the cover verbatim.`
    : `ART DIRECTION:
- Visual Style & Continuity: ${styleSummaryLine || "Refined modern literary book-cover illustration blending delicate ink linework with atmospheric lighting"}
- Keep visual consistency with the series world and mood described below.`
}

NOVEL CONTEXT:
- Title: ${novelTitle}${novelGenre ? ` | Genre: ${novelGenre}` : ""}
${condensedSynopsis ? `- Synopsis: ${condensedSynopsis}` : ""}

THIS EPISODE:
- Episode: ${episodeNumber ? `Episode ${episodeNumber}` : "Current Episode"}${episodeTitle ? ` — "${episodeTitle}"` : ""}
${authorNote?.trim() ? `- Author's Note: ${authorNote.trim().slice(0, 200)}` : ""}
- Scene Excerpt:
${excerpt || "(Illustrate the key mood and setting suggested by the episode title and novel context.)"}

RESTRICTIONS:
- Depict the most evocative moment or setting of THIS episode.
- NO text, Hangul, English letters, chapter numbers, speech bubbles, frames, or watermarks.`;

  let generated: {
    buffer: Buffer;
    mimeType: string;
    modelUsed: string;
    textSummary: string | null;
  };
  let usedRef = false;

  if (referencePart) {
    try {
      generated = await generateImageWithFallback(
        [referencePart, { text: buildPrompt(true) }],
        "16:9"
      );
      usedRef = true;
    } catch (refErr) {
      console.warn(
        "Multimodal episode cover generation fell back to text-only prompt:",
        refErr instanceof Error ? refErr.message : refErr
      );
      generated = await generateImageWithFallback(buildPrompt(false), "16:9");
    }
  } else {
    generated = await generateImageWithFallback(buildPrompt(false), "16:9");
  }

  const ext = extensionFromMime(generated.mimeType);
  const blobKey = `episode-covers/ai-${crypto.randomUUID()}.${ext}`;

  await store.set(
    blobKey,
    new Blob([new Uint8Array(generated.buffer)], { type: generated.mimeType }),
    {
      metadata: {
        contentType: generated.mimeType,
        purpose: "episode-cover",
        novelTitle,
        episodeTitle: episodeTitle ?? "",
        modelUsed: generated.modelUsed,
        usedNovelCoverReference: usedRef,
        generatedAt: new Date().toISOString(),
      },
    }
  );

  return {
    blobKey,
    url: `/api/images?key=${encodeURIComponent(blobKey)}`,
    modelUsed: generated.modelUsed,
    usedNovelCoverReference: usedRef,
  };
}
