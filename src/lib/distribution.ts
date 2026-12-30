export type DistributionPlatform =
  | "wechat"
  | "zhihu"
  | "xiaohongshu"
  | "video";

export interface DistributionPlatformMeta {
  id: DistributionPlatform;
  label: string;
  desc: string;
}

export const DISTRIBUTION_PLATFORMS: DistributionPlatformMeta[] = [
  {
    id: "wechat",
    label: "微信公众号",
    desc: "适合手机端阅读的实战推文，文末带私域领资料与阅读原文引导",
  },
  {
    id: "zhihu",
    label: "知乎 / 掘金 / CSDN",
    desc: "保留核心技术干货与避坑思路，将完整脚本与配置引导回博客",
  },
  {
    id: "xiaohongshu",
    label: "小红书 / 朋友圈",
    desc: "强痛点短图文 + 情绪价值标题 + 精准话题标签与私域钩子",
  },
  {
    id: "video",
    label: "视频号 / 抖音口播",
    desc: "60–90 秒黄金口播脚本（3 秒钩子 + 场景痛点 + 实操结论 + 引导）",
  },
];

export interface DistributionDraft {
  platform: DistributionPlatform;
  title: string;
  body: string;
  tags: string[];
  cta: string;
}

export interface DistributionInput {
  title: string;
  description: string;
  content: string;
  slug: string;
  category: string;
  tags: string[];
  platforms: DistributionPlatform[];
}

const VALID_PLATFORMS = new Set<DistributionPlatform>([
  "wechat",
  "zhihu",
  "xiaohongshu",
  "video",
]);

export function normalizeDistributionInput(raw: unknown): DistributionInput {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const content = typeof input.content === "string" ? input.content.trim() : "";
  const slug = typeof input.slug === "string" ? input.slug.trim() : "";
  const category =
    typeof input.category === "string" ? input.category.trim() : "";
  const tags = Array.isArray(input.tags)
    ? input.tags
        .map((t) => (typeof t === "string" ? t.trim() : ""))
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const rawPlatforms = Array.isArray(input.platforms) ? input.platforms : [];
  const platforms = rawPlatforms.filter(
    (p): p is DistributionPlatform =>
      typeof p === "string" && VALID_PLATFORMS.has(p as DistributionPlatform),
  );
  if (!title) throw new Error("请先填写文章标题");
  if (!content) throw new Error("请先填写文章正文，再生成多平台引流稿");
  if (content.length > 40000)
    throw new Error("正文超过 40000 字符，请精简后再生成引流稿");
  return {
    title: title.slice(0, 200),
    description: description.slice(0, 500),
    content,
    slug: slug.slice(0, 160),
    category: category.slice(0, 60),
    tags,
    platforms: platforms.length ? platforms : ["wechat", "zhihu", "xiaohongshu"],
  };
}

export function buildDistributionPrompt(
  platforms: DistributionPlatform[],
  articleUrl: string,
): string {
  const platformRules: Record<DistributionPlatform, string> = {
    wechat:
      "wechat（微信公众号）：面向个人与企业实战者，开头直击效率/业务痛点，段落短小清晰，保留核心实战价值，文末自然引导添加微信「阿凡达｜AI实战提效」备注「实战」领资料包，并引导阅读原文：" +
      articleUrl,
    zhihu:
      "zhihu（知乎/掘金/CSDN）：专业客观、有干货深度，保留约 70% 核心步骤与避坑经验，不强硬打广告，文末说明完整配置、脚本与延伸案例已整理在阿凡达博客：" +
      articleUrl,
    xiaohongshu:
      "xiaohongshu（小红书/朋友圈短图文）：标题吸睛但真实不夸大，正文 200–400 字分点提炼 3–5 个核心结论/避坑点，配 5–8 个精准话题标签，结尾用轻量私域引导话术。",
    video:
      "video（视频号/抖音口播脚本）：60–90 秒口语化脚本，包含【前3秒钩子】【痛点场景】【实战方案亮点】【结尾引导看主页/阿凡达博客或私信领资料】，语气稳重干练、贴合 20+ 年智能化实战专家形象。",
  };

  const selectedRules = platforms.map((p) => `- ${platformRules[p]}`).join("\n");

  return [
    "你是「阿凡达博客」的新媒体增长与技术传播编辑。",
    "品牌定位：由 20+ 年智能化与信息化实战老兵、绍兴市人工智能协会会长主理，聚焦 AI 工具与智能体、机器人应用、硬件算力、软件开源及网络与数据库安全，推动个人提效与企业业务真实落地。",
    "严禁编造原文中不存在的实测数据、参数或虚假案例；必须忠实于原文技术事实。",
    "请根据用户提供的博客文章，为以下每个目标平台分别生成可直接发布的引流改写稿：",
    selectedRules,
    "",
    "请严格只输出合法 JSON，不要包含 Markdown 代码块或额外解释，结构如下：",
    '{"drafts":[{"platform":"wechat","title":"建议标题","body":"完整正文内容","tags":["标签1","标签2"],"cta":"文末引流话术"}]}',
    `drafts 数组必须严格包含且仅包含这些 platform：${platforms.join(", ")}。`,
  ].join("\n");
}

export function parseDistributionReply(
  text: string,
  requested: DistributionPlatform[],
): DistributionDraft[] {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) {
      throw new Error("模型返回格式异常，未能解析为 JSON");
    }
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  }
  const list = Array.isArray((parsed as { drafts?: unknown })?.drafts)
    ? ((parsed as { drafts: unknown[] }).drafts as Record<string, unknown>[])
    : [];
  const drafts: DistributionDraft[] = [];
  for (const item of list) {
    const platform = item?.platform;
    if (
      typeof platform !== "string" ||
      !VALID_PLATFORMS.has(platform as DistributionPlatform)
    )
      continue;
    const title = typeof item.title === "string" ? item.title.trim() : "";
    const body = typeof item.body === "string" ? item.body.trim() : "";
    const cta = typeof item.cta === "string" ? item.cta.trim() : "";
    const tags = Array.isArray(item.tags)
      ? item.tags
          .map((t) => (typeof t === "string" ? t.trim().replace(/^#/, "") : ""))
          .filter(Boolean)
          .slice(0, 10)
      : [];
    if (!body) continue;
    drafts.push({
      platform: platform as DistributionPlatform,
      title,
      body,
      tags,
      cta,
    });
  }
  if (!drafts.length) {
    throw new Error("模型未返回有效的多平台引流稿，请重试");
  }
  drafts.sort(
    (a, b) => requested.indexOf(a.platform) - requested.indexOf(b.platform),
  );
  return drafts;
}
