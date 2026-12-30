"use client";

import { useRef, useState } from "react";
import {
  DISTRIBUTION_PLATFORMS,
  type DistributionDraft,
  type DistributionPlatform,
} from "@/lib/distribution";
import { readEditorialResponse } from "@/lib/editorial-response";

interface Props {
  title: string;
  description: string;
  content: string;
  slug: string;
  category: string;
  tags: string[];
}

const PLATFORM_LABELS: Record<DistributionPlatform, string> = {
  wechat: "微信公众号",
  zhihu: "知乎 / 掘金 / CSDN",
  xiaohongshu: "小红书 / 朋友圈",
  video: "视频号 / 抖音口播",
};

export function DistributionWorkbench({
  title,
  description,
  content,
  slug,
  category,
  tags,
}: Props) {
  const [selected, setSelected] = useState<DistributionPlatform[]>([
    "wechat",
    "zhihu",
    "xiaohongshu",
  ]);
  const [drafts, setDrafts] = useState<DistributionDraft[]>([]);
  const [activeTab, setActiveTab] = useState<DistributionPlatform>("wechat");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

  function togglePlatform(id: DistributionPlatform) {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((p) => p !== id)
          : prev
        : [...prev, id],
    );
  }

  async function generate() {
    if (busy) return;
    setError("");
    setStatus("正在连接 AI 服务生成多平台引流稿…");
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/admin/editorial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          action: "distribute",
          title,
          description,
          content,
          slug,
          category,
          tags,
          platforms: selected,
        }),
      });
      const result = (await readEditorialResponse(response)) as {
        drafts?: DistributionDraft[];
      };
      const list = Array.isArray(result?.drafts) ? result.drafts : [];
      if (!list.length) {
        throw new Error("未收到有效的多平台引流稿，请重试");
      }
      setDrafts(list);
      setActiveTab(list[0].platform);
      setStatus(`已生成 ${list.length} 个平台的引流改写稿，可直接编辑或一键复制。`);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        setStatus("已取消本次生成。");
      } else {
        setError(err instanceof Error ? err.message : "生成失败，请稍后重试");
        setStatus("");
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  function updateDraft(
    platform: DistributionPlatform,
    patch: Partial<DistributionDraft>,
  ) {
    setDrafts((prev) =>
      prev.map((d) => (d.platform === platform ? { ...d, ...patch } : d)),
    );
  }

  async function copyDraft(draft: DistributionDraft) {
    const tagLine = draft.tags.length
      ? "\n\n" + draft.tags.map((t) => `#${t}`).join(" ")
      : "";
    const ctaLine = draft.cta ? `\n\n${draft.cta}` : "";
    const fullText = `${draft.title}\n\n${draft.body}${ctaLine}${tagLine}`.trim();
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(draft.platform);
      setTimeout(() => setCopiedId(""), 2200);
    } catch {
      setError("复制失败，请手动选中文本框内容复制");
    }
  }

  const currentDraft = drafts.find((d) => d.platform === activeTab) || drafts[0];

  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <div className="panel-head">
        <h3>📣 一键多平台引流改写（公域涨粉 → 博客 / 微信私域）</h3>
      </div>
      <p className="form-hint" style={{ marginTop: 0, marginBottom: 14 }}>
        复用当前文章标题、正文与后台已配置的 AI 服务，一键生成适配公众号、知乎/掘金、小红书/朋友圈和视频号口播的引流版本，自动附带博客原文链接与微信私域钩子。
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 10,
          marginBottom: 14,
        }}
      >
        {DISTRIBUTION_PLATFORMS.map((p) => {
          const checked = selected.includes(p.id);
          return (
            <label
              key={p.id}
              style={{
                display: "flex",
                gap: 8,
                alignItems: "flex-start",
                padding: "10px 12px",
                borderRadius: 8,
                border: checked ? "1px solid #0b6ea8" : "1px solid #e2e8f0",
                background: checked ? "#f0f9ff" : "#fff",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => togglePlatform(p.id)}
                style={{ width: "auto", marginTop: 3 }}
              />
              <span>
                <strong style={{ display: "block", fontSize: 13 }}>
                  {p.label}
                </strong>
                <span style={{ fontSize: 12, color: "#64748b" }}>{p.desc}</span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="form-actions" style={{ marginTop: 0 }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={generate}
        >
          {busy ? "正在生成引流稿…" : "🚀 一键生成多平台引流稿"}
        </button>
        {busy && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => abortRef.current?.abort()}
          >
            取消生成
          </button>
        )}
        <a href="/admin/editorial" className="btn btn-ghost">
          AI 服务配置
        </a>
      </div>

      {status && (
        <p role="status" className="form-hint" style={{ marginTop: 10 }}>
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="save-error" style={{ marginTop: 10 }}>
          {error}
        </p>
      )}

      {drafts.length > 0 && currentDraft && (
        <div
          style={{
            marginTop: 18,
            paddingTop: 16,
            borderTop: "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 14,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {drafts.map((d) => (
                <button
                  key={d.platform}
                  type="button"
                  className={
                    d.platform === currentDraft.platform
                      ? "btn btn-primary"
                      : "btn btn-ghost"
                  }
                  onClick={() => setActiveTab(d.platform)}
                >
                  {PLATFORM_LABELS[d.platform]}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => copyDraft(currentDraft)}
            >
              {copiedId === currentDraft.platform
                ? "✅ 已复制全文"
                : "📋 一键复制该平台全文"}
            </button>
          </div>

          <div className="form-row">
            <label>建议标题</label>
            <input
              value={currentDraft.title}
              onChange={(e) =>
                updateDraft(currentDraft.platform, { title: e.target.value })
              }
            />
          </div>
          <div className="form-row">
            <label>改写正文（可微调后再复制）</label>
            <textarea
              rows={12}
              value={currentDraft.body}
              onChange={(e) =>
                updateDraft(currentDraft.platform, { body: e.target.value })
              }
            />
          </div>
          <div className="form-grid">
            <div className="form-row">
              <label>文末引流话术（CTA）</label>
              <input
                value={currentDraft.cta}
                onChange={(e) =>
                  updateDraft(currentDraft.platform, { cta: e.target.value })
                }
              />
            </div>
            <div className="form-row">
              <label>推荐话题标签（逗号分隔）</label>
              <input
                value={currentDraft.tags.join(", ")}
                onChange={(e) =>
                  updateDraft(currentDraft.platform, {
                    tags: e.target.value
                      .split(/[,，\s]+/)
                      .map((v) => v.trim().replace(/^#/, ""))
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
