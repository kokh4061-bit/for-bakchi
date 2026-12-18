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

// 진단 화면: 로고를 빠르게 5번 누르면 열린다 (상태 표시줄 색 확인용)
(() => {
  let n = 0, t = 0;
  const logo = document.getElementById('logo');
  if (!logo) return;
  logo.addEventListener('click', () => {
    const now = Date.now(); n = now - t < 600 ? n + 1 : 1; t = now;
    if (n >= 5) { n = 0; open(); }
  });
  const setTc = c => {
    document.querySelectorAll('meta[name=theme-color]').forEach(m => m.remove());
    const m = document.createElement('meta'); m.name = 'theme-color'; m.content = c; document.head.append(m);
    setTimeout(info, 100);
  };
  let box;
  const inset = s => { const d = document.createElement('div'); d.style.cssText = `position:fixed;top:0;left:0;height:env(safe-area-inset-${s},0px)`; document.body.append(d); const v = d.offsetHeight; d.remove(); return v; };
  const info = () => {
    if (!box) return;
    const ua = navigator.userAgent.match(/(SamsungBrowser|Chrome)\/[\d.]+/g)?.join(' ') || navigator.userAgent;
    box.querySelector('pre').textContent = [
      '브라우저: ' + ua,
      '앱 모드: ' + (matchMedia('(display-mode: standalone)').matches ? '설치된 앱' : '브라우저 탭'),
      '기기 다크 모드: ' + (matchMedia('(prefers-color-scheme: dark)').matches ? '켜짐' : '꺼짐'),
      '현재 theme-color: ' + [...document.querySelectorAll('meta[name=theme-color]')].map(m => m.content).join(', '),
      '위 여백(상태바 겹침): ' + inset('top') + 'px',
      '화면 높이: ' + innerHeight + ' / ' + screen.height
    ].join('\n');
  };
  const open = () => {
    box?.remove();
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;background:#fff;color:#111;border-radius:14px;padding:14px;box-shadow:0 6px 30px #0006;font:14px/1.5 system-ui';
    box.innerHTML = '<b>상태 표시줄 진단</b><pre style="white-space:pre-wrap;font:13px/1.5 ui-monospace,monospace;margin:8px 0"></pre>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button data-c="#e53935">빨강</button><button data-c="#1e88e5">파랑</button><button data-c="#0f1a2b">남색</button><button data-c="#eaf4f0">민트</button><button data-x>닫기</button></div>';
    box.querySelectorAll('button').forEach(b => {
      b.style.cssText = 'padding:8px 14px;border-radius:10px;border:1px solid #ccc;background:#f4f4f4;color:#111;font:inherit';
      b.onclick = () => b.dataset.x != null ? (box.remove(), box = null) : setTc(b.dataset.c);
    });
    document.body.append(box); info();
  };
})();
