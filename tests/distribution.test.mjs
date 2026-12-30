import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDistributionPrompt,
  normalizeDistributionInput,
  parseDistributionReply,
} from "../src/lib/distribution.ts";

test("多平台引流改写参数校验与默认值", () => {
  const normalized = normalizeDistributionInput({
    title: "群晖 NAS 部署 AI 助手实战",
    description: "从 0 到 1 跑通",
    content: "完整部署步骤与 Compose 配置",
    slug: "nas-ai-guide",
    category: "教程",
    tags: ["NAS", "AI"],
    platforms: ["wechat", "video", "invalid"],
  });
  assert.deepEqual(normalized.platforms, ["wechat", "video"]);
  assert.throws(
    () => normalizeDistributionInput({ title: "", content: "abc" }),
    /请先填写文章标题/,
  );
  assert.throws(
    () => normalizeDistributionInput({ title: "标题", content: "" }),
    /请先填写文章正文/,
  );
});

test("多平台引流回复解析并按选择顺序排序", () => {
  const prompt = buildDistributionPrompt(
    ["wechat", "zhihu"],
    "https://blog.zgyun.com.cn/posts/nas-ai-guide",
  );
  assert.match(prompt, /阿凡达｜AI实战提效/);
  assert.match(prompt, /blog\.zgyun\.com\.cn\/posts\/nas-ai-guide/);

  const drafts = parseDistributionReply(
    '```json\n{"drafts":[{"platform":"zhihu","title":"知乎标题","body":"知乎正文","tags":["#AI","NAS"],"cta":"查看博客"},{"platform":"wechat","title":"公众号标题","body":"公众号正文","tags":["实战"],"cta":"扫码加微信"}]}\n```',
    ["wechat", "zhihu"],
  );
  assert.deepEqual(
    drafts.map((d) => d.platform),
    ["wechat", "zhihu"],
  );
  assert.deepEqual(drafts[1].tags, ["AI", "NAS"]);
});
