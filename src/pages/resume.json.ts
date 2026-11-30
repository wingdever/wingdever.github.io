import type { APIRoute } from 'astro';
import {
	AGENT_RELATED_STUDIES,
	AUTHOR,
	EDUCATION,
	EXPERIENCE,
	INTRO,
	JOB_TITLE,
	LOCATION,
	PROJECTS,
	SELF_EVALUATION,
	SITE_DESCRIPTION,
	SKILLS,
	SOCIAL_LINKS,
	TARGET,
	WEAKNESSES,
	WEAKNESS_TIMELINE,
} from '../consts';

// 机器可读的简历（JSON Resume 结构为主，补几个自定义字段），由 consts.ts 生成
export const GET: APIRoute = () => {
	const payload = {
		$schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
		basics: {
			name: AUTHOR,
			label: JOB_TITLE,
			summary: INTRO,
			url: 'https://wingdever.github.io',
			profiles: SOCIAL_LINKS.filter((link) => link.label === 'GitHub').map((link) => ({
				network: 'GitHub',
				username: 'wingdever',
				url: link.href,
			})),
			location: { city: LOCATION, countryCode: 'CN' },
		},
		work: EXPERIENCE.map((job) => ({
			name: job.company,
			position: job.role,
			startDate: job.period.split('—')[0]?.trim().replace('.', '-'),
			endDate: job.period.split('—')[1]?.trim().replace('.', '-'),
			highlights: job.points,
		})),
		projects: PROJECTS.map((project) => ({
			name: project.title,
			url: project.href,
			keywords: project.tech.split(' / '),
			highlights: project.points,
		})),
		education: [
			{
				institution: EDUCATION.school,
				studyType: '本科',
				area: '电子信息工程',
				startDate: EDUCATION.period.split('—')[0]?.trim().replace('.', '-'),
				endDate: EDUCATION.period.split('—')[1]?.trim().replace('.', '-'),
				courses: EDUCATION.courses.split('、'),
			},
		],
		skills: SKILLS.map((skill) => ({
			name: skill.title,
			keywords: skill.detail.split('；').map((item) => item.trim()).filter(Boolean),
		})),
		// 以下为本站自定义字段
		meta: {
			site: 'https://wingdever.github.io',
			description: SITE_DESCRIPTION,
			target: TARGET,
			selfEvaluation: SELF_EVALUATION,
			careerBreak: { notes: WEAKNESSES, timeline: WEAKNESS_TIMELINE },
			studies: AGENT_RELATED_STUDIES,
			updated: new Date().toISOString().slice(0, 10),
		},
	};

	return new Response(JSON.stringify(payload, null, 2), {
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
	});
};
