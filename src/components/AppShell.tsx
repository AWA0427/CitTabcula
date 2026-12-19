import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  FileSearch,
  History,
  Info,
  LogIn,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  UserRound,
  X,
} from 'lucide-react';
import type { AnalysisResult, ApiConfigResponse } from '@shared/types';
import { Logo } from './Logo';
import { useAnalysisStore } from '../store/analysis';
import { useAuthStore } from '../store/auth';
import { CLIENT_KEY_CHANGED_EVENT, fetchConfig, getClientKey } from '../lib/api';
import { cn, relativeTime } from '../lib/format';

const NAV = [
  { to: '/app?new=1', label: '工作台', icon: FileSearch, hint: '上传材料 / 查看证据' },
  { to: '/settings', label: '设置', icon: Settings, hint: '外观 / API / 隐私' },
  { to: '/about', label: '关于', icon: Info, hint: '为什么做 / 怎么工作' },
];

const DAY = 86_400_000;

/** 顶栏常驻徽标：根据服务端配置 + 客户端 Key 判断当前是否走真实模型 */
function ModelModeBadge() {
  const [config, setConfig] = useState<ApiConfigResponse | null>(null);
  const [clientKey, setClientKey] = useState(() => getClientKey());

  useEffect(() => {
    void fetchConfig().then(setConfig).catch(() => setConfig(null));
    const syncKey = () => setClientKey(getClientKey());
    window.addEventListener(CLIENT_KEY_CHANGED_EVENT, syncKey);
    return () => window.removeEventListener(CLIENT_KEY_CHANGED_EVENT, syncKey);
  }, []);

  const hasClientKey = Boolean(clientKey) && config?.allowClientKey !== false;
  const serverReady = Boolean(config) && config?.demoMode === false;
  const realModel = hasClientKey || serverReady;

  return (
    <span
      className={cn('chip', realModel ? 'chip-verified' : 'chip-warning')}
      title={
        hasClientKey
          ? '当前会话 Key 已配置，使用真实模型'
          : serverReady
            ? '服务端已配置 Key，使用真实模型'
            : '本地启发式模式，未调用模型'
      }
    >
      <span className="status-dot" /> {realModel ? '真实模型' : '本地模式'}
    </span>
  );
}

/** 把最近分析按时间分组：今天 / 本周 / 更早 */
function groupHistory(history: AnalysisResult[]) {
  const now = Date.now();
  const today: AnalysisResult[] = [];
  const week: AnalysisResult[] = [];
  const earlier: AnalysisResult[] = [];
  history.forEach((item) => {
    const time = new Date(item.createdAt).getTime();
    if (!Number.isFinite(time)) earlier.push(item);
    else if (now - time < DAY) today.push(item);
    else if (now - time < DAY * 7) week.push(item);
    else earlier.push(item);
  });
  return (
    [
      ['今天', today],
      ['本周', week],
      ['更早', earlier],
    ] as const
  ).filter(([, items]) => items.length > 0);
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('evidenceflow-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const navigate = useNavigate();
  const history = useAnalysisStore((state) => state.history);
  const currentAnalysis = useAnalysisStore((state) => state.analysis);
  const loadHistory = useAnalysisStore((state) => state.loadHistory);
  const removeHistory = useAnalysisStore((state) => state.removeHistory);
  const user = useAuthStore((state) => state.user);
  const check = useAuthStore((state) => state.check);

  useEffect(() => {
    void check();
  }, [check]);

  useEffect(() => {
    try {
      localStorage.setItem('evidenceflow-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
    } catch {
      // localStorage 可能被隐私模式禁用
    }
  }, [sidebarCollapsed]);

  // Ctrl / Cmd + B 收起或展开侧栏
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setSidebarCollapsed((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const groups = useMemo(() => groupHistory(history), [history]);

  const title =
    location.pathname.startsWith('/settings')
      ? '设置'
      : location.pathname.startsWith('/about')
        ? '关于'
        : '工作台';

  /** 在工作台里把当前报告名接在面包屑后面，顶栏就不再是空话 */
  const showAnalysisTitle = location.pathname.startsWith('/app') && Boolean(currentAnalysis);

  return (
    <div className={cn('app-shell', sidebarCollapsed && 'sidebar-collapsed')}>
      {menuOpen && <div className="overlay z-40 lg:hidden" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
      <aside className={cn('sidebar', menuOpen && 'open', sidebarCollapsed && 'collapsed')}>
        <div className={cn('sidebar-head flex h-[var(--header)] shrink-0 items-center border-b border-[var(--line)] px-3', sidebarCollapsed ? 'justify-center' : 'justify-between gap-2')}>
          <Logo compact={sidebarCollapsed} />
          <div className="flex items-center gap-1">
            {/* 开关用 fixed 定位：展开 / 收起时点击区域都在窗口左下角同一位置 */}
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
              aria-expanded={!sidebarCollapsed}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
            <button type="button" className="btn btn-icon btn-quiet only-mobile" onClick={() => setMenuOpen(false)} aria-label="关闭菜单">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="mt-3 shrink-0 space-y-0.5" aria-label="主导航">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => cn('nav-item', isActive && 'active')}
                title={sidebarCollapsed ? `${item.label} · ${item.hint}` : undefined}
              >
                <Icon className="nav-icon h-4 w-4" />
                <span className="rail-hide flex-1">{item.label}</span>
                <ChevronRight className="rail-hide h-3 w-3 opacity-40" />
              </NavLink>
            );
          })}
        </nav>

        <div className="rail-hide mx-2 my-3 h-px bg-[var(--line)]" />

        <div className="rail-hide min-h-0 flex-1 overflow-y-auto px-1 pb-4 scroll-thin">
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="label">最近分析</span>
            <span className="flex items-center gap-1 text-[11px] text-[var(--muted-2)]">
              <History className="h-3 w-3" /> {history.length}
            </span>
          </div>
          {history.length === 0 ? (
            <div className="mt-2 rounded-xl border border-dashed border-[var(--line-strong)] px-3 py-4 text-center">
              <span className="seal mx-auto" aria-hidden="true">证</span>
              <p className="mt-2 text-[12px] leading-relaxed text-[var(--muted-2)]">还没有底稿。载入一个示例，或上传你的会议纪要。</p>
              <button
                type="button"
                className="btn btn-ghost btn-sm mt-3"
                onClick={() => {
                  navigate('/app?new=1');
                  setMenuOpen(false);
                }}
              >
                去载入示例
              </button>
            </div>
          ) : (
            groups.map(([label, items]) => (
              <div key={label}>
                <p className="history-group-label">{label}</p>
                <ul className="space-y-0.5">
                  {items.map((item) => (
                    <li key={item.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => {
                          loadHistory(item.id);
                          navigate('/app');
                          setMenuOpen(false);
                        }}
                        className={cn('history-item', currentAnalysis?.id === item.id && 'is-current')}
                        title={item.title}
                      >
                        <p className="truncate pr-5 text-[13px] font-semibold">{item.title}</p>
                        <p className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-[var(--muted-2)]">
                          <span className="truncate">
                            {item.mode === 'demo' ? '示例' : item.mode === 'local' ? '本地' : '实时'} · {relativeTime(item.createdAt)}
                          </span>
                          <span className="shrink-0 whitespace-nowrap">
                            {item.claims.length} 条
                            {item.safety.blockedClaims > 0 && <span className="ml-1.5 text-[var(--seal)]">拦截 {item.safety.blockedClaims}</span>}
                          </span>
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeHistory(item.id);
                        }}
                        aria-label={`从最近分析中移除 ${item.title}`}
                        title="移除这条记录"
                        className="absolute right-1.5 top-2 hidden h-5 w-5 items-center justify-center rounded-md text-[var(--muted-2)] transition-colors hover:bg-[var(--surface-3)] hover:text-[var(--ink)] group-hover:flex"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        <div className="shrink-0 border-t border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2.5 text-[12px] text-[var(--muted)]">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="status-dot text-[var(--verified)]" />
            </span>
            <span className="rail-hide flex-1 truncate">{user ? `已登录 · ${user.username}` : '游客 · 可离线演示'}</span>
            <span className="rail-hide mono text-[11px] tracking-wider text-[var(--muted-2)]">v0.9.0</span>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="topbar">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="btn btn-icon btn-quiet only-mobile" onClick={() => setMenuOpen(true)} aria-label="打开菜单">
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden min-w-0 items-center gap-2 text-[13px] text-[var(--muted)] sm:flex">
              <span className="shrink-0">工作区</span>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <span className={cn('shrink-0', !showAnalysisTitle && 'font-semibold text-[var(--ink)]')}>{title}</span>
              {showAnalysisTitle && currentAnalysis && (
                <>
                  <ChevronRight className="h-3 w-3 shrink-0" />
                  <span className="truncate font-semibold text-[var(--ink)]">{currentAnalysis.title}</span>
                </>
              )}
            </div>
            <span className="mono rounded border border-[var(--line)] px-1.5 py-0.5 text-[12px] text-[var(--muted)] sm:hidden">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <ModelModeBadge />
            <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/app?new=1')}>
              <Plus className="h-3.5 w-3.5" /> 新建分析
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/login')}
              aria-label={user ? `已登录 ${user.username}` : '登录'}
            >
              {user ? <UserRound className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{user ? user.username : '登录'}</span>
            </button>
          </div>
        </header>

        <main className="min-h-[calc(100vh-var(--header))] pb-24">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
