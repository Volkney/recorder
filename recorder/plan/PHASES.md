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

`` 
memos
tags
memo_tags
``

Preload:

``
Work
Idea
Buy
Private
Other
``
When recording starts:

SQLite → RECORDING

When it finishes:

SQLite → READY

Goal: reboot the Pi and your memo/history is still there.

## Phase 4: Vite UI

npm create vite@latest []

Build:
    Home
    Record
    Notes
    Tags
    Tag selection

Ignore Sync.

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

┌─────────────────────┐
│     VOICE NOTES     │
│                     │
│       RECORD        │
│                     │
│  NOTES  TAGS  SYNC  │
└─────────────────────┘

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

