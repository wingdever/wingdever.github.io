#!/usr/bin/env node
// 简历自检：确定性规则，不调模型。评分思路参考 Resume-Matcher 的 ATS 拆分。
// 用法：astro build && node scripts/ats-check.mjs [dist/resume.json] [data/target-jd.md]
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const resumePath = resolve(root, process.argv[2] || 'dist/resume.json');
const jdPath = resolve(root, process.argv[3] || 'data/target-jd.md');

const WEIGHTS = { keyword: 0.4, skills: 0.2, title: 0.15, sections: 0.15, dates: 0.1 };

// 常见能力词：先看 JD 里出现了哪些，再看简历覆盖了哪些
const VOCAB = [
	'agent', 'rag', 'mcp', 'python', 'typescript', 'javascript', 'node.js',
	'工具调用', '任务编排', '会话', '上下文', '检索', '向量', 'embedding',
	'文档解析', '切分', '提示词', 'prompt', 'function calling', '测试',
	'日志', '可观测', '成本', '人工复核', '兜底', '可追溯', '迭代',
	'数据库', '接口', '架构设计', '多轮', '评估', '监控',
];

const DATE_RE = /^(19|20)\d{2}-(0[1-9]|1[0-2])$/;

const flatten = (value) =>
	typeof value === 'string'
		? value
		: Array.isArray(value)
			? value.map(flatten).join(' ')
			: value && typeof value === 'object'
				? Object.values(value).map(flatten).join(' ')
				: '';

function requiredKeywords(jd) {
	const lower = jd.toLowerCase();
	return VOCAB.filter((term) => lower.includes(term));
}

function checkDates(resume) {
	const dates = [];
	for (const entry of [...(resume.work || []), ...(resume.education || [])]) {
		if (entry.startDate) dates.push(entry.startDate);
		if (entry.endDate) dates.push(entry.endDate);
	}
	return { total: dates.length, bad: dates.filter((d) => !DATE_RE.test(d)) };
}

function checkSections(resume) {
	const missing = [];
	if (!resume.basics?.name) missing.push('姓名');
	if (!resume.basics?.label) missing.push('职位名');
	if (!resume.basics?.summary) missing.push('概要');
	if (!(resume.work || []).length) missing.push('工作经历');
	if (!(resume.projects || []).length) missing.push('项目经历');
	if (!(resume.education || []).length) missing.push('教育');
	if (!(resume.skills || []).length) missing.push('技能');
	return missing;
}

function bulletStats(resume) {
	const bullets = [
		...(resume.work || []).flatMap((w) => w.highlights || []),
		...(resume.projects || []).flatMap((p) => p.highlights || []),
	];
	const withResult = bullets.filter((b) => /\d|%|从|降到|提升|减少|篇|个|条|次|秒|分钟|率/.test(b));
	return { total: bullets.length, withResult: withResult.length };
}

const resume = JSON.parse(await readFile(resumePath, 'utf8'));
const jd = await readFile(jdPath, 'utf8');
const resumeText = flatten(resume).toLowerCase();
const jdText = jd.toLowerCase();

const required = requiredKeywords(jd);
const covered = required.filter((term) => resumeText.includes(term));
const missingWords = required.filter((term) => !covered.includes(term));
const keywordScore = required.length ? covered.length / required.length : 1;

const skillsText = (resume.skills || []).map((s) => `${s.name || ''} ${(s.keywords || []).join(' ')}`).join(' ').toLowerCase();
const skillCovered = required.filter((term) => skillsText.includes(term));
const skillScore = required.length ? skillCovered.length / required.length : 1;

const titleScore = (resume.basics?.label || '').includes('Agent') ? 1 : 0.5;

const missingSections = checkSections(resume);
const sectionScore = 1 - missingSections.length / 7;

const dateCheck = checkDates(resume);
const dateScore = dateCheck.total ? 1 - dateCheck.bad.length / dateCheck.total : 1;

const bullets = bulletStats(resume);
const bulletRatio = bullets.total ? bullets.withResult / bullets.total : 1;

const score =
	keywordScore * WEIGHTS.keyword +
	skillScore * WEIGHTS.skills +
	titleScore * WEIGHTS.title +
	sectionScore * WEIGHTS.sections +
	dateScore * WEIGHTS.dates;

console.log(`简历自检：目标 JD ${jdPath.replace(root + '/', '')}`);
console.log(`综合分 ${(score * 100).toFixed(1)} / 100`);
console.log('');
console.log(`关键词覆盖 ${(keywordScore * 100).toFixed(1)}% （${covered.length}/${required.length}）`);
if (missingWords.length) console.log(`  未覆盖：${missingWords.join('、')}`);
console.log(`技能段覆盖 ${(skillScore * 100).toFixed(1)}% （${skillCovered.length}/${required.length}）`);
console.log(`职位名匹配 ${(titleScore * 100).toFixed(0)}%`);
console.log(`板块完整 ${(sectionScore * 100).toFixed(1)}%${missingSections.length ? `（缺：${missingSections.join('、')}）` : ''}`);
console.log(`日期格式一致 ${(dateScore * 100).toFixed(1)}%${dateCheck.bad.length ? `（异常：${dateCheck.bad.join('、')}）` : ''}`);
console.log(`要点带结果 ${(bulletRatio * 100).toFixed(1)}%（${bullets.withResult}/${bullets.total} 条含数字或结果词）`);

if (missingSections.length || dateCheck.bad.length) {
	console.log('\n存在硬性问题（板块缺失或日期格式不一致），退出码 1。');
	process.exit(1);
}
