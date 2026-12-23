# wingdever.github.io

个人主页与博客，基于 Astro，部署在 GitHub Pages。

## 本地开发

需要 Node.js 22.23.4 及以上。

```bash
npm ci
npm run dev
```

浏览器打开 `http://localhost:4321`，按 `q` 停止服务。

生成简历 PDF 与自检：

```bash
npm run resume:pdf   # 本地生成两页版与单页 ATS 版 PDF；CI 发布到 GitHub Release
npm run ats:check    # 对 data/target-jd.md 做关键词、板块、日期、结果词检查
```

## 改主页信息

站点信息和简历内容集中在 `src/consts.ts`：姓名、职业、简介、联系方式，以及教育、技能、工作经历、项目经历、自我评价。改这个文件即可更新主页与在线简历。

站点地址在 `astro.config.mjs` 的 `site` 字段，当前为 `https://wingdever.github.io`。

## 写文章

在 `src/content/blog/` 下新建 `.md` 文件：

```markdown
---
title: 文章标题
description: 一句话摘要，显示在列表页和分享卡片上。
pubDate: 2026-11-24
tags: [notes, astro]
---

正文写在这里，使用 Markdown。
```

`pubDate` 决定排序，`tags` 决定出现在哪些标签页。保存后本地实时预览。

## 发布

```bash
git add .
git commit -m "更新内容"
git push
```

推送后 GitHub Actions 自动构建并部署。首次使用需在仓库 **Settings → Pages → Build and deployment** 里把 Source 设为 **GitHub Actions**。

简历 PDF 不入库：在 Actions 手动运行 `Resume PDF Release` 或打 `resume-*` tag，会生成两份 PDF 并更新 tag `resume` 的 Release，页面下载链接指向该 Release。

## 目录结构

```text
src/
  consts.ts              站点信息（你要改的主要文件）
  content/blog/          博客文章（Markdown）
  pages/                 页面：主页、在线简历、博客、关于、标签
  components/            页头、页脚、SEO 等组件
  layouts/BlogPost.astro 文章页布局
  styles/global.css      极简主题样式
.github/workflows/       自动部署配置
docs/                    站点与求职资产规划
```

## 规划

简历与项目后续优化清单已发布为页面 `/plan`，正文在 `src/content/plan/roadmap.md`。
