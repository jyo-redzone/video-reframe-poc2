import { hms } from "./utils.js";

function getDisplayedVideoSize(video) {
  const { videoWidth: vw, videoHeight: vh } = video;
  const { clientWidth: cw, clientHeight: ch } = video;

  if (!vw || !vh) return { width: cw, height: ch };

  const videoRatio = vw / vh;
  const containerRatio = cw / ch;

  if (containerRatio > videoRatio) {
    // letterboxed left/right
    const frameHeight = ch;
    const frameWidth = frameHeight * videoRatio;
    return { frameWidth, frameHeight };
  } else {
    // letterboxed top/bottom
    const frameWidth = cw;
    const frameHeight = frameWidth / videoRatio;
    return { frameWidth, frameHeight };
  }
}

// Restrict pan offsets based on zoom level and preview mode
function clampOffsets(st, wrap, video) {
    const {frameWidth, frameHeight} = getDisplayedVideoSize(video);
    if (st.showBox) {
        // full-frame preview: clamp so the crop box never leaves the video area

        /*
            Video frame:
            |<-------------------------- frameWidth -------------------------->|
            |                                                                  |
            |<-halfBoxW->|<----- limitX ------>|                               |
            |            |                                                     |
            |---------------------------                                       |
            |                           |                                      |
            |                           |      .(frame center)                 |
            |         crop box          |                                      |
            |                           |                                      |
            |                           |                                      |
            |---------------------------                                       |
            |                                                                  |
            |                                                                  |
        */
        const cropBoxWidth = frameWidth / st.scale;
        const cropBoxHeight = frameHeight / st.scale;
        const halfBoxW = cropBoxWidth / 2; 
        const halfBoxH = cropBoxHeight / 2;

        const limitX = frameWidth / 2 - halfBoxW;   // ≥ 0
        const limitY = frameHeight / 2 - halfBoxH;   // ≥ 0

        console.log(frameWidth + "x" + frameHeight);
        console.log("LimitX: " + limitX);

        // It can only pan between -limitX and limitX
        st.offX = Math.max(-limitX, Math.min(limitX, st.offX));
        st.offY = Math.max(-limitY, Math.min(limitY, st.offY));
    } else {
        // reframed preview: clamp so the video edges never expose black bars
        const maxX = (st.scale - 1) * wrap.clientWidth / 2;
        const maxY = (st.scale - 1) * wrap.clientHeight / 2;

        st.offX = Math.max(-maxX, Math.min(maxX, st.offX));
        st.offY = Math.max(-maxY, Math.min(maxY, st.offY));
    }
}

// Draw crop box overlay based on current aspect ratio and zoom
function drawBox(st, wrap, video, overlay, ctx) {
    if (!st.showBox) return;            // draw only in full-frame mode
    
    const {frameWidth, frameHeight} = getDisplayedVideoSize(video);
    
    // Resize overlay canvas to match video wrapper
    overlay.width = wrap.clientWidth; 
    overlay.height = wrap.clientHeight;
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    // calculate crop box dimensions based on zoom
    let bw = frameWidth / st.scale;
    let bh = frameHeight / st.scale;

    // calculate crop box position with respect to video wrapper
    const cx = overlay.width / 2;
    const cy = overlay.height / 2;
    const x = cx - bw / 2 + st.offX;
    const y = cy - bh / 2 + st.offY;

    // Draw dashed crop box
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, bw, bh);
    ctx.setLineDash([]);
}

function captureKeyframe(src, st, rec) {
  if (!rec.active || rec.start === null || !src) return;

  const t = video.currentTime - rec.start;
  const cur = {
    t,
    x: Math.round(st.offX),
    y: Math.round(st.offY),
    scale: +st.scale.toFixed(3),
    src, // 'zoom' | 'pan' | 'reset'
  };

//   const last = rec.keyframes[rec.keyframes.length - 1];
//   if (last) {
//     const dt = cur.t - last.t;
//     const dx = Math.abs(cur.x - last.x);
//     const dy = Math.abs(cur.y - last.y);
//     const ds = Math.abs(cur.scale - last.scale);
//     // skip tiny/no changes or spammy intervals
//     if (dt < EPS.MIN_DT) return;
//     if (dx < EPS.PAN && dy < EPS.PAN && ds < EPS.SCALE) return;
//   }
  rec.keyframes.push(cur);
}

export function updateVideoMetaHelper(video, vidMeta) {
  const srcW = video.videoWidth || 0;
  const srcH = video.videoHeight || 0;
  const {frameWidth, frameHeight} = getDisplayedVideoSize(video);
  const tm = hms(video.currentTime || 0);
  vidMeta.textContent = `Src: ${srcW}x${srcH} | View: ${Math.round(frameWidth)}x${Math.round(frameHeight)} | ${tm}`;
}

// Apply current zoom and pan transformations to the video element
export function applyTransform(st, rec, wrap, video, vidMeta, overlay, ctx) {
    clampOffsets(st, wrap, video);
    if (st.showBox) {                    // full-frame preview
        overlay.style.display = 'block';
        video.style.transform = 'translate(0,0) scale(1)';
    } else {                             // reframed preview
        overlay.style.display = 'none';
        video.style.transform = `translate(${st.offX}px,${st.offY}px) scale(${st.scale})`;
    }
    drawBox(st, wrap, video, overlay, ctx);
    captureKeyframe(st.lastInput, st, rec);
    st.lastInput = null;
    updateVideoMetaHelper(video, vidMeta);
}