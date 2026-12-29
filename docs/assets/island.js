// Small enhancements shared by the island sites. No network requests or persistence.
(() => {
  'use strict';
  function bindCopy() {
    document.querySelectorAll('[data-copy]').forEach(button => {
      const target = document.getElementById(button.dataset.copy);
      const status = document.getElementById(button.getAttribute('aria-describedby'));
      if (!target || !status) return;
      button.hidden = false;
      button.addEventListener('click', async () => {
        const text = target.textContent.trim();
        status.textContent = '';
        try {
          await navigator.clipboard.writeText(text);
          status.textContent = button.dataset.success || '주소를 복사했어요.';
        } catch {
          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            range.selectNodeContents(target);
            selection.removeAllRanges();
            selection.addRange(range);
          }
          status.textContent = '자동 복사 실패 · 주소를 직접 복사해 주세요.';
        }
      });
    });
  }
  // On menu pages this file runs inline before the shared footer has been parsed.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindCopy, {once:true,signal:window.udoPage?.signal});
  } else bindCopy();
  // Register only where the browser exposes WebMCP. A restored page keeps its registry.
  const registry = document.modelContext || navigator.modelContext;
  const life = new AbortController();
  window.addEventListener('pagehide', event => { if (!event.persisted) life.abort(); }, {signal: life.signal});
  window.udoPage?.dispose(() => { life.abort(); delete window.islandTool; });
  window.islandTool = spec => {
    if (typeof registry?.registerTool !== 'function') return;
    const unavailable = () => console.info('Optional browser tool unavailable', spec.name);
    try {
      Promise.resolve(registry.registerTool(spec, {signal: life.signal})).catch(unavailable);
    } catch { unavailable(); }
  };
})();
