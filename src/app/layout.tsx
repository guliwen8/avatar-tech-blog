import { currentMember } from "@/server/member-session";
import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { publicNavigation } from "@/lib/navigation";
import "./public.css";
import { listModules, getSettings } from "@/server/repo";

export const dynamic = "force-dynamic";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://blog.zgyun.com.cn";

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSettings();
  const siteName = settings.siteName || "阿凡达博客";
  const siteSub = settings.siteSub || "AI · 机器人 · 算力与安全实战";
  const description =
    settings.siteDesc ||
    "聚焦 AI 工具与智能体、机器人应用、硬件算力、软件开源及网络与数据库安全，推动个人提效与企业业务真实落地。";
  const title = `${siteName} · ${siteSub}`;

  return {
    // 社交平台要求 og:image 是绝对地址，必须提供 metadataBase。
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s · ${siteName}`,
    },
    description,
    applicationName: siteName,
    authors: [{ name: "阿凡达", url: `${SITE_URL}/about` }],
    creator: "阿凡达",
    keywords: [
      "阿凡达博客",
      "AI 工具",
      "智能体",
      "机器人应用",
      "硬件算力",
      "NAS",
      "自托管",
      "网络安全",
      "数据库安全",
      "企业智能化落地",
    ],
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "zh_CN",
      url: SITE_URL,
      siteName,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 从数据库读取导航菜单和站点信息
  const reader = await currentMember();
  const navItems = listModules("nav");
  const settings = getSettings();
  const siteName = settings.siteName || "阿凡达博客";
  const siteSub = settings.siteSub || "AI · 机器人 · 算力与安全实战";
  const siteDesc =
    settings.siteDesc ||
    "聚焦 AI 工具、机器人应用、硬件算力、软件开源与网络数据库安全，推动个人提效与企业业务真实落地。";
  const contactEmail =
    (settings.contactEmail || "").trim() || "postmaster@zgyun.com.cn";
  const icp = (settings.siteIcp || "").trim();

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        {/* 在页面渲染前就读取本地保存的主题，避免深色模式闪烁 */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t){document.documentElement.setAttribute('data-theme',t);}else{document.documentElement.setAttribute('data-theme','light');}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          跳到正文
        </a>
        <SiteHeader
          readerName={reader?.username}
          name={siteName}
          subtitle={siteSub}
          items={publicNavigation(navItems)}
        />
        <main id="main-content">{children}</main>
        <footer className="site-footer">
          <div className="footer-inner">
            <a href="/" className="footer-brand">
              {siteName}
            </a>
            <p>{siteDesc}</p>
            <nav aria-label="页脚导航">
              <a href="/categories">全部分类</a>
              <a href="/about">关于本站</a>
              <a href="/consult">联系与咨询</a>
              <a href="/terms">服务说明</a>
              <a href="/privacy">隐私说明</a>
            </nav>
            <div className="footer-contact">
              {contactEmail && (
                <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
              )}
              <a
                href="https://www.zgyun.com.cn"
                target="_blank"
                rel="noopener noreferrer"
              >
                正云智能官网
              </a>
              <a href="/consult">咨询与反馈</a>
            </div>
            {icp && (
              <small className="footer-icp">
                <a
                  href="https://beian.miit.gov.cn/"
                  target="_blank"
                  rel="noreferrer"
                >
                  {icp}
                </a>
              </small>
            )}
            <small>
              © {new Date().getFullYear()} {siteName} · 个人技术实战与产业观察分享 · 保留所有权利
            </small>
          </div>
        </footer>
      </body>
    </html>
  );
}
