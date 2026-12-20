import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  Clock,
  Sparkles,
  Feather,
  Compass,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { StoreApi } from '../../hooks/useLocalStore';

interface PresenceAnalyticsProps {
  store: StoreApi;
}

interface DayMetric {
  dateKey: string;
  label: string;
  shortLabel: string;
  focusMinutes: number;
  catches: number;
  journalCount: number;
  avgPresence: number | null;
  intensity: number; // 0 to 4
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoToKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return toLocalDateKey(d);
}

const WEEKDAY_ZH = ['日', '一', '二', '三', '四', '五', '六'];

export const PresenceAnalytics: React.FC<PresenceAnalyticsProps> = ({ store }) => {
  const { focusSessions, journalEntries, rescueCount } = store.state;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [hoveredDay, setHoveredDay] = useState<DayMetric | null>(null);
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
  const [dataFeedback, setDataFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // Aggregate summary metrics
  const summary = useMemo(() => {
    const totalFocusMinutes = focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalCatches = focusSessions.reduce(
      (sum, s) =>
        sum +
        s.wanderingCatches.past +
        s.wanderingCatches.future +
        s.wanderingCatches.distraction,
      0
    );
    const avgPresence =
      journalEntries.length > 0
        ? journalEntries.reduce((sum, e) => sum + e.presenceScore, 0) / journalEntries.length
        : 0;
    const releasedCount = journalEntries.filter((e) => Boolean(e.releasedThought)).length;

    return {
      totalFocusMinutes,
      totalAwarenessReturns: totalCatches + rescueCount,
      avgPresence,
      releasedCount,
    };
  }, [focusSessions, journalEntries, rescueCount]);

  // 30-day metrics for Heatmap
  const last30Days = useMemo<DayMetric[]>(() => {
    const focusByDay = new Map<string, { minutes: number; catches: number }>();
    focusSessions.forEach((s) => {
      const key = parseIsoToKey(s.startedAt);
      if (!key) return;
      const cur = focusByDay.get(key) ?? { minutes: 0, catches: 0 };
      cur.minutes += s.durationMinutes;
      cur.catches +=
        s.wanderingCatches.past +
        s.wanderingCatches.future +
        s.wanderingCatches.distraction;
      focusByDay.set(key, cur);
    });

    const journalByDay = new Map<string, { sumScore: number; count: number }>();
    journalEntries.forEach((e) => {
      const key = parseIsoToKey(e.createdAt);
      if (!key) return;
      const cur = journalByDay.get(key) ?? { sumScore: 0, count: 0 };
      cur.sumScore += e.presenceScore;
      cur.count += 1;
      journalByDay.set(key, cur);
    });

    const result: DayMetric[] = [];
    const today = new Date();
    today.setHours(12, 0, 0, 0);

    for (let offset = 29; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = toLocalDateKey(d);
      const f = focusByDay.get(key);
      const j = journalByDay.get(key);

      const focusMinutes = f?.minutes ?? 0;
      const catches = f?.catches ?? 0;
      const journalCount = j?.count ?? 0;
      const avgPresence = j && j.count > 0 ? j.sumScore / j.count : null;

      // Composite daily presence activity score -> 0..4
      let activityPoints = 0;
      if (focusMinutes > 0) activityPoints += Math.min(3, Math.ceil(focusMinutes / 25));
      if (avgPresence !== null) activityPoints += avgPresence >= 7 ? 2 : 1;
      const intensity = Math.min(4, activityPoints);

      result.push({
        dateKey: key,
        label: `${d.getMonth() + 1}月${d.getDate()}日 周${WEEKDAY_ZH[d.getDay()]}`,
        shortLabel: `${d.getMonth() + 1}/${d.getDate()}`,
        focusMinutes,
        catches,
        journalCount,
        avgPresence,
        intensity,
      });
    }
    return result;
  }, [focusSessions, journalEntries]);

  const last7Days = useMemo(() => last30Days.slice(-7), [last30Days]);

  // Psychological Time Donut Distribution
  const timeDistribution = useMemo(() => {
    const counts = { present: 0, past: 0, future: 0 };
    journalEntries.forEach((e) => {
      counts[e.timeAnchor] += 1;
    });
    const total = counts.present + counts.past + counts.future;
    const pct = {
      present: total > 0 ? Math.round((counts.present / total) * 100) : 0,
      past: total > 0 ? Math.round((counts.past / total) * 100) : 0,
      future: total > 0 ? Math.round((counts.future / total) * 100) : 0,
    };

    let insight =
      '记录你的每一次觉察后，这里将浮现你的心理时间分布图景，帮助你看见心念最常停驻的方向。';
    if (total > 0) {
      if (pct.present >= 50) {
        insight =
          '你已有过半的觉察安住于“此刻当下”。继续保持这份不评判的清明觉知，让日常每一步都成为修行。';
      } else if (pct.future >= pct.past && pct.future >= pct.present) {
        insight =
          '近期心念较常投向“未来”的推演与筹划。试着区分“时钟时间”的必要规划与“心理时间”的过度忧虑，用一次深呼吸回到眼前。';
      } else if (pct.past > pct.future) {
        insight =
          '近期思绪偶有回望“过去”的牵绊。温柔地看见它，对往事说一声“已然发生”，把能量带回此刻还能创造的当下。';
      } else {
        insight =
          '你的觉察正处于过去、当下与未来的流动之间。每一次记录，都是将隐性惯性转化为清醒觉知的宝贵瞬间。';
      }
    }

    return { counts, total, pct, insight };
  }, [journalEntries]);

  // Donut SVG geometry
  const donutRadius = 62;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutSegments = useMemo(() => {
    const { counts, total } = timeDistribution;
    if (total === 0) return [];
    const items = [
      { key: 'present', label: '安住当下', count: counts.present, color: 'var(--accent-primary)' },
      { key: 'past', label: '回望过去', count: counts.past, color: '#7B8FA3' },
      { key: 'future', label: '投向未来', count: counts.future, color: 'var(--accent-secondary)' },
    ].filter((i) => i.count > 0);

    let cumulative = 0;
    return items.map((item) => {
      const fraction = item.count / total;
      const length = fraction * donutCirc;
      const offset = -cumulative * donutCirc;
      cumulative += fraction;
      return { ...item, length, offset };
    });
  }, [timeDistribution, donutCirc]);

  // 7-Day Trend SVG geometry
  const maxFocusMin = Math.max(30, ...last7Days.map((d) => d.focusMinutes));
  const maxCatches = Math.max(4, ...last7Days.map((d) => d.catches));

  // Data Sovereignty Actions
  const handleExportJson = () => {
    try {
      const jsonStr = store.exportDataJson();
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const todayKey = toLocalDateKey(new Date());
      a.href = url;
      a.download = `now-sanctuary-backup-${todayKey}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDataFeedback({
        type: 'success',
        message: `已成功导出本地修行备份（now-sanctuary-backup-${todayKey}.json）。`,
      });
    } catch {
      setDataFeedback({
        type: 'error',
        message: '导出数据失败，请重试。',
      });
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const succeeded = store.importDataJson(text);

      if (succeeded) {
        setDataFeedback({
          type: 'success',
          message: '备份文件导入成功，所有觉察记录与专注统计已恢复。',
        });
      } else {
        setDataFeedback({
          type: 'error',
          message: '备份文件格式无效，请确认选择的是「此刻 · NOW Sanctuary」导出的 JSON 文件。',
        });
      }
    };
    reader.onerror = () => {
      setDataFeedback({
        type: 'error',
        message: '读取文件时发生错误，请重试。',
      });
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleResetAll = () => {
    store.resetAllData();
    setConfirmReset(false);
    setDataFeedback({
      type: 'success',
      message: '已重置本地修行数据，空间已归于清净初心。',
    });
  };

  const getHeatmapOpacity = (intensity: number): number => {
    switch (intensity) {
      case 0:
        return 0;
      case 1:
        return 0.25;
      case 2:
        return 0.5;
      case 3:
        return 0.76;
      default:
        return 1;
    }
  };

  const activeDayInfo = hoveredDay ?? last30Days[last30Days.length - 1];

  return (
    <div className="space-y-6 animate-zen-fade-up">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              累计心流专注
            </span>
            <Clock className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className="font-mono-num text-2xl sm:text-3xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {summary.totalFocusMinutes}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              分钟
            </span>
          </div>
        </div>

        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              平均当下澄明度
            </span>
            <Compass className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className="font-mono-num text-2xl sm:text-3xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {summary.avgPresence > 0 ? summary.avgPresence.toFixed(1) : '—'}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              / 10
            </span>
          </div>
        </div>

        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              觉察回神与急救
            </span>
            <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className="font-mono-num text-2xl sm:text-3xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {summary.totalAwarenessReturns}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              次回归
            </span>
          </div>
        </div>

        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              观照放下的念头
            </span>
            <Feather className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className="font-mono-num text-2xl sm:text-3xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {summary.releasedCount}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              念已释
            </span>
          </div>
        </div>
      </div>

      {/* Chart 1: 30-Day Presence Heatmap */}
      <div
        className="rounded-3xl p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-soft)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3
              className="font-serif-zh text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              30 天当下热力图
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              融合每日专注时长与觉察澄明度，呈现近一个月的修行节律
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>静谧</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="w-3.5 h-3.5 rounded-[4px] inline-block relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {lvl > 0 && (
                  <span
                    className="absolute inset-0"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      opacity: getHeatmapOpacity(lvl),
                    }}
                  />
                )}
              </span>
            ))}
            <span>深定</span>
          </div>
        </div>

        {/* Pure SVG 10x3 Responsive Grid */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 640 198"
            className="w-full h-auto min-w-[460px]"
            role="img"
            aria-label="30天当下热力图"
          >
            {last30Days.map((day, idx) => {
              const col = idx % 10;
              const row = Math.floor(idx / 10);
              const cellW = 56;
              const cellH = 54;
              const gap = 8;
              const x = col * (cellW + gap) + 4;
              const y = row * (cellH + gap) + 4;
              const isSelected = activeDayInfo?.dateKey === day.dateKey;
              const fillOpacity = getHeatmapOpacity(day.intensity);

              return (
                <g
                  key={day.dateKey}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredDay(day)}
                  onClick={() => setHoveredDay(day)}
                >
                  <rect
                    x={x}
                    y={y}
                    width={cellW}
                    height={cellH}
                    rx={12}
                    fill="var(--bg-subtle)"
                    stroke={isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  {day.intensity > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={cellW}
                      height={cellH}
                      rx={12}
                      fill="var(--accent-primary)"
                      fillOpacity={fillOpacity}
                    />
                  )}
                  <text
                    x={x + cellW / 2}
                    y={y + 24}
                    textAnchor="middle"
                    fontSize="11"
                    className="font-mono-num"
                    fill={day.intensity >= 3 ? 'var(--bg-surface-elevated)' : 'var(--text-secondary)'}
                  >
                    {day.shortLabel}
                  </text>
                  <text
                    x={x + cellW / 2}
                    y={y + 41}
                    textAnchor="middle"
                    fontSize="10"
                    className="font-mono-num"
                    fill={
                      day.intensity >= 3
                        ? 'var(--bg-surface-elevated)'
                        : 'var(--text-muted)'
                    }
                    fillOpacity={day.intensity >= 3 ? 0.9 : 1}
                  >
                    {day.focusMinutes > 0
                      ? `${day.focusMinutes}m`
                      : day.avgPresence !== null
                        ? `${day.avgPresence.toFixed(0)}分`
                        : '·'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Active Day Detail Strip */}
        {activeDayInfo && (
          <div
            className="mt-4 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {activeDayInfo.label}
            </span>
            <div className="flex flex-wrap items-center gap-4 font-mono-num">
              <span>专注 {activeDayInfo.focusMinutes} 分钟</span>
              <span>觉察记录 {activeDayInfo.journalCount} 条</span>
              <span>
                澄明度{' '}
                {activeDayInfo.avgPresence !== null
                  ? `${activeDayInfo.avgPresence.toFixed(1)} / 10`
                  : '无记录'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Charts 2 & 3 Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 2: Psychological Time Distribution Donut */}
        <div
          className="lg:col-span-5 rounded-3xl p-6 flex flex-col justify-between"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div>
            <h3
              className="font-serif-zh text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              心理时间分布
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              过去 · 当下 · 未来 三重时间锚点占比
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-5">
            <div className="relative w-40 h-40 shrink-0">
              <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r={donutRadius}
                  fill="none"
                  stroke="var(--bg-subtle)"
                  strokeWidth="18"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.key}
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="18"
                    strokeDasharray={`${seg.length} ${donutCirc - seg.length}`}
                    strokeDashoffset={seg.offset}
                    style={{ transition: 'stroke-dasharray 0.6s ease' }}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  className="font-mono-num text-2xl font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {timeDistribution.pct.present}%
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  安住当下
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3">
              {[
                {
                  label: '安住当下',
                  count: timeDistribution.counts.present,
                  pct: timeDistribution.pct.present,
                  color: 'var(--accent-primary)',
                },
                {
                  label: '回望过去',
                  count: timeDistribution.counts.past,
                  pct: timeDistribution.pct.past,
                  color: '#7B8FA3',
                },
                {
                  label: '忧虑未来',
                  count: timeDistribution.counts.future,
                  pct: timeDistribution.pct.future,
                  color: 'var(--accent-secondary)',
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      {row.label}
                    </span>
                    <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                      {row.pct}% ({row.count})
                    </span>
                  </div>
                  <div
                    className="h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${row.pct}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-2xl p-3.5 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--text-secondary)',
            }}
          >
            {timeDistribution.insight}
          </div>
        </div>

        {/* Chart 3: 7-Day Focus Duration & Awareness Catch Trend */}
        <div
          className="lg:col-span-7 rounded-3xl p-6 flex flex-col justify-between"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3
                className="font-serif-zh text-lg font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                近 7 日专注时长与觉察回神趋势
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                柱状表示每日心流分钟数，折线表示主动觉察并拉回走神的次数
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                />
                专注分钟
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-secondary)' }}
                />
                回神次数
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 520 220"
              className="w-full h-auto min-w-[380px]"
              role="img"
              aria-label="近7日专注与觉察回神趋势图"
            >
              {/* Horizontal subtle guide lines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = 175 - frac * 140;
                return (
                  <g key={frac}>
                    <line
                      x1={38}
                      x2={495}
                      y1={y}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={30}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      className="font-mono-num"
                      fill="var(--text-muted)"
                    >
                      {Math.round(maxFocusMin * frac)}
                    </text>
                  </g>
                );
              })}

              {/* Baseline */}
              <line x1={38} x2={495} y1={175} y2={175} stroke="var(--border-strong)" />

              {/* Bars for focusMinutes */}
              {last7Days.map((day, idx) => {
                const slotW = (495 - 48) / 7;
                const centerX = 48 + slotW * idx + slotW / 2;
                const barW = 28;
                const barH = Math.max(
                  day.focusMinutes > 0 ? 6 : 2,
                  (day.focusMinutes / maxFocusMin) * 140
                );
                const barY = 175 - barH;
                const isHovered = hoveredTrendIdx === idx;

                return (
                  <g
                    key={day.dateKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredTrendIdx(idx)}
                    onMouseLeave={() => setHoveredTrendIdx(null)}
                  >
                    <rect
                      x={centerX - barW / 2}
                      y={barY}
                      width={barW}
                      height={barH}
                      rx={7}
                      fill="var(--accent-primary)"
                      fillOpacity={day.focusMinutes > 0 ? (isHovered ? 0.95 : 0.72) : 0.16}
                    />
                    <text
                      x={centerX}
                      y={196}
                      textAnchor="middle"
                      fontSize="11"
                      className="font-mono-num"
                      fill={isHovered ? 'var(--text-primary)' : 'var(--text-muted)'}
                    >
                      {day.shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Polyline for catches */}
              <polyline
                fill="none"
                stroke="var(--accent-secondary)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={last7Days
                  .map((day, idx) => {
                    const slotW = (495 - 48) / 7;
                    const cx = 48 + slotW * idx + slotW / 2;
                    const cy = 170 - (day.catches / maxCatches) * 128;
                    return `${cx},${cy}`;
                  })
                  .join(' ')}
              />

              {/* Dots for catches */}
              {last7Days.map((day, idx) => {
                const slotW = (495 - 48) / 7;
                const cx = 48 + slotW * idx + slotW / 2;
                const cy = 170 - (day.catches / maxCatches) * 128;
                const isHovered = hoveredTrendIdx === idx;

                return (
                  <g
                    key={`dot-${day.dateKey}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredTrendIdx(idx)}
                    onMouseLeave={() => setHoveredTrendIdx(null)}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 6 : 4.5}
                      fill="var(--bg-surface-elevated)"
                      stroke="var(--accent-secondary)"
                      strokeWidth="2.5"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div
            className="mt-3 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {hoveredTrendIdx !== null ? (
              <>
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {last7Days[hoveredTrendIdx].label}
                </span>
                <span className="font-mono-num">
                  专注 {last7Days[hoveredTrendIdx].focusMinutes} 分钟 · 觉察回神{' '}
                  {last7Days[hoveredTrendIdx].catches} 次
                </span>
              </>
            ) : (
              <>
                <span>近 7 日合计</span>
                <span className="font-mono-num">
                  专注 {last7Days.reduce((a, b) => a + b.focusMinutes, 0)} 分钟 · 觉察回神{' '}
                  {last7Days.reduce((a, b) => a + b.catches, 0)} 次
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Data Sovereignty Center */}
      <div
        className="rounded-3xl p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-soft)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="p-2.5 rounded-2xl shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3
                className="font-serif-zh text-lg font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                数据主权中心
              </h3>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                您的所有觉察日记、专注历史、典籍批注与收藏均完全存储于本地浏览器，不上传任何服务器。随时可导出 JSON 备份或跨设备迁移。
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--bg-surface-elevated)',
            }}
          >
            <Download className="w-4 h-4" />
            导出全部数据 (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Upload className="w-4 h-4" />
            导入备份 (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm transition-all cursor-pointer ml-auto"
              style={{
                backgroundColor: 'transparent',
                color: 'var(--text-muted)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <RotateCcw className="w-4 h-4" />
              重置本地数据
            </button>
          ) : (
            <div
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full ml-auto animate-zen-fade-up"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--accent-secondary)',
              }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--accent-secondary)' }}>
                确认清空并重置？
              </span>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-3 py-1 rounded-full text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-secondary)',
                  color: 'var(--bg-surface-elevated)',
                }}
              >
                确认重置
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-full text-xs cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                取消
              </button>
            </div>
          )}
        </div>

        {dataFeedback && (
          <div
            className="rounded-2xl px-4 py-3 text-xs flex items-center gap-2 animate-zen-fade-up"
            style={{
              backgroundColor:
                dataFeedback.type === 'success' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
              color:
                dataFeedback.type === 'success'
                  ? 'var(--accent-primary)'
                  : 'var(--accent-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {dataFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{dataFeedback.message}</span>
          </div>
        )}
      </div>
    </div>
  );
};
