import type { ReactNode } from "react";
import { SidebarAd } from "./SidebarAd";
import type { PostMeta } from "@/lib/posts";
import type { TocItem } from "@/lib/reading";
import { Icon } from "./Icon";
export interface AdItem {
  id: string;
  title: string;
  image: string;
  link: string;
}
export function BlogSidebar({
  posts,
  ads = [],
  filters,
  compact = false,
  wechatQr = "/wechat-qr.jpg",
  wechatNote = "备注「实战」领部署脚本与资料包，或对接个人/企业落地咨询",
  toc = [],
}: {
  posts: PostMeta[];
  ads?: AdItem[];
  filters?: ReactNode;
  compact?: boolean;
  wechatQr?: string;
  wechatNote?: string;
  toc?: TocItem[];
}) {
  const tags = Array.from(new Set(posts.flatMap((p) => p.tags))).slice(0, 16);
  const qrSrc = wechatQr?.trim() || "/wechat-qr.jpg";
  const noteText =
    wechatNote?.trim() ||
    "备注「实战」领部署脚本与资料包，或对接个人/企业落地咨询";
  return (
    <aside className="sidebar" aria-label="搜索、分类与推荐内容">
      {filters}
      {toc.length > 0 && (
        <section className="side-box side-toc" aria-label="文章目录">
          <h3>文章目录</h3>
          <nav aria-label="桌面端文章目录">
            <ol>
              {toc.map((item) => (
                <li key={item.id} data-depth={item.depth}>
                  <a href={`#${item.id}`}>{item.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        </section>
      )}
      {!compact && (
        <section className="side-box wechat-lead-card" aria-label="微信交流与资料领取">
          <div className="wechat-lead-head">
            <span className="wechat-lead-kicker">阿凡达 · 实战智库</span>
            <h3>阿凡达｜AI实战提效</h3>
            <p className="wechat-lead-role">
              20+年智能化实战 · 绍兴市人工智能协会会长主理
            </p>
          </div>
          <div className="wechat-qr-wrap">
            <img
              src={qrSrc}
              alt="阿凡达｜AI实战提效 微信二维码"
              width={160}
              height={236}
            />
          </div>
          <p className="wechat-lead-note">{noteText}</p>
          <a href="/consult" className="wechat-lead-link">
            查看个人与企业咨询服务 <Icon name="arrow" size={15} />
          </a>
        </section>
      )}
      <nav className="side-box discovery-nav" aria-label="内容索引">
        <a href="/categories">全部分类</a>
        <a href="/tags">全部标签</a>
        <a href="/archives">文章归档</a>
      </nav>
      {!compact && ads.map((ad) => <SidebarAd key={ad.id} ad={ad} />)}
      <section className="side-box">
        <h3>近期文章</h3>
        <ol className="recent-posts">
          {posts.slice(0, 5).map((p, i) => (
            <li key={p.slug}>
              <span className="recent-number">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <a href={`/posts/${encodeURIComponent(p.slug)}`}>{p.title}</a>
                <time dateTime={p.rawDate}>{p.date}</time>
              </div>
            </li>
          ))}
        </ol>
      </section>
      {!compact && tags.length > 0 && (
        <section className="side-box">
          <h3>标签</h3>
          <div className="tag-cloud">
            {tags.map((t) => (
              <a key={t} href={`/tags/${encodeURIComponent(t)}`}>
                {t}
              </a>
            ))}
          </div>
        </section>
      )}
    </aside>
  );
}
