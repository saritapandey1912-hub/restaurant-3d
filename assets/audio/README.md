# Ambient Restaurant Audio

Place a soft ambient loop (`ambient.mp3` or `ambient.ogg`) in this directory (`public/assets/audio/ambient.mp3`) and set `audio.ambientTrackUrl: '/assets/audio/ambient.mp3'` in `src/config/restaurant.js`.

When left `null`, `src/audio/AmbientAudio.js` synthesizes a gentle generative dining-room ambient pad via the Web Audio API.
