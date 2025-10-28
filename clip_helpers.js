import { sToHMS, hms } from "./utils.js";
import { EPS } from "./state.js";
/**
 * Analyze keyframes into human-readable ops.
 * Returns: [{type:'zoom'|'pan-x'|'pan-y', start, end, details:{...}}]
 */
function analyzeClipOps(keyframes) {
  if (!keyframes || keyframes.length < 2) return [];
  const ops = [];
  let z = null, px = null, py = null;

  for (let i = 1; i < keyframes.length; i++) {
    const a = keyframes[i - 1], b = keyframes[i];
    const dt = Math.max(1e-6, b.t - a.t);
    const ds = b.scale - a.scale, dx = b.x - a.x, dy = b.y - a.y;

    // prefer explicit source; fallback to deltas
    const isZoom = (b.src === 'zoom') || Math.abs(ds/dt) >= 0.30;
    const isPanX = (b.src === 'pan')  && Math.abs(dx/dt) >= 40 && Math.abs(ds) < EPS.SCALE;
    const isPanY = (b.src === 'pan')  && Math.abs(dy/dt) >= 40 && Math.abs(ds) < EPS.SCALE;

    // ZOOM (ignore pans while zooming)
    if (isZoom) {
      if (!z) z = { start:a.t, last:b.t, from:a.scale, to:b.scale };
      else { z.last = b.t; z.to = b.scale; }
    } else if (z && b.t - z.last >= 0.2) {
      ops.push({ type:'zoom', start:z.start, end:z.last,
        details:{ from:+z.from.toFixed(2), to:+z.to.toFixed(2), dir:(z.to>z.from?'in':'out') } });
      z = null;
    }

    // PAN X
    if (isPanX) {
      if (!px) px = { start:a.t, last:b.t, from:a.x, to:b.x };
      else { px.last = b.t; px.to = b.x; }
    } else if (px && b.t - px.last >= 0.2) {
      ops.push({ type:'pan-x', start:px.start, end:px.last,
        details:{ from:Math.round(px.from), to:Math.round(px.to),
                  dir:(px.to-px.from)>0?'right':'left', px:Math.round(px.to-px.from)} });
      px = null;
    }

    // PAN Y
    if (isPanY) {
      if (!py) py = { start:a.t, last:b.t, from:a.y, to:b.y };
      else { py.last = b.t; py.to = b.y; }
    } else if (py && b.t - py.last >= 0.2) {
      ops.push({ type:'pan-y', start:py.start, end:py.last,
        details:{ from:Math.round(py.from), to:Math.round(py.to),
                  dir:(py.to-py.from)>0?'down':'up', px:Math.round(py.to-py.from)} });
      py = null;
    }
  }

  // flush
  if (z) ops.push({ type:'zoom', start:z.start, end:z.last,
    details:{ from:+z.from.toFixed(2), to:+z.to.toFixed(2), dir:(z.to>z.from?'in':'out') } });
  if (px) ops.push({ type:'pan-x', start:px.start, end:px.last,
    details:{ from:Math.round(px.from), to:Math.round(px.to), dir:(px.to-px.from)>0?'right':'left', px:Math.round(px.to-px.from)} });
  if (py) ops.push({ type:'pan-y', start:py.start, end:py.last,
    details:{ from:Math.round(py.from), to:Math.round(py.to), dir:(py.to-py.from)>0?'down':'up', px:Math.round(py.to-py.from)} });

  return ops.sort((a,b)=>a.start-b.start);
}

function formatOp(op) {
  if (op.type === 'zoom') {
    const {from,to,dir} = op.details;
    return `@ ${sToHMS(op.start)} – ${sToHMS(op.end)} • Zoom ${dir} ${from}× → ${to}×`;
  }
  if (op.type === 'pan-x') {
    const {dir,px} = op.details;
    return `@ ${sToHMS(op.start)} – ${sToHMS(op.end)} • Pan ${dir} (${px}px)`;
  }
  if (op.type === 'pan-y') {
    const {dir,px} = op.details;
    return `@ ${sToHMS(op.start)} – ${sToHMS(op.end)} • Tilt ${dir} (${px}px)`;
  }
  return '';
}

export function renderClipOps(clip, clipOps) {
  const ops = analyzeClipOps(clip.keyframes);
  if (!ops.length) {
    clipOps.innerHTML = '<em>No operations detected.</em>';
    return;
  }
  clipOps.innerHTML = ops.map(o => `<div>• ${formatOp(o)}</div>`).join('');
}

export function appendClipUI(clip, clipList) {
    const li = document.createElement('li');
    li.className = 'list-group-item clip-item d-flex justify-content-between align-items-center';
    li.dataset.idx = clip.id;
    li.innerHTML = `${clip.name} (${hms(clip.startAbs)}-${hms(clip.endAbs)})`;
    clipList.appendChild(li);
}