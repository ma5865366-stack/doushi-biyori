/* Recognition cards only: native arrows and a shared word + example audio preference. */
(() => {
  const key = 'biyori.study.example-auto.v1';
  const bindings = new Map(), autoPlayed = new WeakSet();
  const quiet=()=>window.BiyoriQuiet?.enabled()===true;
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
      binding.toggle.setAttribute('aria-pressed', String(!quiet() && mode() === 'example'));
      binding.toggle.disabled=quiet();
      binding.toggle.title=quiet()?'静音学习已开启':'翻词后先听单词，再听例句';
    }
  }
  addEventListener('biyori:quietchange',refresh);
  addEventListener('storage', e => {
    if (e.key === key || e.key === null) {
      chosen = e.newValue;
      refresh();
    }
  });
  function playVisible(root, expected, manual = false) {
    const binding = bindings.get(root);
    if (!binding || (expected && expected !== binding.example) || typeof binding.autoRead !== 'function') return;
    const { example, autoRead } = binding;
    const current = () => bindings.get(root) === binding && !quiet() && mode() === 'example' &&
      !document.hidden && !document.querySelector('dialog[open]') && binding.active() &&
      example.isConnected && !!example.getClientRects().length;
    if (!current() || (!manual && autoPlayed.has(example))) return;
    autoPlayed.add(example);
    autoRead(current);
  }
  function bind(root, { active, previous, next, example, stop, loop, autoRead }) {
    if (!root?.isConnected || !example?.isConnected) return false;
    const previousBinding = bindings.get(root);
    if (previousBinding?.example === example) return quiet() || mode() === 'example';
    if (previousBinding?.toggle.isConnected) previousBinding.toggle.remove();
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'studyAutoExample';
    button.textContent = '自动朗读'; button.title = '翻词后先听单词，再听例句';
    button.setAttribute('aria-label', '自动朗读单词和例句');
    for (const [control, shortcut] of [[previous, 'ArrowLeft'], [next, 'ArrowRight']]) {
      control?.setAttribute('aria-keyshortcuts', shortcut);
    }
    example.insertAdjacentElement('afterend', button);
    window.BiyoriCardLoop?.add(loop?.anchor||button,loop,stop,active);
    bindings.set(root, { active, previous, next, example, toggle: button, autoRead });
    refresh();
    button.onclick = () => {
      if (!active() || !example.isConnected) return;
      const on = mode() !== 'example';
      setExample(on);
      if (on) playVisible(root, example, true);
      if (!on) stop?.();
    };
    const enabled = mode() === 'example';
    if (enabled) requestAnimationFrame(() => playVisible(root, example));
    return quiet() || enabled;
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
