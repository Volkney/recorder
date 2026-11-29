# 1. ARCHITECTURE  

# Repository
voice-recorder/
│
├── apps/
│
│   ├── pi-ui/
│   │   ├── index.html
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── api.ts
│   │   │   │
│   │   │   ├── pages/
│   │   │   │   ├── home.ts
│   │   │   │   ├── record.ts
│   │   │   │   ├── notes.ts
│   │   │   │   ├── tags.ts
│   │   │   │   └── sync.ts
│   │   │   │
│   │   │   └── styles/
│   │   │
│   │   └── vite.config.ts
│   │
│   ├── pi-server/
│   │   └── src/
│   │       ├── server.ts
│   │       ├── recorder.ts
│   │       ├── database.ts
│   │       ├── memos.ts
│   │       └── sync.ts
│   │
│   └── transcription-server/        (runs in the Proxmox LXC)
│       ├── src/
│       │   └── server.ts            (whole server, no dependencies)
│       └── deploy/
│           ├── whisper-server.service
│           └── whisper-server.env.example
│
├── package.json
└── tsconfig.json

The repo root is still the plain Vite starter (`src/counter.ts`). Move it into
`apps/pi-ui/` when Phase 4 starts.

# Deployment: Proxmox LXC
Proxmox: pve-volkney
│
└── LXC 101: whisper
    │
    ├── Ubuntu 26.04
    │
    ├── 3 CPU cores
    ├── 4 GB RAM
    ├── 1 GB swap
    ├── 20 GB disk
    └── 192.168.1.170
         │
         │
         ├── /opt/
         │   │
         │   ├── whisper.cpp/
         │   │   │
         │   │   ├── build/
         │   │   │   └── bin/
         │   │   │       └── whisper-cli
         │   │   │
         │   │   └── models/
         │   │       └── ggml-small.en.bin
         │   │
         │   ├── whisper-data/            (existing; not used by the server)
         │   │
         │   └── transcription-server/    (copy of apps/transcription-server)
         │       ├── package.json
         │       ├── src/server.ts
         │       └── deploy/
         │
         ├── /var/lib/whisper-server/
         │   │
         │   ├── <memoId>.wav             (verified upload)
         │   ├── <memoId>.txt             (transcript, when done)
         │   └── <memoId>.err             (error, if it failed)
         │
         ├── /etc/whisper-server.env      (API_KEY, PORT=8484, paths)
         │
         └── /etc/systemd/system/
             │
             └── whisper-server.service

Only `apps/transcription-server/` goes to the LXC; the Pi apps never do.

Deploy (from the Mac, repo root):
`scp -r apps/transcription-server root@192.168.1.170:/opt/`
then in the LXC: `systemctl restart whisper-server`.

# Pi Flow
                    HOME NETWORK

               RASPBERRY PI 4
               192.168.1.x
                     │
        ┌────────────┴────────────┐
        │                         │
     Vite UI                  pi-server
                                  │
                         ┌────────┴────────┐
                         │                 │
                       ALSA             SQLite
                         │
                      USB mic
                         │
                         ▼
                      WAV file
                         │
                         ▼
                       READY
                         │
                         │ HTTP + X-API-Key
                         ▼
              ┌─────────────────────┐
              │   PROXMOX N100      │
              │   192.168.1.162     │
              │                     │
              │  LXC 101: whisper   │
              │  192.168.1.170      │
              │         │           │
              │     Node API        │
              │       :8484         │
              │         │           │
              │         ▼           │
              │   whisper.cpp       │
              │         │           │
              │     small.en        │
              │         │           │
              └─────────┼───────────┘
                        │
                        │ JSON
                        ▼
                 RASPBERRY PI
                        │
                        ▼
               save transcript
                  into SQLite
                        │
                        ▼
                  TRANSCRIBED



# HARDWARE
├── Raspberry Pi 4B - 2 GB
├── USB microphone
├── 3.5" SPI touchscreen
└── PiSugar S Plus


# RASPBERRY PI SOFTWARE
├── Raspberry Pi OS Lite 64-bit
├── Node.js
├── TypeScript
├── Vite
├── Plain HTML/CSS/TypeScript
├── SQLite
├── ALSA / arecord
├── Chromium kiosk
└── systemd

# PROXMOX TRANSCRIPTION SERVER

## Proxmox Host

- Intel N100
- 16 GB RAM
- Proxmox VE

## Whisper LXC

- VMID: 101
- Hostname: whisper
- Ubuntu 26.04 LTS
- IPv4: 192.168.1.170
- 3 CPU cores
- 4 GB RAM
- 1 GB swap
- 20 GB root disk

## Software

- Node.js
- TypeScript
- ffmpeg (only to convert test files by hand; Pi uploads are already 16 kHz mono WAV)
- whisper.cpp
- small.en model
- systemd

Whisper runs only on the Proxmox transcription server.
The Raspberry Pi never runs whisper.cpp.

# 2. How it should work

POWER ON
   ↓
Home
   ↓
Record
   ↓
Stop
   ↓
Choose suggested tag
   ↓
Save
   ↓
Memo remains on Pi

Nothing goes to the server yet

## Later:

Home
 ↓
Sync
 ↓
Is the server reachable? (GET /health)
 ↓
YES
 ↓
Upload untranscribed recordings
 ↓
Server runs whisper.cpp in the background
 ↓
Pi asks for completed transcripts
 ↓
Save text into SQLite
 ↓
Sync complete

*I would not have Sync enable or disable Wi-Fi. Instead, let Raspberry Pi OS manage Wi-Fi normally. Your Sync button controls whether your application communicates with the transcription server.*

# 3. Homepage design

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
│                              │
│                              │
└──────────────────────────────┘

# 4. Recording Screen

┌──────────────────────────────┐
│          RECORDING           │
│                              │
│             ●                │
│                              │
│           00:32              │
│                              │
│    ┌────────────────────┐    │
│    │       STOP         │    │
│    └────────────────────┘    │
│                              │
└──────────────────────────────┘

## Behind the UI

Vite UI

POST /api/record

       ↓

Node.js

       ↓

arecord

       ↓

USB microphone

       ↓

memo-id.part.wav

*Notice .part.wav. Don't initially write directly to: memo-id.wav. You want the system to know that a recording is unfinished.*

## Audio format

16 kHz, mono, 16-bit WAV — the format whisper.cpp expects, so the server never has to convert.

    arecord -D <usb-mic> -f S16_LE -r 16000 -c 1 -t wav memo-id.part.wav

≈ 1.9 MB per minute.

## When Stop is Pressed

memo-id.part.wav
       ↓
recording closes successfully
       ↓
calculate SHA-256
       ↓
rename
       ↓
memo-id.wav

# 5. Tagging

┌──────────────────────────────┐
│         CHOOSE A TAG         │
│                              │
│    ┌────────────────────┐    │
│    │       QUOTE        │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │       IDEA         │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │        BUY         │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │      REMINDER      │    │
│    └────────────────────┘    │
│    ┌────────────────────┐    │
│    │       OTHER        │    │
│    └────────────────────┘    │
│                              │
│                              │
└──────────────────────────────┘

*Do not attempt to automatically predict the tag*

*One tag per memo. Keep it simple.*

Tags and emojis (used everywhere in the UI):

| Tag      | Emoji |
|----------|-------|
| Quote    | 💬    |
| Idea     | 💡    |
| Buy      | 🛒    |
| Reminder | ⏰    |
| Other    | 📁    |


# 6. SQLite database

**voice-notes.db**

One file.
Your audio stays outside the database.

for example:

/var/lib/voice-recorder/

├── voice-notes.db
│
└── recordings/
    ├── 019a23....wav
    ├── 019a24....wav
    └── 019a25....wav

## 7. Simple database

**Memos**
memos
──────────────────────────
id              (UUIDv7, time-sortable)
created_at
audio_path
audio_sha256
duration_ms     (milliseconds)
status
tag_id          → tags.id (one tag per memo)
transcript

**Tags**
tags
────────────────
id
name
emoji

*Enable SQLite WAL mode (`PRAGMA journal_mode=WAL`) — safer if the battery dies mid-write.*

## 8.Note states

RECORDING
     ↓
READY
     ↓
UPLOADED
     ↓
TRANSCRIBED

Any step can end in:

FAILED  (recording broke, or whisper failed)

## Startup cleanup

When pi-server starts:

- any leftover memo-id.part.wav → finalize it if the WAV is valid (→ READY), otherwise mark FAILED
- any memo still marked RECORDING → same check as above

The Pi can lose power at any time, so this must run on every boot.

Example:

Memo #abc123

tag: Idea
status: TRANSCRIBED
audio: abc123.wav
transcript:
"I've been thinking about building..."

*The audio remains on the Pi.*


# 9. Notes Screen

┌──────────────────────────────┐
│ ← NOTES                      │
│                              │
│ Nov 27 • 8:13 AM             │
│ 💡 Idea                      │
│ ▶ 00:42        Not synced    │
│                              │
│ ---------------------------  │
│                              │
│ Nov 27 • 7:46 AM             │
│ 💬 Quote                     │
│ ▶ 01:12        ✓ Transcribed │
│                              │
│ ---------------------------  │
│                              │
│ Nov 26 • 9:17 PM             │
│ 🛒 Buy                       │
│ ▶ 00:18        ✓ Transcribed │
│                              │
└──────────────────────────────┘

Tapping a note shows (before transcription, the PLAY button still works and the text area says "Not transcribed yet"):

┌──────────────────────────────┐
│ ← IDEA                      │
│ Nov 27 • 8:13 AM             │
│                              │
│ ▶ PLAY                       │
│                              │
│ "What if I changed the       │
│ recorder so that syncing     │
│ only happens when..."        │
│                              │
│ Tag: Idea                    │
│                              │
│          DELETE              │
└──────────────────────────────┘

**Delete** removes the memo from the Pi only (SQLite row + WAV file). The server copy is left alone. Keep it simple for now.

# 10. Tags Screen

Home -> Tags:
┌──────────────────────────────┐
│ ← TAGS                      │
│                              │
│ 💬 QUOTE                 12  │
│                              │
│ 💡 IDEA                   8  │
│                              │
│ 🛒 BUY                    4  │
│                              │
│ ⏰ REMINDER               6  │
│                              │
│ 📁 OTHER                  3  │
│                              │
└──────────────────────────────┘

tap: IDEA

and run:

SELECT memos.*
FROM memos
JOIN tags ON memos.tag_id = tags.id
WHERE tags.name = 'Idea'
ORDER BY memos.created_at DESC;

The UI shows only Idea notes.

# 11. Build Sync

[] Do not build Sync first.

[] Get everything local working before your Pi ever talks to the server.

Once local notes work properly, build:

             Raspberry Pi
                  │
             Press Sync
                  │
                  ▼
              Node.js
                  │
                  │ Wi-Fi
                  ▼
         Proxmox whisper LXC
                  │
             Node.js API
                  │
                  ▼
             whisper.cpp
                  │
                  ▼
              transcript
                  │
                  ▼
             Raspberry Pi
                  │
                  ▼
               SQLite

# 12. Transcription server

The whisper LXC runs a tiny Node server.

http://192.168.1.170:8484

(Every request except /health sends `X-API-Key`.)

the pi asks:
GET /health

if unavailable:

┌──────────────────────────────┐
│         SYNC FAILED          │
│                              │
│ Server not available         │
│                              │
│    Nothing was changed.      │
│                              │
│          [ OK ]              │
└──────────────────────────────┘

*No retry later.*

*No automatic sync.*

*You have to press Sync again.*

# 13. Successful Sync

example:

Memo A  READY
Memo B  READY
Memo C  TRANSCRIBED
Memo D  READY

sync discovers;

3 recordings need upload

UI:

┌──────────────────────────────┐
│           SYNCING            │
│                              │
│ ███████████░░░░░░░░          │
│                              │
│ Uploading 2 of 3             │
│                              │
│ Please keep device awake     │
│                              │
└──────────────────────────────┘

Transfer:

Pi
│
├── Memo A.wav ──────► server
├── Memo B.wav ──────► server
└── Memo D.wav ──────► server

The server remembers them by:

memo ID
+
audio SHA-256

**if you accidentally press Sync twice:**

Pi:

"Here is Memo A"

Server:

"I already have Memo A,
with this exact hash."

→ don't upload/transcribe twice

That's an important safety feature.

# 14. Whisper happens independently

Once uploaded:

Memo A.wav
      ↓
whisper.cpp
      ↓
Memo A transcript

The N100 (small.en, ~0.65× real time) might take:

5 seconds
30 seconds
1 minute

depending on model, audio length and hardware.

You don't need to keep the Pi frozen on a Sync screen.

The server stores the result as <memoId>.txt.

# 15. The next Sync retrieves completed transcripts

Pi → server

3 recordings uploaded

Server queues them and transcribes one at a time.

You walk away.

Later:

press SYNC

Pi Asks:

Any completed transcripts?

Server responds (GET /api/transcriptions/:memoId for each):

Memo A → complete
Memo B → complete
Memo D → complete

Pi updates SQLite:

READY/UPLOADED
      ↓
TRANSCRIBED

Now your text is available on the device.

This is better than having the server initiate connections back to the Raspberry Pi.

## Every Sync does both steps

1. GET /health — stop here if the server is unavailable
2. Upload every READY memo → UPLOADED
3. GET /api/transcriptions/:memoId for every UPLOADED memo → TRANSCRIBED (or FAILED)

# 16. Settings

Home → Settings:

┌──────────────────────────────┐
│ ← SETTINGS                   │
│                              │
│ Transcription server         │
│                              │
│ 192.168.1.170:8484           │
│                              │
│ API key  ••••••••••          │
│                              │
│ Server status: ● Online      │
│                              │
│          [ SAVE ]            │
└──────────────────────────────┘

That's all for now. Sync uses this address and key.


