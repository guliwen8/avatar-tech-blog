import { getSettings } from "@/server/repo";
import { getAllPostsMeta } from "@/lib/posts";
import { BlogSidebar } from "@/components/BlogSidebar";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "关于阿凡达 · 阿凡达博客",
  description:
    "关于阿凡达博客与主理人谷利文：20+年智能化与信息化实战，绍兴市人工智能协会会长，聚焦 AI、机器人、算力、软件开源与网络数据库安全落地。",
  alternates: { canonical: "/about" },
};
export default function AboutPage() {
  const s = getSettings();
  const qrSrc = s.wechatQr?.trim() || "/wechat-qr.jpg";
  return (
    <div className="content-layout">
      <article className="article about-article">
        <div className="breadcrumb">
          <a href="/">首页</a>
          <span>/</span>关于阿凡达
        </div>
        <h1>关于{s.siteName || "阿凡达博客"}</h1>
        <p className="article-summary">
          聚焦 AI 工具与智能体、机器人应用、硬件算力、软件开源及网络与数据库安全，推动前沿技术在个人效率与企业业务中的真实落地。
        </p>

        <section className="about-authority" aria-label="主理人与机构背书">
          <div className="about-authority-head">
            <span className="about-badge">主理人介绍</span>
            <h2>谷利文（阿凡达）</h2>
            <p>
              深耕智能化与信息化领域二十余年，长期一线推动政企数字化、工业物联与人工智能应用落地。
            </p>
          </div>
          <ul className="about-roles">
            <li>
              <strong>绍兴市人工智能协会</strong>
              <span>会长</span>
            </li>
            <li>
              <strong>浙江正云智能科技有限公司（ZGYUN）</strong>
              <span>
                总经理 · 始于 2003 · 国家高新技术企业 · 浙江省专精特新企业 · 施工一级 ·{" "}
                <a
                  href="https://www.zgyun.com.cn"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  www.zgyun.com.cn
                </a>
              </span>
            </li>
            <li>
              <strong>阿凡达（绍兴）科技有限公司（EFANDA）</strong>
              <span>
                总经理 · AI 应用与机器人落地实战（官网 avandaai.com 筹建中）
              </span>
            </li>
          </ul>
        </section>

        <div className="prose">
          <h2>我们专注的 6 大实战方向</h2>
          <ul>
            <li>
              <strong>AI 工具与智能体：</strong>
              大模型工具链、AI 编程提效、数字机器人（Agent / RPA）自动化工作流。
            </li>
            <li>
              <strong>机器人应用落地：</strong>
              具身智能、工业与商业服务机器人场景导入、选型评估与系统集成。
            </li>
            <li>
              <strong>硬件与算力底座：</strong>
              本地与云端 GPU 算力、企业服务器、NAS 存储架构与高性价比部署方案。
            </li>
            <li>
              <strong>软件与开源应用：</strong>
              企业及个人自托管系统、开源替代方案与实战工具精选。
            </li>
            <li>
              <strong>网络与数据库安全：</strong>
              企业级组网、内网穿透、数据库高可用备份与系统安全加固。
            </li>
            <li>
              <strong>企业落地案例：</strong>
              结合制造业与政企真实场景，复盘可复制的智能化转型路径与避坑经验。
            </li>
          </ul>

          <h2>如何与我们交流或合作</h2>
          <p>
            无论你是希望通过 AI 与自托管工具提效的个人实战者，还是正在规划 AI、机器人、算力与信息安全落地的企业负责人，都欢迎直接通过右侧或下方的专属微信联系，或前往咨询页查看个人与企业双轨服务。
          </p>
          <blockquote>
            说明：本站为阿凡达团队与主理人的技术实战记录及产业观察分享，文章观点与实践方案仅代表个人与技术团队经验，不代表行业协会官方立场。
          </blockquote>
        </div>

        <section className="about-contact-strip" aria-label="扫码联系阿凡达">
          <div>
            <h3>添加「阿凡达｜AI实战提效」</h3>
            <p>
              扫码备注<strong>「实战」</strong>领取部署脚本与配置资料包；企业咨询、机器人/AI 项目落地与行业交流请备注<strong>「合作」</strong>。
            </p>
            <div className="about-contact-actions">
              <a className="primary-button" href="/consult">
                查看个人与企业咨询服务 <Icon name="arrow" size={16} />
              </a>
              <a
                className="secondary-button"
                href={`mailto:${s.contactEmail?.trim() || "postmaster@zgyun.com.cn"}`}
              >
                {s.contactEmail?.trim() || "postmaster@zgyun.com.cn"}
              </a>
            </div>
          </div>
          <img
            src={qrSrc}
            alt="阿凡达｜AI实战提效 微信二维码"
            loading="lazy"
          />
        </section>
      </article>
      <BlogSidebar
        posts={getAllPostsMeta()}
        wechatQr={s.wechatQr}
        wechatNote={s.wechatNote}
      />
    </div>
  );
}
