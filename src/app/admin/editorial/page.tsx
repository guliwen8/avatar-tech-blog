"use client";
import { useEffect, useState } from "react";
import { ImageServiceConfig } from "@/components/ImageServiceConfig";
import { AdminShell, useAdminReady } from "../AdminShell";

function Config() {
  const ready = useAdminReady();
  const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1"),
    [model, setModel] = useState(""),
    [apiKey, setApiKey] = useState(""),
    [hasKey, setHasKey] = useState(false),
    [enabled, setEnabled] = useState(false),
    [allowVideoTranscription, setAllowVideoTranscription] = useState(false),
    [message, setMessage] = useState(""),
    [messageType, setMessageType] = useState<"info" | "ok" | "error">("info"),
    [busy, setBusy] = useState(false),
    [testing, setTesting] = useState(false),
    [loadingModels, setLoadingModels] = useState(false),
    [models, setModels] = useState<string[]>([]),
    [modelNotice, setModelNotice] = useState(""),
    [clearKey, setClearKey] = useState(false);

  useEffect(() => {
    if (!ready) return;
    fetch("/api/admin/editorial-config")
      .then(async (r) => {
        if (!r.ok) throw Error("无法加载配置");
        const d = await r.json();
        setBaseUrl(d.baseUrl);
        setModel(d.model);
        setHasKey(d.hasKey);
        setEnabled(d.enabled);
        setAllowVideoTranscription(!!d.allowVideoTranscription);
      })
      .catch((e) => {
        setMessageType("error");
        setMessage(e.message);
      });
  }, [ready]);

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/admin/editorial-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl,
          model,
          apiKey: apiKey.trim(),
          enabled: clearKey ? false : enabled,
          clearKey,
          allowVideoTranscription,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "保存失败");
      setHasKey(d.hasKey);
      setEnabled(d.enabled);
      setApiKey("");
      setClearKey(false);
      setMessageType("ok");
      setMessage(
        "配置已保存。可点击「测试连通性」验证，或回到文章编辑器使用 AI 草稿与一键多平台引流改写。",
      );
    } catch (e) {
      setMessageType("error");
      setMessage(e instanceof Error ? e.message : "保存失败");
    } finally {
      setBusy(false);
    }
  }

  async function fetchModels() {
    setLoadingModels(true);
    setModelNotice("");
    setMessage("");
    try {
      const r = await fetch("/api/admin/editorial-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "models",
          baseUrl,
          apiKey: apiKey.trim(),
        }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "获取模型列表失败");
      const list = Array.isArray(d.models) ? d.models : [];
      setModels(list);
      if (list.length && !model.trim()) {
        setModel(list[0]);
      }
      setModelNotice(
        d.notice ||
          `已从接口自动拉取 ${list.length} 个可用模型，可在下方直接选择。`,
      );
    } catch (e) {
      setModelNotice("");
      setMessageType("error");
      setMessage(e instanceof Error ? e.message : "获取模型列表失败");
    } finally {
      setLoadingModels(false);
    }
  }

  async function testConnection() {
    setTesting(true);
    setMessage("");
    try {
      const r = await fetch("/api/admin/editorial-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          baseUrl,
          model,
          apiKey: apiKey.trim(),
        }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || "连通性测试失败");
      setMessageType("ok");
      setMessage(
        `✅ 连通性测试成功！模型：${d.model}，耗时 ${d.latencyMs} ms，返回：「${d.reply}」`,
      );
    } catch (e) {
      setMessageType("error");
      setMessage(
        `❌ 连通性测试失败：${e instanceof Error ? e.message : "请检查配置"}`,
      );
    } finally {
      setTesting(false);
    }
  }

  return (
    <>
      <div className="panel">
        <h2>AI 草稿服务配置</h2>
        <p>
          支持 OpenAI 兼容 Chat Completions
          接口。请填写服务商地址、API Key，并获取或输入模型名称。
        </p>

        <div className="form-row">
          <label htmlFor="ai-base">API Base URL（包含 /v1 等路径）</label>
          <input
            id="ai-base"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.minimax.cn/v1"
          />
        </div>

        <div className="form-row">
          <label htmlFor="ai-key">API Key</label>
          <input
            id="ai-key"
            type="password"
            autoComplete="new-password"
            value={apiKey}
            onChange={(e) => {
              setApiKey(e.target.value);
              if (e.target.value.trim()) setClearKey(false);
            }}
            placeholder={
              hasKey ? "已保存密钥，留空保持不变；输入新值可覆盖" : "填写 API Key"
            }
          />
        </div>

        <div className="form-row">
          <label htmlFor="ai-model">模型名称</label>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              id="ai-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="例如：MiniMax-M2.5 / deepseek-chat / gpt-4o"
              style={{ flex: 1 }}
            />
            <button
              type="button"
              className="btn btn-ghost"
              disabled={loadingModels || busy || testing}
              onClick={fetchModels}
              style={{ whiteSpace: "nowrap" }}
            >
              {loadingModels ? "获取中…" : "🔄 获取模型列表"}
            </button>
          </div>
          {models.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <select
                aria-label="选择模型"
                value={models.includes(model) ? model : ""}
                onChange={(e) => {
                  if (e.target.value) setModel(e.target.value);
                }}
                style={{ width: "100%", marginBottom: 8 }}
              >
                <option value="">—— 从已获取的模型中选择（也可在上方手动输入） ——</option>
                {models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {models.slice(0, 12).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={m === model ? "btn btn-primary" : "btn btn-ghost"}
                    style={{ padding: "4px 10px", fontSize: 12 }}
                    onClick={() => setModel(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}
          {modelNotice && (
            <p className="hint" style={{ marginTop: 8 }}>
              {modelNotice}
            </p>
          )}
        </div>

        <label style={{ display: "block", marginTop: 12 }}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => {
              setEnabled(e.target.checked);
              if (e.target.checked) setClearKey(false);
            }}
            style={{ width: "auto", marginRight: 8 }}
          />
          启用 AI 草稿服务（同时用于一键多平台引流改写）
        </label>

        <label style={{ display: "block", marginTop: 10 }}>
          <input
            type="checkbox"
            checked={allowVideoTranscription}
            onChange={(e) => setAllowVideoTranscription(e.target.checked)}
            style={{ width: "auto", marginRight: 8 }}
          />
          允许视频语音转写（仅 MiniMax 官方接口，可能另行计费，默认关闭）
        </label>

        {hasKey && (
          <label
            style={{
              display: "block",
              marginTop: 10,
              color: "#b91c1c",
            }}
          >
            <input
              type="checkbox"
              checked={clearKey}
              onChange={(e) => {
                setClearKey(e.target.checked);
                if (e.target.checked) setEnabled(false);
              }}
              style={{ width: "auto", marginRight: 8 }}
            />
            删除已保存密钥（勾选后将清空密钥并自动关闭启用开关）
          </label>
        )}

        <p className="hint" style={{ marginTop: 12 }}>
          密钥保存在服务端数据库专用表，不返回给前端或公开设置接口。只支持公网
          HTTPS 地址，不读取来源网页。
        </p>

        <div className="form-actions">
          <button
            className="btn btn-primary"
            disabled={busy || testing}
            onClick={save}
          >
            {busy ? "保存中…" : "💾 保存 AI 配置"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={testing || busy}
            onClick={testConnection}
          >
            {testing ? "测试连通中…" : "⚡ 测试连通性"}
          </button>
          <a href="/admin/posts/edit" className="btn btn-ghost">
            返回文章编辑器
          </a>
        </div>

        {message && (
          <p
            role="status"
            style={{
              marginTop: 12,
              fontWeight: 500,
              color:
                messageType === "error"
                  ? "#dc2626"
                  : messageType === "ok"
                    ? "#047857"
                    : "inherit",
            }}
          >
            {message}
          </p>
        )}
      </div>
      <ImageServiceConfig ready={ready} />
    </>
  );
}

export default function Page() {
  return (
    <AdminShell title="AI 草稿配置" active="/admin/editorial">
      <Config />
    </AdminShell>
  );
}
