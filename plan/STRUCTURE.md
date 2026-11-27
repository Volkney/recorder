# 1. ARCHITECTURE  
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
│   └── desktop-server/
│       └── src/
│           ├── server.ts
│           ├── jobs.ts
│           └── whisper.ts
│
├── packages/
│   └── shared/
│       └── types.ts
│
├── package.json
└── tsconfig.json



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

# COMPUTER - Mac Mini M4
├── Node.js
├── TypeScript
├── SQLite
└── whisper.cpp

whisper will be only on the computer, not the pi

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

Nothing goes to my computer yet

## Later:

Home
 ↓
Sync
 ↓
Is computer reachable?
 ↓
YES
 ↓
Upload untranscribed recordings
 ↓
Computer runs whisper.cpp
 ↓
Pi asks for completed transcripts
 ↓
Save text into SQLite
 ↓
Sync complete

*I would not have Sync enable or disable Wi-Fi. Instead, let Raspberry Pi OS manage Wi-Fi normally. Your Sync button controls whether your application communicates with your desktop service.*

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

16 kHz, mono, 16-bit WAV — the format whisper.cpp expects, so the Mac never has to convert.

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

**Delete** removes the memo from the Pi only (SQLite row + WAV file). The Mac copy is left alone. Keep it simple for now.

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

[] Get everything local working before your Pi ever talks to your computer.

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
             Your computer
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

# 12. Computer-side service

Your computer will run a tiny Node server.

http://your-computer:8484

the pi asks:
GET /health

if unavailable:

┌──────────────────────────────┐
│         SYNC FAILED          │
│                              │
│ Computer not available       │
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
├── Memo A.wav ──────► PC
├── Memo B.wav ──────► PC
└── Memo D.wav ──────► PC

The computer remembers them by:

memo ID
+
audio SHA-256

**if you accidentally press Sync twice:**

Pi:

"Here is Memo A"

Computer:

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

Mac mini might take:

5 seconds
30 seconds
1 minute

depending on model, audio length and hardware.

You don't need to keep the Pi frozen on a Sync screen.

The computer stores the result.

# 15. The next Sync retrieves completed transcripts

Pi → computer

3 recordings uploaded

Computer starts transcription.

You walk away.

Later:

press SYNC

Pi Asks:

Any completed transcripts?

Computer responds:

Memo A → complete
Memo B → complete
Memo D → complete

Pi updates SQLite:

READY/UPLOADED
      ↓
TRANSCRIBED

Now your text is available on the device.

This is better than having your computer initiate connections back to the Raspberry Pi.

## Every Sync does both steps

1. GET /health — stop here if the computer is unavailable
2. Upload every READY memo → UPLOADED
3. Ask for transcripts of every UPLOADED memo → TRANSCRIBED (or FAILED)

# 16. Settings

Home → Settings:

┌──────────────────────────────┐
│ ← SETTINGS                   │
│                              │
│ Computer address             │
│ mac-mini.local:8484          │
│                              │
│          [ SAVE ]            │
└──────────────────────────────┘

That's all for now. Sync uses this address.


