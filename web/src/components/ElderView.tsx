import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Camera,
  CheckCircle2,
  HeartHandshake,
  IdCard,
  Languages,
  MapPin,
  Mic,
  MicOff,
  Pill,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { AiTraceStep, AppState, RewardEvent } from '../types';
import { api } from '../lib/api';
import { playAlertTone, speakWarmly, startVoiceRecognition, stopSpeaking } from '../lib/voice';
import { UserAvatar } from './Avatar';

type ElderTab = 'chat' | 'scan' | 'scam' | 'meds';

interface Props {
  state: AppState;
  onStateChange: (next: AppState) => void;
  onOpenEmergencyCard: () => void;
  onOpenRewards?: () => void;
  onOpenAvatarPicker?: (role: 'elder' | 'child') => void;
  onReward?: (reward?: RewardEvent | null) => void;
  onAiTrace?: (steps: AiTraceStep[]) => void;
  compactFrame?: boolean;
  latestChildToast?: string | null;
  onDismissChildToast?: () => void;
}

function getHeroGradient(tempC: number, humidity: number) {
  if (tempC <= 0) {
    // 严寒松烟青暮色：低眩光、沉稳温润
    return 'from-[#184843] via-[#1E5951] to-[#276A5F]';
  }
  if (tempC >= 33) {
    // 盛夏暖陶琥珀松绿
    return 'from-[#2A5D52] via-[#276559] to-[#8C5B2E]';
  }
  if (humidity >= 80) {
    // 岭南/江南烟雨柔青
    return 'from-[#1A5250] via-[#216660] to-[#2E756B]';
  }
  return 'from-[#185249] via-[#1F6559] to-[#2B7666]';
}

export const ElderView: React.FC<Props> = ({
  state,
  onStateChange,
  onOpenEmergencyCard,
  onOpenRewards,
  onOpenAvatarPicker,
  onReward,
  onAiTrace,
  compactFrame = false,
  latestChildToast,
  onDismissChildToast
}) => {
  const [tab, setTab] = useState<ElderTab>('chat');
  const [chatInput, setChatInput] = useState('');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [extraLargeText, setExtraLargeText] = useState(false);
  const [quizAnswered, setQuizAnswered] = useState<string | null>(null);
  const [voiceHint, setVoiceHint] = useState('');
  const [busy, setBusy] = useState(false);

  const [scanResult, setScanResult] = useState<Awaited<ReturnType<typeof api.scanMedical>>['result'] | null>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [scanNote, setScanNote] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [scamInput, setScamInput] = useState('');
  const [scamResult, setScamResult] = useState<Awaited<ReturnType<typeof api.checkScam>>['result'] | null>(null);

  const [fallSensorOn, setFallSensorOn] = useState(false);
  const [fallSensorMsg, setFallSensorMsg] = useState('');
  const [fallCountdown, setFallCountdown] = useState<number | null>(null);
  const [sosConfirmedMsg, setSosConfirmedMsg] = useState('');
  const stopRecRef = useRef<(() => void) | null>(null);

  const { profile, climateInsight, medications, messages, pulse, presets, dialects, activeDialect, gamification } = state;
  const takenTodayCount = medications.filter((m) => m.taken_today).length;

  function speakInActiveDialect(text: string) {
    speakWarmly(text, {
      lang: activeDialect?.speechLang || 'zh-CN',
      rate: activeDialect?.speechRate || 0.9,
      pitch: activeDialect?.speechPitch || 1.02,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false)
    });
  }

  useEffect(() => {
    if (fallCountdown === null) return;
    if (fallCountdown <= 0) {
      setFallCountdown(null);
      triggerEmergency('fall', '手机跌倒哨兵触发倒计时询问未应答，已自动向子女与社区微网格呼救！');
      return;
    }
    const timer = window.setTimeout(() => setFallCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallCountdown]);

  useEffect(() => {
    if (!fallSensorOn) return;
    let lastTrigger = 0;
    const handleMotion = (ev: DeviceMotionEvent) => {
      const acc = ev.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      if (mag > 28 && Date.now() - lastTrigger > 15000) {
        lastTrigger = Date.now();
        beginFallCountdown('手机传感器检测到剧烈撞击/疑似跌倒！');
      }
    };
    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallSensorOn]);

  async function handleSwitchDialect(dialectId: string) {
    setBusy(true);
    try {
      const next = await api.setDialect(dialectId);
      onStateChange(next);
      onAiTrace?.(next.climateInsight.aiTrace);
      const target = next.activeDialect;
      speakWarmly(target.sampleGreeting || next.climateInsight.elderBroadcast, {
        lang: target.speechLang,
        rate: target.speechRate,
        pitch: target.speechPitch,
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false)
      });
    } finally {
      setBusy(false);
    }
  }

  async function toggleFallSensor() {
    if (fallSensorOn) {
      setFallSensorOn(false);
      setFallSensorMsg('');
      return;
    }
    const dme = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> };
    if (typeof dme?.requestPermission === 'function') {
      try {
        const perm = await dme.requestPermission();
        if (perm !== 'granted') {
          setFallSensorMsg('未授权动作传感器权限，您可随时点下方模拟跌倒体验。');
          return;
        }
      } catch {
        setFallSensorMsg('桌面或 HTTP 环境受浏览器限制，可直接点击下方模拟跌倒测试。');
      }
    }
    setFallSensorOn(true);
    setFallSensorMsg('手机跌倒感知已静默守护中。');
  }

  function beginFallCountdown(reason = '检测到疑似跌倒') {
    playAlertTone('emergency');
    speakInActiveDialect(`${profile.elder_title}，您没事吧？刚才检测到可能摔倒了！没事请按绿色大按钮，没按我将自动通知孩子！`);
    setFallSensorMsg(reason);
    setFallCountdown(15);
  }

  async function cancelFallCountdown() {
    setFallCountdown(null);
    stopSpeaking();
    setSpeaking(false);
    const res = await api.checkinSafety('跌倒询问已确认平安', '老人及时按下“我没事”取消呼救');
    onStateChange(res.state);
    speakInActiveDialect(`太好啦${profile.elder_title}，虚惊一场！您慢慢活动注意防滑。`);
  }

  async function triggerEmergency(type: 'sos' | 'fall', detail?: string) {
    setBusy(true);
    playAlertTone('emergency');
    let coords: string | null = null;
    try {
      if (navigator.geolocation) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 1800 })
        );
        coords = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
      }
    } catch {
      // optional
    }

    try {
      const res = await api.triggerSafety(type, detail, coords);
      onStateChange(res.state);
      if (res.createdAlert.ai_trace) onAiTrace?.(res.createdAlert.ai_trace);
      const msg = `${profile.elder_title}别慌！紧急呼救已经发给${profile.child_name}，120电子保命卡已备好，请原地坐好不要乱动！`;
      setSosConfirmedMsg(msg);
      speakInActiveDialect(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendChat(overrideText?: string) {
    const text = (overrideText ?? chatInput).trim();
    if (!text || busy) return;
    setBusy(true);
    setChatInput('');
    try {
      const res = await api.elderChat(text);
      onStateChange(res.state);
      onAiTrace?.(res.result.aiTrace);
      playAlertTone(res.result.riskLevel === 'critical' ? 'emergency' : 'gentle');
      speakInActiveDialect(res.result.elderReply);
    } finally {
      setBusy(false);
    }
  }

  function handleMicToggle() {
    if (listening) {
      stopRecRef.current?.();
      setListening(false);
      return;
    }
    setVoiceHint('');
    stopRecRef.current = startVoiceRecognition(
      (transcript) => {
        setChatInput(transcript);
        handleSendChat(transcript);
      },
      (isListening, err) => {
        setListening(isListening);
        if (err) setVoiceHint(err);
      },
      activeDialect?.speechLang || 'zh-CN'
    );
  }

  async function handlePresetScan(presetId: string) {
    setBusy(true);
    setUploadedPreview(null);
    try {
      const preset = presets.scans.find((p) => p.id === presetId);
      const res = await api.scanMedical({
        scanType: preset?.type === 'lab' ? 'lab' : 'medication',
        presetId
      });
      setScanResult(res.result);
      onStateChange(res.state);
      onReward?.(res.reward);
      onAiTrace?.(res.result.aiTrace);
      if (res.result.conflicts.length > 0) playAlertTone('emergency');
      speakInActiveDialect(res.result.plainSummary);
    } finally {
      setBusy(false);
    }
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      setUploadedPreview(dataUrl);
      setBusy(true);
      try {
        const res = await api.scanMedical({
          scanType: scanNote.includes('化验') || scanNote.includes('体检') ? 'lab' : 'medication',
          rawText: scanNote || '999感冒灵和白加黑（用户实拍药盒）',
          imageDataUrl: dataUrl
        });
        setScanResult(res.result);
        onStateChange(res.state);
        onAiTrace?.(res.result.aiTrace);
        speakInActiveDialect(res.result.plainSummary);
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleScamCheck(overrideText?: string) {
    const text = (overrideText ?? scamInput).trim();
    if (!text || busy) return;
    setBusy(true);
    if (overrideText) setScamInput(overrideText);
    try {
      const res = await api.checkScam(text);
      setScamResult(res.result);
      onStateChange(res.state);
      onReward?.(res.reward);
      onAiTrace?.(res.result.aiTrace);
      if (res.result.shouldAlertChild) playAlertTone('emergency');
      speakInActiveDialect(res.result.gentleReply);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleMed(id: number) {
    const res = await api.toggleMed(id);
    onStateChange(res.state);
    onReward?.(res.reward);
    playAlertTone('gentle');
  }

  async function handleManualSafeCheckin() {
    const res = await api.checkinSafety('一键报平安', '老人点击确认当前平安舒心');
    onStateChange(res.state);
    onReward?.(res.reward);
    playAlertTone('gentle');
    speakInActiveDialect(`收到啦${profile.elder_title}！已经帮您悄悄报过平安，还获得了15分守护积分！`);
  }

  const quickChips = activeDialect?.quickChips || [];
  const heroGradient = getHeroGradient(climateInsight.weather.tempC, climateInsight.weather.humidity);

  return (
    <div
      className={`relative flex flex-col bg-[#F6F1E7] text-[#1D2521] ${
        compactFrame
          ? 'h-[820px] rounded-[2.9rem] p-[10px] iphone-shell'
          : 'min-h-[calc(100vh-56px)] mx-auto max-w-md shadow-2xl border-x border-[#E4DAC7]'
      }`}
    >
      <div className={`relative flex flex-1 flex-col overflow-hidden bg-[#F7F3EA] ${compactFrame ? 'rounded-[2.35rem]' : ''}`}>
        {/* Fullscreen Fall Countdown Overlay */}
        {fallCountdown !== null && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-between bg-gradient-to-b from-[#B92D26] to-[#8F1E19] p-6 text-center text-white animate-fade-up">
            <div className="mt-6 space-y-2">
              <AlertOctagon className="mx-auto h-16 w-16 animate-bounce" />
              <h2 className="text-3xl font-black tracking-tight">检测到疑似跌倒</h2>
              <p className="text-lg font-semibold text-red-100">{profile.elder_title}，您现在没事吧？</p>
            </div>
            <div className="my-4 flex h-36 w-36 items-center justify-center rounded-full border-[6px] border-white/80 bg-white/10 text-6xl font-black backdrop-blur-md shadow-2xl">
              {fallCountdown}
            </div>
            <div className="w-full space-y-3 pb-5">
              <button
                onClick={cancelFallCountdown}
                className="w-full rounded-2xl bg-[#1F7A68] py-5 text-2xl font-black text-white shadow-xl transition active:scale-95"
              >
                ✓ 我没事 · 取消呼救
              </button>
              <button
                onClick={() => {
                  setFallCountdown(null);
                  triggerEmergency('fall', '老人跌倒后手动确认需要紧急援助！');
                }}
                className="w-full rounded-2xl bg-white/15 py-4 text-lg font-black text-white ring-1 ring-white/40 transition active:scale-95"
              >
                🆘 需要帮助 · 立刻通知孩子
              </button>
            </div>
          </div>
        )}

        {/* Dynamic Atmospheric Elder Hero Header (Warm Pine / Coastal Mist — Low Glare!) */}
        <div className={`safe-top relative shrink-0 overflow-hidden bg-gradient-to-br ${heroGradient} px-4 pt-3 pb-4 text-[#FFFDF8] transition-all duration-700`}>
          {/* Subtle Ambient Floating Glow Orbs */}
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-amber-300/15 blur-2xl animate-float-slow" />
          <div className="pointer-events-none absolute -left-8 bottom-0 h-28 w-28 rounded-full bg-emerald-200/10 blur-2xl" />

          {/* Subtle iPhone Dynamic Island Pill when inside demo mockup */}
          {compactFrame && (
            <div className="mx-auto mb-2.5 h-5 w-24 rounded-full bg-black/80 shadow-inner" />
          )}

          {/* Elder Avatar + Honor Title + Weather Hero */}
          <div className="relative flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <UserAvatar
                value={profile.elder_avatar}
                role="elder"
                size="md"
                onClick={() => onOpenAvatarPicker?.('elder')}
                title="点击更换我的头像"
                className="ring-2 ring-[#F5D6A7]/80"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-100/95 truncate">
                  <MapPin className="h-3 w-3 shrink-0 text-amber-200" />
                  <span className="truncate">{climateInsight.region.city} · {climateInsight.weather.tempC}°C {climateInsight.weather.condition} · 湿{climateInsight.weather.humidity}%</span>
                </div>
                <button
                  onClick={onOpenRewards}
                  className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/14 px-2.5 py-0.5 text-xs font-extrabold text-[#FFFDF8] backdrop-blur hover:bg-white/22"
                >
                  <span>{gamification.elder.badge}</span>
                  <span>{gamification.elder.title}</span>
                  <span className="text-[#F5D6A7]">· {gamification.elder.points}分</span>
                </button>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                onClick={() => setExtraLargeText((v) => !v)}
                className={`flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2.5 py-2 text-xs font-black transition active:scale-95 ${
                  extraLargeText
                    ? 'bg-[#FFFDF8] text-[#154D44] shadow'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
                title="高龄视弱特大字关怀切换"
              >
                {extraLargeText ? '标准字' : '大字A+'}
              </button>
              <button
                onClick={() => speakInActiveDialect(climateInsight.elderBroadcast)}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#F5D6A7] px-3 py-2 text-xs font-extrabold text-[#2A2116] shadow-md transition hover:bg-[#F9E2BC] active:scale-95"
              >
                <Volume2 className={`h-3.5 w-3.5 shrink-0 ${speaking ? 'animate-pulse text-[#B45309]' : ''}`} />
                听播报
              </button>
              {speaking && (
                <button
                  onClick={() => {
                    stopSpeaking();
                    setSpeaking(false);
                  }}
                  className="shrink-0 rounded-full bg-white/15 p-2 text-white backdrop-blur hover:bg-white/25"
                  aria-label="停止播报"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Dialect Selector Ribbon (All 6 dialects cleanly visible without edge clipping!) */}
          <div className="relative mt-2.5 flex flex-wrap items-center gap-1">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-100">
              <Languages className="h-3 w-3 text-amber-200" />
              方言
            </span>
            {dialects.map((d) => {
              const active = activeDialect?.id === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => handleSwitchDialect(d.id)}
                  disabled={busy}
                  className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold transition-all duration-200 ${
                    active
                      ? 'bg-[#FFFDF8] text-[#154D44] shadow-sm scale-[1.03]'
                      : 'bg-white/12 text-white/90 hover:bg-white/22'
                  }`}
                >
                  {d.shortName}
                </button>
              );
            })}
          </div>

          {/* Refined SOS + 120 Electronic Life-Saving Card Strip */}
          <div className="relative mt-3 flex gap-2">
            <button
              onClick={() => triggerEmergency('sos', '老人在主界面点击一键紧急呼救')}
              disabled={busy}
              className="animate-sos-glow flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#C63830] py-2.5 text-base font-extrabold text-white transition hover:bg-[#B22D26] active:scale-[0.98]"
            >
              <AlertOctagon className="h-5 w-5" />
              一键呼救 · 120
            </button>
            <button
              onClick={onOpenEmergencyCard}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#FFFDF8]/95 px-3.5 py-2.5 text-sm font-extrabold text-[#A82A24] shadow-sm transition hover:bg-white active:scale-95"
            >
              <IdCard className="h-4 w-4" />
              保命卡
            </button>
          </div>
        </div>

        {/* Incoming Warm Child Message Banner */}
        {latestChildToast && (
          <div className="mx-3.5 mt-3 flex items-start gap-2.5 rounded-2xl bg-[#FFF7EC] p-3.5 shadow-md ring-1 ring-[#E9C396] animate-fade-up">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5D6A7] text-[#8F4A17]">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-extrabold text-[#9A531E]">{profile.child_name} 发来亲声暖话</div>
              <div className="mt-1 text-base font-bold leading-relaxed text-[#1D2521]">{latestChildToast}</div>
              <div className="mt-2.5 flex gap-2">
                <button
                  onClick={() => speakInActiveDialect(latestChildToast)}
                  className="flex items-center gap-1 rounded-full bg-[#C96B28] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm"
                >
                  <Volume2 className="h-3.5 w-3.5" /> 听孩子说话
                </button>
                <button
                  onClick={onDismissChildToast}
                  className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#535E58] ring-1 ring-[#E0D4BF]"
                >
                  知道了
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SOS Confirmation Banner */}
        {sosConfirmedMsg && (
          <div className="mx-3.5 mt-3 rounded-2xl bg-[#FEF2F1] p-3.5 text-[#8E221D] ring-1 ring-[#F2B8B5] animate-fade-up">
            <div className="flex items-center justify-between">
              <span className="text-sm font-black">🆘 急救信号已直达子女与社区</span>
              <button onClick={() => setSosConfirmedMsg('')} className="text-xs font-bold underline">收起</button>
            </div>
            <p className="mt-1 text-sm font-semibold leading-relaxed">{sosConfirmedMsg}</p>
          </div>
        )}

        {/* Main Scrollable Content Area */}
        <div key={tab} className={`flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5 animate-fade-up ${extraLargeText ? '[&_p]:text-[19px] [&_p]:leading-[1.7] [&_button]:text-[16px]' : ''}`}>
          {/* TAB 1: VOICE ORB & DIALECT CHAT */}
          {tab === 'chat' && (
            <>
              {/* Gentle Warm Regional Care Note */}
              <div className="paper-card rounded-2xl p-3.5 bg-gradient-to-r from-[#FFFBF2] to-[#FAF2E3]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#9A531E]">
                    <span className="h-2 w-2 rounded-full bg-[#C96B28]" />
                    今日{climateInsight.region.city}暖心叮嘱 · 风险 {climateInsight.riskScore}
                  </span>
                  <button
                    onClick={() => speakInActiveDialect(climateInsight.elderBroadcast)}
                    className="shrink-0 whitespace-nowrap rounded-full bg-[#E5F1EC] px-2.5 py-0.5 text-xs font-extrabold text-[#154D44]"
                  >
                    🔊 {activeDialect?.shortName}读一遍
                  </button>
                </div>
                <p className="mt-1.5 text-[15px] font-semibold leading-relaxed text-[#2D3631]">
                  {climateInsight.dynamicAlerts[0]?.title}：{climateInsight.dynamicAlerts[0]?.detail}
                </p>
              </div>

              {/* Centerpiece Breathing Voice Orb Card */}
              <div className="paper-card rounded-3xl px-4 py-5 text-center">
                <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
                  {/* Soft Outer Halo */}
                  <div className="absolute inset-0 rounded-full bg-[#1F6B5E]/10 blur-md" />
                  <button
                    onClick={handleMicToggle}
                    disabled={busy}
                    className={`relative flex h-24 w-24 flex-col items-center justify-center rounded-full text-white transition-all duration-300 active:scale-95 ${
                      listening
                        ? 'bg-gradient-to-br from-[#C63830] to-[#99241E] animate-orb-listen'
                        : 'bg-gradient-to-br from-[#1C675A] via-[#155248] to-[#11423A] animate-orb-breathe'
                    }`}
                  >
                    {speaking ? (
                      <div className="flex h-8 items-center gap-1">
                        {[0, 0.15, 0.3, 0.12, 0.25].map((delay, i) => (
                          <span
                            key={i}
                            style={{ animationDelay: `${delay}s` }}
                            className="wave-bar h-7 w-1.5 rounded-full bg-[#F5D6A7]"
                          />
                        ))}
                      </div>
                    ) : listening ? (
                      <MicOff className="h-8 w-8" />
                    ) : (
                      <Mic className="h-8 w-8" />
                    )}
                    <span className="mt-1 text-xs font-extrabold tracking-wide">
                      {listening ? '正在听...' : speaking ? '正在播报' : `${activeDialect?.shortName || '点我'}说话`}
                    </span>
                  </button>
                </div>

                <p className="mt-3 text-base font-extrabold text-[#1D2521]">
                  用{activeDialect?.shortName}跟我唠嗑，什么都能听懂
                </p>
                {voiceHint && <p className="mt-1 text-xs font-medium text-[#9A531E]">{voiceHint}</p>}

                {/* Soft Recessed Input Bar */}
                <div className="mt-3.5 flex items-center gap-2 rounded-2xl bg-[#F3ECE0] p-1.5 ring-1 ring-[#E2D8C5] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1F6B5E]">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                    placeholder={`说句${activeDialect?.shortName}或打字...`}
                    className="flex-1 bg-transparent px-2.5 py-2 text-base font-medium text-[#1D2521] placeholder:text-[#8A928C] focus:outline-none"
                  />
                  <button
                    onClick={() => handleSendChat()}
                    disabled={busy || !chatInput.trim()}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#185B50] text-white shadow-sm transition hover:bg-[#134A41] disabled:opacity-40"
                    aria-label="发送"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>

                {/* Localized Dialect Quick Chips */}
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {quickChips.map((chip, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendChat(chip.text)}
                      disabled={busy}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                        chip.danger
                          ? 'bg-[#FCECEB] text-[#9E2822] ring-1 ring-[#F2C2BF]'
                          : 'bg-[#EEF4F1] text-[#175147] ring-1 ring-[#CFE3DB]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Huawei Health Elder-Friendly Big-Number Glanceable Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setTab('meds')}
                  className="paper-card rounded-2xl p-3 text-left transition active:scale-[0.98]"
                >
                  <div className="text-[11px] font-bold text-[#6E7872]">💊 今日按时吃药</div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-[#185B50]">{takenTodayCount}</span>
                    <span className="text-xs font-bold text-[#6E7872]">/ {medications.length} 种</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E6DDD0]">
                    <div
                      className="h-full rounded-full bg-[#185B50] transition-all duration-500"
                      style={{ width: `${medications.length ? Math.round((takenTodayCount / medications.length) * 100) : 100}%` }}
                    />
                  </div>
                </button>

                <button
                  onClick={onOpenRewards}
                  className="paper-card rounded-2xl p-3 text-left transition active:scale-[0.98] bg-gradient-to-br from-[#FFFDF8] to-[#FAF1E3]"
                >
                  <div className="text-[11px] font-bold text-[#9A531E]">{gamification.elder.badge} {gamification.elder.title}</div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-[#C96B28]">{gamification.elder.points}</span>
                    <span className="text-xs font-bold text-[#6E7872]">守护分</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EADBC4]">
                    <div
                      className="h-full rounded-full bg-[#C96B28] transition-all duration-500"
                      style={{ width: `${gamification.elder.progressPct}%` }}
                    />
                  </div>
                </button>
              </div>

              {/* Clean Conversation Feed with Real Custom Avatars on Both Sides */}
              <div className="space-y-3 pb-2">
                {messages.slice(-6).map((m) => {
                  const isElder = m.sender === 'elder';
                  const isChild = m.sender === 'child';
                  return (
                    <div key={m.id} className={`flex items-start gap-2 animate-fade-up ${isElder ? 'flex-row-reverse' : 'flex-row'}`}>
                      <UserAvatar
                        value={isElder ? profile.elder_avatar : isChild ? profile.child_avatar : undefined}
                        role={isElder ? 'elder' : isChild ? 'child' : 'ai'}
                        size="xs"
                        onClick={isElder ? () => onOpenAvatarPicker?.('elder') : isChild ? () => onOpenAvatarPicker?.('child') : undefined}
                        className="mt-5"
                      />
                      <div className={`flex max-w-[82%] flex-col ${isElder ? 'items-end' : 'items-start'}`}>
                        <div className="mb-1 px-1 text-[11px] font-bold text-[#6E7872]">
                          {isElder ? `${profile.name}（您）` : isChild ? `💛 ${profile.child_name}` : `小护 · ${activeDialect?.shortName}管家`}
                        </div>
                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-[15px] font-medium leading-[1.65] shadow-sm ${
                            isElder
                              ? 'bg-[#185B50] text-[#FFFDF8] rounded-tr-sm'
                              : isChild
                              ? 'bg-[#FFF5E6] text-[#1D2521] ring-1 ring-[#E8BE8B] rounded-tl-sm'
                              : m.risk_level === 'critical'
                              ? 'bg-[#FEF2F1] text-[#8E221D] ring-1 ring-[#E58A85] rounded-tl-sm'
                              : 'paper-card text-[#1D2521] rounded-tl-sm'
                          }`}
                        >
                          <div>{m.display_text}</div>
                          {!isElder && (
                            <button
                              onClick={() => speakInActiveDialect(m.display_text)}
                              className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#EFE8DA] px-2.5 py-1 text-xs font-extrabold text-[#154D44]"
                            >
                              <Volume2 className="h-3 w-3" /> {activeDialect?.shortName}听一遍
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: PILLBOX & LAB SCANNER */}
          {tab === 'scan' && (
            <div className="space-y-3.5">
              <div className="paper-card rounded-3xl p-4 space-y-3">
                <div className="text-lg font-black text-[#1D2521]">📷 拍药盒查冲突 · 拍化验单翻译</div>
                <p className="text-sm leading-relaxed text-[#535E58]">
                  新买的感冒药或保健品，拍一张立刻核对有没有和降压药“打架”，再用{activeDialect?.shortName}大白话读给您听。
                </p>

                <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handleImageUpload} className="hidden" />
                <input
                  value={scanNote}
                  onChange={(e) => setScanNote(e.target.value)}
                  placeholder="选填：药名备注（如 999感冒灵、降压茶）"
                  className="w-full rounded-2xl bg-[#F3ECE0] px-3.5 py-2.5 text-sm font-medium text-[#1D2521] ring-1 ring-[#E2D8C5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1F6B5E]"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1A5E53] to-[#237566] py-4 text-lg font-extrabold text-white shadow-md transition active:scale-[0.98]"
                >
                  <Camera className="h-6 w-6" />
                  {busy ? 'AI 药师仔细核查中...' : '打开相机拍照 / 选图'}
                </button>

                {uploadedPreview && (
                  <img src={uploadedPreview} alt="上传预览" className="max-h-36 w-full rounded-2xl object-cover ring-1 ring-[#E2D8C5]" />
                )}

                <div className="pt-1 space-y-2">
                  <div className="text-xs font-extrabold text-[#6E7872]">或点选常见场景一键核查：</div>
                  {presets.scans.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handlePresetScan(p.id)}
                      disabled={busy}
                      className="w-full rounded-2xl bg-[#F3ECE0]/70 p-3 text-left ring-1 ring-[#E5DCC9] transition hover:-translate-y-0.5 hover:bg-[#EAE1CF]/70 active:scale-[0.99]"
                    >
                      <div className="text-sm font-extrabold text-[#174E45]">{p.label}</div>
                      <div className="mt-0.5 text-xs text-[#5B6660]">{p.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>

              {scanResult && (
                <div
                  className={`rounded-3xl p-4 shadow-md space-y-3 animate-fade-up ${
                    scanResult.conflicts.length > 0
                      ? 'bg-[#FEF3F2] ring-1 ring-[#EFA6A2]'
                      : 'bg-[#EEF7F3] ring-1 ring-[#B3DACB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-base font-black text-[#1D2521]">
                      {scanResult.conflicts.length > 0 ? '⚠️ 拦截到高危用药冲突' : '✅ 核查解读完成'}
                    </div>
                    <button
                      onClick={() => speakInActiveDialect(scanResult.plainSummary)}
                      className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#185B50] px-3 py-1.5 text-xs font-extrabold text-white"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> {activeDialect?.shortName}朗读
                    </button>
                  </div>

                  <p className="rounded-2xl bg-white/95 p-3.5 text-base font-bold leading-relaxed text-[#1D2521] shadow-sm">
                    {scanResult.plainSummary}
                  </p>

                  {scanResult.conflicts.map((c, idx) => (
                    <div key={idx} className="rounded-2xl bg-[#C63830] p-3.5 text-white space-y-1 shadow-sm">
                      <div className="text-sm font-black">🚨 {c.type}（{c.ingredient}）</div>
                      <div className="text-xs leading-relaxed text-red-50">{c.clinicalReason}</div>
                      <div className="pt-1 text-xs font-extrabold text-[#FDE3B8]">👉 建议：{c.action}</div>
                    </div>
                  ))}

                  {scanResult.findings && scanResult.findings.length > 0 && (
                    <div className="space-y-1.5">
                      {scanResult.findings.map((f, idx) => (
                        <div key={idx} className="rounded-2xl bg-white/95 p-3 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#1D2521]">{f.metric}：{f.value}</span>
                            <span className="rounded-full bg-[#F9EBDC] px-2.5 py-0.5 text-xs font-extrabold text-[#9A531E]">{f.status}</span>
                          </div>
                          {f.plain && <p className="mt-1 text-xs text-[#535E58]">{f.plain}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  {scanResult.storageWarnings.length > 0 && (
                    <div className="rounded-2xl bg-[#FBF2E4] p-3 text-xs font-bold text-[#8A4A17] ring-1 ring-[#EDD0A8]">
                      🌡️ 地域存药提醒：{scanResult.storageWarnings[0]}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ANTI-SCAM EMPATHY SHIELD */}
          {tab === 'scam' && (
            <div className="space-y-3.5">
              <div className="paper-card rounded-3xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-lg font-black text-[#1D2521]">
                  <ShieldCheck className="h-6 w-6 text-[#185B50]" />
                  防坑把关 · 护您养老钱
                </div>
                <p className="text-sm leading-relaxed text-[#535E58]">
                  养生视频、领补贴短信、免费鸡蛋健康课，发我先看一眼，帮您稳稳把关！
                </p>
                <textarea
                  rows={3}
                  value={scamInput}
                  onChange={(e) => setScamInput(e.target.value)}
                  placeholder="贴进短信、微信群消息或推销员说的话..."
                  className="w-full rounded-2xl bg-[#F3ECE0] p-3 text-base font-medium text-[#1D2521] ring-1 ring-[#E2D8C5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C96B28]"
                />
                <button
                  onClick={() => handleScamCheck()}
                  disabled={busy || !scamInput.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C96B28] to-[#B4591B] py-4 text-lg font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:opacity-45"
                >
                  <ShieldAlert className="h-6 w-6" />
                  {busy ? '正在拆解套路...' : '帮我看看真不真'}
                </button>

                <div className="space-y-2 pt-1">
                  <div className="text-xs font-extrabold text-[#6E7872]">高频难辨场景（点一下立刻帮看）：</div>
                  {presets.scams.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleScamCheck(s.text)}
                      disabled={busy}
                      className="w-full rounded-2xl bg-[#FAF2E5] p-3 text-left text-sm font-bold text-[#3C3022] ring-1 ring-[#EAD8BC] transition hover:-translate-y-0.5 hover:bg-[#F5E7D2]"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {scamResult && (
                <div
                  className={`rounded-3xl p-4 shadow-md space-y-3 animate-fade-up ${
                    scamResult.riskScore >= 80
                      ? 'bg-[#FEF3F2] ring-1 ring-[#EFA6A2]'
                      : scamResult.riskScore >= 50
                      ? 'bg-[#FDF5EA] ring-1 ring-[#E8C597]'
                      : 'bg-[#EEF7F3] ring-1 ring-[#B3DACB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-[#A82A24]">风险评分 {scamResult.riskScore} / 100</div>
                      <div className="text-base font-black text-[#1D2521]">{scamResult.scamType}</div>
                    </div>
                    <button
                      onClick={() => speakInActiveDialect(scamResult.gentleReply)}
                      className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#185B50] px-3 py-2 text-xs font-extrabold text-white"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> {activeDialect?.shortName}劝解
                    </button>
                  </div>

                  <div className="rounded-2xl bg-white/95 p-3.5 text-base font-bold leading-relaxed text-[#1D2521] shadow-sm">
                    {scamResult.gentleReply}
                  </div>

                  <div className="space-y-1.5">
                    {scamResult.tactics.map((t, i) => (
                      <div key={i} className="rounded-xl bg-white/75 px-3 py-2 text-xs font-semibold text-[#3C4641]">
                        • {t}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MEDS & SAFETY SENTINEL */}
          {tab === 'meds' && (
            <div className="space-y-3.5">
              {/* Passive Pulse Breathing Card */}
              <div className="paper-card rounded-3xl p-4">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E5F1EC] text-[#154D44]">
                    <span className="absolute h-3 w-3 rounded-full bg-[#1F7A68]/50 animate-pulse-dot" />
                    <Activity className="relative h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-black text-[#1D2521]">无感平安脉搏 · 温柔守望中</div>
                    <div className="text-xs text-[#535E58]">
                      不装摄像头护隐私 · {pulse.hoursSinceActive} 小时前活跃（{pulse.lastActiveSource}）
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleManualSafeCheckin}
                  className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#185B50] py-3.5 text-base font-extrabold text-white shadow-sm transition active:scale-[0.98]"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  我现在平平安安 · 报个平安
                </button>
              </div>

              {/* Gentle Daily Memory & Climate Mini-Interaction (Dignity-preserving cognitive warmth!) */}
              <div className="paper-card rounded-3xl p-4 bg-gradient-to-br from-[#FFFDF8] to-[#FAF2E4] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-[#9A531E]">☀️ 今日温情小问答（练脑又报平安）</span>
                  <span className="rounded-full bg-[#F5E4CA] px-2 py-0.5 text-[10px] font-extrabold text-[#8A4A17]">轻松不考人</span>
                </div>
                <p className="text-sm font-bold text-[#1D2521]">
                  {climateInsight.weather.tempC <= 5
                    ? `今天${climateInsight.region.city}这么冷，早起下床前最稳妥的做法是哪一个呀？`
                    : `今天${climateInsight.region.city}湿度高达 ${climateInsight.weather.humidity}%，家里降压药和阿司匹林放哪儿最好呀？`}
                </p>
                {quizAnswered ? (
                  <div className="rounded-2xl bg-[#EAF4EF] p-3 text-sm font-bold text-[#154D44] animate-fade-up">
                    🎉 {quizAnswered}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {(climateInsight.weather.tempC <= 5
                      ? [
                          { label: 'A. 先在被窝舒展3分钟再慢起身', reply: '答得真亮堂！您比好多年轻人都懂养生，顺便帮您给孩子悄悄报了今天平安！' },
                          { label: 'B. 一睁眼立刻起身冲去买菜', reply: '哈哈咱可不着急赶早市，先在被窝暖三分钟再慢慢下地，血管稳稳的最舒服！' }
                        ]
                      : [
                          { label: 'A. 原瓶拧紧防潮，远离厨房阳台', reply: '太机灵啦！潮气进不去药效才稳稳的，顺便已经帮您自动续上今天的平安脉搏！' },
                          { label: 'B. 提前倒在敞口盘子里方便拿', reply: '潮湿天阿司匹林放敞口容易受潮失效，原瓶盖紧放干燥柜最踏实，顺便报过平安啦！' }
                        ]
                    ).map((opt, idx) => (
                      <button
                        key={idx}
                        onClick={async () => {
                          setQuizAnswered(opt.reply);
                          speakInActiveDialect(opt.reply);
                          const res = await api.checkinSafety('每日温情问答互动', '完成今日气候健康轻互动，状态清醒良好');
                          onStateChange(res.state);
                        }}
                        className="rounded-2xl bg-white px-3.5 py-2.5 text-left text-sm font-extrabold text-[#1D2521] ring-1 ring-[#E4DAC7] transition hover:bg-[#EAF4EF]"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Today's Medications Big Checklist */}
              <div className="paper-card rounded-3xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-black text-[#1D2521]">💊 今日吃药大字清单</span>
                  <span className="text-xs font-bold text-[#185B50]">点绿勾防重复吃</span>
                </div>
                {medications.map((med) => (
                  <div
                    key={med.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl p-3.5 transition-all duration-300 ${
                      med.taken_today
                        ? 'bg-[#EAF4EF] ring-1 ring-[#B6DACC]'
                        : 'bg-[#F5EFE3] ring-1 ring-[#E5DCC9]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-base font-black text-[#1D2521]">{med.brand_name}</span>
                        {med.remaining_days <= 5 && (
                          <span className="rounded-full bg-[#FCECEB] px-2 py-0.5 text-xs font-extrabold text-[#A82A24]">
                            仅剩{med.remaining_days}天
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-[#5B6660]">
                        {med.schedule} · {med.dosage}
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggleMed(med.id)}
                      className={`shrink-0 whitespace-nowrap rounded-2xl px-4 py-2.5 text-sm font-extrabold transition active:scale-95 ${
                        med.taken_today
                          ? 'bg-[#185B50] text-white shadow-sm'
                          : 'bg-white text-[#154D44] ring-1 ring-[#185B50]/40'
                      }`}
                    >
                      {med.taken_today ? '已吃 ✓' : '我吃了'}
                    </button>
                  </div>
                ))}
              </div>

              {/* Fall Sentinel & 120 Card */}
              <div className="paper-card rounded-3xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-base font-black text-[#1D2521]">
                  <Sparkles className="h-5 w-5 text-[#C63830]" />
                  居家意外安全哨兵
                </div>
                <p className="text-xs leading-relaxed text-[#535E58]">
                  无需穿戴手环，利用手机加速度感知跌倒，大声倒计时询问防误报，超时自动携120保命卡通知子女。
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={toggleFallSensor}
                    className={`w-full rounded-2xl py-3 text-sm font-extrabold transition ${
                      fallSensorOn ? 'bg-[#185B50] text-white' : 'bg-[#252E2A] text-white'
                    }`}
                  >
                    {fallSensorOn ? '🟢 跌倒传感器监测中（点击关闭）' : '📱 开启手机真实跌倒传感器'}
                  </button>
                  <button
                    onClick={() => beginFallCountdown('演示：模拟独居居家滑倒剧烈冲击')}
                    className="w-full rounded-2xl bg-[#FCECEB] py-3 text-sm font-extrabold text-[#A82A24] ring-1 ring-[#F2C2BF] transition hover:bg-[#FADBD9]"
                  >
                    ⚠️ 模拟跌倒测试（语音倒计时呼救）
                  </button>
                  <button
                    onClick={onOpenEmergencyCard}
                    className="w-full rounded-2xl bg-[#F3ECE0] py-3 text-sm font-extrabold text-[#2D3631] ring-1 ring-[#E0D4BF]"
                  >
                    🪪 查看 120 电子保命卡与社区授权
                  </button>
                </div>
                {fallSensorMsg && <div className="text-xs font-semibold text-[#185B50]">{fallSensorMsg}</div>}
              </div>
            </div>
          )}
        </div>

        {/* Floating Soft Warm Bottom Navigation */}
        <div className="safe-bottom shrink-0 px-3 pb-2.5 pt-1.5 bg-gradient-to-t from-[#F7F3EA] via-[#F7F3EA] to-transparent">
          <div className="grid grid-cols-4 rounded-2xl bg-[#FFFDF8] p-1.5 shadow-[0_8px_24px_-8px_rgba(30,45,38,0.16)] ring-1 ring-[#E4DAC7]">
            {[
              { id: 'chat', label: '说说话', icon: Mic },
              { id: 'scan', label: '拍药单', icon: Camera },
              { id: 'scam', label: '防坑看', icon: ShieldAlert },
              { id: 'meds', label: '吃药守护', icon: Pill }
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as ElderTab)}
                  className={`flex flex-col items-center justify-center rounded-xl py-2 transition-all duration-200 ${
                    active
                      ? 'bg-[#185B50] text-white shadow-sm scale-[1.02]'
                      : 'text-[#626E68] hover:bg-[#F3ECE0]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="mt-1 text-xs font-extrabold">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
