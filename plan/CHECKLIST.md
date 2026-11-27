VOICE RECORDER ROADMAP

FOUNDATION
[ ] Raspberry Pi OS Lite
[ ] Wi-Fi
[ ] SSH
[ ] USB microphone works
[ ] arecord produces WAV (16 kHz, mono, 16-bit)

EARLY CHECKS
[ ] Whisper test: test WAV → Mac → whisper.cpp → usable transcript
[ ] Identify LCD controller
[ ] Anything shows on the screen
[ ] Chromium test page runs acceptably
[ ] Note boot time
[ ] Note free memory with Chromium open

BACKEND
[ ] Node + TypeScript
[ ] Start recording API
[ ] Stop recording API
[ ] SQLite (WAL mode)
[ ] Memo lifecycle (RECORDING → READY → UPLOADED → TRANSCRIBED / FAILED)
[ ] Startup cleanup (.part.wav + stuck RECORDING memos)
[ ] Tags (one per memo)
[ ] Delete memo (Pi only)
[ ] Settings (computer address)
[ ] Audio playback

FRONTEND
[ ] Vite + vanilla TypeScript
[ ] Home
[ ] Record
[ ] Stop
[ ] Tag selection
[ ] Notes
[ ] Tags
[ ] Audio playback
[ ] Delete
[ ] Settings
[ ] Sync screen

DESKTOP
[ ] Desktop Node service
[ ] Mac doesn't sleep
[ ] desktop-server runs as a launchd service
[ ] Accept WAV
[ ] Verify SHA-256 before keeping upload
[ ] Deduplicate uploads
[ ] whisper.cpp
[ ] Store transcript
[ ] Return transcript

SYNC
[ ] Manual Sync only
[ ] Upload READY notes
[ ] Retrieve transcripts
[ ] Offline handling
[ ] Interrupted transfer handling
[ ] Duplicate handling

HARDWARE UI
[ ] SPI display
[ ] XPT2046 touch
[ ] Chromium kiosk
[ ] systemd auto-start

PORTABLE DEVICE
[ ] PiSugar
[ ] Safe shutdown
[ ] Heatsink
[ ] Battery testing (runtime with Pi 4 + screen)
[ ] Decide: always-on vs power on when needed
[ ] Thermal testing
[ ] Enclosure
