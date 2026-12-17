// Native players retain played ranges across replays of the same resource.
// Require both an uninterrupted start in this prompt and a real played range.
// Pausing, buffering and changing speed do not skip content or reset progress.
(() => {
  'use strict';
  window.BiyoriListeningCoverage = media => {
    let began = false, playing = false, src = '';
    const reset = () => { began = playing = false; src = ''; };
    const audible = () => !media.muted && media.volume > 0 && media.playbackRate > 0;
    const edge = () => Math.min(.035, media.duration * .04);
    const start = () => {
      if (!audible() || media.error) return reset();
      if (media.currentTime === 0 || media.currentTime <= edge()) {
        began = true;
        src = media.currentSrc || media.src;
      }
    };
    media.addEventListener('play', start);
    media.addEventListener('playing', () => {
      start();
      if (began) playing = true;
    });
    for (const event of ['seeking', 'emptied', 'error', 'abort']) media.addEventListener(event, reset);
    media.addEventListener('volumechange', () => { if (!audible()) reset(); });
    function complete() {
      const duration = media.duration, tolerance = edge();
      if (!began || !playing || !src || src !== media.currentSrc || media.error ||
          !media.ended || media.seeking || !audible() || !Number.isFinite(duration) || duration <= 0 ||
          media.currentTime < duration - tolerance) return false;
      const ranges = media.played;
      for (let i = 0; i < ranges.length; i++) {
        if (ranges.start(i) <= tolerance && ranges.end(i) >= duration - tolerance) return true;
      }
      return false;
    }
    return { reset, complete };
  };
})();
