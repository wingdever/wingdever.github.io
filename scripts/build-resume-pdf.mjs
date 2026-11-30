#!/usr/bin/env node
// 从站点数据生成两份简历 PDF：中文两页版 + 单页 ATS 版
// 数据唯一来源是 src/consts.ts，渲染页是 src/pages/resume-print.astro
import { spawn } from 'node:child_process';
import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.RESUME_PDF_PORT || 4322);
const outputs = [
	{ mode: '', path: '/resume-print', file: 'public/resume/agent-resume.pdf' },
	{ mode: 'ats', path: '/resume-ats', file: 'public/resume/agent-resume-ats.pdf' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function run(cmd, args) {
	return new Promise((resolveRun, reject) => {
		const child = spawn(cmd, args, {
			cwd: root,
			stdio: 'inherit',
			env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
		});
		child.on('exit', (code) =>
			code === 0 ? resolveRun() : reject(new Error(`${cmd} ${args.join(' ')} 退出码 ${code}`)),
		);
	});
}

async function waitFor(url, timeoutMs = 40000) {
	const started = Date.now();
	while (Date.now() - started < timeoutMs) {
		try {
			const res = await fetch(url);
			if (res.ok) return;
		} catch {
			// 还没起来
		}
		await sleep(500);
	}
	throw new Error(`preview 服务未在 ${timeoutMs}ms 内就绪：${url}`);
}

function print(url, file) {
	return new Promise((resolvePrint, reject) => {
		const args = [
			'--headless=new',
			'--no-sandbox',
			'--disable-gpu',
			'--disable-dev-shm-usage',
			'--no-pdf-header-footer',
			'--virtual-time-budget=8000',
			`--print-to-pdf=${resolve(root, file)}`,
			url,
		];
		const child = spawn(process.env.CHROMIUM_BIN || 'chromium', args, { stdio: 'inherit' });
		child.on('exit', (code) =>
			code === 0 ? resolvePrint() : reject(new Error(`chromium 退出码 ${code}`)),
		);
	});
}

// 先构建静态站，再用 preview 起一个不带 HMR 的静态服务打印，避免 dev 的 websocket 卡住 headless
await run('npx', ['astro', 'build']);
const server = spawn('npx', ['astro', 'preview', '--port', String(port)], {
	cwd: root,
	stdio: 'ignore',
	env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
});

try {
	await waitFor(`http://localhost:${port}/resume-print`);
	await mkdir(resolve(root, 'public/resume'), { recursive: true });
	for (const item of outputs) {
		await print(`http://localhost:${port}${item.path}`, item.file);
		await mkdir(resolve(root, 'dist/resume'), { recursive: true });
		await copyFile(resolve(root, item.file), resolve(root, 'dist/resume', item.file.split('/').pop()));
		console.log(`✓ ${item.file}`);
	}
} finally {
	server.kill('SIGTERM');
}
