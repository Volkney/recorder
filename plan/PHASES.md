# Phase 1: Raspberry Pi foundation

Do only:

Raspberry Pi OS Lite 64-bit []
Wi-Fi                       []
SSH                         []
USB microphone              []
test: arecord -l            []

then record something.

Goal: Pi produces a valid WAV file.

Do not move forward until this is reliable. []

# Phase 1a: Quick whisper test (~15 min)

Before building anything, check the core idea works.

Copy a test recording to the Mac:

    scp pi@<pi-host>:~/test.wav .

Run whisper.cpp on it by hand.

Goal: the transcript is good enough to be useful with this USB microphone. []

If not, fix the mic (different mic, placement, gain in `alsamixer`) before moving on.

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

## Phase 6: Desktop server

build:
    desktop-server/

Initially don't add Whisper.

Only:
Pi
  ↓
Sync
  ↓
Computer receives WAV

The computer writes each upload to a temporary file, checks its SHA-256 against the one the Pi sent, and only then keeps it. A broken upload is thrown away.

Keep the Mac reachable:

    Prevent sleep (System Settings → Energy, or wake over the network)   []
    Run desktop-server as a launchd service so it's always running       []

Goal: manual button successfully sends recordings to your computer

Test:

    Computer online
    Computer offline
    Sync twice
    Network interrupted

## Phase 7: Add whisper.cpp

Now connect:

Desktop Node
     ↓
whisper.cpp
     ↓
transcript.txt

Goal: sending one WAV manually produces text.

Don't connect the result to the Pi yet.

## Phase 8: Complete two-way Sync

Pi
 │
 │ Memo ID + WAV
 ▼
PC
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

