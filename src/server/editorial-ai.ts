import type Database from "better-sqlite3";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import https from "node:https";
export interface AIConfig {
  allowVideoTranscription?: boolean;
  baseUrl: string;
  model: string;
  apiKey: string;
  enabled: boolean;
}
function ensure(db: Database.Database) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS editorial_ai_config(id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL)",
  );
}
export function getAIConfig(db: Database.Database): AIConfig {
  ensure(db);
  const row = db
    .prepare("SELECT value FROM editorial_ai_config WHERE id=1")
    .get() as { value: string } | undefined;
  return row
    ? JSON.parse(row.value)
    : {
        baseUrl: "https://api.openai.com/v1",
        model: "",
        apiKey: "",
        enabled: false,
      };
}
export function publicAIConfig(c: AIConfig) {
  return {
    baseUrl: c.baseUrl,
    model: c.model,
    enabled: c.enabled,
    allowVideoTranscription: !!c.allowVideoTranscription,
    hasKey: !!c.apiKey,
    ready: !!(c.enabled && c.apiKey && c.model),
  };
}
export function providerUrl(raw: string) {
  const u = new URL(raw);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    (u.port && u.port !== "443") ||
    isIP(u.hostname.replace(/^\[|\]$/g, "")) ||
    !u.hostname.includes(".") ||
    /\.(local|localhost|internal|test)$/i.test(u.hostname)
  )
    throw new Error(
      "API 地址须为公网 HTTPS 域名，不允许内网、IP、凭据或查询参数",
    );
  return u.href.replace(/\/$/, "");
}
export function saveAIConfig(db: Database.Database, input: unknown) {
  const r = input as Record<string, unknown>;
  if (!r || typeof r !== "object") throw new Error("配置格式不正确");
  const old = getAIConfig(db);
  const baseUrl = providerUrl(String(r.baseUrl || ""));
  const model = String(r.model || "").trim();
  if (!model || model.length > 120) throw new Error("请填写模型名称");
  let apiKey = old.apiKey;
  if (r.clearKey === true) apiKey = "";
  else if (typeof r.apiKey === "string" && r.apiKey) apiKey = r.apiKey;
  else if (baseUrl !== old.baseUrl && old.apiKey)
    throw new Error("更换 API 地址时请重新输入对应密钥");
  if (apiKey.length > 2000 || /[\s\r\n]/.test(apiKey))
    throw new Error("密钥格式不正确");
  const config = { baseUrl, model, apiKey, enabled: r.enabled === true, allowVideoTranscription:r.allowVideoTranscription === undefined ? !!old.allowVideoTranscription : r.allowVideoTranscription === true };
  if (config.enabled && !apiKey) throw new Error("启用前请填写 API Key");
  db.prepare(
    "INSERT OR REPLACE INTO editorial_ai_config(id,value) VALUES(1,?)",
  ).run(JSON.stringify(config));
  return publicAIConfig(config);
}
const blocked = new BlockList();
for (const [a, n] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["192.0.2.0", 24],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const)
  blocked.addSubnet(a, n, "ipv4");
for (const [a, n] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["2001::", 32],
] as const)
  blocked.addSubnet(a, n, "ipv6");
export function isPublicAddress(address: string, family: number) {
  return (
    !!isIP(address) &&
    (family !== 6 || /^[23]/i.test(address)) &&
    !blocked.check(address, family === 6 ? "ipv6" : "ipv4")
  );
}
// Resolve and pin a public address for this request; never follow redirects.
export async function requestEditorialAI(
  config: AIConfig,
  messages: { role: string; content: string }[],
  signal?: AbortSignal,
  deps = { lookup, request: https.request },
) {
  const endpoint = new URL(providerUrl(config.baseUrl) + "/chat/completions");
  const addresses = await deps.lookup(endpoint.hostname, { all: true });
  if (
    !addresses.length ||
    addresses.some((a) => !isPublicAddress(a.address, a.family))
  )
    throw new Error("AI 服务域名解析到了非公网地址，已拒绝连接");
  if (signal?.aborted) throw new Error("请求已取消");
  // MiniMax reasoning and final JSON share the generation budget.
  const maxCompletionTokens = config.model.startsWith("MiniMax-") ? 16384 : 4096;
  const payload = JSON.stringify({
    model: config.model,
    messages,
    ...(config.model.startsWith("MiniMax-") ? { reasoning_split: true } : {}),
    max_completion_tokens: maxCompletionTokens,
    store: false,
  });
  return new Promise<string>((resolve, reject) => {
    const req = deps.request(
      endpoint,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + config.apiKey,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
        lookup: (_host, options, callback) => {
          if (options.all) callback(null, addresses);
          else callback(null, addresses[0].address, addresses[0].family);
        },
      },
      (res) => {
        let bytes = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => {
          bytes += chunk.length;
          if (bytes > 2 * 1024 * 1024) {
            req.destroy(new Error("AI 响应过大"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () => {
          if (res.statusCode !== 200) {
            reject(
              new Error(
                `AI 服务返回 HTTP ${res.statusCode}，请检查地址、模型和密钥`,
              ),
            );
            return;
          }
          try {
            const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
            if (data.choices?.[0]?.finish_reason === "length")
              throw new Error(
                `AI 输出达到 ${maxCompletionTokens} tokens 上限，候选稿未采用；原始素材保留。请分篇整理后手动重试，不会自动重试扣费`,
              );
            const text = data.choices?.[0]?.message?.content;
            if (typeof text !== "string") throw new Error("AI 返回格式不兼容");
            resolve(text);
          } catch (error) {
            reject(error);
          }
        });
      },
    );
    const timer = setTimeout(
      () => req.destroy(new Error("AI 请求超过 5 分钟，原稿保留；请检查服务状态后手动重试，不会自动重试扣费")),
      300000,
    );
    const cancel = () => req.destroy(new Error("请求已取消"));
    signal?.addEventListener("abort", cancel, { once: true });
    req.on("close", () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    });
    req.on("error", (error) =>
      reject(
        new Error(
          error.message.startsWith("AI ") || error.message === "请求已取消"
            ? error.message
            : "AI 服务连接失败，请检查配置后重试",
        ),
      ),
    );
    req.end(payload);
  });
}

const PRESET_MODELS: { match: RegExp; models: string[] }[] = [
  {
    match: /minimax/i,
    models: [
      "MiniMax-M2.5",
      "MiniMax-M2",
      "MiniMax-Text-01",
      "abab6.5s-chat",
    ],
  },
  {
    match: /deepseek/i,
    models: ["deepseek-chat", "deepseek-reasoner"],
  },
  {
    match: /openai\.com/i,
    models: ["gpt-4o", "gpt-4o-mini", "gpt-4.1", "o3-mini"],
  },
  {
    match: /moonshot|kimi/i,
    models: ["kimi-k2-0711-preview", "moonshot-v1-32k", "moonshot-v1-8k"],
  },
  {
    match: /bigmodel|zhipu/i,
    models: ["glm-4-plus", "glm-4-air", "glm-4-flash"],
  },
  {
    match: /dashscope|aliyun/i,
    models: ["qwen-max", "qwen-plus", "qwen-turbo"],
  },
  {
    match: /siliconflow/i,
    models: [
      "deepseek-ai/DeepSeek-V3",
      "deepseek-ai/DeepSeek-R1",
      "Qwen/Qwen2.5-72B-Instruct",
    ],
  },
];

export function presetModelsForUrl(baseUrl: string): string[] {
  const hit = PRESET_MODELS.find((p) => p.match.test(baseUrl));
  return hit ? [...hit.models] : [];
}

function extractApiError(raw: string, statusCode?: number): string {
  try {
    const parsed = JSON.parse(raw);
    const msg =
      parsed?.error?.message ||
      parsed?.base_resp?.status_msg ||
      parsed?.message ||
      parsed?.error;
    if (typeof msg === "string" && msg.trim()) {
      return `HTTP ${statusCode || "?"}：${msg.trim().slice(0, 180)}`;
    }
  } catch {}
  return `AI 服务返回 HTTP ${statusCode || "?"}，请检查地址、模型名称和 API Key`;
}

export async function listProviderModels(
  config: { baseUrl: string; apiKey: string },
  deps = { lookup, request: https.request },
): Promise<{ models: string[]; source: "remote" | "preset"; notice?: string }> {
  const normalizedBase = providerUrl(config.baseUrl);
  const presets = presetModelsForUrl(normalizedBase);
  if (!config.apiKey) {
    if (presets.length) {
      return {
        models: presets,
        source: "preset",
        notice: "未填写 API Key，已显示该服务商常用模型供参考；填入 Key 后可尝试拉取实时列表。",
      };
    }
    throw new Error("请先填写或保存 API Key，再获取可用模型列表");
  }
  const endpoint = new URL(normalizedBase + "/models");
  const addresses = await deps.lookup(endpoint.hostname, { all: true });
  if (
    !addresses.length ||
    addresses.some((a) => !isPublicAddress(a.address, a.family))
  ) {
    throw new Error("AI 服务域名解析到了非公网地址，已拒绝连接");
  }
  try {
    const remoteModels = await new Promise<string[]>((resolve, reject) => {
      const req = deps.request(
        endpoint,
        {
          method: "GET",
          headers: {
            Authorization: "Bearer " + config.apiKey,
            Accept: "application/json",
          },
          lookup: (_host, options, callback) => {
            if (options.all) callback(null, addresses);
            else callback(null, addresses[0].address, addresses[0].family);
          },
        },
        (res) => {
          let bytes = 0;
          const chunks: Buffer[] = [];
          res.on("data", (chunk) => {
            bytes += chunk.length;
            if (bytes > 512 * 1024) {
              req.destroy(new Error("模型列表响应过大"));
              return;
            }
            chunks.push(chunk);
          });
          res.on("error", reject);
          res.on("end", () => {
            const raw = Buffer.concat(chunks).toString("utf8");
            if (res.statusCode !== 200) {
              reject(new Error(extractApiError(raw, res.statusCode)));
              return;
            }
            try {
              const data = JSON.parse(raw);
              const list = Array.isArray(data?.data)
                ? data.data
                : Array.isArray(data?.models)
                  ? data.models
                  : [];
              const ids = Array.from(
                new Set(
                  list
                    .map((item: any) =>
                      typeof item === "string"
                        ? item.trim()
                        : typeof item?.id === "string"
                          ? item.id.trim()
                          : "",
                    )
                    .filter(Boolean),
                ),
              ) as string[];
              ids.sort((a, b) => a.localeCompare(b));
              resolve(ids);
            } catch {
              reject(new Error("模型列表返回格式不兼容"));
            }
          });
        },
      );
      const timer = setTimeout(
        () => req.destroy(new Error("获取模型列表超时（15 秒）")),
        15000,
      );
      req.on("close", () => clearTimeout(timer));
      req.on("error", reject);
      req.end();
    });

    if (remoteModels.length) {
      return { models: remoteModels, source: "remote" };
    }
    if (presets.length) {
      return {
        models: presets,
        source: "preset",
        notice: "接口未返回模型列表，已提供该服务商常用模型供选择（也可手动输入任意模型名）。",
      };
    }
    return {
      models: [],
      source: "remote",
      notice: "接口返回为空，请手动填写模型名称。",
    };
  } catch (error) {
    if (presets.length) {
      return {
        models: presets,
        source: "preset",
        notice: `该服务商不支持标准 /models 列表接口（${error instanceof Error ? error.message : "请求失败"}），已自动加载常用推荐模型；你也可以手动输入最新模型名并用“测试连通性”验证。`,
      };
    }
    throw error;
  }
}

export async function testProviderConnection(
  config: { baseUrl: string; apiKey: string; model: string },
  deps = { lookup, request: https.request },
): Promise<{ ok: true; latencyMs: number; model: string; reply: string }> {
  const normalizedBase = providerUrl(config.baseUrl);
  const model = String(config.model || "").trim();
  if (!model) throw new Error("测试前请先填写或选择一个模型名称");
  if (!config.apiKey) throw new Error("测试前请先填写或保存 API Key");
  const endpoint = new URL(normalizedBase + "/chat/completions");
  const addresses = await deps.lookup(endpoint.hostname, { all: true });
  if (
    !addresses.length ||
    addresses.some((a) => !isPublicAddress(a.address, a.family))
  ) {
    throw new Error("AI 服务域名解析到了非公网地址，已拒绝连接");
  }
  const startedAt = Date.now();
  const payload = JSON.stringify({
    model,
    messages: [{ role: "user", content: "请只回复 OK" }],
    max_completion_tokens: model.startsWith("MiniMax-") ? 64 : 24,
    store: false,
  });
  return new Promise((resolve, reject) => {
    const req = deps.request(
      endpoint,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + config.apiKey,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
        lookup: (_host, options, callback) => {
          if (options.all) callback(null, addresses);
          else callback(null, addresses[0].address, addresses[0].family);
        },
      },
      (res) => {
        let bytes = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => {
          bytes += chunk.length;
          if (bytes > 256 * 1024) {
            req.destroy(new Error("测试响应过大"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () => {
          const raw = Buffer.concat(chunks).toString("utf8");
          if (res.statusCode !== 200) {
            reject(new Error(extractApiError(raw, res.statusCode)));
            return;
          }
          try {
            const data = JSON.parse(raw);
            if (data?.base_resp?.status_code && data.base_resp.status_code !== 0) {
              reject(
                new Error(
                  `服务商返回错误：${data.base_resp.status_msg || data.base_resp.status_code}`,
                ),
              );
              return;
            }
            const reply = String(
              data?.choices?.[0]?.message?.content || "OK",
            )
              .trim()
              .slice(0, 60);
            resolve({
              ok: true,
              latencyMs: Date.now() - startedAt,
              model: String(data?.model || model),
              reply: reply || "OK",
            });
          } catch {
            reject(new Error("连接有响应，但返回内容不是标准 JSON 格式"));
          }
        });
      },
    );
    const timer = setTimeout(
      () => req.destroy(new Error("连通性测试超时（20 秒），请检查网络或接口地址")),
      20000,
    );
    req.on("close", () => clearTimeout(timer));
    req.on("error", (error) =>
      reject(new Error(error.message || "连接失败，请检查地址与网络")),
    );
    req.end(payload);
  });
}
