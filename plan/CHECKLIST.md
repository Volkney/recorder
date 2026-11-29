VOICE RECORDER ROADMAP

FOUNDATION
[✅] Raspberry Pi OS Lite
[✅] Wi-Fi
[✅] SSH
[✅] USB microphone works
[✅ ] arecord produces WAV (16 kHz, mono, 16-bit)

EARLY CHECKS
[✅] Whisper test: audio → Proxmox LXC → whisper.cpp → usable transcript
[ ] Re-test transcript quality with a real Pi USB-mic recording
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
[ ] Settings (server address + API key)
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

PROXMOX TRANSCRIPTION SERVER
[✅] Proxmox whisper LXC created
[✅] Static/reserved IPv4: 192.168.1.170
[✅] 3 CPU cores
[✅] 4 GB RAM
[✅] 1 GB swap
[✅] 20 GB disk
[✅] ffmpeg installed
[✅] whisper.cpp built
[✅] small.en model installed
[✅] Manual HTTP audio upload tested
[✅] Manual transcription tested
[✅] Benchmark: ~50 sec audio → ~32 sec transcription
[ ] Node + TypeScript API (single file, no deps)
[ ] API key header (X-API-Key)
[ ] GET /health
[ ] PUT /api/transcriptions/:memoId (raw WAV + X-Sha256 → 202 queued)
[ ] Verify SHA-256 before keeping upload
[ ] Don't re-transcribe a memo it already has
[ ] One whisper job at a time
[ ] Re-queue unfinished memos on restart
[ ] GET /api/transcriptions/:memoId (status + text)
[ ] systemd service
[ ] vzdump backup schedule for LXC 101
[ ] Retention rule for uploaded WAVs
[ ] HTTPS (optional, later)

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
