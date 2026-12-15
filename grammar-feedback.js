(() => {
  'use strict';
  // Call only for a newly graded answer, never on render, navigation or reload.
  window.GrammarFeedback = Object.freeze({
    show(correct, element) {
      if (typeof correct !== 'boolean' || document.hidden ||
          window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
      try { navigator.vibrate?.(correct ? 18 : 30); } catch { /* Unsupported or denied. */ }
      // Visible even where the browser cannot drive a vibration motor.
      try { element?.animate?.([{opacity:.67},{opacity:1}], {
        duration:170, easing:'ease-out'
      }); } catch { /* The static labeled result is always available. */ }
    }
  });
})();
