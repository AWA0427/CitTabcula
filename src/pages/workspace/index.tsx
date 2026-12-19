import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ChartSpec } from '@shared/types';
import { useAnalysisStore } from '../../store/analysis';
import { UploadPanel } from '../../components/UploadPanel';
import { ChartZoomModal } from '../../components/ChartZoomModal';
import { EvidenceDrawer } from '../../components/EvidenceDrawer';
import { ChatDock } from '../../components/ChatDock';
import { AI_VARIANTS, getAiVariant } from '../../lib/aiVariant';
import { AnalysisHeader, type WorkspaceTab } from './AnalysisHeader';
import { DashboardTab } from './DashboardTab';
import { EvidenceTab } from './EvidenceTab';
import { CriticTab } from './CriticTab';
import { SourceTab } from './SourceTab';
import { LoadingView } from './LoadingView';
import { VariantBanner } from './VariantBanner';
import { DEMO_META } from './demoMeta';
import { logPerf } from '../../lib/perf';

const TAB_VALUES: WorkspaceTab[] = ['dashboard', 'evidence', 'critic', 'source'];

/**
 * Workspace v2：由 workspace/ 下的拆分组件重新组装的整页入口
 *
 * 与 legacy Workspace 保持同一份页面状态与流程：加载 → 分析 → 页签切换 →
 * 证据抽屉 → 图表放大 → 对话助手；通过 VITE_WS_V2=1 灰度切入
 */
export function WorkspaceV2() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const analysis = useAnalysisStore((state) => state.analysis);
  const phase = useAnalysisStore((state) => state.phase);
  const error = useAnalysisStore((state) => state.error);
  const steps = useAnalysisStore((state) => state.steps);
  const notice = useAnalysisStore((state) => state.notice);
  const runDemo = useAnalysisStore((state) => state.runDemo);
  const runText = useAnalysisStore((state) => state.runText);
  const loadShared = useAnalysisStore((state) => state.loadShared);
  const reset = useAnalysisStore((state) => state.reset);
  const [tab, setTab] = useState<WorkspaceTab>(() => {
    const urlTab = searchParams.get('tab');
    return urlTab && TAB_VALUES.includes(urlTab as WorkspaceTab) ? (urlTab as WorkspaceTab) : 'dashboard';
  });
  const [claimId, setClaimId] = useState<string | null>(null);
  const [hoveredClaimId, setHoveredClaimId] = useState<string | null>(null);
  const [zoomChart, setZoomChart] = useState<ChartSpec | null>(null);
  const variant = getAiVariant();
  const variantMeta = variant ? AI_VARIANTS[variant] : null;

  useEffect(() => {
    // 只允许用户主动点示例；不再根据 URL 自动拉默认项目
    if (searchParams.get('new')) reset();
    if (searchParams.get('demo') || searchParams.get('new')) {
      setSearchParams({}, { replace: true });
    }
  }, [reset, searchParams, setSearchParams]);

  useEffect(() => {
    if (!analysis) return;
    const urlTab = searchParams.get('tab');
    if (urlTab && TAB_VALUES.includes(urlTab as WorkspaceTab)) setTab(urlTab as WorkspaceTab);
    logPerf('analysis-loaded', undefined, `${analysis.mode}:${analysis.claims.length} claims`);
  }, [analysis?.id]);

  // 【F12】页签与 URL 同步：?tab=evidence|critic|source，刷新或分享后直达
  useEffect(() => {
    const current = searchParams.get('tab') ?? 'dashboard';
    if (current === tab) return;
    const next = new URLSearchParams(searchParams);
    if (tab === 'dashboard') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
    logPerf('tab-switch', undefined, tab);
  }, [tab, searchParams, setSearchParams]);

  // 【B23】分享链接：URL 带 ?analysisId=xxx 时从服务端缓存加载该结果
  useEffect(() => {
    const sharedId = searchParams.get('analysisId');
    if (sharedId) void loadShared(sharedId);
  }, [searchParams, loadShared]);

  const openClaim = (id: string) => setClaimId(id);

  if (phase === 'loading') {
    return <LoadingView steps={steps} notice={notice} />;
  }

  if (!analysis) {
    return (
      <div className="container-wide py-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="kicker">开始分析</div>
            <h1 className="display-md mt-3 font-serif">把材料放进来，开始查证据</h1>
            <p className="mt-2 max-w-xl text-[15px] leading-7 text-[var(--muted)]">
              支持粘贴文本、上传 .txt / .md / .csv；没有 API Key 也能先看示例。
            </p>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
            <span className="status-dot text-[var(--verified)]" />
            无 Key 自动降级 · 示例可离线
          </div>
        </div>

        {variantMeta && <VariantBanner meta={variantMeta} />}

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-[13px] leading-6 text-[var(--danger)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">上一次分析没有完成</p>
              <p className="mt-0.5">{error}</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => { reset(); navigate('/app?new=1'); }}>
              重新开始
            </button>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <UploadPanel
            onSubmit={(input) => {
              void runText(input);
            }}
          />

          <div className="space-y-3">
            <div className="panel p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="label">示例</p>
                  <h2 className="mt-1 font-serif text-[18px] font-bold">先看澄野生活，60 秒</h2>
                </div>
                <span className="folio">№ 02</span>
              </div>
              <p className="mt-2 text-[13px] leading-6 text-[var(--muted)]">数字、公式和拦截记录都能查</p>
              <button
                type="button"
                onClick={() => void runDemo('consumer-q3')}
                className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-3 text-left transition-colors hover:bg-[var(--surface-2)]"
              >
                <span>
                  <span className="mono block text-[12px] text-[var(--accent)]">01 / 示例</span>
                  <span className="mt-0.5 block text-[15px] font-bold">澄野生活 Q3 经营复盘</span>
                  <span className="mt-0.5 block text-[12px] text-[var(--muted)]">消费零售 · 全渠道 · 1 条拦截</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              </button>
              <details className="mt-3">
                <summary className="cursor-pointer text-[12px] text-[var(--muted)]">其他示例</summary>
                <div className="mt-2 space-y-1.5">
                  {DEMO_META.slice(1).map((demo) => (
                    <button key={demo.id} type="button" onClick={() => void runDemo(demo.id)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-2 text-left text-[13px] hover:border-[var(--accent-border)]">
                      <span><b>{demo.title}</b><span className="ml-1 text-[var(--muted)]">{demo.meta}</span></span>
                      <ArrowUpRight className="h-3 w-3 text-[var(--muted)]" />
                    </button>
                  ))}
                </div>
              </details>
            </div>
            <div className="panel p-4">
              <p className="text-[13px] font-bold">没有数据残留</p>
              <p className="mt-1 text-[12px] leading-6 text-[var(--muted)]">示例只有点击后才载入；清空后不会自动恢复</p>
              <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => { try { localStorage.removeItem('evidenceflow-analysis'); } catch { /* ignore */ } reset(); }}>
                清空本地记录
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-wide py-6 print-page">
      <AnalysisHeader analysis={analysis} tab={tab} onTab={setTab} />

      {tab === 'dashboard' && (
        <DashboardTab
          key={analysis.id}
          analysis={analysis}
          onEvidence={openClaim}
          onExpand={setZoomChart}
          onGoEvidence={() => setTab('evidence')}
          onGoCritic={() => setTab('critic')}
          hoveredClaimId={hoveredClaimId}
          onHoverClaim={setHoveredClaimId}
        />
      )}
      {tab === 'evidence' && (
        <EvidenceTab
          analysis={analysis}
          onEvidence={openClaim}
          hoveredClaimId={hoveredClaimId}
          onHoverClaim={setHoveredClaimId}
        />
      )}
      {tab === 'critic' && <CriticTab analysis={analysis} onEvidence={openClaim} />}
      {tab === 'source' && <SourceTab analysis={analysis} onEvidence={openClaim} />}

      <EvidenceDrawer
        analysis={analysis}
        claimId={claimId}
        hoveredClaimId={hoveredClaimId}
        onHoverClaim={setHoveredClaimId}
        onClose={() => setClaimId(null)}
        onNavigate={(id) => setClaimId(id)}
        onOpenSource={() => {
          setClaimId(null);
          setTab('source');
        }}
      />
      <ChartZoomModal
        chart={zoomChart}
        onClose={() => setZoomChart(null)}
        onEvidence={(id) => {
          setZoomChart(null);
          openClaim(id);
        }}
      />
      <ChatDock analysis={analysis} onCitation={openClaim} />
    </div>
  );
}

export default WorkspaceV2;
