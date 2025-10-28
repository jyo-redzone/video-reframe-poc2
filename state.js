// Central state object for tracking zoom, pan, and UI state
export const st = {
    scale: 1,           // Current zoom level
    min: 1,             // Minimum zoom level
    max: 8,             // Maximum zoom level
    offX: 0,            // Horizontal pan offset
    offY: 0,            // Vertical pan offset
    drag: false,        // Whether user is dragging (panning)
    lx: 0,              // Last X position of mouse during drag
    ly: 0,              // Last Y position of mouse during drag
    aspect: '16:9',     // Aspect ratio for crop box
    showBox: false,     // Whether to show the crop box overlay
    showingPreview: false, // Showing preview. Block mouse and keyboard listeners
    kf_idx: 0,          // key frame index while showing preview
    activeClip: 0,      // active clip index which is being previewed
    lastInput: null     // 'zoom' | 'pan' | 'reset'
};

export const rec = {
    active: false, 
    start: null,
    dur: null,
    keyframes: [], 
};

export const clips = []; // saved clips

export const EPS = { 
    SCALE: 0.02, 
    PAN: 3, 
    MIN_DT: 0.05 
};

export const PAN_STEP = 20;
export const ZOOM_IN = 1.1;
export const ZOOM_OUT = 0.9;