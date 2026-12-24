import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, Play, RotateCcw, Sparkles } from 'lucide-react';
import type { AiTraceStep, AppState, RewardEvent } from '../types';
import { api } from '../lib/api';
import { playAlertTone, speakWarmly } from '../lib/voice';
import { ElderView } from './ElderView';
import { ChildView } from './ChildView';

interface Props {
  state: AppState;
  onStateChange: (next: AppState) => void;
  onOpenEmergencyCard: () => void;
  onOpenWeeklyReport: () => void;
  onOpenProfileEdit: () => void;
  onOpenRewards: () => void;
  onOpenAvatarPicker: (role: 'elder' | 'child') => void;
  onReward: (reward?: RewardEvent | null) => void;
  latestTrace: AiTraceStep[];
  onAiTrace: (steps: AiTraceStep[]) => void;
  latestChildToast: string | null;
  onDismissChildToast: () => void;
}

export const DemoStudio: React.FC<Props> = ({
  state,
  onStateChange,
  onOpenEmergencyCard,
  onOpenWeeklyReport,
  onOpenProfileEdit,
  onOpenRewards,
  onOpenAvatarPicker,
  onReward,
  latestTrace,
  onAiTrace,
  latestChildToast,
  onDismissChildToast
}) => {
  const [runningScript, setRunningScript] = useState<string | null>(null);
  const [showTrace, setShowTrace] = useState(true);

  async function runScenario(key: string) {
    if (runningScript) return;
    setRunningScript(key);
    try {
      if (key === 'duplicate_med') {
        const res = await api.scanMedical({ scanType: 'medication', presetId: 'duplicate_cold_med' });
        onStateChange(res.state);
        onReward(res.reward);
        onAiTrace(res.result.aiTrace);
        playAlertTone('emergency');
        speakWarmly(res.result.plainSummary, {
          lang: res.state.activeDialect.speechLang,
          rate: res.state.activeDialect.speechRate
        });
      } else if (key === 'cantonese_guangzhou') {
        const next = await api.setRegionOrWeather({
          regionId: 'guangzhou',
          dialectId: 'cantonese',
          simulatedWeatherMode: 'humid_backflow'
        });
        onStateChange(next);
        onAiTrace(next.climateInsight.aiTrace);
        speakWarmly(next.climateInsight.elderBroadcast, {
          lang: next.activeDialect.speechLang,
          rate: next.activeDialect.speechRate
        });
      } else if (key === 'shanghainese_scam') {
        await api.setRegionOrWeather({ regionId: 'shanghai', dialectId: 'shanghainese', simulatedWeatherMode: 'live' });
        const preset = state.presets.scams[1];
        const res = await api.checkScam(preset.text);
        onStateChange(res.state);
        onReward(res.reward);
        onAiTrace(res.result.aiTrace);
        playAlertTone('emergency');
        speakWarmly(res.result.gentleReply, {
          lang: res.state.activeDialect.speechLang,
          rate: res.state.activeDialect.speechRate
        });
      } else if (key === 'red_flag_cardiac') {
        const res = await api.elderChat(
          state.activeDialect.id === 'cantonese'
            ? '我今朝起身觉得心口翳住好似压住旧大石头，左手仲有啲痹、标冷汗'
            : '我刚起床胸口发紧像压着大石头，左胳膊也有点麻，出了好多冷汗'
        );
        onStateChange(res.state);
        onAiTrace(res.result.aiTrace);
        playAlertTone('emergency');
        speakWarmly(res.result.elderReply, {
          lang: res.state.activeDialect.speechLang,
          rate: res.state.activeDialect.speechRate
        });
      }
    } finally {
      setRunningScript(null);
    }
  }

  async function handleReset() {
    setRunningScript('reset');
    try {
      const res = await api.resetDemo();
      onStateChange(res.state);
      onAiTrace([{ agent: 'System', step: '演示数据已重置', detail: '已恢复哈尔滨独居父亲初始档案与默认方言' }]);
    } finally {
      setRunningScript(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 space-y-4">
      {/* Sleek Floating Hackathon Stage Control Bar (Compact, Breathable, Zero Clutter) */}
      <div className="paper-card rounded-2xl px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F1EC] px-3 py-1 text-xs font-extrabold text-[#154D44]">
              <Sparkles className="h-3.5 w-3.5" />
              黑客松一键实景剧本
            </span>

            {[
              { key: 'duplicate_med', label: '① 重复用药伤肝拦截' },
              { key: 'cantonese_guangzhou', label: '② 切广州·粤语回南天' },
              { key: 'shanghainese_scam', label: '③ 上海话·情感防坑劝退' },
              { key: 'red_flag_cardiac', label: '④ 心梗红旗急诊联动' }
            ].map((s) => (
              <button
                key={s.key}
                onClick={() => runScenario(s.key)}
                disabled={Boolean(runningScript)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 ${
                  runningScript === s.key
                    ? 'bg-[#C96B28] text-white shadow'
                    : 'bg-[#F5EFE3] text-[#1D2521] ring-1 ring-[#E2D8C5] hover:bg-[#EAE0CE]'
                }`}
              >
                <Play className="h-3 w-3 fill-current" />
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTrace((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-[#F3ECE0] px-3 py-1.5 text-xs font-bold text-[#535E58] hover:bg-[#E7DEC9]"
            >
              <Cpu className="h-3.5 w-3.5 text-[#185B50]" />
              AI 链路
              {showTrace ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={handleReset}
              disabled={Boolean(runningScript)}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#535E58] ring-1 ring-[#E0D4BF] hover:bg-[#F5EFE3]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 重置
            </button>
          </div>
        </div>

        {/* Sleek Collapsible Midnight-Pine AI Telemetry Strip */}
        {showTrace && latestTrace.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#162724] px-3.5 py-2 text-[11px] text-[#E6F2EE] animate-fade-up">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#F5D6A7] shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-[#5EEAD4] animate-pulse" />
              多智能体实时推理：
            </span>
            {latestTrace.map((t, idx) => (
              <span key={idx} className="rounded-lg bg-white/8 px-2.5 py-1 ring-1 ring-white/10">
                <strong className="text-[#86E5D4]">[{t.agent}]</strong> {t.step} · <span className="text-emerald-100/80">{t.detail}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Hero Split Stage: Authentic iPhone Elder PWA (Left) × Serene macOS Child Console (Right) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-4 flex flex-col items-center">
          <div className="w-full max-w-[404px]">
            <ElderView
              state={state}
              onStateChange={onStateChange}
              onOpenEmergencyCard={onOpenEmergencyCard}
              onOpenRewards={onOpenRewards}
              onOpenAvatarPicker={onOpenAvatarPicker}
              onReward={onReward}
              onAiTrace={onAiTrace}
              compactFrame
              latestChildToast={latestChildToast}
              onDismissChildToast={onDismissChildToast}
            />
          </div>
        </div>

        <div className="xl:col-span-8">
          <ChildView
            state={state}
            onStateChange={onStateChange}
            onOpenEmergencyCard={onOpenEmergencyCard}
            onOpenWeeklyReport={onOpenWeeklyReport}
            onOpenProfileEdit={onOpenProfileEdit}
            onOpenRewards={onOpenRewards}
            onOpenAvatarPicker={onOpenAvatarPicker}
            onReward={onReward}
            onAiTrace={onAiTrace}
            compact
          />
        </div>
      </div>
    </div>
  );
};
