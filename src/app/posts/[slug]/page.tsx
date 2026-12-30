import { currentMember } from "@/server/member-session";
import { ContentPanel } from "@/components/ContentPanel";
import { ArticleBody } from "@/components/ArticleBody";
import { selectChannel } from "@/lib/catalog";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPostBySlug, getAllPostsMeta } from "@/lib/posts";
import { getSettings, incrementViews, listAds } from "@/server/repo";
import { BlogSidebar } from "@/components/BlogSidebar";
import { PostCard } from "@/components/PostCard";
import { Icon } from "@/components/Icon";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(decodeURIComponent(slug));
  if (!post) return { title: "文章未找到" };
  // og:image 由同目录的 opengraph-image.tsx 自动注入，这里不重复声明。
  return {
    title: `${post.title} · 阿凡达博客`,
    description: post.description,
    alternates: { canonical: `/posts/${slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url: `/posts/${slug}`,
      publishedTime: post.date,
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}
export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const realSlug = decodeURIComponent(slug);
  const post = await getPostBySlug(realSlug);
  if (!post) notFound();
  const reader = post.locked ? await currentMember() : null;
  try {
    if (!post.locked) incrementViews(realSlug);
  } catch {}
  const posts = getAllPostsMeta();
  const settings = getSettings();
  const position = posts.findIndex((p) => p.slug === realSlug);
  const newer = position > 0 ? posts[position - 1] : undefined;
  const older = position >= 0 ? posts[position + 1] : undefined;
  const video = selectChannel([post], "videos").length > 0;
  const project = selectChannel([post], "projects").length > 0;
  const resource = selectChannel([post], "resources").length > 0;
  const media =
    video && !post.details?.videoUrl && !post.details?.sourceUrl
      ? post.resources.filter((link) => link.video)
      : [];
  const related = posts
    .filter((p) => p.slug !== realSlug && p.category === post.category)
    .slice(0, 2);
  return (
    <div className="content-layout article-layout">
      <div>
        <div className="breadcrumb">
          <a href="/">首页</a>
          <span>/</span>
          <a href={`/categories/${encodeURIComponent(post.category)}`}>
            {post.category}
          </a>
          <span>/</span>正文
        </div>
        <article className="article article-detail">
          <header>
            <a
              className="entry-category"
              href={`/categories/${encodeURIComponent(post.category)}`}
            >
              {post.category}
            </a>
            <h1>
              {post.isVip && (
                <span className="article-vip">
                  <Icon name="crown" size={16} /> VIP
                </span>
              )}
              {post.title}
            </h1>
            <div className="article-meta">
              <time dateTime={post.rawDate}>{post.date}</time>
              <span>{post.readingTime}</span>
              <span>
                <Icon name="eye" size={16} />
                {post.views} 阅读
              </span>
            </div>
            {post.description && (
              <p className="article-summary">{post.description}</p>
            )}
          </header>
          {post.locked && (
            <section className="access-gate" aria-label="内容访问提示">
              <Icon name="crown" size={30} />
              <h2>
                {post.access === "login"
                  ? "登录后继续阅读"
                  : "此内容需要有效会员"}
              </h2>
              <p>
                {post.access === "login"
                  ? "注册或登录账号即可阅读正文与资料。"
                  : "登录后查看会员状态，或联系站长开通。"}
              </p>
              <a
                className="primary-button"
                href={
                  reader
                    ? "/account"
                    : `/login?redirect=${encodeURIComponent(`/posts/${post.slug}`)}`
                }
              >
                {reader ? "查看会员状态" : "登录账号"}
              </a>
              <a href={reader ? "/consult" : "/account"}>
                {reader ? "咨询开通" : "查看我的会员状态"}
              </a>
            </section>
          )}
          <ContentPanel post={post} />
          {post.toc.length > 0 && (
            <details className="article-toc" open>
              <summary>文章目录</summary>
              <nav aria-label="文章目录">
                <ol>
                  {post.toc.map((item) => (
                    <li key={item.id} data-depth={item.depth}>
                      <a href={`#${item.id}`}>{item.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            </details>
          )}
          {media.length > 0 && (
            <section className="article-media" aria-label="视频播放">
              {media.map((link) => (
                <figure key={link.href}>
                  <video
                    controls
                    preload="none"
                    playsInline
                    poster={post.cover}
                  >
                    <source src={link.href} />
                    <a href={link.href}>打开视频文件</a>
                  </video>
                  <figcaption>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.text} · 打开原视频
                    </a>
                  </figcaption>
                </figure>
              ))}
            </section>
          )}
          <ArticleBody html={post.contentHtml} />
          {post.resources.length > 0 && (
            <section
              className="article-resources"
              aria-labelledby="resource-heading"
            >
              <h2 id="resource-heading">
                {project
                  ? "项目与资料"
                  : resource
                    ? "资源与下载链接"
                    : video
                      ? "视频与相关资料"
                      : "文中链接"}
              </h2>
              <p>整理自本文的外部链接，请以来源页面说明为准。</p>
              <ul>
                {post.resources.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{link.text}</span>
                      <small>{new URL(link.href).hostname}</small>
                      <Icon name="arrow" size={16} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="article-cta" aria-label="延伸资料与实战咨询">
            <div className="article-cta-body">
              <span className="article-cta-kicker">实战落地 · 持续交流</span>
              <h2>需要本文配套资料，或想把方案落地到你的业务中？</h2>
              <p>
                扫码添加<strong>「阿凡达｜AI实战提效」</strong>，备注
                <strong>「实战」</strong>获取部署脚本与精选配置资料包，或直接预约个人排障与企业 AI / 机器人 / 算力安全落地咨询。
              </p>
              <div className="article-cta-actions">
                <a href="/consult" className="primary-button">
                  <Icon name="chat" size={16} />
                  个人实战指导 / 代部署
                </a>
                <a href="/consult#enterprise" className="secondary-button">
                  企业应用落地合作
                  <Icon name="arrow" size={15} />
                </a>
              </div>
            </div>
            <div className="article-cta-qr">
              <img
                src={settings.wechatQr?.trim() || "/wechat-qr.jpg"}
                alt="阿凡达｜AI实战提效 微信二维码"
                loading="lazy"
              />
              <span>微信扫码 · 备注「实战」</span>
            </div>
          </section>
          <footer className="article-footer">
            <div className="tag-cloud">
              {post.tags.map((t) => (
                <a href={`/tags/${encodeURIComponent(t)}`} key={t}>
                  # {t}
                </a>
              ))}
            </div>
            <p>
              欢迎交流更多 AI、机器人与基础设施实战问题：
              <a href="/consult">
                预约咨询 <Icon name="arrow" size={15} />
              </a>
            </p>
          </footer>
        </article>
        {(newer || older) && (
          <nav className="article-neighbors" aria-label="继续阅读">
            {newer ? (
              <a href={`/posts/${encodeURIComponent(newer.slug)}`}>
                <small>较新一篇</small>
                <span>{newer.title}</span>
              </a>
            ) : (
              <span />
            )}
            {older && (
              <a href={`/posts/${encodeURIComponent(older.slug)}`}>
                <small>较早一篇</small>
                <span>{older.title}</span>
              </a>
            )}
          </nav>
        )}
        {related.length > 0 && (
          <section className="related-posts">
            <h2>你可能还感兴趣</h2>
            <div className="post-grid">
              {related.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          </section>
        )}
      </div>
      <BlogSidebar
        posts={posts}
        ads={listAds(true)}
        toc={post.toc}
        wechatQr={settings.wechatQr}
        wechatNote={settings.wechatNote}
      />
    </div>
  );
}
