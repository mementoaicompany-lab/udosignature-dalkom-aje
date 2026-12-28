// Small enhancements shared by the island sites. No network requests or persistence.
(() => {
  'use strict';
  document.querySelectorAll('[data-copy]').forEach(button => {
    const target = document.getElementById(button.dataset.copy);
    const status = document.getElementById(button.getAttribute('aria-describedby'));
    if (!target || !status || !navigator.clipboard?.writeText) return;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const text = target.innerText.trim();
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = button.dataset.success || '복사했어요.';
      } catch {
        status.textContent = '내용을 길게 눌러 직접 복사해 주세요.';
      }
    });
  });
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
