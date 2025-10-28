export function initHls(src) {
    // If the browser can natively play HLS (e.g., Safari), use direct src
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
    }
    // If using hls.js (for browsers without native HLS support)
    else if (window.Hls && Hls.isSupported()) {
        const h = new Hls();
        h.loadSource(src);
        h.attachMedia(video);
    }
    // If HLS is not supported at all
    else {
        console.error('HLS not supported');
    }
}