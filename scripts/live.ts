// Direct provider contract checks. Run manually with synthetic data only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { base, connection } from '../app/connection.js';
import { generateSpeech } from '../app/modules/generateSpeech.js';
import { transcribeAudio } from '../app/modules/transcribeAudio.js';
import { createChatCompletion } from '../app/modules/createChatCompletion.js';
import { pathPattern } from '../app/modules/makeApiCall.js';
import { GNANI_AUTH_HEADER, GNANI_MODELS } from '../src/constants.js';
import { checkCompletion, checkTranscript, checkWav, isRecord } from './verify.js';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const key = process.env.GNANI_API_KEY ?? '';
if (!key) throw new Error('Set GNANI_API_KEY before running live checks.');
for (const tool of ['ffmpeg', 'ffprobe']) execFileSync(tool, ['-version']);
mkdirSync('tmp', { recursive: true });

async function request(path: string, body?: FormData | object, expected = 200) {
  const url = new URL(path, base.baseUrl);
  assert.equal(url.origin, 'https://api.vachana.ai');
  await delay(1100);
  const headers = new Headers({ [GNANI_AUTH_HEADER]: key });
  if (body && !(body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers,
    redirect: 'error',
    body: body instanceof FormData ? body : (JSON.stringify(body) ?? null),
    signal: AbortSignal.timeout(base.timeout),
  });
  assert.equal(
    response.status,
    expected,
    `${url.pathname} returned HTTP ${response.status}, expected ${expected}`,
  );
  return response;
}

async function speak(text: string, model: string, voice: string, language: string) {
  const sampleRate = 24000;
  const response = await request(generateSpeech.api.url, {
    text,
    model,
    voice,
    language,
    speed: 1,
    audio_config: { container: 'wav', sample_rate: sampleRate },
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  checkWav(response.headers.get('content-type'), bytes);
  const file = `tmp/${language}.wav`;
  writeFileSync(file, bytes);
  const info = execFileSync('ffprobe', [
    '-v',
    'error',
    '-select_streams',
    'a:0',
    '-show_entries',
    'stream=sample_rate,duration',
    '-of',
    'json',
    file,
  ]);
  const [stream] = JSON.parse(info.toString()).streams;
  assert.equal(Number(stream.sample_rate), sampleRate);
  assert(
    Number(stream.duration) > 0.1 && Number(stream.duration) < 30,
    'Unexpected audio duration',
  );
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-']);
  console.log(model, file, bytes.length, 'bytes', stream.duration, 'seconds');
  return bytes;
}

async function transcribe(data: Buffer, model: string, language: string) {
  const form = new FormData();
  form.append('audio_file', new Blob([new Uint8Array(data)], { type: 'audio/wav' }), 'speech.wav');
  form.append('model', model);
  form.append('language_code', language);
  const result = await (await request(transcribeAudio.api.url, form)).json();
  const transcript = checkTranscript(result);
  if (language === 'indic-auto')
    assert(
      isRecord(result) && result.detected_language_code === 'hi-IN',
      'Expected Hindi detection',
    );
  console.log(model, 'returned', transcript.length, 'characters');
  return transcript;
}

const jobs = new URL(connection.api.url).pathname;
assert.match(jobs, new RegExp(pathPattern));
const page = await (await request(jobs + '?limit=1')).json();
assert(isRecord(page) && Array.isArray(page.data) && page.pagination, 'Unexpected Batch response');
await request(jobs + '?limit=0', undefined, 422);
console.log('Batch read and intentional validation error passed');

const { stt, tts, llm } = GNANI_MODELS;
const hindi = await speak('नमस्ते, आज मौसम बहुत अच्छा है।', tts.timbre30, 'Shivani', 'hi-IN');
const transcript = await transcribe(hindi, stt.prisma30, 'indic-auto');
assert(transcript.includes('मौसम') && transcript.includes('अच्छा'), 'Unexpected Hindi transcript');
const reply = await request(createChatCompletion.api.url, {
  model: llm.evon35,
  stream: false,
  reasoning_effort: 'none',
  temperature: 0,
  max_tokens: 100,
  messages: [
    { role: 'system', content: 'Translate the Hindi into English. Return only the translation.' },
    { role: 'user', content: transcript },
  ],
});
const { text, tokens } = checkCompletion(await reply.json());
assert(/weather/i.test(text) && /today/i.test(text), 'Unexpected translation');
console.log(llm.evon35, tokens, 'tokens');
const english = await speak(text, tts.timbre25, 'Kaveri', 'en-IN');
const heard = await transcribe(english, stt.prisma25, 'en-IN');
assert(/weather/i.test(heard), 'Expected the translated speech to mention weather');
console.log('Live voice pipeline passed');
