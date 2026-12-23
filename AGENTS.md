# AGENTS.md

给在本仓库里干活的 AI 协作者看的说明。人也可以看，重点是「别踩坑、别写错文案」。

## 这个项目是什么

个人站点，Astro 构建，部署在 GitHub Pages：<https://wingdever.github.io>。

它同时是一份求职资产，不只是博客：

- `/` 首页：流水线叙事、四个支撑件、五项指标口径、通往在线简历的入口
- `/resume` 在线简历：Agent 方向完整简历，含教育、技能、工作经历、项目经历、空窗期说明
- `/plan` 后续规划页（内容来自 `src/content/plan/`）
- `/embedded` 附件下载页：本科应届简历、路由器方向简历
- `/blog` 技术文章，Pagefind 全文搜索

## 环境与命令

要求 Node >= 22.23.4（当前验证版本 v22.23.4，npm 10.9.9）。

```bash
npm ci                                   # 首次安装；国内慢可加 --registry=https://registry.npmmirror.com
npm run dev                              # 开发服务器，http://localhost:4321
npm run build                            # astro build + pagefind 索引，产物在 dist/
npm run preview                          # 预览构建产物
npm run resume:pdf                       # 从 consts.ts 生成两份 PDF（两页版 / 单页 ATS 版）
npm run ats:check                        # 构建 + 简历自检（关键词覆盖、板块、日期、结果词）
```

开发服务器用后台模式启动：`astro dev --background`，用 `astro dev status / stop / logs` 管理。

**改完必须 `npm run build` 通过再提交。** 构建失败通常是 frontmatter 或内容集合 schema 不匹配。

## 目录地图

| 路径 | 作用 |
|---|---|
| `src/consts.ts` | 站点信息与简历文案的唯一来源，含 `WEAKNESSES`、`SELF_EVALUATION` |
| `src/pages/index.astro` | 首页：流水线叙事与在线简历入口 |
| `src/pages/resume/index.astro` | 在线简历，含「关于空窗期」区块的渲染与样式 |
| `src/content/plan/roadmap.md` | 规划页正文的唯一来源，frontmatter 为 `title` / `description` / `updatedDate` |
| `src/content.config.ts` | 内容集合定义：`blog`、`plan` |
| `src/pages/plan.astro` | 规划页渲染 |
| `src/pages/embedded.astro` | 嵌入式软件工程师简历 |
| `src/pages/resume/print.astro` / `ats.astro` | 打印页：中文两页版 / 单页 ATS 版 |
| `src/components/ResumePrint.astro` | 打印页组件，带 `mode` 参数 |
| `src/pages/resume.json.ts` | 生成 `/resume.json`（JSON Resume 结构） |
| `data/target-jd.md` | 目标岗位 JD 样例，供 `ats:check` 对齐 |
| `scripts/build-resume-pdf.mjs` | 构建 → preview → Chromium 打印 PDF |
| `scripts/ats-check.mjs` | 确定性自检，不调模型 |
| `.github/workflows/resume-release.yml` | 生成简历 PDF 并发布到 GitHub Release（tag `resume`） |
| `docs/简历优化规划.md` | 规划说明，指向 `/plan` 页 |
| `reference/` | 第三方简历仓库参考，**已 gitignore，不入库、不部署** |

改文案先改 `consts.ts`，不要在页面里硬编码；改规划先改 `roadmap.md`，不要动 `plan.astro` 的结构。

## 写作规则（比排版重要）

1. **不编造**。公司、时间、指标、技能都不能凭空出现。没有数字就写清处理量、输入输出和结果。
2. **每条要点写成「动作 + 对象 + 结果」**，结果是可量化的：处理了多少文件、直通率多少、人工介入率降到多少、省了多少工时。
3. **不堆技术名词，不用 AI 腔**。中文黑名单：赋能、抓手、闭环、深度赋能、全方位、最佳实践。英文黑名单：spearheaded、leveraged、robust、scalable、holistic、impactful。
4. **对标 JD**。headline 直接写目标岗位名（Agent 开发工程师）；JD 里高频出现的词，替换掉简历里的同义说法。
5. **板块名用通用词**，日期统一 `YYYY.MM`，不要混写「2026 年 3 月」和「2026.03」。
6. 劣势部分只陈述事实：2024.01 之后空窗，原因是想转行做路由器、手里有积蓄、没急着找，结论是「就一直没找了」。不要写「团队协作需要重新适应」这类自我贬低又无证据的话。

## ATS 相关的硬约束（从 reference 仓库的代码里得出）

机器读简历和 HR 扫简历是两套逻辑，两条都要满足。

**评分权重**（Resume-Matcher 的确定性算法，不调用 LLM）：关键词覆盖 40%、技能重叠 20%、职位名匹配 15%、板块完整 15%、日期格式一致 10%。

- 职位名出现在 headline 才算满分，只在 summary 得 75，仅有词重叠得 50。
- 解析器靠「整行 + 加粗或全大写 + 通用板块词（experience / education / project / skill）」识别板块，创意标题会被当成正文。
- 日期格式混写会让解析器把工作年限算错。

**两条出口**：国内中小公司可接受两页 + 照片 + 劣势说明；投海外或大厂另出一版单页、无照片、去掉劣势段的 PDF。

## 发布流程

远端是 `git@github.com:wingdever/wingdever.github.io.git`，仓库内已配置：

```bash
core.sshCommand = ssh -i /home/user/.ssh/id_ed25519_wingdever -o IdentitiesOnly=yes
```

推送后等 Pages 构建（`.github/workflows/deploy.yml`），再验证线上地址返回 200，不要只凭 push 成功就宣布完成。

简历 PDF 不入库，由 `.github/workflows/resume-release.yml` 生成并发布到固定 tag `resume` 的 Release。改完简历文案后，在 Actions 手动运行 `Resume PDF Release` 或打 `resume-*` tag 更新 Release，页面下载直链来自 `src/consts.ts` 的 `RESUME_RELEASE_BASE`。

提交信息用中文单行，说明改了什么，例如「规划：补 Agent 落地场景数据」。

## 这个仓库当前的方向

规划页定的方向是**一条信息处理流水线**：文档进来 → 抽取字段 → 分类分拣 → 人工只处理异常。做法上规则兜底、模型提质，评分必须可复算；做完开源，给真实用户用，用反馈迭代。不是堆技术栈，也不是把技术博客当简历。

## 当前待办

- 规划页补上 Agent 真实落地场景的数据（文档抽取为第一大用途等）

## Astro 文档

完整文档：<https://docs.astro.build>

动相关功能前先看对应指南：

- [路由与动态页面](https://docs.astro.build/en/guides/routing/)
- [组件](https://docs.astro.build/en/basics/astro-components/)
- [内容集合](https://docs.astro.build/en/guides/content-collections/)
- [样式](https://docs.astro.build/en/guides/styling/)
- [多语言](https://docs.astro.build/en/guides/internationalization/)
