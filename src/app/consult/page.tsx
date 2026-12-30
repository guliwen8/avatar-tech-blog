import { currentMember } from "@/server/member-session";
import { ConsultationDesk } from "@/components/ConsultationDesk";
import { getSettings } from "@/server/repo";
import { ConsultDraft } from "@/components/ConsultDraft";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "实战咨询与落地合作 · 阿凡达博客",
  description:
    "面向个人与企业的 AI 工具、机器人应用、硬件算力、自托管部署及网络数据库安全实战咨询与落地合作。",
  alternates: { canonical: "/consult" },
};
export default async function ConsultPage() {
  const member = await currentMember();
  const settings = getSettings();
  const qrSrc = settings.wechatQr?.trim() || "/wechat-qr.jpg";
  const rawEmail = (settings.contactEmail || "").trim() || "postmaster@zgyun.com.cn";
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
    ? rawEmail
    : undefined;
  let url: string | undefined;
  try {
    const u = new URL(settings.consultationUrl);
    if (u.protocol === "https:") url = u.href;
  } catch {}
  return (
    <div className="consult-page">
      <div className="breadcrumb">
        <a href="/">首页</a>
        <span>/</span>实战咨询与落地合作
      </div>
      <div className="consult-heading">
        <div>
          <h1>实战咨询与落地合作</h1>
          <p className="consult-subtitle">
            20+年智能化与信息化一线沉淀 · 面向个人提效与企业业务真实落地
          </p>
        </div>
        <a href="/about">
          了解主理人与团队背书 <Icon name="arrow" size={16} />
        </a>
      </div>

      <section className="consult-tracks" aria-label="服务与合作模式">
        <article className="consult-track-card">
          <span className="track-tag">面向个人 / 开发者</span>
          <h2>个人实战支持与代部署</h2>
          <p className="track-desc">
            帮你省去反复试错与环境踩坑时间，把 AI 工具、数字机器人与自托管服务直接跑通。
          </p>
          <ul>
            <li>AI 编程工具、智能体（Agent / RPA）工作流配置与调优</li>
            <li>NAS / Docker / 轻量云服务器自托管环境 1v1 远程代部署</li>
            <li>内网穿透、HTTPS 证书、数据库备份与基础安全加固</li>
            <li>按次排障或整套方案交付，透明报价、结果验收</li>
          </ul>
        </article>

        <article
          className="consult-track-card is-enterprise"
          id="enterprise"
        >
          <span className="track-tag">面向企业 / 机构</span>
          <h2>企业 AI、机器人与基础设施落地</h2>
          <p className="track-desc">
            依托正云智能与阿凡达科技二十余年智能化信息化实战经验，提供可落地的系统方案与顾问服务。
          </p>
          <ul>
            <li>企业私有化 AI 知识库、业务智能体与自动化流程落地</li>
            <li>工业 / 商业机器人应用场景评估、选型与系统集成咨询</li>
            <li>本地/云端 GPU 算力规划、工业物联、网络与数据库安全架构</li>
            <li>企业内训、专题分享及产学研 / 行业资源对接</li>
          </ul>
        </article>
      </section>

      <section className="consult-direct-wechat" aria-label="微信直连对接">
        <div className="consult-direct-copy">
          <span className="track-tag">最快响应 · 免登录直连</span>
          <h2>扫码添加「阿凡达｜AI实战提效」直接沟通</h2>
          <p>
            无需先注册账号。直接微信扫码添加，发送你的目标与现状：
          </p>
          <ul>
            <li>
              个人实战、领资料包或远程代部署，请备注 <strong>「实战」</strong>
            </li>
            <li>
              企业项目落地、架构咨询或商务合作，请备注 <strong>「企业合作」</strong>
            </li>
          </ul>
          <div className="consult-direct-links">
            {email && (
              <a href={`mailto:${email}`} className="secondary-button">
                商务邮箱：{email}
              </a>
            )}
            <a
              href="https://www.zgyun.com.cn"
              target="_blank"
              rel="noopener noreferrer"
              className="secondary-button"
            >
              正云智能官网 <Icon name="arrow" size={15} />
            </a>
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="secondary-button"
              >
                在线预约入口 <Icon name="arrow" size={15} />
              </a>
            )}
          </div>
        </div>
        <div className="consult-direct-qr">
          <img
            src={qrSrc}
            alt="阿凡达｜AI实战提效 微信二维码"
            loading="lazy"
          />
          <span>微信扫码 · 备注「实战」或「企业合作」</span>
        </div>
      </section>

      <section className="consult-card consult-guide">
        <h2>
          <Icon name="book" />
          沟通前准备这 3 项信息，效率翻倍
        </h2>
        <ol>
          <li>
            <strong>你想实现什么业务或效率目标</strong>
            <span>说明最终期望达成的效果，以及目前卡在哪一步。</span>
          </li>
          <li>
            <strong>现有硬件、网络或软件环境</strong>
            <span>服务器/NAS 型号、操作系统、现有系统或预算范围。</span>
          </li>
          <li>
            <strong>已尝试过的方案或报错信息</strong>
            <span>如有报错日志或截图，一起发来可以更快定位。</span>
          </li>
        </ol>
      </section>

      {member ? (
        <ConsultationDesk />
      ) : (
        <>
          <div className="reader-card">
            <h2>需要站内工单留档？登录后提交</h2>
            <p>
              如希望在网站后台长期留存沟通记录与附件，也可以登录账号使用站内工单系统。
            </p>
            <a className="primary-button" href="/login?redirect=%2Fconsult">
              登录 / 注册使用站内工单
            </a>
          </div>
          <ConsultDraft email={email} url={url} />
        </>
      )}
    </div>
  );
}
