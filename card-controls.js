/* Recognition cards only: native arrows and a shared example audio preference. */
(() => {
  const key = 'biyori.study.example-auto.v1';
  const bindings = new Map(), autoPlayed = new WeakSet();
  let chosen;
  try { chosen = localStorage.getItem(key); } catch {}
  function mode() {
    return chosen === '1' ? 'example' : chosen === '0' ? 'off' :
      matchMedia('(hover:hover) and (pointer:fine)').matches ? 'example' : 'legacy';
  }
  function setExample(on) {
    chosen = on ? '1' : '0';
    try { localStorage.setItem(key, chosen); } catch {}
    refresh();
  }
  function refresh() {
    for (const [root, binding] of bindings) {
      if (!root.isConnected) { bindings.delete(root); continue; }
      binding.toggle.setAttribute('aria-pressed', String(mode() === 'example'));
    }
  }
  addEventListener('storage', e => {
    if (e.key === key || e.key === null) {
      chosen = e.newValue;
      refresh();
    }
  });
  function playVisible(root, expected) {
    const binding = bindings.get(root);
    if (!binding || (expected && expected !== binding.example) || mode() !== 'example' ||
        document.hidden || document.querySelector('dialog[open]') || !binding.active() ||
        !binding.example.isConnected || !binding.example.getClientRects().length || binding.example.disabled || autoPlayed.has(binding.example)) return;
    autoPlayed.add(binding.example); binding.example.click();
  }
  function bind(root, { active, previous, next, example, stop, loop }) {
    if (!root?.isConnected || !example?.isConnected) return false;
    const previousBinding = bindings.get(root);
    if (previousBinding?.example === example) return mode() === 'example';
    if (previousBinding?.toggle.isConnected) previousBinding.toggle.remove();
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'studyAutoExample';
    button.textContent = '自动例句'; button.title = '切换翻词后自动朗读例句';
    button.setAttribute('aria-label', '自动朗读例句');
    for (const [control, shortcut] of [[previous, 'ArrowLeft'], [next, 'ArrowRight']]) {
      control?.setAttribute('aria-keyshortcuts', shortcut);
    }
    example.insertAdjacentElement('afterend', button);
    window.BiyoriCardLoop?.add(loop?.anchor||button,loop,stop,active);
    bindings.set(root, { active, previous, next, example, toggle: button });
    refresh();
    button.onclick = () => {
      if (!active() || !example.isConnected) return;
      const on = mode() !== 'example';
      setExample(on);
      if (on && !example.disabled) { autoPlayed.add(example); example.click(); }
      if (!on) stop?.();
    };
    const enabled = mode() === 'example';
    if (enabled) requestAnimationFrame(() => playVisible(root, example));
    return enabled;
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.altKey || e.metaKey ||
        e.shiftKey || document.hidden || document.querySelector('dialog[open]') ||
        e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],audio,video,summary')) return;
    for (const binding of bindings.values()) {
      const button = e.key === 'ArrowLeft' ? binding.previous : binding.next;
      if (!binding.example.isConnected || !binding.example.getClientRects().length || !binding.active() || !button?.isConnected) continue;
      e.preventDefault();
      if (!e.repeat && !button.disabled) button.click();
      return;
    }
  });
  window.BiyoriCardControls = Object.freeze({ bind, mode, setExample, playVisible });
})();
