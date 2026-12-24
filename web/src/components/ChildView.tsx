import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  CloudRain,
  FileHeart,
  Globe2,
  Heart,
  IdCard,
  Languages,
  LayoutDashboard,
  MapPin,
  MessageSquareHeart,
  PhoneCall,
  Pill,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Trophy,
  UserCog,
  Wind
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { AiTraceStep, AppState, RewardEvent } from '../types';
import { api } from '../lib/api';
import { UserAvatar } from './Avatar';

type ChildTab = 'overview' | 'care' | 'climate' | 'meds' | 'safety';

interface Props {
  state: AppState;
  onStateChange: (next: AppState) => void;
  onOpenEmergencyCard: () => void;
  onOpenWeeklyReport?: () => void;
  onOpenProfileEdit?: () => void;
  onOpenRewards?: () => void;
  onOpenAvatarPicker?: (role: 'elder' | 'child') => void;
  onReward?: (reward?: RewardEvent | null) => void;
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

function TripleGuardianRings({ safetyPct, medPct, kinshipPct, overall }: { safetyPct: number; medPct: number; kinshipPct: number; overall: number }) {
  const rings = [
    { r: 44, pct: safetyPct, color: '#185B50', track: '#DDECE6' },
    { r: 34, pct: medPct, color: '#C96B28', track: '#F4E3CE' },
    { r: 24, pct: kinshipPct, color: '#D64550', track: '#F7DCDE' }
  ];
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 108 108">
        {rings.map((ring, idx) => {
          const c = 2 * Math.PI * ring.r;
          const off = c - (Math.min(100, Math.max(0, ring.pct)) / 100) * c;
          return (
            <g key={idx}>
              <circle cx="54" cy="54" r={ring.r} fill="none" stroke={ring.track} strokeWidth="7.5" />
              <circle
                cx="54"
                cy="54"
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={off}
                className="transition-all duration-700 ease-out"
              />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black tracking-tight text-[#1D2521]">{overall}</span>
        <span className="text-[9px] font-extrabold text-[#6E7872]">守护分</span>
      </div>
    </div>
  );
}

export const ChildView: React.FC<Props> = ({
  state,
  onStateChange,
  onOpenEmergencyCard,
  onOpenWeeklyReport,
  onOpenProfileEdit,
  onOpenRewards,
  onOpenAvatarPicker,
  onReward,
  onAiTrace,
  compact = false
}) => {
  const [tab, setTab] = useState<ChildTab>('overview');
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
    contact,
    gamification,
    analytics,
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
  const latestLab = labReports[labReports.length - 1];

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
      onReward?.(res.reward);
      setRawReply('');
      setPolishedData(null);
      setSentNotice(`已通过 ${activeDialect?.shortName} 语音送达父母手机（获得 +${res.reward?.delta || 15} 亲情分）！`);
      window.setTimeout(() => setSentNotice(''), 3500);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogCall() {
    setBusy(true);
    try {
      const res = await api.logChildContact('亲情电话/视频陪伴');
      onStateChange(res.state);
      onReward?.(res.reward);
    } finally {
      setBusy(false);
    }
  }

  async function handleSimulateContactGap() {
    setBusy(true);
    try {
      const res = await api.simulateContactGap();
      onStateChange(res.state);
      if (res.createdAlert.ai_trace) onAiTrace?.(res.createdAlert.ai_trace);
    } finally {
      setBusy(false);
    }
  }

  async function handleAlertAction(id: number, status: 'acknowledged' | 'resolved') {
    const res = await api.updateAlertStatus(id, status);
    onStateChange(res.state);
    onReward?.(res.reward);
  }

  async function handleSignalDone(id: number) {
    const res = await api.markSignalDone(id);
    onStateChange(res.state);
    onReward?.(res.reward);
  }

  async function handleRefillMed(id: number) {
    const res = await api.refillMed(id);
    onStateChange(res.state);
    onReward?.(res.reward);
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

  const riskRadius = 32;
  const riskCirc = 2 * Math.PI * riskRadius;
  const riskOffset = riskCirc - (climateInsight.riskScore / 100) * riskCirc;
  const riskStroke =
    climateInsight.riskLevel === 'high' ? '#C63830' : climateInsight.riskLevel === 'medium' ? '#C96B28' : '#185B50';

  return (
    <div
      className={`flex flex-col bg-[#F5F0E6] text-[#1D2521] ${
        compact
          ? 'h-[820px] rounded-[1.75rem] border border-[#DFD5C2] shadow-[0_24px_60px_-20px_rgba(32,42,36,0.22)] overflow-hidden'
          : 'min-h-[calc(100vh-56px)]'
      }`}
    >
      {/* Subtle macOS Desktop Title Bar */}
      {compact && (
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5DCCB] bg-[#FBF8F1] px-4 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E66B5B]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#EBB952]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#5DB96A]" />
          </div>
          <span className="text-[11px] font-bold tracking-wide text-[#6E7872]">
            亲声替班 · 商业级家庭健康与安全守护台
          </span>
          <span className="text-[11px] font-semibold text-[#185B50]">● 实时守护在线</span>
        </div>
      )}

      {/* Commercial Flagship Header with Dual Clickable Avatars + Title Badges */}
      <div className="shrink-0 border-b border-[#E5DCCB] bg-[#FFFDF8]/95 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Clickable Dual Family Avatars */}
            <div className="flex items-center -space-x-2.5">
              <UserAvatar
                value={profile.elder_avatar}
                role="elder"
                size="md"
                onClick={() => onOpenAvatarPicker?.('elder')}
                title="点击更换父母头像"
                className="z-10 ring-2 ring-[#FFFDF8]"
              />
              <UserAvatar
                value={profile.child_avatar}
                role="child"
                size="sm"
                onClick={() => onOpenAvatarPicker?.('child')}
                title="点击更换亲人头像"
                className="mt-3 ring-2 ring-[#FFFDF8]"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-black text-[#1D2521]">
                  {profile.name} <span className="text-xs font-semibold text-[#606B65]">· {profile.age}岁 · {climateInsight.region.city}</span>
                </h2>
                <button
                  onClick={onOpenRewards}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FAF2E5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9A531E] ring-1 ring-[#E8CFA9] transition hover:bg-[#F4E6CE]"
                >
                  {gamification.child.badge} {gamification.child.title} · {gamification.child.points}分
                </button>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    pulse.status === 'overdue'
                      ? 'bg-[#FCECEB] text-[#A82A24] animate-pulse'
                      : 'bg-[#E5F1EC] text-[#154D44]'
                  }`}
                >
                  <svg className="h-3 w-5" viewBox="0 0 40 16" fill="none">
                    <path d="M1 9H9L13 2L18 14L22 6L25 9H39" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="animate-ecg" />
                  </svg>
                  {pulse.status === 'overdue' ? `失联 ${pulse.hoursSinceActive}h` : `${pulse.hoursSinceActive}h前活跃`}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-[#606B65]">
                <span>点击左侧头像可自定义双方照片</span>
                <span className="font-semibold text-[#185B50]">
                  <MapPin className="mr-0.5 inline h-3 w-3" />
                  {climateInsight.weather.tempC}°C · 湿{climateInsight.weather.humidity}% · {activeDialect?.shortName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenRewards && (
              <button
                onClick={onOpenRewards}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#FAF2E5] px-2.5 py-1.5 text-xs font-extrabold text-[#9A531E] ring-1 ring-[#E8CFA9] hover:bg-[#F4E6CE]"
              >
                <Trophy className="h-3.5 w-3.5" /> 勋章头衔
              </button>
            )}
            {onOpenWeeklyReport && (
              <button
                onClick={onOpenWeeklyReport}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#F3ECE0] px-2.5 py-1.5 text-xs font-extrabold text-[#47514B] ring-1 ring-[#E0D4BF] hover:bg-[#EAE0CE]"
              >
                <FileHeart className="h-3.5 w-3.5" /> 家族周报
              </button>
            )}
            {onOpenProfileEdit && (
              <button
                onClick={onOpenProfileEdit}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#F3ECE0] px-2.5 py-1.5 text-xs font-extrabold text-[#47514B] ring-1 ring-[#E0D4BF] hover:bg-[#EAE0CE]"
              >
                <UserCog className="h-3.5 w-3.5" /> 档案
              </button>
            )}
            <button
              onClick={onOpenEmergencyCard}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#FCECEB] px-2.5 py-1.5 text-xs font-extrabold text-[#A82A24] ring-1 ring-[#F2C2BF] hover:bg-[#F9DCDA]"
            >
              <IdCard className="h-3.5 w-3.5" /> 120保命卡
            </button>
            <button
              onClick={handleLogCall}
              disabled={busy}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#185B50] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#134940]"
            >
              <PhoneCall className="h-3.5 w-3.5" /> 暖心通话 +20分
            </button>
          </div>
        </div>

        {/* Clean Segmented Navigation */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { id: 'overview', label: '数据总览', icon: LayoutDashboard },
            { id: 'care', label: `亲情润色与行动卡 (${activeSignals.length})`, icon: MessageSquareHeart },
            { id: 'climate', label: `地域病谱与方言 (${climateInsight.region.city})`, icon: Globe2 },
            { id: 'meds', label: '药箱与体征曲线', icon: Pill },
            { id: 'safety', label: '防坑与安全脉搏', icon: ShieldAlert }
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as ChildTab)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all duration-200 ${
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
          <div className="space-y-2.5">
            {openAlerts.slice(0, 2).map((alert) => (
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
                          {alert.category === 'contact_gap' ? '亲情预警' : alert.severity === 'critical' ? '最高应急' : '高危关注'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#47514B]">{alert.summary}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {alert.category === 'contact_gap' ? (
                      <button
                        onClick={handleLogCall}
                        className="rounded-xl bg-[#185B50] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#134940]"
                      >
                        马上联系 (+20分)
                      </button>
                    ) : (
                      <button
                        onClick={onOpenEmergencyCard}
                        className="rounded-xl bg-[#C63830] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#AD2D26]"
                      >
                        调出保命卡
                      </button>
                    )}
                    <button
                      onClick={() => handleAlertAction(alert.id, 'resolved')}
                      className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#47514B] ring-1 ring-[#DED4C2] hover:bg-[#F5EFE3]"
                    >
                      已处置 (+25分)
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-2">
                  <div className="rounded-xl bg-white/90 p-2.5 ring-1 ring-[#EADFD0]">
                    <div className="text-[11px] font-black text-[#1D2521]">📋 处置建议 SOP</div>
                    <ol className="mt-1 space-y-0.5 text-xs text-[#47514B] list-decimal pl-4">
                      {alert.sop_steps.map((s, idx) => <li key={idx}>{s}</li>)}
                    </ol>
                  </div>
                  {alert.emotional_gap && (
                    <div className="rounded-xl bg-[#FBF2E4] p-2.5 ring-1 ring-[#EBD0AA]">
                      <div className="text-[11px] font-black text-[#8F4A17]">💛 AI 心理与情感缺口洞察</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#703C15]">{alert.emotional_gap}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 0: COMMERCIAL VISUAL OVERVIEW (APPLE HEALTH / OURA BENTO + CHARTS!) */}
        {tab === 'overview' && (
          <div className="space-y-4">
            {/* Row 1: Flagship 3-Card Bento Hero */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Card 1: Apple Fitness Triple Concentric Guardian Rings (5 cols) */}
              <div className="paper-card rounded-3xl p-4 lg:col-span-5 flex items-center gap-4 bg-gradient-to-br from-[#FFFDF8] to-[#F4F8F6]">
                <TripleGuardianRings
                  safetyPct={analytics.rings.safetyPct}
                  medPct={analytics.rings.medPct}
                  kinshipPct={analytics.rings.kinshipPct}
                  overall={analytics.rings.overallScore}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#6E7872]">今日家庭三环状态</div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-bold text-[#154D44]"><span className="h-2.5 w-2.5 rounded-full bg-[#185B50]" /> 平安脉搏</span>
                      <span className="font-black text-[#1D2521]">{analytics.rings.safetyPct}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-bold text-[#9A531E]"><span className="h-2.5 w-2.5 rounded-full bg-[#C96B28]" /> 用药依从</span>
                      <span className="font-black text-[#1D2521]">{analytics.rings.medPct}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-bold text-[#B33340]"><span className="h-2.5 w-2.5 rounded-full bg-[#D64550]" /> 亲情温度</span>
                      <span className="font-black text-[#1D2521]">{analytics.rings.kinshipPct}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Contact Gap Warning Card (4 cols — NEW!) */}
              <div
                className={`rounded-3xl p-4 lg:col-span-4 flex flex-col justify-between transition-all ${
                  contact.overdue
                    ? 'bg-gradient-to-br from-[#FEF1F0] to-[#FCE3DF] ring-2 ring-[#E58A85] shadow-md'
                    : 'paper-card bg-gradient-to-br from-[#FFFDF8] to-[#FBF5EA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#1D2521]">
                    <Clock className={`h-4 w-4 ${contact.overdue ? 'text-[#C63830] animate-pulse' : 'text-[#C96B28]'}`} />
                    亲情主动联络监测
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      contact.overdue ? 'bg-[#C63830] text-white' : 'bg-[#E5F1EC] text-[#154D44]'
                    }`}
                  >
                    {contact.overdue ? '已超时未联系！' : `阈值 ${contact.thresholdHours}h`}
                  </span>
                </div>

                <div className="my-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-3xl font-black tracking-tight ${contact.overdue ? 'text-[#C63830]' : 'text-[#1D2521]'}`}>
                      {contact.hoursSince >= 24 ? `${contact.daysSince} 天` : `${contact.hoursSince} 小时`}
                    </span>
                    <span className="text-xs font-bold text-[#606B65]">前曾主动联系{profile.elder_title}</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6DDD0]">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        contact.overdue ? 'bg-[#C63830]' : contact.status === 'warning' ? 'bg-[#C96B28]' : 'bg-[#185B50]'
                      }`}
                      style={{ width: `${contact.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={handleLogCall}
                    disabled={busy}
                    className="flex-1 rounded-xl bg-[#185B50] py-1.5 text-[11px] font-extrabold text-white hover:bg-[#134940]"
                  >
                    📞 记一次通话 +20分
                  </button>
                  <button
                    onClick={handleSimulateContactGap}
                    disabled={busy}
                    className="rounded-xl bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-[#A82A24] ring-1 ring-[#ECC2BF] hover:bg-[#FCECEB]"
                    title="模拟超过72小时未主动联系老人触发亲情提醒"
                  >
                    模拟72h未联系
                  </button>
                </div>
              </div>

              {/* Card 3: Dual Honor Title & Points Card (3 cols — NEW!) */}
              <div
                onClick={onOpenRewards}
                className="paper-card cursor-pointer rounded-3xl p-4 lg:col-span-3 flex flex-col justify-between bg-gradient-to-br from-[#FFFDF8] to-[#FAF1E3] transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#9A531E]">🏆 家庭荣耀头衔</span>
                  <span className="text-[10px] font-extrabold text-[#185B50]">详情 →</span>
                </div>
                <div className="space-y-2.5 my-1">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-[#1D2521]">{gamification.elder.badge} {gamification.elder.title}</span>
                      <span className="font-extrabold text-[#185B50]">{gamification.elder.points}分</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E6DDD0]">
                      <div className="h-full rounded-full bg-[#185B50]" style={{ width: `${gamification.elder.progressPct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-[#1D2521]">{gamification.child.badge} {gamification.child.title}</span>
                      <span className="font-extrabold text-[#C96B28]">{gamification.child.points}分</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E6DDD0]">
                      <div className="h-full rounded-full bg-[#C96B28]" style={{ width: `${gamification.child.progressPct}%` }} />
                    </div>
                  </div>
                </div>
                <div className="text-[10px] font-bold text-[#6E7872]">
                  父母避险 · 子女关照实时累积升级
                </div>
              </div>
            </div>

            {/* Row 2: Eye-Catching Data Visualizations (Radar + 7-Day Activity vs Kinship Composed Chart) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Chart 1: Five-Dimension Guardian Radar */}
              <div className="paper-card rounded-3xl p-4 lg:col-span-5">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <h3 className="text-sm font-black text-[#1D2521]">五维家庭守护力雷达</h3>
                    <p className="text-[11px] text-[#6E7872]">随父母避险与子女主动联络实时动态演化</p>
                  </div>
                  <span className="rounded-full bg-[#E5F1EC] px-2.5 py-0.5 text-xs font-black text-[#154D44]">
                    综合 {analytics.rings.overallScore}
                  </span>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={analytics.radarData} outerRadius="72%">
                      <PolarGrid stroke="#E2D8C5" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fontWeight: 700, fill: '#3C4641' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#FFFDF8', borderRadius: 12, borderColor: '#E4DAC7', fontSize: 12 }}
                        formatter={(v: unknown) => [`${v} 分`, '守护指数']}
                      />
                      <Radar name="家庭守护力" dataKey="score" stroke="#185B50" strokeWidth={2.5} fill="#1F7A68" fillOpacity={0.28} animationDuration={350} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: 7-Day Elder Vitality vs Child Active Contact */}
              <div className="paper-card rounded-3xl p-4 lg:col-span-7">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <h3 className="text-sm font-black text-[#1D2521]">近 7 日父母平安脉搏 × 亲人主动联络对比</h3>
                    <p className="text-[11px] text-[#6E7872]">柱状代表父母每日活跃度，暖橙曲线代表子女主动联络热度</p>
                  </div>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={analytics.weeklyActivity} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECE4D6" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#606B65' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#606B65' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#FFFDF8', borderRadius: 12, borderColor: '#E4DAC7', fontSize: 12 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="父母活跃度" fill="#237566" radius={[8, 8, 2, 2]} barSize={22} fillOpacity={0.85} animationDuration={350} />
                      <Line type="monotone" dataKey="亲人联络分" stroke="#C96B28" strokeWidth={3} dot={{ r: 4, fill: '#C96B28' }} animationDuration={350} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Row 3: Defense Donut Chart + Compact Action Cards Preview */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="paper-card rounded-3xl p-4 lg:col-span-5 flex items-center gap-3">
                <div className="h-36 w-36 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.defenseBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={34}
                        outerRadius={56}
                        paddingAngle={4}
                      >
                        {analytics.defenseBreakdown.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#FFFDF8', borderRadius: 10, fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-1.5">
                  <div className="text-xs font-black text-[#1D2521]">AI 守护事件占比</div>
                  {analytics.defenseBreakdown.map((d, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-[#535E58]">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                        {d.name}
                      </span>
                      <span className="font-black text-[#1D2521]">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Priority Action Card Quick Peek */}
              <div className="paper-card rounded-3xl p-4 lg:col-span-7 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-black text-[#1D2521]">💡 今日最值得您关心的 2 个信号</span>
                  <button
                    onClick={() => setTab('care')}
                    className="rounded-full bg-[#E5F1EC] px-3 py-1 text-xs font-extrabold text-[#154D44] hover:bg-[#D5E8DF]"
                  >
                    去沟通润色 →
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {activeSignals.slice(0, 2).map((sig) => {
                    const badge = SIGNAL_BADGE[sig.signal_type] || SIGNAL_BADGE.health_chronic;
                    return (
                      <div key={sig.id} className="rounded-2xl bg-[#FAF7F0] p-3 ring-1 ring-[#E8DFCF] flex flex-col justify-between gap-2">
                        <div>
                          <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${badge.cls}`}>{badge.label}</span>
                          <div className="mt-1 text-xs font-black text-[#1D2521] line-clamp-2">{sig.title}</div>
                        </div>
                        <button
                          onClick={() => {
                            setRawReply(sig.suggested_call_script);
                            setTab('care');
                          }}
                          className="w-full rounded-xl bg-[#185B50] py-1.5 text-[11px] font-extrabold text-white hover:bg-[#134940]"
                        >
                          一键填入暖心问候
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: CARE ACTION CARDS & BIDIRECTIONAL POLISHER */}
        {tab === 'care' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="paper-card rounded-3xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Heart className="h-5 w-5 shrink-0 text-[#C96B28]" />
                    <h3 className="text-sm font-black text-[#1D2521] truncate">《亲情行动卡》· 隐性信号与精准关心</h3>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F3ECE0] px-2.5 py-0.5 text-xs font-extrabold text-[#5E6963]">
                    {activeSignals.length} 条待关心
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {activeSignals.length === 0 ? (
                    <div className="rounded-2xl bg-[#EAF4EF] p-4 text-center text-xs font-bold text-[#154D44]">
                      所有隐性关怀提醒均已跟进完成，父母状态安稳舒心！
                    </div>
                  ) : (
                    activeSignals.map((sig) => {
                      const badge = SIGNAL_BADGE[sig.signal_type] || SIGNAL_BADGE.health_chronic;
                      return (
                        <div key={sig.id} className="rounded-2xl bg-[#FAF7F0] p-3.5 ring-1 ring-[#E8DFCF] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${badge.cls}`}>{badge.label}</span>
                              <span className="text-sm font-black text-[#1D2521]">{sig.title}</span>
                            </div>
                            <button
                              onClick={() => handleSignalDone(sig.id)}
                              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#185B50] ring-1 ring-[#CBE0D6] hover:bg-[#EAF4EF]"
                            >
                              <Check className="h-3 w-3" /> 已联系 +20分
                            </button>
                          </div>
                          <p className="text-xs text-[#535E58] leading-relaxed">{sig.evidence}</p>
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EDF5F1] px-3 py-2">
                            <div className="text-xs text-[#154D44]">
                              <span className="font-extrabold">📞 5分钟通话切入：</span>{sig.suggested_call_script}
                            </div>
                            <button
                              onClick={() => setRawReply(sig.suggested_call_script)}
                              className="shrink-0 whitespace-nowrap rounded-lg bg-[#185B50] px-2.5 py-1 text-[11px] font-bold text-white"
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

              {/* 3-Line Workplace Summary Feed with Real Elder Avatar */}
              <div className="paper-card rounded-3xl p-4">
                <h3 className="text-sm font-black text-[#1D2521]">📑 父母语音「3 行职场速览」</h3>
                <div className="mt-3 space-y-2.5">
                  {elderMessages.map((m) => (
                    <div key={m.id} className="rounded-2xl bg-[#FAF7F0] p-3.5 ring-1 ring-[#E8DFCF] space-y-2">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar value={profile.elder_avatar} role="elder" size="xs" />
                        <span className="flex-1 text-xs font-black text-[#1D2521]">{m.child_summary?.headline}</span>
                        <span className="shrink-0 rounded-full bg-[#FBF0E2] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9A531E]">
                          {m.child_summary?.mood}
                        </span>
                      </div>
                      <ul className="space-y-0.5 pl-9 text-xs text-[#535E58]">
                        {m.child_summary?.keyPoints.map((kp, idx) => <li key={idx}>• {kp}</li>)}
                      </ul>
                      <div className="pt-1.5 pl-9 flex items-center justify-between gap-2 border-t border-[#EAE2D3]">
                        <span className="text-[11px] text-[#7A847E] truncate">原话：“{m.original_text}”</span>
                        {m.child_summary?.suggestedReply && (
                          <button
                            onClick={() => handleSendToElder(m.child_summary!.suggestedReply)}
                            className="shrink-0 whitespace-nowrap rounded-full bg-[#E5F1EC] px-3 py-1 text-[11px] font-extrabold text-[#154D44]"
                          >
                            一键暖心回 (+15分)
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 cols: Bidirectional Polisher */}
            <div className="space-y-4 lg:col-span-5">
              <div className="paper-card rounded-3xl p-4 space-y-3 bg-gradient-to-b from-[#FFFDF8] to-[#FAF5EB]">
                <div className="flex items-center gap-2.5">
                  <UserAvatar value={profile.child_avatar} role="child" size="sm" onClick={() => onOpenAvatarPicker?.('child')} />
                  <div>
                    <h3 className="text-sm font-black text-[#1D2521]">回复「温柔润色」· 转 {activeDialect?.shortName} 发送</h3>
                    <p className="text-[11px] text-[#606B65]">使用温柔润色主动关心父母可获 <strong>+25 亲情分</strong></p>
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
                  placeholder="输入想对父母说的话，AI 帮您换成护自尊的温暖乡音..."
                  className="w-full rounded-2xl bg-[#F5EFE3] p-3 text-sm text-[#1D2521] ring-1 ring-[#E2D8C5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#185B50]"
                />

                <div className="flex gap-2">
                  <button
                    onClick={handlePolish}
                    disabled={busy || !rawReply.trim()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C96B28] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#B25A1E] disabled:opacity-45"
                  >
                    <Sparkles className="h-4 w-4" /> AI 温柔润色（{activeDialect?.shortName}）
                  </button>
                  <button
                    onClick={() => handleSendToElder(rawReply)}
                    disabled={busy || !rawReply.trim()}
                    className="flex items-center justify-center gap-1 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-[#4B5650] ring-1 ring-[#DED4C2]"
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
                      <Send className="h-4 w-4" /> 一键推给父母手机（+25 亲情分）
                    </button>
                  </div>
                )}

                {sentNotice && (
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#E5F1EC] px-3 py-2 text-xs font-extrabold text-[#154D44] animate-fade-up">
                    <CheckCircle2 className="h-4 w-4" /> {sentNotice}
                  </div>
                )}
              </div>

              <div className="paper-card rounded-3xl p-4 space-y-2.5">
                <div className="text-sm font-black text-[#1D2521]">📦 慢病药余量预警（补货 +15分）</div>
                {medications.filter((m) => m.remaining_days <= 10).map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF2E5] p-3 ring-1 ring-[#EAD8BC]">
                    <div>
                      <div className="text-xs font-black text-[#1D2521]">{m.brand_name}（{m.generic_ingredient}）</div>
                      <div className="text-[11px] font-bold text-[#A82A24]">预计仅剩 {m.remaining_days} 天用量</div>
                    </div>
                    <button
                      onClick={() => handleRefillMed(m.id)}
                      className="shrink-0 whitespace-nowrap rounded-xl bg-[#185B50] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#134940]"
                    >
                      代购 +30天
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGIONAL CLIMATE RADAR & DIALECT */}
        {tab === 'climate' && (
          <div className="space-y-4">
            <div className="paper-card rounded-3xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[#1D2521]">🌏 全国八大地域气候病谱 × 六大方言亲声联动</h3>
                  <p className="text-xs text-[#606B65]">自动适配当地高发病谱、药品防潮/防冻环境、本地骗局库及特色方言</p>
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
                    className={`rounded-2xl p-2.5 text-left transition-all duration-200 ${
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

              <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#535E58]"><Languages className="mr-1 inline h-3.5 w-3.5" />亲声方言：</span>
                  {dialects.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => handleDialectChange(d.id)}
                      disabled={busy}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                        activeDialect?.id === d.id ? 'bg-[#C96B28] text-white shadow-sm' : 'bg-[#F3ECE0] text-[#4B5650]'
                      }`}
                    >
                      {d.shortName}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#535E58]">⚡ 极端天气：</span>
                  {WEATHER_SIM_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => handleWeatherSim(opt.id)}
                      disabled={busy}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                        climateInsight.weather.simulatedMode === opt.id ? 'bg-[#1D2521] text-white' : 'bg-[#F3ECE0] text-[#4B5650]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="paper-card rounded-3xl p-3.5 flex items-center gap-3 sm:col-span-2">
                <div className="relative h-20 w-20 shrink-0">
                  <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r={riskRadius} fill="none" stroke="#EAE2D3" strokeWidth="7" />
                    <circle cx="40" cy="40" r={riskRadius} fill="none" stroke={riskStroke} strokeWidth="7" strokeLinecap="round" strokeDasharray={riskCirc} strokeDashoffset={riskOffset} className="transition-all duration-700" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-[#1D2521]">{climateInsight.riskScore}</span>
                    <span className="text-[9px] font-bold text-[#6E7872]">风险指数</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#6E7872]">{climateInsight.region.city} · {climateInsight.weather.condition}</div>
                  <div className="mt-0.5 text-2xl font-black text-[#1D2521]">{climateInsight.weather.tempC}°C</div>
                  <div className="text-[11px] font-semibold text-[#185B50]">体感 {climateInsight.weather.apparentTempC}°C</div>
                </div>
              </div>
              <div className="paper-card rounded-3xl p-3.5 flex flex-col justify-center">
                <div className="flex items-center gap-1 text-xs text-[#6E7872]"><CloudRain className="h-3.5 w-3.5" /> 相对湿度</div>
                <div className="mt-1 text-2xl font-black text-[#1D2521]">{climateInsight.weather.humidity}%</div>
              </div>
              <div className="paper-card rounded-3xl p-3.5 flex flex-col justify-center">
                <div className="flex items-center gap-1 text-xs text-[#6E7872]"><Wind className="h-3.5 w-3.5" /> 昼夜温差</div>
                <div className="mt-1 text-2xl font-black text-[#1D2521]">{climateInsight.weather.tempSwingC}°C</div>
              </div>
              <div className="paper-card rounded-3xl p-3.5 flex flex-col justify-center">
                <div className="flex items-center gap-1 text-xs text-[#6E7872]"><Thermometer className="h-3.5 w-3.5" /> UV / 空气</div>
                <div className="mt-1 text-base font-black text-[#1D2521]">UV {climateInsight.weather.uvIndex} · {climateInsight.weather.aqiLabel}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="paper-card rounded-3xl p-4 space-y-2.5">
                <h4 className="text-sm font-black text-[#1D2521]">🩺 {climateInsight.region.city}高发老年病谱与防护</h4>
                {climateInsight.dynamicAlerts.map((da, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#FEF3F2] p-3 ring-1 ring-[#F2C2BF]">
                    <div className="text-xs font-black text-[#9E2822]">{da.title}</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#47514B]">{da.detail}</p>
                  </div>
                ))}
                {climateInsight.region.diseaseRisks.map((dr, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#FAF7F0] p-3 ring-1 ring-[#E8DFCF]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#1D2521]">{dr.name}</span>
                      <span className="text-[11px] font-semibold text-[#185B50]">{dr.trigger}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#535E58]">{dr.advice}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <div className="rounded-3xl bg-[#FAF1E3] p-4 ring-1 ring-[#E9CFA8] space-y-1.5">
                  <h4 className="text-sm font-black text-[#8F4A17]">💊 地域气候 × 药品保存专项预警</h4>
                  <p className="text-xs leading-relaxed font-semibold text-[#6F3B15]">{climateInsight.region.drugStorageAlert}</p>
                </div>
                <div className="paper-card rounded-3xl p-4 space-y-2">
                  <h4 className="text-sm font-black text-[#1D2521]">🍜 地域饮食纠偏</h4>
                  {climateInsight.region.dietNotes.map((n, i) => (
                    <div key={i} className="rounded-xl bg-[#FAF7F0] p-2.5 text-xs text-[#47514B]">• {n}</div>
                  ))}
                </div>
                <div className="rounded-3xl bg-[#FDF2F2] p-4 ring-1 ring-[#F2C8C6] space-y-1.5">
                  <h4 className="text-sm font-black text-[#9E2822]">🛡️ {climateInsight.region.city}本地高发骗局画像</h4>
                  {climateInsight.region.localScams.map((s, i) => (
                    <div key={i} className="text-xs font-semibold text-[#7A2420]">• {s}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HUAWEI HEALTH STYLE BIG-KPI VITALS + GRADIENT AREA CHART + MEDS */}
        {tab === 'meds' && (
          <div className="space-y-4">
            {/* Big Number Headline Vital KPI Cards (Huawei Health / Apple Health standard!) */}
            {latestLab && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="paper-card rounded-3xl p-4 bg-gradient-to-br from-[#FFFDF8] to-[#FEF4F3]">
                  <div className="text-xs font-bold text-[#6E7872]">最新晨起血压 · 警戒线 140/90</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-[#C63830]">{latestLab.systolic_bp}/{latestLab.diastolic_bp}</span>
                    <span className="text-xs font-bold text-[#6E7872]">mmHg</span>
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-[#9E2822]">受近期气候波动影响略偏高</div>
                </div>
                <div className="paper-card rounded-3xl p-4 bg-gradient-to-br from-[#FFFDF8] to-[#FBF5EA]">
                  <div className="text-xs font-bold text-[#6E7872]">最新空腹血糖 · 标准 &lt;6.1</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-[#C96B28]">{latestLab.fasting_glucose}</span>
                    <span className="text-xs font-bold text-[#6E7872]">mmol/L</span>
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-[#9A531E]">建议晚饭先吃绿叶菜稳餐后糖</div>
                </div>
                <div className="paper-card rounded-3xl p-4 bg-gradient-to-br from-[#FFFDF8] to-[#EEF6F2]">
                  <div className="text-xs font-bold text-[#6E7872]">最新血尿酸 · 标准 &lt;420</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-[#185B50]">{latestLab.uric_acid}</span>
                    <span className="text-xs font-bold text-[#6E7872]">μmol/L</span>
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-[#154D44]">临界线附近，多饮温水少浓汤</div>
                </div>
              </div>
            )}

            {/* Gradient Area Chart with Clinical Reference Line */}
            <div className="paper-card rounded-3xl p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-[#1D2521]">📈 血压与空腹血糖趋势曲线（含高血压警戒虚线）</h3>
                  <p className="text-xs text-[#606B65]">父母每次拍照上传化验单自动追加归档，告别纸质单据丢失</p>
                </div>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={labReports.map((r) => ({
                      date: r.report_date,
                      收缩压: r.systolic_bp,
                      舒张压: r.diastolic_bp,
                      空腹血糖x20: Number((r.fasting_glucose * 20).toFixed(1))
                    }))}
                  >
                    <defs>
                      <linearGradient id="bpFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C63830" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#C63830" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="gluFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C96B28" stopOpacity={0.26} />
                        <stop offset="95%" stopColor="#C96B28" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCF" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#606B65' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#606B65' }} domain={[60, 175]} axisLine={false} tickLine={false} />
                    <ReferenceLine y={140} stroke="#C63830" strokeDasharray="5 5" label={{ value: '高压警戒 140', position: 'insideTopRight', fill: '#C63830', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFDF8', borderRadius: 14, borderColor: '#E4DAC7' }}
                      formatter={(val: unknown, name: string) => {
                        if (name === '空腹血糖x20') return [`${(Number(val) / 20).toFixed(1)} mmol/L`, '空腹血糖'];
                        return [`${val} mmHg`, name];
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="收缩压" stroke="#C63830" strokeWidth={3} fill="url(#bpFill)" dot={{ r: 4 }} animationDuration={350} />
                    <Area type="monotone" dataKey="空腹血糖x20" stroke="#C96B28" strokeWidth={3} fill="url(#gluFill)" dot={{ r: 4 }} animationDuration={350} />
                    <Line type="monotone" dataKey="舒张压" stroke="#185B50" strokeWidth={2.5} dot={{ r: 3 }} animationDuration={350} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Clean Visual Medication Cards */}
            <div className="paper-card rounded-3xl p-4">
              <div className="mb-3">
                <h3 className="text-sm font-black text-[#1D2521]">💊 家庭药箱成分重整清单（自动排查同成分重复用药）</h3>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {medications.map((m) => (
                  <div key={m.id} className="rounded-2xl bg-[#FAF7F0] p-3.5 ring-1 ring-[#E8DFCF] flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-black text-[#1D2521]">{m.brand_name}</span>
                        <span className="rounded-full bg-[#E5F1EC] px-2 py-0.5 text-[10px] font-extrabold text-[#154D44]">
                          {m.generic_ingredient}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${m.taken_today ? 'bg-[#185B50] text-white' : 'bg-[#EAE2D3] text-[#606B65]'}`}>
                          {m.taken_today ? '已服 ✓' : '待服'}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#535E58]">{m.schedule} · {m.dosage}</div>
                      <div className={`mt-0.5 text-[11px] font-bold ${m.remaining_days <= 5 ? 'text-[#C63830]' : 'text-[#6E7872]'}`}>
                        剩余 {m.remaining_days} 天用量
                      </div>
                    </div>
                    <button
                      onClick={() => handleRefillMed(m.id)}
                      className="shrink-0 whitespace-nowrap rounded-xl bg-[#185B50] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#134940]"
                    >
                      补货 +30天
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ANTI-SCAM & PASSIVE PULSE */}
        {tab === 'safety' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="paper-card rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[#185B50]" />
                  <h3 className="text-sm font-black text-[#1D2521]">无感平安脉搏与失联分级预案</h3>
                </div>
                <button
                  onClick={handleSimulateInactivity}
                  disabled={busy}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#FCECEB] px-3 py-1.5 text-xs font-extrabold text-[#A82A24] ring-1 ring-[#F2C2BF]"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> 模拟18h失联
                </button>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {pulse.logs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2.5 rounded-2xl bg-[#FAF7F0] p-3 ring-1 ring-[#EAE2D3]">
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

            <div className="paper-card rounded-3xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-[#C96B28]" />
                <h3 className="text-sm font-black text-[#1D2521]">防坑拦截与情感缺口档案</h3>
              </div>
              {scamChecks.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF7F0] p-5 text-xs text-[#6E7872] text-center">
                  父母使用“防坑把关”后，风险评分、套路拆解及背后的情感缺口分析将实时沉淀至此。
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {scamChecks.map((sc) => (
                    <div key={sc.id} className="rounded-2xl bg-[#FAF2E5] p-3.5 ring-1 ring-[#EAD8BC] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#1D2521]">{sc.scam_type}</span>
                        <span className="rounded-full bg-[#C63830] px-2.5 py-0.5 text-[10px] font-black text-white">
                          风险 {sc.risk_score}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#535E58] line-clamp-2">原文：“{sc.input_text}”</p>
                      <div className="rounded-xl bg-white/90 p-2.5 text-[11px] text-[#6F3B15]">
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
