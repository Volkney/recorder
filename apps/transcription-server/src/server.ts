// Transcription server: the Pi uploads WAVs, whisper.cpp turns them into text.
//
// Each memo is just files in DATA_DIR:
//   <id>.wav  uploaded audio
//   <id>.txt  transcript (written by whisper.cpp when done)
//   <id>.err  error message if transcription failed

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

const API_KEY = process.env.API_KEY ?? '';
const PORT = Number(process.env.PORT ?? 8484);
const DATA_DIR = process.env.DATA_DIR ?? '/var/lib/whisper-server';
const WHISPER_BIN = process.env.WHISPER_BIN ?? '/opt/whisper.cpp/build/bin/whisper-cli';
const WHISPER_MODEL = process.env.WHISPER_MODEL ?? '/opt/whisper.cpp/models/ggml-small.en.bin';

if (!API_KEY) throw new Error('Set API_KEY');
mkdirSync(DATA_DIR, { recursive: true });

const file = (id: string, ext: string) => path.join(DATA_DIR, `${id}.${ext}`);

// ---- status -------------------------------------------------------------

let current: string | null = null; // memo being transcribed right now
const queue: string[] = [];

function status(id: string) {
  if (existsSync(file(id, 'txt'))) return { id, status: 'transcribed', text: readFileSync(file(id, 'txt'), 'utf8').replace(/\s+/g, ' ').trim() };
  if (existsSync(file(id, 'err'))) return { id, status: 'failed', error: readFileSync(file(id, 'err'), 'utf8') };
  if (current === id) return { id, status: 'transcribing' };
  if (existsSync(file(id, 'wav'))) return { id, status: 'queued' };
  return null;
}

// ---- worker: one whisper job at a time ----------------------------------

function next() {
  if (current || queue.length === 0) return;
  const id = queue.shift()!;
  current = id;
  console.log(`transcribing ${id}`);

  // -otxt -of <base> makes whisper write <base>.txt itself
  const args = ['-m', WHISPER_MODEL, '-f', file(id, 'wav'), '-t', '3', '-l', 'en', '-nt', '-np', '-otxt', '-of', path.join(DATA_DIR, id)];
  const child = spawn(WHISPER_BIN, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (d) => (stderr += d));

  const done = (error?: string) => {
    if (error) writeFileSync(file(id, 'err'), error);
    console.log(`${id}: ${error ? 'failed' : 'done'}`);
    current = null;
    next();
  };
  child.on('error', (err) => done(err.message));
  child.on('close', (code) => (code === 0 ? done() : done(`whisper exited ${code}: ${stderr.slice(-300)}`)));
}

// On start: drop half-finished uploads, re-queue anything without a result.
for (const name of readdirSync(DATA_DIR)) {
  if (name.endsWith('.part')) rmSync(path.join(DATA_DIR, name));
  if (name.endsWith('.wav')) {
    const id = name.slice(0, -4);
    if (!existsSync(file(id, 'txt')) && !existsSync(file(id, 'err'))) queue.push(id);
  }
}
next();

// ---- HTTP ---------------------------------------------------------------

function send(res: http.ServerResponse, code: number, body: object) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');

  if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true });

  if (req.headers['x-api-key'] !== API_KEY) return send(res, 401, { error: 'bad api key' });

  // /api/transcriptions/<id>
  const match = url.pathname.match(/^\/api\/transcriptions\/([A-Za-z0-9_-]{1,128})$/);
  if (!match) return send(res, 404, { error: 'not found' });
  const id = match[1];

  // GET: status / transcript
  if (req.method === 'GET') {
    const s = status(id);
    return s ? send(res, 200, s) : send(res, 404, { error: 'unknown memo' });
  }

  // PUT: upload raw WAV body, header X-Sha256 = hex sha256 of the file
  if (req.method === 'PUT') {
    const existing = status(id);
    if (existing && existing.status !== 'failed') {
      req.resume(); // already have it: don't upload or transcribe twice
      return send(res, 200, existing);
    }

    const part = file(id, 'part');
    const hash = createHash('sha256');
    req.on('data', (chunk) => hash.update(chunk));
    try {
      await pipeline(req, createWriteStream(part));
    } catch {
      rmSync(part, { force: true });
      return send(res, 400, { error: 'upload interrupted' });
    }

    if (hash.digest('hex') !== String(req.headers['x-sha256']).toLowerCase()) {
      rmSync(part, { force: true });
      return send(res, 400, { error: 'sha256 mismatch' });
    }

    rmSync(file(id, 'err'), { force: true }); // retrying a failed memo
    renameSync(part, file(id, 'wav'));
    queue.push(id);
    next();
    return send(res, 202, status(id)!);
  }

  send(res, 405, { error: 'method not allowed' });
});

server.listen(PORT, () => console.log(`listening on :${PORT}, data in ${DATA_DIR}`));
