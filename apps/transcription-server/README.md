# transcription-server

One file (`src/server.ts`), no dependencies. Runs in the Proxmox LXC `whisper` (192.168.1.170).
Needs Node 24+ (it runs the `.ts` file directly).

## API

Every request except `/health` needs `X-API-Key: <API_KEY>`.

| Request | What it does |
|---|---|
| `GET /health` | `{"ok":true}` |
| `PUT /api/transcriptions/<memoId>` | Body = the WAV file, header `X-Sha256: <hex>`. Returns `202` and queues it. If the memo is already there, returns `200` with its status and doesn't transcribe it again. |
| `GET /api/transcriptions/<memoId>` | `{id, status, text?, error?}`. Status is `queued`, `transcribing`, `transcribed` or `failed` |

A failed memo can be retried by uploading it again.

Files live in `DATA_DIR` (`/var/lib/whisper-server`): `<id>.wav`, `<id>.txt` when done, `<id>.err` if it failed.

## Setup

Only this folder goes to the LXC. It lives at `/opt/transcription-server`;
uploads and transcripts go to `/var/lib/whisper-server`.

From the Mac, in the repo root:

```bash
scp -r apps/transcription-server root@192.168.1.170:/opt/
```

In the LXC, as root:

```bash
# Node 24 (skip if `node --version` already shows v24+)
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs

# Config
cp /opt/transcription-server/deploy/whisper-server.env.example /etc/whisper-server.env
sed -i "s/^API_KEY=.*/API_KEY=$(openssl rand -hex 32)/" /etc/whisper-server.env
grep API_KEY /etc/whisper-server.env   # the Pi needs this

# Service
cp /opt/transcription-server/deploy/whisper-server.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now whisper-server
journalctl -u whisper-server -f
```

To update: run the same `scp` again, then `systemctl restart whisper-server` in the LXC.

## Test (from another machine)

```bash
KEY=<API_KEY>
curl http://192.168.1.170:8484/health

curl -T test.wav -H "X-API-Key: $KEY" -H "X-Sha256: $(sha256sum test.wav | cut -d' ' -f1)" \
  http://192.168.1.170:8484/api/transcriptions/test-001

curl -H "X-API-Key: $KEY" http://192.168.1.170:8484/api/transcriptions/test-001
```

The file must be 16 kHz mono 16-bit WAV, which is what the Pi records. Convert other files first:
`ffmpeg -i in.m4a -ar 16000 -ac 1 -c:a pcm_s16le test.wav`. On macOS use `shasum -a 256`.
