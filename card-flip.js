/* Warm only adjacent study photos. Never block rendering or save progress here. */
(() => {
  const cache = new Map();
  let frame = 0, timer = 0;
  function prime(src) {
    if (document.hidden || !src) return;
    if (cache.has(src)) {
      const img = cache.get(src);
      cache.delete(src); cache.set(src, img);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.fetchPriority = 'low';
    img.onerror = () => { if (cache.get(src) === img) cache.delete(src); };
    cache.set(src, img);
    img.src = src;
    img.decode?.().catch(() => {});
    while (cache.size > 5) cache.delete(cache.keys().next().value);
  }
  function warm(...sources) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    const connection = navigator.connection;
    if (document.hidden || connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return;
    const paths = [...new Set(sources.filter(Boolean))].slice(0, 2);
    if (!paths.length) return;
    // Let the visible image and controls paint before issuing low-priority work.
    frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        if (document.hidden) return;
        paths.forEach(prime);
      }, 24);
    });
  }
  window.BiyoriCardFlip = Object.freeze({warm,prime});
})();
