import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ASSETS = path.join(ROOT, "assets");
const README_PATH = path.join(ROOT, "README.md");

const OWNER = "wangshaolei";
const MAX_COMMIT_PAGES_PER_REPO = 5;
const FONT_SANS = "'SF Pro Display', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'SF Mono', 'Fira Code', ui-monospace, Menlo, monospace";

const CATEGORY_DEFS = [
  { key: "feat", label: "Features", zh: "新功能", dark: "#22D3EE", light: "#0284C7", re: /^(feat|feature)(\([^)]*\))?!?:\s|\b(feat|feature)\b|新增|实现|支持|上线|接入|创建/i },
  { key: "fix", label: "Fixes", zh: "缺陷修复", dark: "#FB7185", light: "#E11D48", re: /^(fix|bugfix|hotfix)(\([^)]*\))?!?:\s|\b(fix|bugfix|hotfix)\b|修复|解决|补齐|恢复|兼容|修正|规避|防御/i },
  { key: "refactor", label: "Refactor & UI", zh: "架构体验", dark: "#C084FC", light: "#9333EA", re: /^(refactor|style|perf|ui)(\([^)]*\))?!?:\s|\b(refactor|style|perf)\b|重构|优化|美化|样式|动画|UI|交互|精修|重绘|改版|拆分/i },
  { key: "eng", label: "Engineering", zh: "工程测试", dark: "#34D399", light: "#059669", re: /^(test|chore|ci|build|release)(\([^)]*\))?!?:\s|\b(test|chore|ci|build|release|merge)\b|测试|单测|打包|发版|发布|依赖|配置|迁移|tag|bump|merge/i },
  { key: "docs", label: "Docs", zh: "文档调研", dark: "#FBBF24", light: "#D97706", re: /^(docs?)(\([^)]*\))?!?:\s|\bdocs?\b|文档|README|调研|规范|指南|报告|说明/i },
  { key: "iter", label: "Iteration", zh: "迭代演进", dark: "#818CF8", light: "#4F46E5", re: /.*/ },
];

const LANG_COLORS = {
  TypeScript: { dark: "#38BDF8", light: "#0284C7" },
  Kotlin: { dark: "#A78BFA", light: "#7C3AED" },
  Dart: { dark: "#2DD4BF", light: "#0D9488" },
  Python: { dark: "#FBBF24", light: "#D97706" },
  Java: { dark: "#FB923C", light: "#EA580C" },
  JavaScript: { dark: "#FACC15", light: "#CA8A04" },
  CSS: { dark: "#F472B6", light: "#DB2777" },
  HTML: { dark: "#FB7185", light: "#E11D48" },
  PLpgSQL: { dark: "#60A5FA", light: "#2563EB" },
  "C++": { dark: "#818CF8", light: "#4F46E5" },
  CMake: { dark: "#94A3B8", light: "#64748B" },
  Shell: { dark: "#4ADE80", light: "#16A34A" },
  Other: { dark: "#64748B", light: "#94A3B8" },
};

const THEMES = {
  dark: {
    bgStart: "#060A14",
    bgEnd: "#0B1224",
    cardBg: "#0D1528",
    cardInner: "#0A1020",
    cardBorder: "#1E3354",
    accentBorder: "#22D3EE",
    ink: "#F1F5F9",
    sub: "#94A3B8",
    muted: "#64748B",
    gridLine: "#1A2942",
    dotColor: "#1E293B",
    glow1: "#22D3EE",
    glow2: "#818CF8",
    glow3: "#C084FC",
    glowOpacity: "0.18",
    pillBg: "#111E38",
    pillBorder: "#264069",
    pillText: "#BAE6FD",
    trackBg: "#17243D",
    badgeBg: "#0F2942",
    badgeBorder: "#1D4E72",
    badgeText: "#38BDF8",
    velLine: "#22D3EE",
    velFillTop: "#22D3EE",
    velFillBot: "#818CF8",
    cells: ["#111A2E", "#0E4A66", "#0891B2", "#6366F1", "#C084FC", "#E0F2FE"],
    titleGrad: ["#F8FAFC", "#7DD3FC", "#C4B5FD"],
  },
  light: {
    bgStart: "#F8FAFC",
    bgEnd: "#EEF2FF",
    cardBg: "#FFFFFF",
    cardInner: "#F8FAFC",
    cardBorder: "#CBD5E1",
    accentBorder: "#0284C7",
    ink: "#0F172A",
    sub: "#475569",
    muted: "#64748B",
    gridLine: "#E2E8F0",
    dotColor: "#CBD5E1",
    glow1: "#38BDF8",
    glow2: "#818CF8",
    glow3: "#C084FC",
    glowOpacity: "0.16",
    pillBg: "#F1F5F9",
    pillBorder: "#CBD5E1",
    pillText: "#0369A1",
    trackBg: "#E2E8F0",
    badgeBg: "#E0F2FE",
    badgeBorder: "#7DD3FC",
    badgeText: "#0369A1",
    velLine: "#0284C7",
    velFillTop: "#0EA5E9",
    velFillBot: "#6366F1",
    cells: ["#E2E8F0", "#BAE6FD", "#38BDF8", "#6366F1", "#9333EA", "#4F46E5"],
    titleGrad: ["#0F172A", "#0284C7", "#4F46E5"],
  },
};

function ghJson(endpoint) {
  const out = execFileSync("gh", ["api", endpoint], {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  return JSON.parse(out);
}

function ghWithHeaders(endpoint) {
  const raw = execFileSync("gh", ["api", "-i", endpoint], {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  const splitIdx = raw.indexOf("\r\n\r\n") >= 0 ? raw.indexOf("\r\n\r\n") : raw.indexOf("\n\n");
  const sepLen = raw.indexOf("\r\n\r\n") >= 0 ? 4 : 2;
  const headersText = splitIdx >= 0 ? raw.slice(0, splitIdx) : "";
  const bodyText = splitIdx >= 0 ? raw.slice(splitIdx + sepLen) : raw;
  const linkMatch = headersText.match(/^link:\s*(.+)$/im);
  const link = linkMatch ? linkMatch[1] : "";
  const data = JSON.parse(bodyText);
  return { data, link };
}

function parseLastPage(linkHeader) {
  if (!linkHeader) return null;
  const m = linkHeader.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/i);
  return m ? Number(m[1]) : null;
}

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatNumber(n) {
  return n.toLocaleString("en-US");
}

function formatBytesMB(bytes) {
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `~${mb.toFixed(1)} MB`;
  return `~${Math.round(bytes / 1024)} KB`;
}

function classifyCommit(messageFirstLine) {
  for (let i = 0; i < CATEGORY_DEFS.length - 1; i++) {
    if (CATEGORY_DEFS[i].re.test(messageFirstLine)) return CATEGORY_DEFS[i].key;
  }
  return "iter";
}

function toBjtDateParts(isoString) {
  const ms = Date.parse(isoString) + 8 * 3600_000;
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return {
    dateKey: `${year}-${month}-${day}`,
    hour: d.getUTCHours(),
    dayOfWeek: d.getUTCDay(),
    monthLabel: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
    ms,
  };
}

function addDaysKey(dateKey, delta) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function todayBjtKey() {
  return toBjtDateParts(new Date().toISOString()).dateKey;
}

function fetchAllOwnedRepos() {
  const repos = [];
  for (let page = 1; page <= 5; page++) {
    const batch = ghJson(`user/repos?affiliation=owner&per_page=100&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos;
}

function collectStats() {
  const user = ghJson(`users/${OWNER}`);
  const allRepos = fetchAllOwnedRepos();
  const originalRepos = allRepos.filter((r) => !r.fork && r.name.toLowerCase() !== OWNER.toLowerCase());
  const privateRepoNames = allRepos.filter((r) => r.private).map((r) => r.name);

  let publicStars = 0;
  let publicForks = 0;
  for (const r of originalRepos) {
    if (!r.private) {
      publicStars += Number(r.stargazers_count || 0);
      publicForks += Number(r.forks_count || 0);
    }
  }

  const langTotals = {};
  let totalLangBytes = 0;
  const commits = [];
  let totalCommitCount = 0;

  for (const repo of originalRepos) {
    try {
      const langs = ghJson(`repos/${OWNER}/${repo.name}/languages`);
      for (const [lang, bytes] of Object.entries(langs)) {
        const val = Number(bytes || 0);
        langTotals[lang] = (langTotals[lang] || 0) + val;
        totalLangBytes += val;
      }
    } catch {
      // 空仓库或语言统计不可用时跳过
    }

    let repoTotal = 0;
    try {
      for (let page = 1; page <= MAX_COMMIT_PAGES_PER_REPO; page++) {
        const { data, link } = ghWithHeaders(`repos/${OWNER}/${repo.name}/commits?per_page=100&page=${page}`);
        if (!Array.isArray(data) || data.length === 0) break;
        for (const item of data) {
          const msg = String(item?.commit?.message ?? "").split(/\r?\n/)[0].trim();
          const date = item?.commit?.author?.date || item?.commit?.committer?.date;
          if (date) commits.push({ date, msg });
        }
        if (page === 1) {
          const last = parseLastPage(link);
          if (last && last > MAX_COMMIT_PAGES_PER_REPO) {
            repoTotal = (last - 1) * 100 + 50;
          }
        }
        if (data.length < 100) {
          repoTotal = (page - 1) * 100 + data.length;
          break;
        }
        if (page === MAX_COMMIT_PAGES_PER_REPO && repoTotal === 0) {
          repoTotal = MAX_COMMIT_PAGES_PER_REPO * 100;
        }
      }
    } catch {
      // 空仓库可能返回 409
    }
    totalCommitCount += repoTotal;
  }

  const categoryCounts = Object.fromEntries(CATEGORY_DEFS.map((c) => [c.key, 0]));
  const dailyCounts = new Map();
  const rhythmCounts = { morning: 0, afternoon: 0, evening: 0, night: 0 };

  for (const c of commits) {
    const key = classifyCommit(c.msg);
    categoryCounts[key]++;
    const { dateKey, hour } = toBjtDateParts(c.date);
    dailyCounts.set(dateKey, (dailyCounts.get(dateKey) || 0) + 1);
    if (hour >= 6 && hour < 12) rhythmCounts.morning++;
    else if (hour >= 12 && hour < 18) rhythmCounts.afternoon++;
    else if (hour >= 18 && hour < 24) rhythmCounts.evening++;
    else rhythmCounts.night++;
  }

  const today = todayBjtKey();
  const totalDays = 26 * 7;
  // 对齐到本周六（或今天所在周的末尾），保证每列正好代表周日到周六
  const todayDow = toBjtDateParts(new Date().toISOString()).dayOfWeek;
  const startKey = addDaysKey(today, -(totalDays - 1 - (6 - todayDow)));

  const matrix = [];
  let activeDays = 0;
  let peakDay = 0;
  let bestStreak = 0;
  let curStreak = 0;
  let last26wTotal = 0;
  let last30dTotal = 0;
  const cutoff30 = addDaysKey(today, -29);

  for (let i = 0; i < totalDays; i++) {
    const key = addDaysKey(startKey, i);
    const future = key > today;
    const count = future ? 0 : (dailyCounts.get(key) || 0);
    if (!future) {
      last26wTotal += count;
      if (key >= cutoff30) last30dTotal += count;
      if (count > 0) {
        activeDays++;
        curStreak++;
        if (curStreak > bestStreak) bestStreak = curStreak;
      } else {
        curStreak = 0;
      }
      if (count > peakDay) peakDay = count;
    }
    matrix.push({ key, count, future, col: Math.floor(i / 7), row: i % 7 });
  }

  // 近 16 周每周提交总数
  const weekly = [];
  for (let col = 10; col < 26; col++) {
    const slice = matrix.filter((d) => d.col === col);
    const sum = slice.reduce((acc, d) => acc + d.count, 0);
    const firstDate = slice[0]?.key ?? today;
    weekly.push({ col, label: firstDate.slice(5), count: sum });
  }

  // 语言排名（Top 6 + Other）
  const sortedLangs = Object.entries(langTotals).sort((a, b) => b[1] - a[1]);
  const topLangs = sortedLangs.slice(0, 6).map(([name, bytes]) => ({
    name,
    bytes,
    pct: totalLangBytes > 0 ? (bytes / totalLangBytes) * 100 : 0,
  }));
  const otherBytes = sortedLangs.slice(6).reduce((acc, [, b]) => acc + b, 0);
  if (otherBytes > 0 && totalLangBytes > 0) {
    topLangs.push({ name: "Other", bytes: otherBytes, pct: (otherBytes / totalLangBytes) * 100 });
  }

  const createdYear = new Date(user.created_at).getUTCFullYear();
  const yearsOnGh = Math.max(1, new Date().getUTCFullYear() - createdYear);

  return {
    login: user.login,
    displayName: user.name || user.login,
    createdYear,
    yearsOnGh,
    publicStars,
    publicForks,
    originalRepoCount: originalRepos.length,
    totalCommitCount: Math.max(totalCommitCount, commits.length),
    sampledCommitCount: commits.length,
    categories: CATEGORY_DEFS.map((def) => ({
      ...def,
      count: categoryCounts[def.key],
      pct: commits.length > 0 ? (categoryCounts[def.key] / commits.length) * 100 : 0,
    })),
    rhythm: rhythmCounts,
    matrix,
    weekly,
    activeDays,
    bestStreak,
    peakDay,
    last26wTotal,
    last30dTotal,
    languages: topLangs,
    totalLangBytes,
    updatedAt: today,
    privateRepoNames,
  };
}

function buildSmoothPath(points) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function renderHeroSvg(stats, mode) {
  const t = THEMES[mode];
  const pills = [
    { label: "Kotlin · Compose", x: 36, w: 126 },
    { label: "TypeScript · Cloud", x: 170, w: 138 },
    { label: "Flutter · Dart", x: 316, w: 108 },
    { label: "AI & Media Tools", x: 432, w: 128 },
  ];
  const kpis = [
    { label: "OPEN SOURCE", val: `${stats.publicStars}+`, sub: "GitHub Stars", x: 632, y: 34, color: mode === "dark" ? "#FBBF24" : "#D97706" },
    { label: "TOTAL COMMITS", val: `${formatNumber(stats.totalCommitCount)}`, sub: "Public + Private", x: 786, y: 34, color: mode === "dark" ? "#22D3EE" : "#0284C7" },
    { label: "EXPERIENCE", val: `${stats.yearsOnGh}+ YRS`, sub: `Since ${stats.createdYear}`, x: 632, y: 118, color: mode === "dark" ? "#C084FC" : "#9333EA" },
    { label: "ORIGINAL REPOS", val: `${stats.originalRepoCount}`, sub: "Active & OSS", x: 786, y: 118, color: mode === "dark" ? "#34D399" : "#059669" },
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="220" viewBox="0 0 960 220" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="960" y2="220" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgStart}"/>
      <stop offset="100%" stop-color="${t.bgEnd}"/>
    </linearGradient>
    <linearGradient id="topBar" x1="0" y1="0" x2="960" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#22D3EE"/>
      <stop offset="50%" stop-color="#818CF8"/>
      <stop offset="100%" stop-color="#C084FC"/>
    </linearGradient>
    <linearGradient id="titleGrad" x1="36" y1="68" x2="430" y2="112" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.titleGrad[0]}"/>
      <stop offset="55%" stop-color="${t.titleGrad[1]}"/>
      <stop offset="100%" stop-color="${t.titleGrad[2]}"/>
    </linearGradient>
    <radialGradient id="aura1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(180 28) rotate(32) scale(360 160)">
      <stop stop-color="${t.glow1}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="1" stop-color="${t.glow1}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="aura2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(830 190) rotate(-20) scale(320 180)">
      <stop stop-color="${t.glow3}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="1" stop-color="${t.glow3}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1" fill="${t.dotColor}" opacity="${mode === "dark" ? "0.7" : "0.55"}"/>
    </pattern>
    <clipPath id="cardClip"><rect width="960" height="220" rx="18"/></clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="960" height="220" fill="url(#bg)"/>
    <rect width="960" height="220" fill="url(#grid)"/>
    <rect width="960" height="220" fill="url(#aura1)"/>
    <rect width="960" height="220" fill="url(#aura2)"/>
    <rect x="0" y="0" width="960" height="3" fill="url(#topBar)"/>

    <!-- 状态指示 -->
    <circle cx="44" cy="42" r="4" fill="#34D399">
      <animate attributeName="opacity" values="1;0.35;1" dur="2.2s" repeatCount="indefinite"/>
    </circle>
    <circle cx="44" cy="42" r="7" stroke="#34D399" stroke-opacity="0.45" stroke-width="1.2">
      <animate attributeName="r" values="5;10;5" dur="2.2s" repeatCount="indefinite"/>
      <animate attributeName="stroke-opacity" values="0.6;0;0.6" dur="2.2s" repeatCount="indefinite"/>
    </circle>
    <text x="58" y="46" fill="${t.badgeText}" font-family="${FONT_MONO}" font-size="11" font-weight="600" letter-spacing="1.4">ONLINE · BUILDING MOBILE, CLOUD &amp; AI</text>

    <!-- 主标题 -->
    <text x="36" y="102" fill="url(#titleGrad)" font-family="${FONT_SANS}" font-size="40" font-weight="800" letter-spacing="-0.8">${esc(stats.displayName)}</text>
    <text x="38" y="132" fill="${t.sub}" font-family="${FONT_MONO}" font-size="14" font-weight="500">@${esc(stats.login)}  ·  Mobile Architect · Full-Stack Engineer · AI Builder</text>

    <!-- 技能标签 -->
    ${pills.map((p) => `
    <g>
      <rect x="${p.x}" y="158" width="${p.w}" height="30" rx="15" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
      <text x="${p.x + p.w / 2}" y="177" text-anchor="middle" fill="${t.pillText}" font-family="${FONT_MONO}" font-size="11" font-weight="600">${esc(p.label)}</text>
    </g>`).join("")}

    <!-- 右侧 2x2 指标卡 -->
    ${kpis.map((k) => `
    <g>
      <rect x="${k.x}" y="${k.y}" width="140" height="72" rx="12" fill="${t.cardBg}" fill-opacity="${mode === "dark" ? "0.86" : "0.94"}" stroke="${t.cardBorder}" stroke-width="1"/>
      <rect x="${k.x + 14}" y="${k.y + 13}" width="18" height="3" rx="1.5" fill="${k.color}"/>
      <text x="${k.x + 38}" y="${k.y + 18}" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" letter-spacing="0.8">${esc(k.label)}</text>
      <text x="${k.x + 14}" y="${k.y + 46}" fill="${t.ink}" font-family="${FONT_SANS}" font-size="22" font-weight="800">${esc(k.val)}</text>
      <text x="${k.x + 14}" y="${k.y + 62}" fill="${t.sub}" font-family="${FONT_MONO}" font-size="10">${esc(k.sub)}</text>
    </g>`).join("")}
  </g>
  <rect x="0.5" y="0.5" width="959" height="219" rx="17.5" stroke="${t.cardBorder}" stroke-width="1"/>
</svg>`;
}

function renderTelemetrySvg(stats, mode) {
  const t = THEMES[mode];
  const cx = 132;
  const cy = 192;
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const gap = 3;

  let offset = 0;
  const donutArcs = stats.categories
    .filter((c) => c.count > 0)
    .map((c) => {
      const segLen = Math.max(2, (c.count / Math.max(1, stats.sampledCommitCount)) * circumference - gap);
      const color = c[mode];
      const arc = `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="20" stroke-linecap="butt" stroke-dasharray="${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      offset += (c.count / Math.max(1, stats.sampledCommitCount)) * circumference;
      return arc;
    })
    .join("\n    ");

  // 左侧 6 项图例
  const legendStartY = 104;
  const legendRowH = 34;
  const legendRows = stats.categories.map((c, idx) => {
    const y = legendStartY + idx * legendRowH;
    const color = c[mode];
    const barW = 190;
    const fillW = Math.max(c.count > 0 ? 4 : 0, (c.pct / 100) * barW);
    return `
    <g>
      <circle cx="256" cy="${y}" r="4.5" fill="${color}"/>
      <text x="268" y="${y + 4}" fill="${t.ink}" font-family="${FONT_SANS}" font-size="12" font-weight="600">${esc(c.label)}</text>
      <text x="366" y="${y + 4}" fill="${t.muted}" font-family="${FONT_SANS}" font-size="10.5">${esc(c.zh)}</text>
      <text x="448" y="${y + 4}" text-anchor="end" fill="${t.ink}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">${c.pct.toFixed(0)}%</text>
      <text x="478" y="${y + 4}" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="10">${c.count}</text>
      <rect x="268" y="${y + 11}" width="${barW}" height="5" rx="2.5" fill="${t.trackBg}"/>
      <rect x="268" y="${y + 11}" width="${fillW.toFixed(1)}" height="5" rx="2.5" fill="${color}"/>
    </g>`;
  }).join("");

  // 右上：16周波形图
  const chartX = 538;
  const chartY = 108;
  const chartW = 374;
  const chartH = 92;
  const maxWeekly = Math.max(1, ...stats.weekly.map((w) => w.count));
  const points = stats.weekly.map((w, i) => ({
    x: chartX + (i / Math.max(1, stats.weekly.length - 1)) * chartW,
    y: chartY + chartH - (w.count / maxWeekly) * (chartH - 14) - 4,
    count: w.count,
    label: w.label,
  }));
  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L ${(chartX + chartW).toFixed(1)} ${(chartY + chartH).toFixed(1)} L ${chartX.toFixed(1)} ${(chartY + chartH).toFixed(1)} Z`;
  const peakPoint = points.reduce((best, p) => (p.count >= best.count ? p : best), points[0]);
  const peakAnchor = peakPoint.x > chartX + chartW - 56 ? "end" : peakPoint.x < chartX + 44 ? "start" : "middle";

  // 右下：4 个编码时段
  const totalRhythm = Math.max(1, stats.rhythm.morning + stats.rhythm.afternoon + stats.rhythm.evening + stats.rhythm.night);
  const rhythmDefs = [
    { label: "Morning", range: "06-12", count: stats.rhythm.morning, color: mode === "dark" ? "#FBBF24" : "#D97706" },
    { label: "Afternoon", range: "12-18", count: stats.rhythm.afternoon, color: mode === "dark" ? "#22D3EE" : "#0284C7" },
    { label: "Evening", range: "18-24", count: stats.rhythm.evening, color: mode === "dark" ? "#C084FC" : "#9333EA" },
    { label: "Late Night", range: "00-06", count: stats.rhythm.night, color: mode === "dark" ? "#818CF8" : "#4F46E5" },
  ];
  const peakRhythm = rhythmDefs.reduce((best, r) => (r.count >= best.count ? r : best), rhythmDefs[0]);
  const rhythmRows = rhythmDefs.map((r, i) => {
    const y = 264 + i * 15;
    const pct = (r.count / totalRhythm) * 100;
    const isPeak = r.label === peakRhythm.label;
    const bw = 200;
    const fw = Math.max(r.count > 0 ? 4 : 0, (pct / 100) * bw);
    return `
    <g>
      <text x="536" y="${y + 4}" fill="${isPeak ? t.ink : t.sub}" font-family="${FONT_MONO}" font-size="10.5" font-weight="${isPeak ? "700" : "500"}">${r.label}</text>
      <text x="614" y="${y + 4}" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">${r.range}</text>
      <rect x="656" y="${y - 4}" width="${bw}" height="6.5" rx="3.25" fill="${t.trackBg}"/>
      <rect x="656" y="${y - 4}" width="${fw.toFixed(1)}" height="6.5" rx="3.25" fill="${r.color}" opacity="${isPeak ? "1" : "0.78"}"/>
      <text x="912" y="${y + 4}" text-anchor="end" fill="${isPeak ? r.color : t.sub}" font-family="${FONT_MONO}" font-size="10.5" font-weight="${isPeak ? "700" : "600"}">${pct.toFixed(0)}%</text>
    </g>`;
  }).join("");

  // 底部语言占比条
  const barX = 44;
  const barY = 368;
  const barTotalW = 872;
  let langCursor = barX;
  const langSegments = stats.languages.map((l, idx) => {
    const w = idx === stats.languages.length - 1
      ? Math.max(4, barX + barTotalW - langCursor)
      : Math.max(4, (l.pct / 100) * barTotalW);
    const color = (LANG_COLORS[l.name] || LANG_COLORS.Other)[mode];
    const seg = `<rect x="${langCursor.toFixed(1)}" y="${barY}" width="${w.toFixed(1)}" height="12" fill="${color}"/>`;
    langCursor += w;
    return seg;
  }).join("");

  const langLegend = stats.languages.map((l, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = 44 + col * 224;
    const y = 400 + row * 19;
    const color = (LANG_COLORS[l.name] || LANG_COLORS.Other)[mode];
    return `
    <g>
      <circle cx="${x + 4}" cy="${y - 3.5}" r="4" fill="${color}"/>
      <text x="${x + 15}" y="${y}" fill="${t.ink}" font-family="${FONT_SANS}" font-size="11.5" font-weight="600">${esc(l.name)}</text>
      <text x="${x + 166}" y="${y}" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="11">${l.pct.toFixed(1)}%</text>
    </g>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="444" viewBox="0 0 960 444" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="960" y2="444" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgStart}"/>
      <stop offset="100%" stop-color="${t.bgEnd}"/>
    </linearGradient>
    <linearGradient id="topBar" x1="0" y1="0" x2="960" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#22D3EE"/>
      <stop offset="50%" stop-color="#818CF8"/>
      <stop offset="100%" stop-color="#FB7185"/>
    </linearGradient>
    <linearGradient id="areaGrad" x1="0" y1="${chartY}" x2="0" y2="${chartY + chartH}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.velFillTop}" stop-opacity="${mode === "dark" ? "0.38" : "0.28"}"/>
      <stop offset="100%" stop-color="${t.velFillBot}" stop-opacity="0.02"/>
    </linearGradient>
    <clipPath id="cardClip"><rect width="960" height="444" rx="18"/></clipPath>
    <clipPath id="langClip"><rect x="${barX}" y="${barY}" width="${barTotalW}" height="12" rx="6"/></clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="960" height="444" fill="url(#bg)"/>
    <rect x="0" y="0" width="960" height="3" fill="url(#topBar)"/>

    <!-- 顶栏标题 -->
    <text x="28" y="34" fill="${t.ink}" font-family="${FONT_MONO}" font-size="12.5" font-weight="700" letter-spacing="1.2">CODE TELEMETRY  //  WHAT I&#39;VE BEEN SHIPPING</text>
    <rect x="594" y="17" width="194" height="24" rx="12" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>
    <text x="691" y="33" text-anchor="middle" fill="${t.badgeText}" font-family="${FONT_MONO}" font-size="10" font-weight="600">Public + Private · Anonymized</text>
    <text x="932" y="33" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="10.5">UTC+8 · ${stats.updatedAt}</text>

    <!-- 左侧面板：提交分类 -->
    <rect x="24" y="54" width="472" height="270" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
    <text x="44" y="79" fill="${t.sub}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="1">COMMIT BREAKDOWN · ${stats.sampledCommitCount} SAMPLED</text>

    <!-- 甜甜圈底环与扇区 -->
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${t.trackBg}" stroke-width="20"/>
    ${donutArcs}
    <text x="${cx}" y="${cy - 2}" text-anchor="middle" fill="${t.ink}" font-family="${FONT_SANS}" font-size="30" font-weight="800">${stats.totalCommitCount}</text>
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" fill="${t.muted}" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1.4">COMMITS</text>
    <text x="${cx}" y="303" text-anchor="middle" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">Conventional &amp; Semantic Mix</text>

    <!-- 分类图例 -->
    ${legendRows}

    <!-- 右侧面板：活跃波形 & 编码时段 -->
    <rect x="512" y="54" width="424" height="270" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
    <text x="536" y="79" fill="${t.sub}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="1">WEEKLY VELOCITY (16W)</text>
    <text x="912" y="79" text-anchor="end" fill="${t.velLine}" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">${stats.last30dTotal} in 30d</text>

    <!-- 网格虚线 -->
    <line x1="${chartX}" y1="${chartY}" x2="${chartX + chartW}" y2="${chartY}" stroke="${t.gridLine}" stroke-dasharray="3 4"/>
    <line x1="${chartX}" y1="${chartY + chartH / 2}" x2="${chartX + chartW}" y2="${chartY + chartH / 2}" stroke="${t.gridLine}" stroke-dasharray="3 4"/>
    <line x1="${chartX}" y1="${chartY + chartH}" x2="${chartX + chartW}" y2="${chartY + chartH}" stroke="${t.gridLine}"/>

    <path d="${areaPath}" fill="url(#areaGrad)"/>
    <path d="${linePath}" fill="none" stroke="${t.velLine}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>

    <!-- 峰值高亮 -->
    <circle cx="${peakPoint.x.toFixed(1)}" cy="${peakPoint.y.toFixed(1)}" r="7" fill="${t.velLine}" fill-opacity="0.22"/>
    <circle cx="${peakPoint.x.toFixed(1)}" cy="${peakPoint.y.toFixed(1)}" r="3.5" fill="${t.cardBg}" stroke="${t.velLine}" stroke-width="2"/>
    <text x="${peakPoint.x.toFixed(1)}" y="${Math.max(96, peakPoint.y - 10).toFixed(1)}" text-anchor="${peakAnchor}" fill="${t.ink}" font-family="${FONT_MONO}" font-size="9.5" font-weight="700">PEAK ${peakPoint.count}</text>

    <text x="${chartX}" y="${chartY + chartH + 14}" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9">${stats.weekly[0]?.label ?? ""}</text>
    <text x="${chartX + chartW / 2}" y="${chartY + chartH + 14}" text-anchor="middle" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9">${stats.weekly[Math.floor(stats.weekly.length / 2)]?.label ?? ""}</text>
    <text x="${chartX + chartW}" y="${chartY + chartH + 14}" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9">NOW</text>

    <!-- 分隔线 -->
    <line x1="536" y1="226" x2="912" y2="226" stroke="${t.gridLine}"/>
    <text x="536" y="246" fill="${t.sub}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="1">CODING RHYTHM (UTC+8)</text>
    <text x="912" y="246" text-anchor="end" fill="${peakRhythm.color}" font-family="${FONT_MONO}" font-size="10" font-weight="600">Peak: ${peakRhythm.label}</text>
    ${rhythmRows}

    <!-- 底部语言光谱 -->
    <rect x="24" y="338" width="912" height="90" rx="14" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
    <text x="44" y="359" fill="${t.sub}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="1">LANGUAGE SPECTRUM  ·  ALL ORIGINAL REPOS</text>
    <text x="916" y="359" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="10">${formatBytesMB(stats.totalLangBytes)} source code</text>
    <rect x="${barX}" y="${barY}" width="${barTotalW}" height="12" rx="6" fill="${t.trackBg}"/>
    <g clip-path="url(#langClip)">${langSegments}</g>
    ${langLegend}
  </g>
  <rect x="0.5" y="0.5" width="959" height="443" rx="17.5" stroke="${t.cardBorder}" stroke-width="1"/>
</svg>`;
}

function renderMatrixSvg(stats, mode) {
  const t = THEMES[mode];
  const cols = 26;
  const rows = 7;
  const cell = 14;
  const gap = 5;
  const gridX = 114;
  const gridY = 74;

  const maxCount = Math.max(1, ...stats.matrix.map((d) => d.count));
  const levelOf = (count) => {
    if (count <= 0) return 0;
    const ratio = count / maxCount;
    if (ratio <= 0.2) return 1;
    if (ratio <= 0.45) return 2;
    if (ratio <= 0.7) return 3;
    if (ratio <= 0.9) return 4;
    return 5;
  };

  const monthLabels = [];
  let prevMonth = "";
  let lastLabelCol = -3;
  for (let col = 0; col < cols; col++) {
    const first = stats.matrix.find((d) => d.col === col && d.row === 0);
    if (!first) continue;
    const m = toBjtDateParts(`${first.key}T00:00:00Z`).monthLabel;
    if (m !== prevMonth && col < cols - 1 && col - lastLabelCol >= 2) {
      monthLabels.push(`<text x="${gridX + col * (cell + gap)}" y="64" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">${esc(m)}</text>`);
      prevMonth = m;
      lastLabelCol = col;
    }
  }

  const cellsSvg = stats.matrix.map((d) => {
    if (d.future) return "";
    const x = gridX + d.col * (cell + gap);
    const y = gridY + d.row * (cell + gap);
    const lv = levelOf(d.count);
    const fill = t.cells[lv];
    const stroke = lv >= 4 && mode === "dark" ? ` stroke="${t.glow1}" stroke-opacity="0.35" stroke-width="0.6"` : "";
    return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3.2" fill="${fill}"${stroke}/>`;
  }).join("");

  const kpiX = 636;
  const statChips = [
    { label: "26W COMMITS", value: `${stats.last26wTotal}`, y: 78, color: mode === "dark" ? "#22D3EE" : "#0284C7" },
    { label: "ACTIVE DAYS", value: `${stats.activeDays} d`, y: 122, color: mode === "dark" ? "#34D399" : "#059669" },
    { label: "BEST STREAK", value: `${stats.bestStreak} d`, y: 166, color: mode === "dark" ? "#C084FC" : "#9333EA" },
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="248" viewBox="0 0 960 248" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="960" y2="248" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgStart}"/>
      <stop offset="100%" stop-color="${t.bgEnd}"/>
    </linearGradient>
    <linearGradient id="topBar" x1="0" y1="0" x2="960" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34D399"/>
      <stop offset="50%" stop-color="#22D3EE"/>
      <stop offset="100%" stop-color="#C084FC"/>
    </linearGradient>
    <clipPath id="cardClip"><rect width="960" height="248" rx="18"/></clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect width="960" height="248" fill="url(#bg)"/>
    <rect x="0" y="0" width="960" height="3" fill="url(#topBar)"/>

    <text x="28" y="34" fill="${t.ink}" font-family="${FONT_MONO}" font-size="12.5" font-weight="700" letter-spacing="1.2">CONTRIBUTION MATRIX  //  LAST 26 WEEKS</text>
    <text x="932" y="34" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="10.5">Peak Day: ${stats.peakDay} commits</text>

    <!-- 左侧星期标签 -->
    <text x="102" y="${gridY + 1 * (cell + gap) + 11}" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">Mon</text>
    <text x="102" y="${gridY + 3 * (cell + gap) + 11}" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">Wed</text>
    <text x="102" y="${gridY + 5 * (cell + gap) + 11}" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">Fri</text>

    ${monthLabels.join("\n    ")}
    ${cellsSvg}

    <!-- 底部色阶图例 -->
    <text x="${gridX}" y="226" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">Aggregated across public &amp; anonymized private repos</text>
    <text x="488" y="226" text-anchor="end" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">Less</text>
    ${t.cells.map((c, i) => `<rect x="${496 + i * 15}" y="217" width="11" height="11" rx="2.5" fill="${c}"/>`).join("")}
    <text x="590" y="226" fill="${t.muted}" font-family="${FONT_MONO}" font-size="9.5">More</text>

    <!-- 右侧 3 张指标条 -->
    ${statChips.map((s) => `
    <g>
      <rect x="${kpiX}" y="${s.y}" width="296" height="36" rx="10" fill="${t.cardBg}" stroke="${t.cardBorder}" stroke-width="1"/>
      <rect x="${kpiX + 12}" y="${s.y + 10}" width="3.5" height="16" rx="1.75" fill="${s.color}"/>
      <text x="${kpiX + 26}" y="${s.y + 22}" fill="${t.sub}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="0.8">${esc(s.label)}</text>
      <text x="${kpiX + 280}" y="${s.y + 23}" text-anchor="end" fill="${t.ink}" font-family="${FONT_SANS}" font-size="16" font-weight="800">${esc(s.value)}</text>
    </g>`).join("")}
  </g>
  <rect x="0.5" y="0.5" width="959" height="247" rx="17.5" stroke="${t.cardBorder}" stroke-width="1"/>
</svg>`;
}

function assertSanitized(privateRepoNames, filePaths) {
  const extra = (process.env.SANITIZE_EXTRA_WORDS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const forbidden = [
    ...privateRepoNames.filter((n) => n && n.length >= 3).map((n) => n.toLowerCase()),
    ...extra,
  ];
  for (const fp of filePaths) {
    if (!existsSync(fp)) continue;
    const content = readFileSync(fp, "utf8").toLowerCase();
    for (const token of forbidden) {
      if (content.includes(token)) {
        throw new Error(`隐私脱敏校验失败：文件 ${path.basename(fp)} 命中敏感词，已中止输出`);
      }
    }
  }
}

function main() {
  mkdirSync(ASSETS, { recursive: true });
  const stats = collectStats();

  const outputs = [
    ["hero-dark.svg", renderHeroSvg(stats, "dark")],
    ["hero-light.svg", renderHeroSvg(stats, "light")],
    ["commit-telemetry-dark.svg", renderTelemetrySvg(stats, "dark")],
    ["commit-telemetry-light.svg", renderTelemetrySvg(stats, "light")],
    ["activity-matrix-dark.svg", renderMatrixSvg(stats, "dark")],
    ["activity-matrix-light.svg", renderMatrixSvg(stats, "light")],
  ];

  const writtenPaths = [];
  for (const [name, svg] of outputs) {
    const target = path.join(ASSETS, name);
    writeFileSync(target, svg, "utf8");
    writtenPaths.push(target);
  }

  assertSanitized(stats.privateRepoNames, [...writtenPaths, README_PATH]);

  console.log("SVG 统计看板生成完毕（已通过脱敏校验）：");
  console.log(`- 原创仓库数: ${stats.originalRepoCount}`);
  console.log(`- 公开 Stars: ${stats.publicStars}`);
  console.log(`- 累计提交数: ${stats.totalCommitCount} (采样分类: ${stats.sampledCommitCount})`);
  console.log(`- 近 26 周活跃天数: ${stats.activeDays} 天 | 最长连续: ${stats.bestStreak} 天 | 峰值单日: ${stats.peakDay}`);
  console.log(`- 提交分类: ${stats.categories.map((c) => `${c.zh} ${c.count}(${c.pct.toFixed(0)}%)`).join(" / ")}`);
  console.log(`- 主要语言: ${stats.languages.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(" / ")}`);
}

main();
