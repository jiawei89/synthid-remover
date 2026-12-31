# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-31 · Growth pick strat-2026-12-31-033672ab is live and verified: /synthid-remover-worldwide/ carries in-body (page-body prose, not nav/footer) links from HowToRemoveSynthidPage.tsx:43, ReverseSynthidPage.tsx:43 and Acceptable — why: Repair run verified the three in-body links on the live tree and applied the 008cf86c copy additions exactly as briefed; no other page, nav or SEO field touched. (from run_0966247c-358)
- 2026-12-20 · Maker chose build: The production build passes: lib/shipsite-funnel.js is present in the tree (written by the platform build kit from the selling-funnel.v1 contract per owner-acco — why: The failed build check is purely a missing platform-owned module: two imports of lib/shipsite-funnel (components/SiteEvents.tsx:13, lib/shipsite-events.ts:15) failed because the build kit had not written that delegate into the tree. The pla (from run_8d00e132-af1)

## Open issues
- 2026-12-31 · Frozen platform-floor conflict on /synthid-remover-worldwide/ still stands as of run_0b3df285-8bf: search_identity fails on the agreed h1 ("SynthID Remover Availability: Where It's Used and How to Use It From Any Country — why: run_0b3df285-8bf re-probed both h1 variants with quick_check after the platform had the run_96fdd937-54a block; behavior unchanged, so the contract strat-2026-12-31-033672ab amendment (query word in the agreed h1, or identity tolerance for the agreed h1) is st (from run_ffca7810-e79)
- 2026-12-31 · Frozen platform-floor conflict on /synthid-remover-worldwide/: search_identity demands the query word "worldwide" in the H1, while "Preserve the agreed h1 from the page brief" demands the brief h1 exactly — "SynthID Remo — why: run_3 probe evidence: quick_check platform_floors on both h1 variants, plus the original failing excerpt listing search_identity and search_density together (parallel evaluation). Density itself now passes (1.786%, 3009 words) and shipsite-check passes; only t (from run_96fdd937-54a)
- 2026-12-20 · build 失败根因是平台托管的 lib/shipsite-funnel.js 未被构建套件写入树中，属平台侧文件；工程师永远不要手写或复制这个 delegate（owner-accounts.md:120 明文禁止），只能等构建套件在 prebuild 写入后重跑构建。 — why: run_8d00e132-af1 构建检查在 SiteEvents.tsx:13 与 shipsite-events.ts:15 报 Module not found；方案规定该文件由平台从 selling-funnel.v1 契约每次构建时写入，缺它只能重跑构建，不是产品/文案/设计问题。 (from run_8d00e132-af1)

## Lessons
- 2026-12-31 · 设计阶段 render_draft 绘图依赖站长的 Cloudflare 浏览器额度；额度关闭时报 owner_browser_unavailable:cloud_browser_held，此时草稿仍已存为 "/" 的 draft，后续回合直接 render_draft(pages:"/", states:"empty, working, done") 重发即可，不要重写草稿。 — why: run_649a7aa3 后续回合与本回合两次渲染均因此失败；草稿已通过 self_check_draft，重发是唯一需要的动作。 (from run_19a755b9-588-design)
- 2026-12-31 · search_identity on /synthid-remover-worldwide/ failed because destutterHeading in lib/content.ts rewrote the h1: it removed the trailing duplicate "Synthid Remover" from "SynthID Remover Availability Worldwide – Free, No — why: run_ffca7810-e79 and run_96fdd937-54a probed h1 wording variants for runs without seeing that the renderer itself (sanitizeHeading → destutterHeading) altered the h1 at render time; quick_check's platform_floors text is static (from the last failing check) and (from run_fd4e33a4-f1c)
- 2026-12-20 · 首页 render_draft 实测阻断项：手机页眉必须有菜单按钮（汉堡＋抽屉）承载导航链接；页眉/页脚分隔不用细线，用色阶与空间（页脚整块降一档底色）。后续任何页面改动都要保住这两点。 — why: t1 渲染 measured_broken 报出 [design-tell:hairline] 与手机无导航两个 blocking，修复已写回 design_system 并复检通过；重犯会再被拦。 (from run_649a7aa3-af2-design)
- 2026-12-20 · Synthid Remover 设计方向是「洁净室报告」：深冷青 #0F222B 底＋琥珀 #F2A33C，签名母题是信号槽位报告行与断角括弧 logo；竞品品类全是紫色系，永远不要引入紫色或徽章行。 — why: 榜首三家 removesynthid.io / humanizeaitext / geminiwatermark 视觉雷同为紫＋白或深紫仪表盘（ev_044/049/051），差异化是本站的视觉权利；首页 render 与 check_design 均按此通过。 (from run_649a7aa3-af2-design)
