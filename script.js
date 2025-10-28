import { bindKeys, bindMouse, bindUI } from "./controls.js";
import { initHls } from "./hls.js";
import { st, rec, clips } from "./state.js";
import { hms } from "./utils.js";
import { renderClipOps, appendClipUI } from "./clip_helpers.js";
import { applyTransform, updateVideoMetaHelper } from "./preview_helpers.js";
import { playClipHelper, stopPreviewHelper } from "./replay_helpers.js";

const els = {
  wrap: document.getElementById('video-wrapper'), //
  video: document.getElementById('video'), //
  overlay: document.getElementById('overlay'), //
  ctx: document.getElementById('overlay').getContext('2d'), //
  overlaySwitch: document.getElementById('overlay-switch'), //
  btnReset: document.getElementById('btn-reset'), //
  aspect: document.getElementById('aspect-selector'), //
  clipList: document.getElementById('clip-list'), //
  clipOps: document.getElementById('clip-ops'),
  btnPlay: document.getElementById('btn-toggle-play'), //
  playIcon: document.getElementById('play-icon'), //
  seek: document.getElementById('seek'), //
  clipProgress: document.getElementById('clip-progress'), //
  playingMode: document.getElementById('playing-mode'), //
  btnOriginal: document.getElementById('btn-play-original'), //
  btnRec: document.getElementById('btn-record'), //
  recIcon: document.getElementById('rec-icon'), //
  recTime: document.getElementById('rec-timer'), //
  vidMeta: document.getElementById('vid-meta'), //
};

//const HLS_URL = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
const HLS_URL = 'https://jyo-redzone.github.io/video-reframe-poc2/video/stream.m3u8';

initHls(HLS_URL);

/* ==== helpers ==== */
function apply() {
    applyTransform(st, rec, els.wrap, els.video, els.vidMeta, els.overlay, els.ctx);
}

function updateVideoMeta() {
    updateVideoMetaHelper(els.video, els.vidMeta);
}

function playClip(idx) {
    playClipHelper(els, st, clips, idx, apply);
}

function stopPreview() {
    stopPreviewHelper(els, st);
}

function updateRecTimer(recTime) {
    if (!rec.active || rec.start === null) return;

    // total elapsed seconds
    const total = Math.floor(video.currentTime - rec.start);
    recTime.textContent = hms(total);
}

function saveClip() {
    if (!rec.keyframes.length || rec.start === null) return;          // nothing recorded

    const id = clips.length;
    const name = `Clip ${id + 1}`;
    const dur = rec.keyframes[rec.keyframes.length - 1].t;

    const startAbs  = rec.start;                                   // absolute video time
    const endAbs    = startAbs + dur;

    const clip = { id, name, dur, startAbs, endAbs, keyframes: [...rec.keyframes] };
    clips.push(clip);

    appendClipUI(clip, els.clipList);                         // show in the list
    renderClipOps(clip, els.clipOps);

    // reset any preview state
    st.activeClip = null;
    st.showingPreview = false;
    els.playingMode.textContent = 'Original';
}



function toggleRecord() {
    if (!rec.active) {                  // start-record (ARM)
        rec.active = true;
        rec.keyframes = [];
        if(video.paused) {
            rec.start = null;                 // will be set on first play
        } else {
            rec.start = video.currentTime;
        }
        els.recTime.textContent = '00:00';
        els.recTime.classList.remove('d-none');
        rec.timer = setInterval(() => {
            updateRecTimer(els.recTime);
        }, 500);
        els.seek.disabled = true;
        els.recIcon.className = 'bi bi-stop-fill';
    } else {                            // stop-record
        rec.active = false;
        clearInterval(rec.timer);
        els.recTime.classList.add('d-none');
        els.seek.disabled = false;
        els.recIcon.className = 'bi bi-record-btn';
        saveClip();                       // existing helper
    }
};
// helpers end


bindMouse(st, els.wrap, apply);
bindKeys(st, apply);
bindUI(st, rec, els, apply, playClip, stopPreview, updateVideoMeta, toggleRecord );

/* ==== ffmpeg placeholder ==== */
// const{createFFmpeg}=FFmpeg;
// export const ffmpeg=createFFmpeg({log:true});
