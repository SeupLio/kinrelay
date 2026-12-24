import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  Check,
  CheckCircle2,
  CloudRain,
  FileHeart,
  Globe2,
  Heart,
  IdCard,
  Languages,
  MapPin,
  MessageSquareHeart,
  PhoneCall,
  Pill,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Thermometer,
  UserCog,
  Wind
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { AiTraceStep, AppState } from '../types';
import { api } from '../lib/api';

type ChildTab = 'care' | 'climate' | 'meds' | 'safety';

interface Props {
  state: AppState;
  onStateChange: (next: AppState) => void;
  onOpenEmergencyCard: () => void;
  onOpenWeeklyReport?: () => void;
  onOpenProfileEdit?: () => void;
  onAiTrace?: (steps: AiTraceStep[]) => void;
  compact?: boolean;
}

const WEATHER_SIM_OPTIONS = [
  { id: 'live', label: '实时气象' },
  { id: 'cold_wave', label: '寒潮 -19°C' },
  { id: 'humid_backflow', label: '回南天 96%湿' },
  { id: 'heatwave', label: '39°C 热浪' },
  { id: 'smog', label: '干冷重度雾霾' }
];

const SIGNAL_BADGE: Record<string, { label: string; cls: string }> = {
  health_chronic: { label: '隐性慢性不适', cls: 'bg-[#FBF0E2] text-[#9A531E] ring-1 ring-[#ECCBA2]' },
  grooming_scam: { label: '情感围猎前兆', cls: 'bg-[#FCECEB] text-[#A82A24] ring-1 ring-[#F2C2BF]' },
  cognitive_forget: { label: '守“忘”认知提示', cls: 'bg-[#EEF1FA] text-[#354B8C] ring-1 ring-[#CBD5F0]' },
  emotional_lonely: { label: '孤独与怕添麻烦', cls: 'bg-[#FDF0F3] text-[#9E3552] ring-1 ring-[#F0C6D2]' },
  life_hazard: { label: '居家安全隐患', cls: 'bg-[#FBF0E2] text-[#9A531E] ring-1 ring-[#ECCBA2]' }
};

export const ChildView: React.FC<Props> = ({
  state,
  onStateChange,
  onOpenEmergencyCard,
  onOpenWeeklyReport,
  onOpenProfileEdit,
  onAiTrace,
  compact = false
}) => {
  const [tab, setTab] = useState<ChildTab>('care');
  const [busy, setBusy] = useState(false);

  const [rawReply, setRawReply] = useState('');
  const [polishedData, setPolishedData] = useState<{
    original: string;
    polished: string;
    toneShift: string;
  } | null>(null);
  const [sentNotice, setSentNotice] = useState('');

  const {
    profile,
    pulse,
    climateInsight,
    regions,
    dialects,
    activeDialect,
    medications,
    messages,
    alerts,
    signals,
    scamChecks,
    labReports
  } = state;

  const openAlerts = alerts.filter((a) => a.status === 'open');
  const activeSignals = signals.filter((s) => s.status === 'active');
  const elderMessages = messages.filter((m) => m.sender === 'elder' && m.child_summary).slice(-5).reverse();

  async function handleRegionChange(regionId: string) {
    setBusy(true);
    try {
      const next = await api.setRegionOrWeather({ regionId, simulatedWeatherMode: 'live', syncDialect: true });
      onStateChange(next);
      onAiTrace?.(next.climateInsight.aiTrace);
    } finally {
      setBusy(false);
    }
  }

  async function handleDialectChange(dialectId: string) {
    setBusy(true);
    try {
      const next = await api.setDialect(dialectId);
      onStateChange(next);
      onAiTrace?.(next.climateInsight.aiTrace);
    } finally {
      setBusy(false);
    }
  }

  async function handleWeatherSim(simulatedWeatherMode: string) {
    setBusy(true);
    try {
      const next = await api.setRegionOrWeather({ simulatedWeatherMode });
      onStateChange(next);
      onAiTrace?.(next.climateInsight.aiTrace);
    } finally {
      setBusy(false);
    }
  }

  async function handlePolish() {
    if (!rawReply.trim() || busy) return;
    setBusy(true);
    setSentNotice('');
    try {
      const res = await api.polishChildReply(rawReply.trim());
      setPolishedData({ original: res.original, polished: res.polished, toneShift: res.toneShift });
      onAiTrace?.(res.aiTrace);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendToElder(textToSend: string, polishedFrom: string | null = null) {
    if (!textToSend.trim() || busy) return;
    setBusy(true);
    try {
      const res = await api.sendChildMessage(textToSend.trim(), polishedFrom);
      onStateChange(res.state);
      setRawReply('');
      setPolishedData(null);
      setSentNotice(`已通过 ${activeDialect?.shortName} 语音实时送达父母手机！`);
      window.setTimeout(() => setSentNotice(''), 3500);
    } finally {
      setBusy(false);
    }
  }

  async function handleAlertAction(id: number, status: 'acknowledged' | 'resolved') {
    const res = await api.updateAlertStatus(id, status);
    onStateChange(res.state);
  }

  async function handleSignalDone(id: number) {
    const res = await api.markSignalDone(id);
    onStateChange(res.state);
  }

  async function handleRefillMed(id: number) {
    const res = await api.refillMed(id);
    onStateChange(res.state);
  }

  async function handleSimulateInactivity() {
    setBusy(true);
    try {
      const res = await api.triggerSafety('inactivity', '模拟超过18小时无任何手机自然交互与播报收听');
      onStateChange(res.state);
      if (res.createdAlert.ai_trace) onAiTrace?.(res.createdAlert.ai_trace);
    } finally {
      setBusy(false);
    }
  }

  // SVG Risk Ring calculations
  const riskRadius = 32;
  const riskCirc = 2 * Math.PI * riskRadius;
  const riskOffset = riskCirc - (climateInsight.riskScore / 100) * riskCirc;
  const riskStroke =
    climateInsight.riskLevel === 'high' ? '#C63830' : climateInsight.riskLevel === 'medium' ? '#C96B28' : '#185B50';

  return (
    <div
      className={`flex flex-col bg-[#F5F0E6] text-[#1D2521] ${
        compact
          ? 'h-[800px] rounded-[1.75rem] border border-[#DFD5C2] shadow-[0_24px_60px_-20px_rgba(32,42,36,0.22)] overflow-hidden'
          : 'min-h-[calc(100vh-56px)]'
      }`}
    >
      {/* Subtle macOS Desktop Title Bar when inside Split Demo Studio */}
      {compact && (
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5DCCB] bg-[#FBF8F1] px-4 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E66B5B]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#EBB952]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#5DB96A]" />
          </div>
          <span className="text-[11px] font-bold tracking-wide text-[#6E7872]">
            亲声替班 · 子女桌面守护台（macOS / Windows 实时同步）
          </span>
          <span className="text-[11px] font-semibold text-[#185B50]">● WebSocket 在线</span>
        </div>
      )}

      {/* Calm Executive Header */}
      <div className="shrink-0 border-b border-[#E5DCCB] bg-[#FFFDF8]/95 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1B6458] to-[#13463E] text-lg font-black text-[#FFFDF8] shadow-sm">
              {profile.name.slice(0, 1)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-black text-[#1D2521]">
                  {profile.name} <span className="text-sm font-semibold text-[#606B65]">· {profile.age}岁 · {profile.living_status}</span>
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                    pulse.status === 'overdue'
                      ? 'bg-[#FCECEB] text-[#A82A24] animate-pulse'
                      : 'bg-[#E5F1EC] text-[#154D44]'
                  }`}
                >
                  <svg className="h-3.5 w-6" viewBox="0 0 40 16" fill="none">
                    <path
                      d="M1 9H9L13 2L18 14L22 6L25 9H39"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-ecg"
                    />
                  </svg>
                  {pulse.status === 'overdue' ? `失联超时 ${pulse.hoursSinceActive}h` : `平安脉搏 · ${pulse.hoursSinceActive}h前活跃`}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5E6963]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#185B50]">
                  <MapPin className="h-3.5 w-3.5" />
                  {climateInsight.region.city} {climateInsight.weather.tempC}°C · 湿{climateInsight.weather.humidity}%
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#9A531E]">
                  <Languages className="h-3.5 w-3.5" />
                  亲声方言：{activeDialect?.name}
                </span>
                <span>慢病：{profile.chronic_conditions.join(' / ')}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenWeeklyReport && (
              <button
                onClick={onOpenWeeklyReport}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FAF2E5] px-3 py-2 text-xs font-extrabold text-[#9A531E] ring-1 ring-[#E8CFA9] transition hover:bg-[#F4E6CE]"
              >
                <FileHeart className="h-3.5 w-3.5" />
                家族周报
              </button>
            )}
            {onOpenProfileEdit && (
              <button
                onClick={onOpenProfileEdit}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#F3ECE0] px-3 py-2 text-xs font-extrabold text-[#47514B] ring-1 ring-[#E0D4BF] transition hover:bg-[#EAE0CE]"
              >
                <UserCog className="h-3.5 w-3.5" />
                编辑档案
              </button>
            )}
            <button
              onClick={onOpenEmergencyCard}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FCECEB] px-3 py-2 text-xs font-extrabold text-[#A82A24] ring-1 ring-[#F2C2BF] transition hover:bg-[#F9DCDA]"
            >
              <IdCard className="h-3.5 w-3.5" />
              120保命卡
            </button>
            <a
              href={`tel:${profile.child_phone}`}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#185B50] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#134940]"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              拨打父母
            </a>
          </div>
        </div>

        {/* Refined Segmented Navigation Pills */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {[
            { id: 'care', label: `亲情行动卡与润色 (${activeSignals.length})`, icon: MessageSquareHeart },
            { id: 'climate', label: `地域病谱与方言 (${climateInsight.region.city})`, icon: Globe2 },
            { id: 'meds', label: `药箱重整与趋势 (${medications.length})`, icon: Pill },
            { id: 'safety', label: `防坑档案与脉搏 (${scamChecks.length})`, icon: ShieldAlert }
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as ChildTab)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all duration-200 ${
                  active
                    ? 'bg-[#1D2521] text-[#FFFDF8] shadow-sm'
                    : 'bg-[#F3ECE0] text-[#535E58] hover:bg-[#EAE1CF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Bento Content */}
      <div key={tab} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 animate-fade-up">
        {/* LIVE CRITICAL / HIGH ALERTS BANNER */}
        {openAlerts.length > 0 && (
          <div className="space-y-3">
            {openAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className={`rounded-2xl p-4 shadow-md animate-fade-up ${
                  alert.severity === 'critical'
                    ? 'bg-[#FEF3F2] ring-1 ring-[#E99893]'
                    : 'bg-[#FDF5EA] ring-1 ring-[#E7C395]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        alert.severity === 'critical' ? 'text-[#C63830] animate-bounce' : 'text-[#C96B28]'
                      }`}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-[#1D2521]">{alert.title}</span>
                        <span className="rounded-full bg-[#C63830] px-2.5 py-0.5 text-[10px] font-black text-white">
                          {alert.severity === 'critical' ? '最高应急' : '高危关注'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#47514B]">{alert.summary}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={onOpenEmergencyCard}
                      className="rounded-xl bg-[#C63830] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#AD2D26]"
                    >
                      调出保命卡
                    </button>
                    <button
                      onClick={() => handleAlertAction(alert.id, 'resolved')}
                      className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#47514B] ring-1 ring-[#DED4C2] hover:bg-[#F5EFE3]"
                    >
                      已核实解决
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  <div className="rounded-xl bg-white/90 p-3 ring-1 ring-[#EADFD0]">
                    <div className="text-[11px] font-black text-[#1D2521]">📋 建议子女处置 SOP</div>
                    <ol className="mt-1 space-y-1 text-xs text-[#47514B] list-decimal pl-4">
                      {alert.sop_steps.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ol>
                  </div>
                  {alert.emotional_gap && (
                    <div className="rounded-xl bg-[#FBF2E4] p-3 ring-1 ring-[#EBD0AA]">
                      <div className="text-[11px] font-black text-[#8F4A17]">💛 AI 隐藏心理与情感缺口洞察</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#703C15]">{alert.emotional_gap}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 1: CARE ACTION CARDS & BIDIRECTIONAL POLISHER */}
        {tab === 'care' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="paper-card rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Heart className="h-5 w-5 shrink-0 text-[#C96B28]" />
                    <h3 className="text-sm font-black text-[#1D2521] truncate">
                      《亲情行动卡》· 隐性风险与情感补位提醒
                    </h3>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F3ECE0] px-2.5 py-0.5 text-xs font-extrabold text-[#5E6963]">
                    {activeSignals.length} 条待关心
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {activeSignals.length === 0 ? (
                    <div className="rounded-2xl bg-[#EAF4EF] p-4 text-center text-xs font-bold text-[#154D44]">
                      当前所有隐性关怀提醒均已跟进，父母状态安稳舒心！
                    </div>
                  ) : (
                    activeSignals.map((sig) => {
                      const badge = SIGNAL_BADGE[sig.signal_type] || SIGNAL_BADGE.health_chronic;
                      return (
                        <div key={sig.id} className="rounded-2xl bg-[#FAF7F0] p-3.5 ring-1 ring-[#E8DFCF] space-y-2 transition hover:bg-[#FFFDF8]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${badge.cls}`}>
                                {badge.label}
                              </span>
                              <span className="text-sm font-black text-[#1D2521]">{sig.title}</span>
                            </div>
                            <button
                              onClick={() => handleSignalDone(sig.id)}
                              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#185B50] ring-1 ring-[#CBE0D6] hover:bg-[#EAF4EF]"
                            >
                              <Check className="h-3 w-3" /> 已联系
                            </button>
                          </div>
                          <p className="text-xs text-[#535E58] leading-relaxed">{sig.evidence}</p>
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EDF5F1] px-3 py-2">
                            <div className="text-xs text-[#154D44]">
                              <span className="font-extrabold">📞 5分钟通话切入：</span>
                              {sig.suggested_call_script}
                            </div>
                            <button
                              onClick={() => setRawReply(sig.suggested_call_script)}
                              className="shrink-0 whitespace-nowrap rounded-lg bg-[#185B50] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#134940]"
                            >
                              填入润色框
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 3-Line Workplace Summary Feed */}
              <div className="paper-card rounded-2xl p-4">
                <h3 className="text-sm font-black text-[#1D2521]">📑 父母方言/语音「3 行职场速览」</h3>
                <div className="mt-3 space-y-2.5">
                  {elderMessages.map((m) => (
                    <div key={m.id} className="rounded-2xl bg-[#FAF7F0] p-3.5 ring-1 ring-[#E8DFCF] space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-xs font-black text-[#1D2521]">{m.child_summary?.headline}</span>
                        <span className="rounded-full bg-[#FBF0E2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9A531E]">
                          {m.child_summary?.mood}
                        </span>
                      </div>
                      <ul className="space-y-0.5 text-xs text-[#535E58]">
                        {m.child_summary?.keyPoints.map((kp, idx) => (
                          <li key={idx}>• {kp}</li>
                        ))}
                      </ul>
                      <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-[#EAE2D3]">
                        <span className="text-[11px] text-[#7A847E] truncate">原话：“{m.original_text}”</span>
                        {m.child_summary?.suggestedReply && (
                          <button
                            onClick={() => handleSendToElder(m.child_summary!.suggestedReply)}
                            className="shrink-0 whitespace-nowrap rounded-full bg-[#E5F1EC] px-3 py-1 text-[11px] font-extrabold text-[#154D44] hover:bg-[#D5E8DF]"
                          >
                            一键暖心回复
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 cols: Bidirectional Polisher + Low Stock */}
            <div className="space-y-4 lg:col-span-5">
              <div className="paper-card rounded-2xl p-4 space-y-3 bg-gradient-to-b from-[#FFFDF8] to-[#FAF5EB]">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F9EBDC] text-[#B4591B]">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-[#1D2521]">回复「温柔润色」· 转 {activeDialect?.shortName} 发送</h3>
                    <p className="text-[11px] text-[#606B65]">忙中说重话？AI 一键转为护自尊的{activeDialect?.shortName}暖声直达父母手机</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    '别买那些破保健品了全是骗子我正开会呢',
                    '你怎么又忘吃药了说了几遍了真是操心',
                    '我现在特别忙没空听长语音晚点再说'
                  ].map((sample, idx) => (
                    <button
                      key={idx}
                      onClick={() => setRawReply(sample)}
                      className="rounded-full bg-[#F3ECE0] px-2.5 py-1 text-[11px] font-bold text-[#4B5650] hover:bg-[#E7DEC9]"
                    >
                      示例{idx + 1}：“{sample.slice(0, 12)}…”
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={rawReply}
                  onChange={(e) => setRawReply(e.target.value)}
                  placeholder="输入您心里想说的话（急一点也没关系，AI 帮您顺毛）..."
                  className="w-full rounded-2xl bg-[#F5EFE3] p-3 text-sm text-[#1D2521] ring-1 ring-[#E2D8C5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#185B50]"
                />

                <div className="flex gap-2">
                  <button
                    onClick={handlePolish}
                    disabled={busy || !rawReply.trim()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C96B28] py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#B25A1E] disabled:opacity-45"
                  >
                    <Sparkles className="h-4 w-4" />
                    AI 温柔润色（{activeDialect?.shortName}）
                  </button>
                  <button
                    onClick={() => handleSendToElder(rawReply)}
                    disabled={busy || !rawReply.trim()}
                    className="flex items-center justify-center gap-1 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-[#4B5650] ring-1 ring-[#DED4C2] hover:bg-[#F5EFE3] disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" /> 直发
                  </button>
                </div>

                {polishedData && (
                  <div className="rounded-2xl bg-[#EEF7F3] p-3.5 ring-1 ring-[#B6DACC] space-y-2.5 animate-fade-up">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-black text-[#154D44]">✨ 护自尊亲声润色版</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-[#185B50]">
                        {polishedData.toneShift}
                      </span>
                    </div>
                    <p className="rounded-xl bg-white p-3 text-sm font-bold leading-relaxed text-[#1D2521] shadow-sm">
                      {polishedData.polished}
                    </p>
                    <button
                      onClick={() => handleSendToElder(polishedData.polished, polishedData.original)}
                      disabled={busy}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#185B50] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#134940]"
                    >
                      <Send className="h-4 w-4" />
                      一键推给父母手机（自动{activeDialect?.shortName}播报）
                    </button>
                  </div>
                )}

                {sentNotice && (
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#E5F1EC] px-3 py-2 text-xs font-extrabold text-[#154D44] animate-fade-up">
                    <CheckCircle2 className="h-4 w-4" />
                    {sentNotice}
                  </div>
                )}
              </div>

              <div className="paper-card rounded-2xl p-4 space-y-2.5">
                <div className="text-sm font-black text-[#1D2521]">📦 慢病药余量预警（不断药守护）</div>
                {medications
                  .filter((m) => m.remaining_days <= 10)
                  .map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF2E5] p-3 ring-1 ring-[#EAD8BC]">
                      <div>
                        <div className="text-xs font-black text-[#1D2521]">
                          {m.brand_name}（{m.generic_ingredient}）
                        </div>
                        <div className="text-[11px] font-bold text-[#A82A24]">
                          预计仅剩 {m.remaining_days} 天用量
                        </div>
                      </div>
                      <button
                        onClick={() => handleRefillMed(m.id)}
                        className="shrink-0 whitespace-nowrap rounded-xl bg-[#185B50] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#134940]"
                      >
                        一键代购 +30天
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGIONAL CLIMATE RADAR & DIALECT CONFIG */}
        {tab === 'climate' && (
          <div className="space-y-4">
            <div className="paper-card rounded-2xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[#1D2521]">🌏 全国典型地域气候病谱 × 特色方言亲声联动</h3>
                  <p className="text-xs text-[#606B65]">切换父母所在城市将自动适配当地高发病谱、存药环境、本地骗局库及特色方言</p>
                </div>
                <span className="rounded-full bg-[#E5F1EC] px-3 py-1 text-xs font-extrabold text-[#154D44]">
                  {climateInsight.weather.simulationLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {regions.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => handleRegionChange(r.id)}
                    disabled={busy}
                    className={`rounded-xl p-2.5 text-left transition-all duration-200 ${
                      climateInsight.region.id === r.id
                        ? 'bg-[#185B50] text-white shadow-md scale-[1.01]'
                        : 'bg-[#F5EFE3] text-[#1D2521] ring-1 ring-[#E4DAC7] hover:bg-[#EAE1CF]'
                    }`}
                  >
                    <div className="text-sm font-black">{r.city}</div>
                    <div className={`text-[10px] ${climateInsight.region.id === r.id ? 'text-emerald-100' : 'text-[#606B65]'}`}>
                      {r.zoneName}
                    </div>
                  </button>
                ))}
              </div>

              {/* Dialect Switcher + Extreme Weather Row */}
              <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#535E58]">🗣️ 亲声方言：</span>
                  {dialects.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => handleDialectChange(d.id)}
                      disabled={busy}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                        activeDialect?.id === d.id
                          ? 'bg-[#C96B28] text-white shadow-sm'
                          : 'bg-[#F3ECE0] text-[#4B5650] hover:bg-[#E7DEC9]'
                      }`}
                    >
                      {d.shortName}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#535E58]">⚡ 极端天气模拟：</span>
                  {WEATHER_SIM_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => handleWeatherSim(opt.id)}
                      disabled={busy}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                        climateInsight.weather.simulatedMode === opt.id
                          ? 'bg-[#1D2521] text-white'
                          : 'bg-[#F3ECE0] text-[#4B5650] hover:bg-[#E7DEC9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Animated Radial Risk Gauge + Live Telemetry Bento */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="paper-card rounded-2xl p-3.5 flex items-center gap-3 sm:col-span-2">
                <div className="relative h-20 w-20 shrink-0">
                  <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r={riskRadius} fill="none" stroke="#EAE2D3" strokeWidth="7" />
                    <circle
                      cx="40"
                      cy="40"
                      r={riskRadius}
                      fill="none"
                      stroke={riskStroke}
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={riskCirc}
                      strokeDashoffset={riskOffset}
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-[#1D2521]">{climateInsight.riskScore}</span>
                    <span className="text-[9px] font-bold text-[#6E7872]">风险指数</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#6E7872]">{climateInsight.region.city} · {climateInsight.weather.condition}</div>
                  <div className="mt-0.5 text-2xl font-black text-[#1D2521]">
                    {climateInsight.weather.tempC}°C <span className="text-xs font-bold text-[#606B65]">体感 {climateInsight.weather.apparentTempC}°C</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-[#185B50]">方言语音：{activeDialect?.name}</div>
                </div>
              </div>

              <div className="paper-card rounded-2xl p-3.5 flex flex-col justify-center">
                <div className="flex items-center gap-1 text-xs text-[#6E7872]"><CloudRain className="h-3.5 w-3.5" /> 相对湿度</div>
                <div className="mt-1 text-2xl font-black text-[#1D2521]">{climateInsight.weather.humidity}%</div>
              </div>
              <div className="paper-card rounded-2xl p-3.5 flex flex-col justify-center">
                <div className="flex items-center gap-1 text-xs text-[#6E7872]"><Wind className="h-3.5 w-3.5" /> 昼夜温差</div>
                <div className="mt-1 text-2xl font-black text-[#1D2521]">{climateInsight.weather.tempSwingC}°C</div>
              </div>
              <div className="paper-card rounded-2xl p-3.5 flex flex-col justify-center">
                <div className="flex items-center gap-1 text-xs text-[#6E7872]"><Thermometer className="h-3.5 w-3.5" /> 紫外线 / 空气</div>
                <div className="mt-1 text-base font-black text-[#1D2521]">UV {climateInsight.weather.uvIndex} · {climateInsight.weather.aqiLabel}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="paper-card rounded-2xl p-4 space-y-3">
                <h4 className="text-sm font-black text-[#1D2521]">🩺 {climateInsight.region.city}高发老年病谱与动态防护</h4>
                {climateInsight.dynamicAlerts.map((da, idx) => (
                  <div key={idx} className="rounded-xl bg-[#FEF3F2] p-3 ring-1 ring-[#F2C2BF]">
                    <div className="text-xs font-black text-[#9E2822]">{da.title}</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#47514B]">{da.detail}</p>
                  </div>
                ))}
                <div className="space-y-2">
                  {climateInsight.region.diseaseRisks.map((dr, idx) => (
                    <div key={idx} className="rounded-xl bg-[#FAF7F0] p-3 ring-1 ring-[#E8DFCF]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#1D2521]">{dr.name}</span>
                        <span className="text-[11px] font-semibold text-[#185B50]">诱因：{dr.trigger}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#535E58]">{dr.advice}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl bg-[#FAF1E3] p-4 ring-1 ring-[#E9CFA8] space-y-2">
                  <h4 className="text-sm font-black text-[#8F4A17]">💊 地域气候 × 居家药品保存专项预警</h4>
                  <p className="text-xs leading-relaxed font-semibold text-[#6F3B15]">{climateInsight.region.drugStorageAlert}</p>
                </div>

                <div className="paper-card rounded-2xl p-4 space-y-2">
                  <h4 className="text-sm font-black text-[#1D2521]">🍜 地域特色饮食习惯纠偏</h4>
                  <ul className="space-y-1.5 text-xs text-[#47514B]">
                    {climateInsight.region.dietNotes.map((n, i) => (
                      <li key={i} className="rounded-xl bg-[#FAF7F0] p-2.5 ring-1 ring-[#EAE2D3]">• {n}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-[#FDF2F2] p-4 ring-1 ring-[#F2C8C6] space-y-2">
                  <h4 className="text-sm font-black text-[#9E2822]">🛡️ {climateInsight.region.city}本地高发养老骗局画像</h4>
                  <ul className="space-y-1 text-xs font-semibold text-[#7A2420]">
                    {climateInsight.region.localScams.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MEDICATION REVIEW & LAB TRENDS */}
        {tab === 'meds' && (
          <div className="space-y-4">
            <div className="paper-card rounded-2xl p-4">
              <div className="mb-3">
                <h3 className="text-sm font-black text-[#1D2521]">💊 家庭药物重整清单（Medication Review · 通用名成分审计）</h3>
                <p className="text-xs text-[#606B65]">父母新拍的任何感冒药或保健品，都会自动与下表全部活性成分进行交叉冲突排查</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DCCB] text-[#6E7872]">
                      <th className="py-2 pr-3 font-bold">商品名 / 药名</th>
                      <th className="py-2 pr-3 font-bold">活性成分</th>
                      <th className="py-2 pr-3 font-bold">用法时段</th>
                      <th className="py-2 pr-3 font-bold">今日状态</th>
                      <th className="py-2 pr-3 font-bold">余量</th>
                      <th className="py-2 font-bold">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DA]">
                    {medications.map((m) => (
                      <tr key={m.id} className="hover:bg-[#FAF7F0]">
                        <td className="py-2.5 pr-3">
                          <div className="font-black text-[#1D2521]">{m.brand_name}</div>
                          <div className="text-[11px] text-[#6E7872]">{m.name}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="rounded-full bg-[#EDF3F0] px-2.5 py-0.5 font-extrabold text-[#154D44]">
                            {m.generic_ingredient}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-[#47514B]">
                          <div>{m.schedule}</div>
                          <div className="text-[11px] text-[#7A847E]">{m.dosage}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-bold ${
                              m.taken_today ? 'bg-[#E5F1EC] text-[#154D44]' : 'bg-[#F3ECE0] text-[#6E7872]'
                            }`}
                          >
                            {m.taken_today ? '已服 ✓' : '待服'}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className={`font-black ${m.remaining_days <= 5 ? 'text-[#C63830]' : 'text-[#1D2521]'}`}>
                            剩 {m.remaining_days} 天
                          </div>
                        </td>
                        <td className="py-2.5">
                          <button
                            onClick={() => handleRefillMed(m.id)}
                            className="rounded-lg bg-[#E5F1EC] px-2.5 py-1 font-extrabold text-[#154D44] hover:bg-[#D4E7DE]"
                          >
                            代购补货
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="paper-card rounded-2xl p-4">
              <div className="mb-3">
                <h3 className="text-sm font-black text-[#1D2521]">📈 血压与空腹血糖趋势（化验单拍照自动归档）</h3>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={labReports.map((r) => ({
                      date: r.report_date,
                      收缩压: r.systolic_bp,
                      舒张压: r.diastolic_bp,
                      空腹血糖x20: Number((r.fasting_glucose * 20).toFixed(1))
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCF" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#606B65' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#606B65' }} domain={[60, 180]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFDF8', borderRadius: 14, borderColor: '#E4DAC7' }}
                      formatter={(val: unknown, name: string) => {
                        if (name === '空腹血糖x20') return [`${(Number(val) / 20).toFixed(1)} mmol/L`, '空腹血糖'];
                        return [`${val} mmHg`, name];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="收缩压" stroke="#C63830" strokeWidth={2.5} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="舒张压" stroke="#185B50" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="空腹血糖x20" stroke="#C96B28" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ANTI-SCAM & PASSIVE PULSE */}
        {tab === 'safety' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="paper-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[#185B50]" />
                  <h3 className="text-sm font-black text-[#1D2521]">无感平安脉搏与失联分级预案</h3>
                </div>
                <button
                  onClick={handleSimulateInactivity}
                  disabled={busy}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#FCECEB] px-3 py-1.5 text-xs font-extrabold text-[#A82A24] ring-1 ring-[#F2C2BF] hover:bg-[#F9DCDA]"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> 模拟18h失联
                </button>
              </div>
              <p className="text-xs text-[#535E58] leading-relaxed">
                不装摄像头护隐私。老人自然收听早报、服药打卡或方言闲聊即自动续期；超 {pulse.thresholdHours} 小时无活跃则逐级唤醒【AI语音 → 子女告警 → 社区微网格法治协防】。
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {pulse.logs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2.5 rounded-xl bg-[#FAF7F0] p-2.5 ring-1 ring-[#EAE2D3]">
                    <div className="mt-1.5 h-2 w-2 rounded-full bg-[#185B50] shrink-0" />
                    <div className="flex-1 text-xs">
                      <div className="font-bold text-[#1D2521]">{log.source}</div>
                      <div className="text-[#535E58]">{log.detail}</div>
                    </div>
                    <div className="text-[10px] text-[#7A847E] shrink-0">
                      {new Date(log.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="paper-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-[#C96B28]" />
                <h3 className="text-sm font-black text-[#1D2521]">防坑拦截与情感缺口档案</h3>
              </div>
              {scamChecks.length === 0 ? (
                <div className="rounded-xl bg-[#FAF7F0] p-4 text-xs text-[#6E7872] text-center">
                  父母使用“防坑把关”后，风险评分、套路拆解及背后的情感缺口分析将实时沉淀至此。
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {scamChecks.map((sc) => (
                    <div key={sc.id} className="rounded-xl bg-[#FAF2E5] p-3 ring-1 ring-[#EAD8BC] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#1D2521]">{sc.scam_type}</span>
                        <span className="rounded-full bg-[#C63830] px-2.5 py-0.5 text-[10px] font-black text-white">
                          风险 {sc.risk_score}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#535E58] line-clamp-2">原文：“{sc.input_text}”</p>
                      <div className="rounded-lg bg-white/90 p-2 text-[11px] text-[#6F3B15]">
                        <strong>情感缺口洞察：</strong>{sc.emotional_gap_insight}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
