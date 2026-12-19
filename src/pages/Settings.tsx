import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Palette,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Wand2,
  XCircle,
} from 'lucide-react';
import type { ApiConfigResponse } from '@shared/types';
import { AppearancePanel } from '../components/AppearancePanel';
import { clearClientKey, downloadJSON, fetchConfig, getClientKey, setClientKey } from '../lib/api';
import { useAnalysisStore } from '../store/analysis';
import { showToast } from '../lib/toast';
import { useSettingsStore } from '../store/settings';
import { cn } from '../lib/format';

/** 国产 / 主流模型服务商预设：选中即填 Base URL 与模型名，仍可手动修改 */
const PROVIDER_PRESETS = [
  { id: 'deepseek', name: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-chat', site: 'https://platform.deepseek.com' },
  { id: 'minimax', name: 'MiniMax', base: 'https://api.minimaxi.com/v1', model: 'MiniMax-M2', site: 'https://platform.minimaxi.com' },
  { id: 'zhipu', name: '智谱 GLM', base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-plus', site: 'https://open.bigmodel.cn' },
  { id: 'qwen', name: '通义千问', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-max', site: 'https://dashscope.console.aliyun.com' },
  { id: 'kimi', name: 'Kimi（Moonshot）', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', site: 'https://platform.moonshot.cn' },
  { id: 'doubao', name: '豆包（火山方舟）', base: 'https://ark.cn-beijing.volces.com/api/v3', model: '', site: 'https://console.volcengine.com/ark' },
] as const;

type Section = 'appearance' | 'api' | 'data';

export function Settings() {
  const settings = useSettingsStore();
  const history = useAnalysisStore((state) => state.history);
  const clearHistory = useAnalysisStore((state) => state.removeHistory);
  const [section, setSection] = useState<Section>('appearance');
  const [config, setConfig] = useState<ApiConfigResponse | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [savedKey, setSavedKey] = useState(Boolean(getClientKey()));

  useEffect(() => {
    fetchConfig()
      .then(setConfig)
      .catch(() => setConfig(null));
    setKeyInput(getClientKey());
  }, []);

  const sections: Array<{ id: Section; label: string; icon: typeof KeyRound; note: string }> = [
    { id: 'appearance', label: '外观', icon: Palette, note: '主题 / 底色 / 字号' },
    { id: 'api', label: 'API 与模型', icon: KeyRound, note: 'Key / Base URL / Model' },
    { id: 'data', label: '数据与隐私', icon: Database, note: '导出 / 清除 / 存储' },
  ];

  return (
    <div className="settings-shell py-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <div className="kicker">设置</div>
          <h1 className="display-md mt-3 font-serif">设置</h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted)]">
            这里改的主题、底色、字号和模型设置会保存到当前浏览器；临时 Key 只在当前标签页有效。
          </p>
        </div>
        <span className="flex items-center gap-2 pb-1 text-[12px] text-[var(--muted)]">
          <span className="status-dot text-[var(--verified)]" />
          改动即时生效，自动保存在本机
        </span>
      </header>

      <div className="grid gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start">
        <aside className="lg:sticky lg:top-[calc(var(--header)+20px)]">
          <nav className="panel p-2" aria-label="设置分区">
            <p className="label px-3 pt-2 pb-1.5">设置分区</p>
            {sections.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={cn('settings-nav-item', active && 'is-active')}
                >
                  <span className="settings-nav-icon">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold">{item.label}</span>
                    <span className="mt-0.5 block text-[12px] text-[var(--muted-2)]">{item.note}</span>
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="panel mt-3 p-3 text-[12px] leading-6 text-[var(--muted)]">
            <span className="font-semibold text-[var(--ink-soft)]">快捷键：</span>
            按 <kbd className="mono rounded border border-[var(--line)] px-1">Esc</kbd> 关闭抽屉，<kbd className="mono rounded border border-[var(--line)] px-1">Enter</kbd> 在追问框发送
          </div>
        </aside>

        <div className="min-w-0 space-y-4">
          {section === 'api' && (
            <ApiSection
              config={config}
              keyInput={keyInput}
              setKeyInput={setKeyInput}
              showKey={showKey}
              setShowKey={setShowKey}
              testing={testing}
              testResult={testResult}
              savedKey={savedKey}
              onSave={() => {
                setClientKey(keyInput);
                setSavedKey(Boolean(keyInput.trim()));
                setTestResult({ ok: true, message: keyInput.trim() ? '临时 Key 已保存到当前标签页' : '已清除临时 Key' });
              }}
              onTest={async () => {
                setTesting(true);
                setTestResult(null);
                try {
                  const response = await fetch('/api/test-key', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      clientKey: keyInput.trim() || undefined,
                      baseUrl: settings.apiBase,
                      model: settings.model || undefined,
                    }),
                  });
                  const json = (await response.json()) as { ok: boolean; latency?: number; error?: string; reply?: string; model?: string };
                  if (json.ok) {
                    setTestResult({ ok: true, message: `连接成功 · ${json.model} · ${json.latency}ms · 返回「${json.reply}」` });
                  } else {
                    setTestResult({ ok: false, message: json.error || '连接失败' });
                  }
                } catch (error) {
                  setTestResult({ ok: false, message: error instanceof Error ? error.message : '连接失败' });
                } finally {
                  setTesting(false);
                }
              }}
              onClear={() => {
                clearClientKey();
                setKeyInput('');
                setSavedKey(false);
                setTestResult({ ok: true, message: '已清除当前标签页的临时 Key' });
              }}
            />
          )}
          {section === 'appearance' && <AppearancePanel />}
          {section === 'data' && <DataSection history={history} clearHistory={clearHistory} />}
        </div>
      </div>
    </div>
  );
}

function ApiSection({
  config,
  keyInput,
  setKeyInput,
  showKey,
  setShowKey,
  testing,
  testResult,
  savedKey,
  onSave,
  onTest,
  onClear,
}: {
  config: ApiConfigResponse | null;
  keyInput: string;
  setKeyInput: (value: string) => void;
  showKey: boolean;
  setShowKey: (value: boolean) => void;
  testing: boolean;
  testResult: { ok: boolean; message: string } | null;
  savedKey: boolean;
  onSave: () => void;
  onTest: () => void;
  onClear: () => void;
}) {
  const settings = useSettingsStore();
  const serverReady = Boolean(config && !config.demoMode);
  const clientKeyAllowed = config?.allowClientKey !== false;
  const sessionKeyReady = clientKeyAllowed && savedKey;
  const keyReady = serverReady || sessionKeyReady;
  const keyStatus = serverReady
    ? '服务端 Key 已配置'
    : sessionKeyReady
      ? '当前会话 Key 已配置'
      : '未配置 Key';

  const activePreset = PROVIDER_PRESETS.find((item) => item.base === settings.apiBase);

  return (
    <>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <div>
            <span className="label">模型网关</span>
            <h2 className="mt-0.5 font-serif text-lg font-bold">API 与模型</h2>
          </div>
          <span className={cn('chip', keyReady ? 'chip-verified' : 'chip-warning')}>
            <span className="status-dot" /> {keyStatus}
          </span>
        </div>

        <div className="space-y-4 p-4">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[200px] flex-1">
                <label className="field-label" htmlFor="api-preset">服务商预设</label>
                <select
                  id="api-preset"
                  className="select preset-select"
                  value={activePreset?.id ?? ''}
                  onChange={(event) => {
                    const preset = PROVIDER_PRESETS.find((item) => item.id === event.target.value);
                    if (preset) {
                      settings.setApiBase(preset.base);
                      settings.setModel(preset.model);
                    }
                  }}
                >
                  <option value="">自定义（手动填写下面的 Base URL / Model）</option>
                  {PROVIDER_PRESETS.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>
              {activePreset ? (
                <a href={activePreset.site} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                  去 {activePreset.name} 官网 <span aria-hidden="true">↗</span>
                </a>
              ) : null}
            </div>
            <p className="field-hint mt-1.5">
              选中会自动填好 Base URL 与模型名，仍可手动改（模型名以各官网当前文档为准）；API Key 到对应官网申请。
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="api-base">Base URL</label>
              <input
                id="api-base"
                className="input mono text-[13px]"
                value={settings.apiBase}
                onChange={(event) => settings.setApiBase(event.target.value)}
                placeholder="https://api.deepseek.com"
              />
              <p className="field-hint mt-1">服务端只接受白名单内的地址；不合法或不在白名单时会回退到服务端配置</p>
            </div>
            <div>
              <label className="field-label" htmlFor="api-model">Model</label>
              <input
                id="api-model"
                className="input mono text-[13px]"
                value={settings.model}
                onChange={(event) => settings.setModel(event.target.value)}
                placeholder={activePreset ? activePreset.model || '推理接入点 ID（ep-…）' : '留空则跟随服务端配置'}
              />
              <p className="field-hint mt-1">留空即使用服务端配置的模型；换模型不改变证据校验逻辑，只改变抽取与解释质量</p>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="api-key">临时 API Key（只存当前标签页）</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  id="api-key"
                  type={showKey ? 'text' : 'password'}
                  className="input mono pl-8 pr-9 text-[13px]"
                  value={keyInput}
                  onChange={(event) => setKeyInput(event.target.value)}
                  placeholder={
                    !clientKeyAllowed
                      ? '服务端已禁用浏览器临时 Key'
                      : serverReady
                        ? '服务端已配置；留空即使用服务端 Key'
                        : 'sk-…（不会上传到 GitHub）'
                  }
                  autoComplete="off"
                  spellCheck={false}
                  disabled={!clientKeyAllowed}
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)]"
                  onClick={() => setShowKey(!showKey)}
                  aria-label={showKey ? '隐藏 Key' : '显示 Key'}
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onSave} disabled={!clientKeyAllowed}>
                保存
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={onTest} disabled={testing || (!clientKeyAllowed && !serverReady)}>
                {testing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />} 测试
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <p className="field-hint">
                {!clientKeyAllowed
                  ? '当前服务端已关闭浏览器临时 Key（ALLOW_CLIENT_KEY=false），请使用服务端环境变量配置'
                  : '页面不会把 Key 写入 localStorage，关闭标签页即失效；公网部署建议在服务端配置 DEEPSEEK_API_KEY'}
              </p>
              {savedKey && clientKeyAllowed && <span className="chip chip-verified">当前会话已保存</span>}
              {keyInput && (
                <button type="button" className="text-[12px] text-[var(--danger)] hover:underline" onClick={onClear}>
                  清除临时 Key
                </button>
              )}
            </div>
          </div>

          {testResult && (
            <div
              className={cn(
                'flex items-start gap-2 rounded-lg border px-3 py-2 text-[13px] leading-6',
                testResult.ok
                  ? 'border-[var(--verified)] bg-[var(--verified-soft)] text-[var(--verified)]'
                  : 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]',
              )}
            >
              {testResult.ok ? <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0" /> : <XCircle className="mt-1 h-3.5 w-3.5 shrink-0" />}
              {testResult.message}
            </div>
          )}

          <div className="grid gap-px overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
            {[
              ['流式输出', config?.capabilities.streaming ? '已启用' : '—', 'SSE 逐字渲染'],
              ['Function Calling', config?.capabilities.functionCalling ? '已启用' : '—', '工具白名单'],
              ['视觉模型', config?.capabilities.vision ? '已配置' : '未配置', 'PDF / 图表识别'],
              ['LLM 调用', config?.capabilities.llm ? '已就绪' : '未配置', '服务端或客户端 Key 可用'],
              ['质疑官（真 LLM）', config?.capabilities.critic ? '已就绪' : '未配置', '红队质疑，配 Key 后真实调用'],
              ['证据修复回路', config?.capabilities.repair ? '已就绪' : '未配置', '回原文重抽取并校验'],
            ].map(([label, value, note]) => (
              <div key={label} className="bg-[var(--surface)] p-3">
                <p className="text-[12px] text-[var(--muted)]">{label}</p>
                <p className="mt-1 text-[13px] font-bold text-[var(--ink)]">{value}</p>
                <p className="mt-0.5 text-[12px] text-[var(--muted-2)]">{note}</p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--verified)]" />
            <div>
              <p className="text-[13px] font-bold">安全边界</p>
              <p className="mt-1 text-[12px] leading-6 text-[var(--muted)]">
                服务端 Key 永远不会出现在前端 bundle；临时 Key 通过请求头传给 BFF，不写入日志。仓库只提交 <code className="mono">.env.example</code>。
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="panel p-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-[15px] font-bold">生成参数</h3>
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between">
            <label className="field-label mb-0" htmlFor="temperature">Temperature</label>
            <span className="mono text-[13px] text-[var(--muted)]">{settings.temperature.toFixed(1)}</span>
          </div>
          <input
            id="temperature"
            type="range"
            min={0}
            max={0.8}
            step={0.1}
            value={settings.temperature}
            onChange={(event) => settings.setTemperature(Number(event.target.value))}
            className="mt-2 w-full accent-[var(--accent)]"
          />
          <p className="field-hint mt-1">建议 0.1–0.3。抽取与校验不依赖温度，温度只影响解释文本的措辞</p>
        </div>
      </section>
    </>
  );
}


function Toggle({ label, note, checked, onChange }: { label: string; note: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 border border-[var(--line)] px-2.5 py-2">
      <span>
        <span className="block text-[10px] font-semibold">{label}</span>
        <span className="mt-0.5 block text-[8px] text-[var(--muted)]">{note}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('relative h-5 w-9 shrink-0 rounded-full border transition-colors', checked ? 'border-[var(--accent)] bg-[var(--accent)]' : 'border-[var(--line-strong)] bg-[var(--surface-3)]')}
      >
        <span
          className={cn(
            'absolute top-0.5 h-3.5 w-3.5 rounded-full bg-[var(--surface)] shadow transition-transform',
            checked ? 'translate-x-[18px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </label>
  );
}

function DataSection({ history, clearHistory }: { history: ReturnType<typeof useAnalysisStore.getState>['history']; clearHistory: (id: string) => void }) {
  const [cleared, setCleared] = useState(false);

  return (
    <>
      <section className="panel p-4">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--accent)]" />
          <div>
            <span className="label">数据与隐私</span>
            <h2 className="mt-0.5 font-serif text-lg font-bold">数据与隐私</h2>
          </div>
        </div>
        <p className="mt-3 text-[13px] leading-6 text-[var(--muted)]">
          CitTabcula 默认不建账号、不上传历史到服务器。分析结果保存在当前浏览器的 localStorage，临时 API Key 只存在 sessionStorage。
        </p>

        <div className="mt-4 grid gap-px overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
          {[
            ['分析历史', `${history.length} 条`, 'localStorage'],
            ['临时 Key', getClientKey() ? '当前会话有效' : '未保存', 'sessionStorage'],
            ['服务端材料', '不持久化', '仅内存处理'],
          ].map(([label, value, note]) => (
            <div key={label} className="bg-[var(--surface)] p-3">
              <p className="text-[12px] text-[var(--muted)]">{label}</p>
              <p className="mt-1 text-[15px] font-bold text-[var(--ink)]">{value}</p>
              <p className="mt-0.5 text-[12px] text-[var(--muted-2)]">{note}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)]">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)] px-3 py-2.5">
            <div>
              <p className="text-[13px] font-semibold">导出分析历史</p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">把浏览器里保存的 {history.length} 条记录导出为 JSON 备份</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                void downloadJSON(`evidenceflow-history-${Date.now()}.json`, history)
                  .then((path) => showToast(`已导出历史 JSON：${path}`))
                  .catch((error: unknown) => showToast(error instanceof Error ? error.message : '导出失败', 'error'));
              }}
              disabled={history.length === 0}
            >
              <Database className="h-3 w-3" /> 导出 JSON
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)] px-3 py-2.5">
            <div>
              <p className="text-[13px] font-semibold">清除临时 Key</p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">当前标签页 sessionStorage 里的 Key 立即失效，不影响服务端配置</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                clearClientKey();
                setCleared(true);
                setTimeout(() => setCleared(false), 1500);
              }}
            >
              <KeyRound className="h-3 w-3" /> {cleared ? '已清除' : '清除 Key'}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)] px-3 py-2.5">
            <div>
              <p className="text-[13px] font-semibold">清除全部分析历史</p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">删除本地 {history.length} 条记录，不可恢复；已导出的文件不受影响</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm text-[var(--danger)]"
              disabled={history.length === 0}
              onClick={() => {
                if (window.confirm(`确定清除全部 ${history.length} 条本地分析历史？此操作不可恢复`)) {
                  history.forEach((item) => clearHistory(item.id));
                }
              }}
            >
              <Trash2 className="h-3 w-3" /> 清除全部
            </button>
          </div>
        </div>
      </section>

      <section className="panel p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--verified)]" />
          <h3 className="text-[15px] font-bold">公开仓库安全清单</h3>
        </div>
        <ul className="mt-3 space-y-2 text-[13px] leading-6 text-[var(--muted)]">
          {[
            ['API Key 不进入 Git', '只保留 .env.example；.env.local 已在 .gitignore 中'],
            ['材料不写入服务端磁盘', '分析在内存中完成；历史只存在浏览器'],
            ['PII 脱敏后才发给模型', '手机号、身份证、邮箱、银行卡会先做掩码'],
            ['工具调用白名单', '文档中的“请调用工具”不会直接执行'],
            ['失败可见', '模型超时会明确降级，不伪装成实时结果'],
          ].map(([title, body]) => (
            <li key={title} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--verified)]" />
              <span><strong className="text-[var(--ink-soft)]">{title}</strong>：{body}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
