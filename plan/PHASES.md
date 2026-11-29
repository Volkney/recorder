# Phase 1: Raspberry Pi foundation

Do only:

Raspberry Pi OS Lite 64-bit [✅]
Wi-Fi                       [✅]
SSH                         [✅]
USB microphone              []
test: arecord -l            []

then record something.

Goal: Pi produces a valid WAV file.

Do not move forward until this is reliable. []

## Phase 1a: Quick Whisper test

Before building anything, verify the transcription server.

Completed proof of concept:

test audio
↓ HTTP
Proxmox whisper LXC
↓
ffmpeg (only for the test file — Pi recordings are already 16 kHz mono WAV)
↓
whisper.cpp small.en
↓
transcript

Current server:
- LXC: 101
- Hostname: whisper
- IPv4: 192.168.1.170
- CPU: 3 cores
- RAM: 4 GB
- Swap: 1 GB
- Disk: 20 GB
- Model: small.en

Benchmark:
~50-second recording → ~32-second transcription (~0.65× real time)

Goal:
The Proxmox server can reliably produce usable transcripts. [✅]

Still to do once Phase 1 is done:
Re-test with a real recording from the Pi's USB mic. The test above didn't use
this mic. If the transcript is poor, fix the mic (different mic, placement,
gain in `alsamixer`) before moving on. []

# Phase 1b: Quick screen test (~1 hour)

Not the full touchscreen setup — that's still Phase 9. Just reduce the risk.

    Identify the LCD controller          []
    Get anything to show on the screen   []
    Load a test page in Chromium         []

Goal: you know the screen can run Chromium at an acceptable speed.

If it can't, consider a different screen (HDMI or DSI is much easier) now, before designing the UI around 480×320.

Also note while you're here:

    Boot time: power on → screen showing something   []
    Free memory with Chromium open (`free -h`)       []

# Phase 2: Node recording backend

Install:

Node.js
TypeScript

create:

    POST /api/record
    POST /api/stop

Node spawns arecord.

## Goal

curl POST /record
↓
speak
↓
curl POST /stop
↓
valid WAV

**Still no UI**

## Phase 3: SQLite

Add SQLite and create:

```
memos   (with tag_id — one tag per memo)
tags
```

Turn on WAL mode: `PRAGMA journal_mode=WAL`

Preload:

```
💬 Quote
💡 Idea
🛒 Buy
⏰ Reminder
📁 Other
```
When recording starts:

SQLite → RECORDING

When it finishes:

SQLite → READY

On startup, clean up leftovers: any `.part.wav` file or memo stuck in RECORDING → READY if the WAV is valid, otherwise FAILED.

Goal: reboot the Pi and your memo/history is still there.

## Phase 4: Vite UI

npm create vite@latest []

Build:
    Home
    Record
    Notes
    Tags
    Tag selection
    Delete
    Settings

Ignore Sync.

Use `vite dev` on your laptop while developing. On the Pi, run `vite build` and have pi-server serve the built files — never run the Vite dev server on the Pi.

Goal: You can use the entire recorder from Chrome on your laptop.

## Phase 5: Audio playback

add:

    GET /api/memos/:id/audio

so the browser can play recordings.

Goal: 

Notes
 ↓
select memo
 ↓
▶ Play

Everything works locally.

## Phase 6: Proxmox transcription API

Build Node + TypeScript API inside whisper LXC.

Uploads are **async**: POST returns right away and whisper runs in the background.
At ~0.65× real time, waiting in the request would block Sync for minutes.

Every request except `/health` needs the header `X-API-Key: <shared key>`.
The key lives in the server's env file and in the Pi's settings.

Endpoints:

GET /health
    → 200 { "ok": true }

PUT /api/transcriptions/:memoId     (body = raw WAV, header X-Sha256)
    ↓
already have this memo? → 200 with its status (no re-transcribe)
    ↓
save as <memoId>.part, check SHA-256 → else 400, delete it
    ↓
rename to <memoId>.wav, add to queue
    ↓
202 { "id": "...", "status": "queued" }

GET /api/transcriptions/:memoId
    → { "id", "status": "queued" | "transcribing" | "transcribed" | "failed", "text"?, "error"? }

No database: status comes from files in /var/lib/whisper-server
(`<id>.wav`, `<id>.txt` when done, `<id>.err` if failed).
One whisper job at a time. On startup, any .wav without a .txt/.err is queued again.

The memo ID always comes from the Pi. The server never makes its own IDs.

Code: `apps/transcription-server/src/server.ts` (one file, no dependencies).

Goal:
```bash
curl -T test.wav -H "X-API-Key: $KEY" \
  -H "X-Sha256: $(sha256sum test.wav | cut -d' ' -f1)" \
  http://192.168.1.170:8484/api/transcriptions/test-001
# → 202 { "id": "test-001", "status": "queued" }

curl -H "X-API-Key: $KEY" \
  http://192.168.1.170:8484/api/transcriptions/test-001
# → { "id": "test-001", "status": "transcribed", "text": "This is my voice memo." }
```

Also check: sending the same upload twice doesn't transcribe it twice, a wrong
sha256 is rejected, and a queued memo survives `systemctl restart whisper-server`.

## Phase 7: Pi → Proxmox Sync

Pi
│
│ READY memo
│
│ memo ID
│ SHA-256
│ WAV
│
▼
PUT /api/transcriptions/:memoId
│
▼
whisper LXC
│
▼
202 queued → Pi marks memo UPLOADED

Upload only. Don't fetch transcripts yet.

Goal: the Sync button sends every READY memo to the server and marks it UPLOADED.

Test:

    Server online
    Server offline (stop the LXC) → "Nothing was changed"
    Sync twice → no duplicate jobs
    Network interrupted mid-upload → memo stays READY, next Sync retries

## Phase 8: Complete two-way Sync

Pi
 │
 │ Memo ID + WAV
 ▼
Proxmox whisper LXC
 │
 ├── whisper.cpp
 │
 └── transcript
           │
           ▼
          Pi
           │
           ▼
         SQLite

For each UPLOADED memo the Pi calls `GET /api/transcriptions/:memoId`:
`transcribed` → save text, mark TRANSCRIBED; `failed` → FAILED;
`queued`/`transcribing` → leave it UPLOADED for the next Sync.

Goal:

Record
↓
Tag
↓
Sync
↓
wait
↓
Sync again
↓
open Note
↓
transcript appears

At this point the core product is essentially finished

# Phase 9: Touchscreen

Notice how late this is.

That's intentional.

Get everything working with SSH and another computer's browser first.

Only then solve:

SPI LCD
+
XPT2046

Once we identify your LCD controller, configure:

Raspberry Pi OS Lite
        ↓
DRM/KMS display
        ↓
XPT2046 input
        ↓
Chromium

Goal: touchscreen displays your Vite application correctly and taps register accurately.


# Phase 10: Chromium kiosk

Power button
    ↓
Linux
    ↓
Node server
    ↓
Chromium
    ↓
http://localhost
    ↓
VOICE NOTES

No terminal.

No desktop.

No address bar.

It should start feeling like an actual product

# Phase 11: systemd

Create services for: `voice-recorder.service` and kiosk startup.
the test: `reboot`

Every reboot should end at:

the VOICE NOTES home screen (see STRUCTURE.md §3):

┌──────────────────────────────┐
│         VOICE NOTES          │
│                              │
│    ┌────────────────────┐    │
│    │       RECORD       │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │       NOTES        │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │        TAGS        │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │        SYNC        │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │      SETTINGS      │    │
│    └────────────────────┘    │
└──────────────────────────────┘

# Phase 12: Make it portable

Only after the software works, focus on:

PiSugar battery
heatsink
enclosure
touchscreen orientation
shutdown button
screen brightness
boot speed
battery runtime
thermal testing
storage cleanup

