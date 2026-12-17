// 카라마조프가의 형제들 G조 — 결말 생성 서버 (담당: 민서정)
//
// 이 서버가 하는 일
//   1) karamazov/ 폴더의 게임 화면을 http://localhost:3000 에서 보여 준다.
//   2) 게임이 끝나면 화면(karamazov/ending-api.js)이 보낸 선택 기록과 프롬프트를 받아
//      Gemini에 결말을 요청하고, 받은 소설 본문을 화면에 돌려준다.
//   3) Gemini API 키는 이 서버(.env 파일)에만 있고 브라우저로는 절대 보내지 않는다.
//
// 실행 방법: 저장소 폴더에서  node server.mjs
// (Node.js 18 이상이면 따로 설치할 패키지가 없다. 자세한 안내는 SERVER.md)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayEndingRequest } from './ending-replay.mjs';
import { parseEndingResponse, validateEndingAmounts, validateRequiredFacts, validateChoiceNarration, endingFactInstructions } from './ending-response.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

// ========================================
// 1. 설정 읽기 (.env)
// ========================================
// .env 파일의 "이름=값" 줄을 읽어 환경 변수로 넣는다. 이미 설정된 값은 덮어쓰지 않는다.
function loadEnvFile(file) {
    if (!fs.existsSync(file)) return;
    for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || line.startsWith('#')) continue;
        const eq = line.indexOf('=');
        if (eq === -1) continue;
        const key = line.slice(0, eq).trim();
        let value = line.slice(eq + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        if (!(key in process.env)) process.env[key] = value;
    }
}
loadEnvFile(path.join(ROOT, '.env'));

const PORT = Number(process.env.PORT) || 3000;
const API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const API_BASE = (process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '');
// 기본 모델이 안 되면(한도 초과, 시간 초과 등) 예비 모델로 한 번 더 시도한다.
const MODELS = [
    process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite',
].filter((model, i, list) => model && list.indexOf(model) === i);
const TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 60000;   // 모델 하나당 기다리는 최대 시간
const MAX_OUTPUT_TOKENS = Number(process.env.GEMINI_MAX_OUTPUT_TOKENS) || 4096;
const STATIC_DIR = path.resolve(ROOT, process.env.STATIC_DIR || 'karamazov');

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const ALLOWED_ORIGINS = new Set((process.env.ALLOWED_ORIGINS || 'https://dalejang666.github.io').split(',').map(value => value.trim()).filter(Boolean));
const MAX_CONCURRENT = Number(process.env.MAX_CONCURRENT_ENDINGS) || 2;
const MAX_HOURLY_REQUESTS = Number(process.env.MAX_HOURLY_REQUESTS) || 40;
const pendingEndings = new Map();
const endingCache = new Map();
let hourlyRequests = 0;
let hourStarted = Date.now();

// ========================================
// 2. Gemini 호출
// ========================================
class GeminiError extends Error {
    constructor(kind, status, detail) {
        super(detail || kind);
        this.kind = kind;       // timeout, network, quota, busy, no_model, bad_key, bad_request, empty, failed
        this.status = status;   // Gemini가 준 HTTP 상태 코드 (없으면 0)
    }
}

function classifyHttpError(status, message) {
    const text = String(message || '');
    if (status === 401 || status === 403) return 'bad_key';
    if (status === 400 && /API[ _]?key/i.test(text)) return 'bad_key';   // 잘못된 키는 400으로 오기도 한다
    if (status === 429) return 'quota';
    if (status === 404) return 'no_model';
    if (status >= 500) return 'busy';
    return 'bad_request';
}

// 응답에서 소설 본문만 꺼낸다. (Interactions API: steps[] 안의 model_output → text)
function extractText(data) {
    if (!data || typeof data !== 'object') return '';
    if (typeof data.output_text === 'string') return data.output_text.trim();
    const parts = [];
    for (const step of data.steps || []) {
        if (!step || step.type !== 'model_output') continue;
        for (const item of step.content || []) {
            if (item && item.type === 'text' && typeof item.text === 'string') parts.push(item.text);
        }
    }
    if (parts.length === 0) {
        for (const item of data.outputs || []) {
            if (item && item.type === 'text' && typeof item.text === 'string') parts.push(item.text);
        }
    }
    return parts.join('').trim();
}

// p5 화면은 마크다운을 그대로 글자로 보여 주므로 기호를 걷어 낸다.
function cleanEnding(text) {
    return text
        .replace(/^```[a-z]*\s*/i, '')
        .replace(/\s*```$/, '')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

async function callGemini(model, prompt) {
    let response;
    try {
        response = await fetch(API_BASE + '/v1beta/interactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
            body: JSON.stringify({
                model: model,
                input: prompt,
                generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS },
                store: false,
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch (error) {
        if (error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
            throw new GeminiError('timeout', 0, TIMEOUT_MS / 1000 + '초 안에 응답이 없음');
        }
        throw new GeminiError('network', 0, error && error.message);
    }

    const raw = await response.text();
    let data = null;
    try { data = JSON.parse(raw); } catch { /* JSON이 아니면 아래에서 처리 */ }

    if (!response.ok) {
        const message = (data && data.error && data.error.message) || raw.slice(0, 300);
        throw new GeminiError(classifyHttpError(response.status, message), response.status, message);
    }
    if (data && data.status === 'failed') {
        throw new GeminiError('failed', response.status, 'Gemini가 생성을 끝내지 못함');
    }
    const text = cleanEnding(extractText(data));
    if (!text) throw new GeminiError('empty', response.status, '응답에 본문이 없음');
    if (data.status === 'incomplete') console.warn('  ! 응답이 최대 길이에서 잘렸을 수 있음 (' + model + ')');
    return text;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 실패 종류에 따라 같은 모델로 한 번 더 시도하거나, 예비 모델로 넘어가거나, 바로 멈춘다.
async function generateEnding(prompt, lengthTarget, payload, paragraphPlan, requiredFacts) {
    let lastError = null;
    const scenes=payload.choices.map(choice=>choice.scene);
    const factInstructions=endingFactInstructions(payload);
    const checkedPrompt=prompt+'\n\n'+factInstructions;
    let nextPrompt=checkedPrompt;
    for (const model of MODELS) {
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                const raw = await callGemini(model, nextPrompt);
                let text;
                try { text=parseEndingResponse(raw,scenes,paragraphPlan); validateEndingAmounts(text,payload); validateRequiredFacts(text,requiredFacts); validateChoiceNarration(text,payload); }
                catch (error) {
                    nextPrompt=checkedPrompt+'\n\n직전 응답 검토 결과: '+error.message+' 아래 초안의 오류를 고치되 선택의 결과와 세 문단 배치는 유지하라. 이미 줄인 초안을 다시 장황하게 늘리지 말고 '+lengthTarget.min+'~'+lengthTarget.max+'자 안에서 완성하라. 선택지의 현재형을 복사하지 말고 과거형으로 서술한다. paragraphs 세 개 안에 본문 text와 scenes를 넣고 '+scenes.join(', ')+'를 빠짐없이 연결하라.\n수정할 직전 초안 JSON:\n'+raw;
                    throw new GeminiError('coverage',0,error.message);
                }
                if (text.length<lengthTarget.min || text.length>lengthTarget.max) {
                    const adjustment=text.length<lengthTarget.min ? '후속 행동과 관계 변화를 구체화하여 분량을 늘려라.' : '과거 사건 요약과 군더더기를 덜어 분량을 줄여라.';
                    nextPrompt=[
                        '아래 결말 초안의 길이를 조정하는 한국어 소설 편집자다. 인물의 선택과 사건을 바꾸지 말고 3인칭의 자연스러운 세 문단으로 고쳐라.',
                        '현재 본문 '+text.length+'자를 목표 '+lengthTarget.target+'자, 허용 '+lengthTarget.min+'~'+lengthTarget.max+'자로 맞춘다. '+adjustment+' 각 문단은 약 '+Math.round(lengthTarget.target/3)+'자다. scenes는 내부 목록이며 분량에서 제외한다.',
                        '각 선택의 영향과 마지막 처지를 유지하고, 같은 행동을 되풀이하지 않는다. 새로운 사건이나 원작 결말을 끼워 넣지 않는다. 선택지의 현재형 문구를 그대로 복사하지 말고 선택이 남긴 결과를 과거형으로 쓴다.',
                        factInstructions,
                        '필수 사실 문장은 지정된 문단에 그대로 남긴다: '+JSON.stringify(requiredFacts),
                        '선택 자료: '+JSON.stringify(payload.choices.map(c=>({scene:c.scene,action:c.label,effectHint:c.effectHint}))),
                        '출력은 {"paragraphs":[{"text":"완성된 본문", "scenes":["반영한 장면 번호"]}]} 형식이다. paragraphs 세 개와 모든 선택의 scenes 연결을 유지하라. 본문 외의 해설은 쓰지 않는다.',
                        '수정할 초안 JSON:\n'+raw
                    ].join('\n\n');
                    throw new GeminiError('length',0,'결말 분량 '+text.length+'자');
                }
                return { text, model };
            } catch (error) {
                lastError = error;
                console.warn('  ! ' + model + ' ' + attempt + '번째 시도 실패: ' + error.kind + ' ' + (error.status || '') + ' ' + error.message);
                if (error.kind === 'bad_key') throw error;                  // 키 문제는 다른 모델로도 안 된다
                const retrySame = attempt < 3 && ['quota', 'busy', 'network', 'empty', 'length', 'coverage'].includes(error.kind);
                if (!retrySame) break;                                       // 시간 초과·모델 없음 등은 예비 모델로
                if (!['length','coverage'].includes(error.kind)) await wait(error.kind === 'quota' ? 3000 : 1500);
            }
        }
    }
    throw lastError || new GeminiError('failed', 0, '사용할 모델이 없음');
}

// 화면에 보여 줄 한국어 오류 메시지
function userError(error) {
    const messages = {
        no_key: [500, '서버에 Gemini API 키가 없습니다. .env 파일을 확인하세요.'],
        bad_key: [502, 'Gemini API 키가 올바르지 않거나 사용이 막혔습니다. 키를 다시 확인하세요.'],
        quota: [429, 'Gemini 사용량 한도를 넘었습니다. 1~2분 뒤 다시 시도하세요.'],
        timeout: [504, 'Gemini 응답이 너무 늦습니다. 다시 시도하세요.'],
        busy: [503, 'Gemini 서버가 바쁩니다. 잠시 뒤 다시 시도하세요.'],
        network: [502, '서버가 인터넷으로 Gemini에 연결하지 못했습니다. 인터넷 연결을 확인하세요.'],
        no_model: [502, '설정한 Gemini 모델을 찾지 못했습니다. .env의 GEMINI_MODEL을 확인하세요.'],
        empty: [502, 'Gemini가 빈 결말을 보냈습니다. 다시 시도하세요.'],
        length: [502, '결말 분량을 맞추지 못했습니다. 다시 시도하세요.'],
        coverage: [502, '선택 결과를 모두 반영한 결말을 완성하지 못했습니다. 다시 시도하세요.'],
        failed: [502, 'Gemini가 결말 생성을 끝내지 못했습니다. 다시 시도하세요.'],
        bad_request: [502, 'Gemini가 요청을 거절했습니다. 서버 터미널의 오류 내용을 확인하세요.'],
    };
    const kind = (error && error.kind) in messages ? error.kind : 'failed';
    const [status, message] = messages[kind];
    return { status, code: kind, message };
}

// ========================================
// 3. HTTP 서버
// ========================================
function sendJSON(res, status, body, extraHeaders = {}) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
    res.end(JSON.stringify(body));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) { reject(new Error('too_large')); req.destroy(); return; }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

// VS Code Live Server 등 다른 주소(localhost/127.0.0.1)에서 연 화면도 API를 부를 수 있게 허용한다.
function corsHeaders(req) {
    const origin = req.headers.origin || '';
    if (ALLOWED_ORIGINS.has(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            Vary: 'Origin',
        };
    }
    return {};
}

async function handleEnding(req, res) {
    const cors = corsHeaders(req);
    const origin = req.headers.origin;
    const ownOrigin = origin === 'https://' + req.headers.host || origin === 'http://' + req.headers.host;
    if (origin && !cors['Access-Control-Allow-Origin'] && !ownOrigin) {
        return sendJSON(res, 403, { ok: false, code: 'forbidden_origin', error: '허용되지 않은 게임 주소입니다.' });
    }
    let body;
    try {
        body = JSON.parse(await readBody(req));
    } catch {
        return sendJSON(res, 400, { ok: false, code: 'bad_input', error: '요청 형식이 올바르지 않습니다.' }, cors);
    }
    let request;
    try {
        request = replayEndingRequest(body && body.payload);
    } catch {
        return sendJSON(res, 400, { ok: false, code: 'bad_input', error: '선택 기록이 올바르지 않습니다.' }, cors);
    }
    if (!API_KEY) {
        const info = userError({ kind: 'no_key' });
        console.error('  ! GEMINI_API_KEY가 없습니다. .env 파일을 확인하세요.');
        return sendJSON(res, info.status, { ok: false, code: info.code, error: info.message }, cors);
    }

    const { payload, prompt, lengthTarget, paragraphPlan, requiredFacts } = request;
    const cacheKey = JSON.stringify([payload.character, payload.choices.map(choice => [choice.scene, choice.choice])]);
    const cached = endingCache.get(cacheKey);
    if (cached && cached.expires > Date.now()) return sendJSON(res, 200, { ok: true, ending: cached.text, model: cached.model }, cors);
    if (Date.now() - hourStarted >= 3600000) { hourlyRequests = 0; hourStarted = Date.now(); }
    if (!pendingEndings.has(cacheKey) && (pendingEndings.size >= MAX_CONCURRENT || hourlyRequests >= MAX_HOURLY_REQUESTS)) {
        return sendJSON(res, 429, { ok: false, code: 'server_limit', error: '다른 결말을 생성 중이거나 서버 사용량이 많습니다. 잠시 뒤 다시 시도하세요.' }, cors);
    }
    const started = Date.now();
    console.log('결말 요청: ' + payload.character + ', 선택 ' + payload.choices.length + '개');
    try {
        let task = pendingEndings.get(cacheKey);
        if (!task) {
            hourlyRequests++;
            task = generateEnding(prompt, lengthTarget, payload, paragraphPlan, requiredFacts);
            pendingEndings.set(cacheKey, task);
            task.then(result => {
                if (endingCache.size >= 100) endingCache.delete(endingCache.keys().next().value);
                endingCache.set(cacheKey, { ...result, expires: Date.now() + 30 * 60 * 1000 });
            }, () => {}).finally(() => pendingEndings.delete(cacheKey));
        }
        const { text, model } = await task;
        console.log('  → 완료 (' + model + ', ' + ((Date.now() - started) / 1000).toFixed(1) + '초, ' + text.length + '자)');
        sendJSON(res, 200, { ok: true, ending: text, model }, cors);
    } catch (error) {
        const info = userError(error);
        console.error('  → 실패: ' + info.code);
        sendJSON(res, info.status, { ok: false, code: info.code, error: info.message }, cors);
    }
}

const CONTENT_TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

function serveStatic(req, res, pathname) {
    let relative;
    try { relative = decodeURIComponent(pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
    if (relative.endsWith('/')) relative += 'index.html';
    const file = path.resolve(STATIC_DIR, '.' + path.posix.normalize(relative));
    const inside = file.startsWith(STATIC_DIR + path.sep);
    const hidden = relative.split('/').some((part) => part.startsWith('.'));
    if (!inside || hidden) { res.writeHead(404); return res.end('Not found'); }
    fs.stat(file, (error, stat) => {
        if (error || !stat.isFile()) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, {
            'Content-Type': CONTENT_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
            'Content-Length': stat.size,
            'Cache-Control': 'no-cache',
        });
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(file).pipe(res);
    });
}

const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    try {
        if (pathname.startsWith('/api/')) {
            if (req.method === 'OPTIONS') { res.writeHead(204, corsHeaders(req)); return res.end(); }
            if (pathname === '/api/health' && req.method === 'GET') {
                return sendJSON(res, 200, { ok: true, hasKey: Boolean(API_KEY), models: MODELS }, corsHeaders(req));
            }
            if (pathname === '/api/ending' && req.method === 'POST') return await handleEnding(req, res);
            return sendJSON(res, 404, { ok: false, code: 'not_found', error: '없는 주소입니다.' }, corsHeaders(req));
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
        serveStatic(req, res, pathname);
    } catch (error) {
        console.error(error);
        if (!res.headersSent) sendJSON(res, 500, { ok: false, code: 'server_error', error: '서버 내부 오류입니다.' });
        else res.end();
    }
});

server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(PORT + '번 포트를 이미 다른 프로그램이 쓰고 있습니다. 켜 둔 서버 창을 닫거나 .env에서 PORT를 바꾸세요.');
    } else {
        console.error(error);
    }
    process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
    console.log('카라마조프 결말 서버 실행 중 → http://localhost:' + PORT);
    console.log('API 키: ' + (API_KEY ? '설정됨' : '없음 (.env 파일에 GEMINI_API_KEY를 넣으세요)'));
    console.log('모델: ' + MODELS.join(' → 예비 '));
    console.log('끄려면 이 창에서 Ctrl + C');
});
