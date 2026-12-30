import {
  buildDistributionPrompt,
  normalizeDistributionInput,
  parseDistributionReply,
  type DistributionDraft,
} from "@/lib/distribution";
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://blog.zgyun.com.cn";
import { requestEditorialAI, type AIConfig } from "./editorial-ai";

export async function generateDistributionDrafts(
  config: AIConfig,
  rawInput: unknown,
  signal?: AbortSignal,
): Promise<{ drafts: DistributionDraft[]; articleUrl: string }> {
  const input = normalizeDistributionInput(rawInput);
  if (!config.enabled || !config.apiKey || !config.model) {
    throw new Error("AI 服务尚未配置或启用");
  }
  const articleUrl = input.slug
    ? `${SITE_URL}/posts/${encodeURIComponent(input.slug)}`
    : SITE_URL;
  const text = await requestEditorialAI(
    config,
    [
      {
        role: "system",
        content: buildDistributionPrompt(input.platforms, articleUrl),
      },
      {
        role: "user",
        content: JSON.stringify({
          title: input.title,
          description: input.description,
          category: input.category,
          tags: input.tags,
          articleUrl,
          content: input.content,
        }),
      },
    ],
    signal,
  );
  const drafts = parseDistributionReply(text, input.platforms);
  return { drafts, articleUrl };
}
