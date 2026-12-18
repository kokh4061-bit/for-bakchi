// 서비스 워커 등록, 새 버전 알림, 곡 데이터 영구 저장 요청
(() => {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return; reloading = true; location.reload();
  });
  const offer = w => {
    const t = document.getElementById('toast'); if (!t) return;
    t.textContent = '새 버전이 있어요.';
    const b = document.createElement('button'); b.textContent = '업데이트';
    b.onclick = () => { t.hidden = true; w.postMessage('skipWaiting'); };
    t.append(b); t.classList.remove('out'); t.hidden = false;
  };
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w && w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      // 앱으로 돌아올 때마다 새 버전 확인
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  });
})();

