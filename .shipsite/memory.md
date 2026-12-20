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
- 2026-12-20 · Maker chose build: The production build passes: lib/shipsite-funnel.js is present in the tree (written by the platform build kit from the selling-funnel.v1 contract per owner-acco — why: The failed build check is purely a missing platform-owned module: two imports of lib/shipsite-funnel (components/SiteEvents.tsx:13, lib/shipsite-events.ts:15) failed because the build kit had not written that delegate into the tree. The pla (from run_8d00e132-af1)

## Open issues
- 2026-12-20 · build 失败根因是平台托管的 lib/shipsite-funnel.js 未被构建套件写入树中，属平台侧文件；工程师永远不要手写或复制这个 delegate（owner-accounts.md:120 明文禁止），只能等构建套件在 prebuild 写入后重跑构建。 — why: run_8d00e132-af1 构建检查在 SiteEvents.tsx:13 与 shipsite-events.ts:15 报 Module not found；方案规定该文件由平台从 selling-funnel.v1 契约每次构建时写入，缺它只能重跑构建，不是产品/文案/设计问题。 (from run_8d00e132-af1)

## Lessons
- 2026-12-20 · 首页 render_draft 实测阻断项：手机页眉必须有菜单按钮（汉堡＋抽屉）承载导航链接；页眉/页脚分隔不用细线，用色阶与空间（页脚整块降一档底色）。后续任何页面改动都要保住这两点。 — why: t1 渲染 measured_broken 报出 [design-tell:hairline] 与手机无导航两个 blocking，修复已写回 design_system 并复检通过；重犯会再被拦。 (from run_649a7aa3-af2-design)
- 2026-12-20 · Synthid Remover 设计方向是「洁净室报告」：深冷青 #0F222B 底＋琥珀 #F2A33C，签名母题是信号槽位报告行与断角括弧 logo；竞品品类全是紫色系，永远不要引入紫色或徽章行。 — why: 榜首三家 removesynthid.io / humanizeaitext / geminiwatermark 视觉雷同为紫＋白或深紫仪表盘（ev_044/049/051），差异化是本站的视觉权利；首页 render 与 check_design 均按此通过。 (from run_649a7aa3-af2-design)
