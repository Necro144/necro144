/* [NS] KZ closing notice (2026-12-29). One file for necro144.com and every *.necro144.com page. Delete it after the closure. */
(function () {
  function show() {
    try { if (sessionStorage.getItem('nsKzNotice') === 'off') return; } catch (e) {}
    if (!document.body || document.getElementById('ns-kz-notice') || window.top !== window.self) return;
    var bar = document.createElement('div');
    bar.id = 'ns-kz-notice';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:99999;max-width:760px;margin:0 auto;display:flex;gap:10px;align-items:flex-start;' +
      'padding:10px 12px;border-radius:12px;background:#1b1f27;color:#f2f4f8;border:1px solid #f0a23a;box-shadow:0 8px 24px rgba(0,0,0,.35);font:13px/1.5 system-ui,Segoe UI,Arial,sans-serif;text-align:left;direction:ltr';
    var text = document.createElement('div');
    text.style.flex = '1';
    text.innerHTML = '<strong style="color:#f0a23a">Notice:</strong> our <strong>Kreedz KZ</strong> server (kz.necro144.com:27055) will close very soon due to unfortunate circumstances. ' +
      'All our other servers stay online. <a href="https://stats.necro144.com/stats/kz.php" style="color:#6fc3ff">View KZ player stats</a>.';
    var close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss notice');
    close.textContent = '×';
    close.style.cssText = 'all:unset;cursor:pointer;font-size:20px;line-height:1;padding:0 4px;color:#cfd5df';
    close.onclick = function () {
      bar.remove();
      try { sessionStorage.setItem('nsKzNotice', 'off'); } catch (e) {}
    };
    bar.appendChild(text);
    bar.appendChild(close);
    document.body.appendChild(bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
