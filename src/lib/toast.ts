type ToastKind = 'success' | 'error' | 'info';

/** 轻量全局提示条：页面顶部居中，3 秒后自动消失（不依赖任何 UI 库） */
export function showToast(message: string, kind: ToastKind = 'success'): void {
  if (typeof document === 'undefined') return;
  let host = document.getElementById('cit-toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'cit-toast-host';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    host.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;';
    document.body.appendChild(host);
  }
  const palette: Record<ToastKind, { bg: string; fg: string; border: string }> = {
    success: { bg: '#1f3d2b', fg: '#f6f4ea', border: '#2e6b34' },
    error: { bg: '#7a2a1c', fg: '#fff3ee', border: '#b5452f' },
    info: { bg: '#2c3a4a', fg: '#eef4fb', border: '#4a6b8a' },
  };
  const colors = palette[kind];
  const el = document.createElement('div');
  el.textContent = message;
  el.style.cssText = `pointer-events:auto;max-width:min(720px,calc(100vw - 32px));padding:10px 20px;border-radius:999px;font-size:13px;line-height:1.55;font-family:"Microsoft YaHei","PingFang SC",sans-serif;color:${colors.fg};background:${colors.bg};border:1px solid ${colors.border};box-shadow:0 10px 30px rgba(0,0,0,.22);opacity:0;transform:translateY(-10px);transition:opacity .2s ease,transform .2s ease;word-break:break-all;`;
  host.appendChild(el);
  window.requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  });
  window.setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-10px)';
    window.setTimeout(() => el.remove(), 260);
  }, 3200);
}
