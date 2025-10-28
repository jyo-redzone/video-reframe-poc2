import { PAN_STEP, ZOOM_IN, ZOOM_OUT } from './state.js';

export function bindMouse(st, wrap, apply) {
    if(st.showingPreview) return;

    wrap.addEventListener('wheel', e => {
        e.preventDefault();

        st.lastInput = 'zoom';
        
        const z = e.deltaY < 0 ? 1.1 : 0.9;
        
        const nScale = Math.min(st.max, Math.max(st.min, st.scale * z));
        
        if (nScale === st.scale) return;
    
        // Calculate mouse position relative to center
        const rect = wrap.getBoundingClientRect(),
            cx = e.clientX - rect.left - wrap.clientWidth / 2,
            cy = e.clientY - rect.top - wrap.clientHeight / 2;
    
        // Adjust offsets so zoom centers around mouse pointer
        st.offX = (st.offX - cx) * (nScale / st.scale) + cx;
        st.offY = (st.offY - cy) * (nScale / st.scale) + cy;
        st.scale = nScale;
        apply();
    });

    wrap.addEventListener('mousedown', e => {
        st.drag = true; 
        st.lx = e.clientX; 
        st.ly = e.clientY; 
        wrap.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', e => {
        if (!st.drag) return;
        st.lastInput = 'pan';
        st.offX += e.clientX - st.lx; 
        st.offY += e.clientY - st.ly;
        st.lx = e.clientX; 
        st.ly = e.clientY;
        apply();
    });
    
    window.addEventListener('mouseup', () => { 
        st.drag = false; 
        wrap.style.cursor = 'grab'; 
    });

    wrap.addEventListener('auxclick', e => {
        if (e.button !== 1) return;
        st.lastInput = 'reset';
        st.scale = 1; 
        st.offX = st.offY = 0; 
        apply();
    });
}


export function bindKeys(st, apply) {
    if(st.showingPreview) return;

    window.addEventListener('keydown', (e) => {
      // ignore when focused on inputs/textareas/selects
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (['input','textarea','select'].includes(tag)) return;
    
      let handled = false;
    
      switch (e.key) {
        case 'd':
        case 'D':
          st.lastInput = 'pan';
          st.offX -= PAN_STEP;
          handled = true;
          break;
        case 'a':
        case 'A':
          st.lastInput = 'pan';
          st.offX += PAN_STEP;
          handled = true;
          break;
        case 's':
        case 'S':
          st.lastInput = 'pan';
          st.offY -= PAN_STEP;
          handled = true;
          break;
        case 'w':
        case 'W':
          st.lastInput = 'pan';
          st.offY += PAN_STEP;
          handled = true;
          break;
        case ' ': // Space: zoom (Shift+Space = zoom out)
          st.lastInput = 'zoom';
          st.scale = Math.min(st.max, Math.max(st.min, st.scale * (e.shiftKey ? ZOOM_OUT : ZOOM_IN)));
          handled = true;
          break;
        case 'r':
        case 'R':
          st.lastInput = 'reset'; 
          st.scale = 1; 
          st.offX = 0; 
          st.offY = 0;
          handled = true;
          break;
      }
    
      if (handled) {
        e.preventDefault();
        apply();                  
      }
    });
}

export function bindUI(st, rec, els, apply, playClip, stopPreview, updateVideoMeta, toggleRecord) {
    const { overlaySwitch, btnReset, aspect, clipList, btnPlay, playIcon, video, seek, clipProgress, playingMode, btnOriginal, btnRec, recIcon, recTime, vidMeta, clipOps } = els;
    
    btnPlay.onclick = () => { if (video.paused) video.play(); else video.pause(); };
    
    /* prevent native fullscreen on dbl-click */
    video.addEventListener('dblclick', e => e.preventDefault());

    video.addEventListener('play', () => {
        playIcon.className = 'bi bi-pause-fill'; // pause icon
        if (rec.active && rec.start == null) { 
            rec.start = video.currentTime; 
            rec.keyframes.push({
                t: 0, 
                x: Math.round(st.offX), 
                y: Math.round(st.offY), 
                scale: +st.scale.toFixed(3), 
                src: 'init'
            });
        }
    });

    video.addEventListener('pause', () => {
        playIcon.className = 'bi bi-play-fill'; // play icon
    });

    video.addEventListener('ended', () => { 
        st.showingPreview = false;
        st.activeClip = null;
        stopPreview();
    });

    video.addEventListener('loadedmetadata', () => { 
        seek.max = video.duration;
        updateVideoMeta();
    });

    video.addEventListener('timeupdate', () => {
        seek.value = video.currentTime;
        if (st.showingPreview) return;
        updateVideoMeta();
    });

    overlaySwitch.onchange = e => { 
        st.showBox = e.target.checked; 
        apply(); 
    };

    btnReset.onclick = () => { 
        st.scale = 1; 
        st.offX = st.offY = 0; 
        st.lastInput = 'reset';
        apply();  
    };

    aspect.onchange = (e) => { 
        st.aspect = e.target.value;
        apply(); 
    };
    clipList.addEventListener('click', e => { 
        const li = e.target.closest('.clip-item'); 
        if (!li) return; 
        const idx = Number(li.dataset.idx);
        playClip(idx); 
    });
    

    window.addEventListener('resize', apply);
    window.addEventListener('load', apply);

    seek.oninput = e => { video.currentTime = e.target.valueAsNumber; };
    
    btnOriginal.onclick = stopPreview;

    btnRec.onclick = toggleRecord;
}