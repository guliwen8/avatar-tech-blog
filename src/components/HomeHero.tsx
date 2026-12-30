import { Icon } from "./Icon";

const FOCUS_TRACKS = [
  { label: "AI 工具与智能体", href: "/search?q=AI" },
  { label: "机器人应用落地", href: "/search?q=%E6%9C%BA%E5%99%A8%E4%BA%BA" },
  { label: "硬件与算力", href: "/search?q=%E7%AE%97%E5%8A%9B" },
  { label: "软件与开源", href: "/projects" },
  { label: "网络与数据安全", href: "/search?q=%E5%AE%89%E5%85%A8" },
  { label: "部署与运维", href: "/search?q=%E9%83%A8%E7%BD%B2" },
];

export function HomeHero() {
  return (
    <section className="home-hero" aria-label="站点定位与核心方向">
      <div className="home-hero-main">
        <div className="home-hero-badge">
          20+年智能化与信息化实战 · 绍兴市人工智能协会会长主理
        </div>
        <h1>让 AI、机器人与基础设施技术，真正落地到个人效率与企业业务</h1>
        <p className="home-hero-lead">
          聚焦 AI 工具与智能体、机器人应用、硬件算力、软件开源及网络与数据库安全。只分享可复现的实战方案、选型避坑与真实落地经验。
        </p>
        <div className="home-hero-actions">
          <a href="/consult" className="primary-button">
            <Icon name="chat" size={17} />
            个人与企业落地咨询
          </a>
          <a href="/about" className="secondary-button">
            了解阿凡达与服务能力
            <Icon name="arrow" size={16} />
          </a>
        </div>
      </div>
      <nav className="home-hero-tracks" aria-label="六大实战方向">
        <span className="tracks-label">实战专题：</span>
        {FOCUS_TRACKS.map((track) => (
          <a key={track.label} href={track.href} className="track-pill">
            {track.label}
          </a>
        ))}
      </nav>
    </section>
  );
}
