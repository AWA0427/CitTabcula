import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AgentStep, AnalysisResult, AnalyzeRequest, SourceKind, StreamEvent } from '@shared/types';
import { streamAnalysis } from '../lib/api';
import { useSettingsStore } from './settings';

type Phase = 'idle' | 'loading' | 'ready' | 'error';

interface RunInput {
  title?: string;
  text: string;
  sourceName?: string;
  kind?: SourceKind;
}

interface AnalysisState {
  analysis: AnalysisResult | null;
  history: AnalysisResult[];
  steps: AgentStep[];
  phase: Phase;
  error: string | null;
  notice: string | null;
  runDemo: (caseId: string) => Promise<void>;
  runText: (input: RunInput) => Promise<void>;
  loadShared: (analysisId: string) => Promise<void>;
  loadHistory: (id: string) => void;
  removeHistory: (id: string) => void;
  reset: () => void;
  clearError: () => void;
}

type AnalysisSet = (partial: Partial<AnalysisState> | ((state: AnalysisState) => Partial<AnalysisState>)) => void;

/** 统一处理分析流事件：stage/token/result 之外，把 critic/repair/tool 写进 notice，让质疑官与修复回路在加载态可见 */
function applyAnalysisEvent(event: StreamEvent, set: AnalysisSet): void {
  if (event.type === 'stage') {
    set((state) => ({ steps: [...state.steps.filter((item) => item.id !== event.step.id), event.step] }));
  }
  if (event.type === 'token') set({ notice: event.text });
  if (event.type === 'critic') {
    const critics = event.data.critics;
    const high = critics.filter((item) => item.severity === 'high').length;
    set({ notice: `质疑官：提出 ${critics.length} 条质疑${high ? `（其中 ${high} 条高严重度）` : ''}，等待修复与发布闸门…` });
  }
  if (event.type === 'repair') {
    const repair = event.data;
    const outcome = repair.outcome === 'fixed' ? '已修复' : repair.outcome === 'partial' ? '部分修复' : '修复未成功';
    set({ notice: `修复回路：${repair.claimId}「${repair.before || '—'}」→「${repair.after || '—'}」（${outcome}）` });
  }
  if (event.type === 'tool') {
    set({ notice: `工具调用：${event.tool?.label || event.tool?.name || event.stepId}` });
  }
  if (event.type === 'error') set({ error: event.message });
  if (event.type === 'result') {
    set((state) => ({
      analysis: event.data,
      steps: event.data.agentSteps,
      phase: 'ready',
      history: [event.data, ...state.history.filter((item) => item.id !== event.data.id)].slice(0, 5),
    }));
  }
}

export const useAnalysisStore = create<AnalysisState>()(
  persist(
    (set, get) => ({
      analysis: null,
      history: [],
      steps: [],
      phase: 'idle',
      error: null,
      notice: null,

      runDemo: async (caseId) => {
        set({ phase: 'loading', steps: [], error: null, notice: null, analysis: null });
        try {
          const result = await streamAnalysis(
            { demoCaseId: caseId, text: '' },
            {
              onEvent: (event) => {
                applyAnalysisEvent(event, set);
              },
              onError: (message) => set({ error: message }),
            },
          );
          if (!result && get().phase !== 'ready') {
            set({ phase: 'error', error: get().error || '分析没有返回结果，请重试' });
          }
        } catch (error) {
          set({ phase: 'error', error: error instanceof Error ? error.message : '分析失败，请重试' });
        }
      },

      runText: async (input) => {
        set({ phase: 'loading', steps: [], error: null, notice: null, analysis: null });
        const settings = useSettingsStore.getState();
        try {
          const result = await streamAnalysis(
            {
              ...input,
              baseUrl: settings.apiBase,
              model: settings.model || undefined,
              temperature: settings.temperature,
            } as AnalyzeRequest,
            {
              onEvent: (event) => {
                applyAnalysisEvent(event, set);
              },
              onError: (message) => set({ error: message }),
            },
          );
          if (!result && get().phase !== 'ready') {
            set({ phase: 'error', error: get().error || '分析没有返回结果，请重试' });
          }
        } catch (error) {
          set({ phase: 'error', error: error instanceof Error ? error.message : '分析失败，请重试' });
        }
      },

      loadHistory: (id) => {
        const item = get().history.find((entry) => entry.id === id);
        if (!item) return;
        set({ analysis: item, steps: item.agentSteps, phase: 'ready', error: null });
      },

      // 【B23】分享链接：按 URL 里的 analysisId 从服务端权威缓存取回结果
      loadShared: async (analysisId) => {
        set({ phase: 'loading', steps: [], error: null, notice: null });
        try {
          const response = await fetch(`/api/analysis/${encodeURIComponent(analysisId)}`);
          if (!response.ok) {
            throw new Error(response.status === 404 ? '分享的分析结果不存在或已过期（服务重启后缓存会清空），请重新分析' : `加载分享结果失败（${response.status}）`);
          }
          const data = (await response.json()) as AnalysisResult;
          set((state) => ({
            analysis: data,
            steps: data.agentSteps,
            phase: 'ready',
            history: [data, ...state.history.filter((item) => item.id !== data.id)].slice(0, 5),
          }));
        } catch (error) {
          const stillHasAnalysis = Boolean(get().analysis);
          set({
            phase: stillHasAnalysis ? 'ready' : 'error',
            error: error instanceof Error ? error.message : '加载分享结果失败',
          });
        }
      },

      removeHistory: (id) => {
        set((state) => ({ history: state.history.filter((item) => item.id !== id) }));
      },

      reset: () => set({ analysis: null, steps: [], phase: 'idle', error: null, notice: null }),
      clearError: () => set({ error: null }),
    }),
    {
      name: 'cittabcula-analysis',
      version: 1,
      partialize: (state) => ({ history: state.history }),
    },
  ),
);
