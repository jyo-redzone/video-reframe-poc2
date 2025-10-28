import { lerp } from "./utils.js";
import { renderClipOps } from "./clip_helpers.js";

let rafId = null;

export function startReplayLoop(st, els, video){
  cancelAnimationFrame(rafId);
  const step = () => {
    if(!st.showingPreview || !st.activeClip) return;
    const elapsed = video.currentTime - st.activeClip.startAbs;

     // stop exactly at clip end
   if (elapsed >= st.activeClip.dur - 1e-3) {
     stopReplayLoop();
     stopPreviewHelper(els, st);   
    
     return;
   }
    // advance index to the segment containing `elapsed`
    while (st.kf_idx < st.activeClip.keyframes.length - 2 && elapsed >= st.activeClip.keyframes[st.kf_idx + 1].t) {
      st.kf_idx++;
    }

    const a = st.activeClip.keyframes[st.kf_idx];
    const b = st.activeClip.keyframes[Math.min(st.kf_idx + 1, st.activeClip.keyframes.length - 1)];
    const dt = Math.max(1e-6, b.t - a.t);
    const alpha = Math.max(0, Math.min(1, (elapsed - a.t) / dt));

    // interpolate transform
    const scale = lerp(a.scale, b.scale, alpha);
    const x     = Math.round(lerp(a.x,     b.x,     alpha));
    const y     = Math.round(lerp(a.y,     b.y,     alpha));

    // apply (no recording during replay)
    video.style.transform = st.showBox
      ? 'translate3d(0,0,0) scale(1)'
      : `translate3d(${x}px,${y}px,0) scale(${scale})`;

    // optional: update clip progress bar
    if (typeof clipProgress !== 'undefined') {
      clipProgress.value = Math.min(elapsed, activeClip.dur);
    }

    rafId = requestAnimationFrame(step);
  };
  rafId = requestAnimationFrame(step);
}

export function stopReplayLoop(){
  cancelAnimationFrame(rafId);
  rafId = null;
}

export function playClipHelper(els, st, clips, idx, apply) {
    // disable record while previewing
    els.btnRec.disabled = true;
    els.seek.disabled = true;
    els.btnOriginal.disabled = false;

    st.activeClip = clips[idx];
    st.showingPreview = true;
    st.kf_idx = 0;
    els.playingMode.textContent = st.activeClip.name;

     // show clip bar
    els.clipProgress.min  = 0;
    els.clipProgress.max  = st.activeClip.dur;
    els.clipProgress.value= 0;
    els.clipProgress.classList.remove('d-none');

    renderClipOps(st.activeClip, els.clipOps);

    // reset video and transform
    video.currentTime = st.activeClip.startAbs;
    st.scale = st.activeClip.keyframes[0].scale;
    st.offX = st.activeClip.keyframes[0].x;
    st.offY = st.activeClip.keyframes[0].y;
    apply();

    els.video.play();
    startReplayLoop(st, els, els.video);
}

export function stopPreviewHelper(els, st) {
    if (!st.showingPreview) return;
    els.video.pause();
    alert('preview ended');
    st.showingPreview = false;
    stopReplayLoop();
    st.activeClip = null;
    els.btnRec.disabled = false;
    els.seek.disabled = false;
    els.btnOriginal.disabled = true;
    // hide clip bar, restore seek
    els.clipProgress.classList.add('d-none');

    els.playingMode.textContent = 'Original';

    // reset view
    st.scale = 1; st.offX = 0; st.offY = 0;
    apply();
}