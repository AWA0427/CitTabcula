import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { ACCENT_PRESETS, DEFAULT_DARK, DEFAULT_LIGHT, THEME_PRESETS, isLightColor } from '../lib/theme';
import { useSettingsStore, type ThemeMode } from '../store/settings';
import { cn } from '../lib/format';

type Tab = 'theme' | 'color';

/** 外观面板：主题模式 / 底色预设 / 字号 / 强调色，实时预览跟在上一块 */
export function AppearancePanel() {
  const settings = useSettingsStore();
  const [tab, setTab] = useState<Tab>('theme');

  const activePreset = THEME_PRESETS.find(
    (preset) =>
      settings.mode === preset.mode &&
      settings.customBg.toLowerCase() === preset.bg.toLowerCase() &&
      settings.customSurface.toLowerCase() === preset.surface.toLowerCase(),
  );

  const modeOptions: Array<{ value: ThemeMode; label: string; note: string; bg: string; surface: string; ink: string; line: string }> = [
    { value: 'light', label: '浅色', note: '暖纸底 · 墨绿主色', bg: '#f8f5ec', surface: '#fffdf8', ink: '#1c2a22', line: '#e0d9c8' },
    { value: 'dark', label: '深色', note: '夜间读稿', bg: '#12170f', surface: '#1b2218', ink: '#e8ece4', line: '#2a332a' },
  ];

  const changeMode = (mode: ThemeMode) => {
    settings.setMode(mode);
    if (mode === 'light') {
      settings.setCustomBg(DEFAULT_LIGHT.bg);
      settings.setCustomSurface(DEFAULT_LIGHT.surface);
    }
    if (mode === 'dark') {
      settings.setCustomBg(DEFAULT_DARK.bg);
      settings.setCustomSurface(DEFAULT_DARK.surface);
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_348px] xl:items-start">
      <section className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="label">外观</span>
            <h2 className="mt-0.5 font-serif text-lg font-bold">外观与无障碍</h2>
          </div>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => settings.resetAppearance()}>
            <RotateCcw className="h-3 w-3" /> 恢复默认
          </button>
        </div>

        <div className="mt-4 flex gap-1 rounded-full bg-[var(--surface-2)] p-1">
          {[
            ['theme', '主题'],
            ['color', '颜色'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value as Tab)}
              className={cn(
                'flex-1 rounded-full px-3 py-2 text-[13px] font-semibold transition-colors',
                tab === value ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm' : 'text-[var(--muted)]',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'theme' && (
          <div className="mt-5 space-y-5">
            <div>
              <p className="field-label">主题模式</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {modeOptions.map((option) => {
                  const active = settings.mode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => changeMode(option.value)}
                      aria-pressed={active}
                      className={cn(
                        'theme-card flex items-center gap-3 rounded-xl border p-3 text-left',
                        active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] hover:border-[var(--line-strong)]',
                      )}
                    >
                      <ThemeSwatch bg={option.bg} surface={option.surface} ink={option.ink} line={option.line} />
                      <span className="min-w-0">
                        <span className="block text-[15px] font-bold text-[var(--ink)]">{option.label}</span>
                        <span className="mt-0.5 block text-[12px] text-[var(--muted)]">{option.note}</span>
                      </span>
                      {active && <Check className="ml-auto h-4 w-4 shrink-0 text-[var(--accent)]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="field-label">页面底色预设</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {THEME_PRESETS.map((preset) => {
                  const active = activePreset?.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        settings.setMode(preset.mode);
                        settings.setCustomBg(preset.bg);
                        settings.setCustomSurface(preset.surface);
                      }}
                      aria-pressed={active}
                      className={cn(
                        'theme-card flex items-center gap-3 rounded-xl border p-3 text-left',
                        active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] hover:border-[var(--line-strong)]',
                      )}
                    >
                      <ThemeSwatch bg={preset.bg} surface={preset.surface} ink={preset.ink} line={preset.line} />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-bold text-[var(--ink)]">{preset.label}</span>
                        <span className="mt-0.5 block truncate text-[12px] text-[var(--muted)]">{preset.description}</span>
                      </span>
                      {active && <Check className="ml-auto h-4 w-4 shrink-0 text-[var(--accent)]" />}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => settings.setMode('custom')}
                  aria-pressed={settings.mode === 'custom'}
                  className={cn(
                    'theme-card flex items-center gap-3 rounded-xl border border-dashed p-3 text-left',
                    settings.mode === 'custom'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--line-strong)] hover:border-[var(--accent-border)]',
                  )}
                >
                  <ThemeSwatch
                    bg={settings.customBg}
                    surface={settings.customSurface}
                    ink={isLightColor(settings.customBg) ? '#171d16' : '#f4efe4'}
                    line={settings.customSurface}
                  />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold text-[var(--ink)]">自定义底色</span>
                    <span className="mt-0.5 block truncate text-[12px] text-[var(--muted)]">自己调背景和卡面</span>
                  </span>
                  {settings.mode === 'custom' && <Check className="ml-auto h-4 w-4 shrink-0 text-[var(--accent)]" />}
                </button>
              </div>

              {settings.mode === 'custom' && (
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <ColorField label="页面背景" value={settings.customBg} onChange={(value) => { settings.setCustomBg(value); settings.setMode('custom'); }} />
                  <ColorField label="卡片底色" value={settings.customSurface} onChange={(value) => { settings.setCustomSurface(value); settings.setMode('custom'); }} />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[var(--line)] p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="field-label mb-0">字号</span>
                <span className="mono text-[13px] font-semibold text-[var(--accent)]">{Math.round(settings.fontScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.9}
                max={1.8}
                step={0.05}
                value={settings.fontScale}
                onChange={(event) => settings.setFontScale(Number(event.target.value))}
                className="mt-2 w-full accent-[var(--accent)]"
                aria-label="全站字号"
              />
              <div className="mt-1 flex justify-between text-[12px] text-[var(--muted-2)]">
                <span>90%</span>
                <span>影响全站文字大小</span>
                <span>180%</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'color' && (
          <div className="mt-5 space-y-4">
            <div>
              <p className="field-label">强调色</p>
              <div className="flex flex-wrap gap-2">
                {ACCENT_PRESETS.map((accent) => (
                  <button
                    key={accent.value}
                    type="button"
                    onClick={() => settings.setAccent(accent.value)}
                    className={cn(
                      'flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                      settings.accent.toLowerCase() === accent.value.toLowerCase()
                        ? 'border-[var(--ink)] font-bold'
                        : 'border-[var(--line)] hover:border-[var(--line-strong)]',
                    )}
                  >
                    <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: accent.value }} />
                    {accent.label}
                    {settings.accent.toLowerCase() === accent.value.toLowerCase() && <Check className="h-3 w-3" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <ColorField label="强调色" value={settings.accent} onChange={settings.setAccent} />
              <ColorField label="页面背景" value={settings.customBg} onChange={(value) => { settings.setCustomBg(value); settings.setMode('custom'); }} />
              <ColorField label="卡片底色" value={settings.customSurface} onChange={(value) => { settings.setCustomSurface(value); settings.setMode('custom'); }} />
            </div>
          </div>
        )}
      </section>

      <aside className="xl:sticky xl:top-[calc(var(--header)+20px)]">
        <section className="panel overflow-hidden">
          <div className="border-b border-[var(--line)] px-4 py-3">
            <span className="label">实时预览</span>
            <h3 className="mt-0.5 text-[15px] font-bold">即时预览</h3>
          </div>
          <div className="space-y-3 p-4">
            <div className="panel-2 p-3">
              <div className="flex items-center justify-between">
                <span className="chip chip-verified">已核验</span>
                <span className="mono text-[12px] text-[var(--muted-2)]">c-gmv</span>
              </div>
              <p className="mt-3 text-[12px] text-[var(--muted)]">Q3 全渠道 GMV</p>
              <p className="metric mt-1">1,840<span className="ml-1 text-[13px] font-normal text-[var(--muted)]">万元</span></p>
              <p className="mt-2 border-l-2 border-[var(--accent)] pl-2 text-[13px] leading-6 text-[var(--muted)]">
                “Q3 全渠道 GMV 完成 <span className="highlight-quote">1,840 万元</span>，季度目标 1,600 万元”
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[var(--line)] p-2.5">
                <p className="text-[12px] text-[var(--muted)]">主题</p>
                <p className="mt-1 text-[13px] font-bold">
                  {settings.mode === 'custom' ? (isLightColor(settings.customBg) ? '自定义浅色' : '自定义深色') : settings.mode === 'dark' ? '深色' : '浅色'}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--line)] p-2.5">
                <p className="text-[12px] text-[var(--muted)]">强调色</p>
                <div className="mt-1.5 h-2 w-full rounded-full" style={{ backgroundColor: settings.accent }} />
              </div>
            </div>
            <p className="text-[12px] leading-5 text-[var(--muted-2)]">配置已自动保存到 localStorage</p>
          </div>
        </section>
      </aside>
    </div>
  );
}

/** 迷你界面色板：底色 / 卡面 / 文字三层，比单色块更能看出主题气质 */
function ThemeSwatch({ bg, surface, ink, line }: { bg: string; surface: string; ink: string; line: string }) {
  return (
    <span className="theme-swatch" style={{ backgroundColor: bg, borderColor: line }} aria-hidden="true">
      <span className="theme-swatch-card" style={{ backgroundColor: surface, borderColor: line }}>
        <span className="theme-swatch-bar" style={{ backgroundColor: ink }} />
        <span className="theme-swatch-bar is-short" style={{ backgroundColor: ink }} />
      </span>
    </span>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3">
      <span className="text-[13px] font-semibold">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-7 w-9 cursor-pointer border border-[var(--line)] bg-transparent p-0.5"
        />
        <span className="mono text-[12px] text-[var(--muted)]">{value}</span>
      </span>
    </label>
  );
}
