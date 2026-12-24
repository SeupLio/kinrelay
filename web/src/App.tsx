import React, { useEffect, useState } from 'react';
import { MonitorSmartphone, QrCode, Shield, Smartphone, Sparkles, Trophy, UserCheck } from 'lucide-react';
import type { AiTraceStep, AlertItem, AppState, RewardEvent } from './types';
import { api, connectRealtime } from './lib/api';
import { notifyDesktopIfSupported, playAlertTone, speakWarmly } from './lib/voice';
import { ElderView } from './components/ElderView';
import { ChildView } from './components/ChildView';
import { DemoStudio } from './components/DemoStudio';
import { EmergencyCardModal } from './components/EmergencyCardModal';
import { QrConnectModal } from './components/QrConnectModal';
import { WeeklyReportModal } from './components/WeeklyReportModal';
import { ProfileEditModal } from './components/ProfileEditModal';
import { RewardsModal } from './components/RewardsModal';
import { AvatarPickerModal } from './components/AvatarPickerModal';

type ViewMode = 'demo' | 'elder' | 'child';

function detectInitialMode(): ViewMode {
  const params = new URLSearchParams(window.location.search);
  const m = params.get('mode');
  if (m === 'elder' || m === 'child' || m === 'demo') return m;
  if (window.innerWidth < 768) return 'elder';
  return 'demo';
}

export default function App() {
  const [mode, setMode] = useState<ViewMode>(detectInitialMode);
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState('');
  const [emergencyCardOpen, setEmergencyCardOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [avatarPickerRole, setAvatarPickerRole] = useState<'elder' | 'child' | null>(null);
  const [rewardToast, setRewardToast] = useState<RewardEvent | null>(null);
  const [latestTrace, setLatestTrace] = useState<AiTraceStep[]>([]);
  const [latestChildToast, setLatestChildToast] = useState<string | null>(null);

  function showRewardToast(reward?: RewardEvent | null) {
    if (!reward) return;
    setRewardToast(reward);
    window.setTimeout(() => {
      setRewardToast((cur) => (cur === reward ? null : cur));
    }, 4200);
  }

  async function refreshState() {
    try {
      const s = await api.getState();
      setState(s);
      setError('');
      setLatestTrace((prev) => (prev.length ? prev : s.climateInsight.aiTrace));
    } catch (err) {
      setError(err instanceof Error ? err.message : '无法连接后端服务');
    }
  }

  useEffect(() => {
    refreshState();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    const disconnect = connectRealtime((evt) => {
      if (evt.type === 'state_updated' || evt.type === 'llm_updated') {
        const payload = evt.payload as { aiTrace?: AiTraceStep[] } | undefined;
        if (payload?.aiTrace?.length) setLatestTrace(payload.aiTrace);
        refreshState();
      } else if (evt.type === 'points_awarded') {
        const rw = evt.payload as RewardEvent;
        if (rw?.delta) showRewardToast(rw);
      } else if (evt.type === 'emergency_alert') {
        const alert = evt.payload as AlertItem;
        playAlertTone('emergency');
        notifyDesktopIfSupported(`亲声替班紧急警报：${alert.title}`, alert.summary);
        refreshState();
      } else if (evt.type === 'child_message') {
        const msg = evt.payload as { text: string };
        if (msg?.text) {
          setLatestChildToast(msg.text);
          playAlertTone('gentle');
          speakWarmly(`孩子给您发来暖心话：${msg.text}`);
        }
        refreshState();
      }
    });

    return disconnect;
  }, []);

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <div className="paper-card rounded-3xl p-8 max-w-md space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#185B50] text-[#FFFDF8] animate-orb-breathe">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-[#1D2521]">亲声替班 · KinRelay</h1>
          <p className="text-sm text-[#535E58]">{error || '正在唤醒地域健康引擎与方言亲声服务...'}</p>
          {error && (
            <button onClick={refreshState} className="rounded-xl bg-[#185B50] px-5 py-2.5 text-sm font-bold text-white">
              重新连接
            </button>
          )}
        </div>
      </div>
    );
  }

  const isPureMobileElder = new URLSearchParams(window.location.search).get('mode') === 'elder' && mode === 'elder';

  return (
    <div className="min-h-screen">
      {/* Global Floating Reward Celebration Toast */}
      {rewardToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl bg-[#162724] px-4 py-3 text-[#FFFDF8] shadow-2xl ring-2 ring-[#F5D6A7]/70 animate-fade-up">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C96B28] text-white">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-black text-[#F5D6A7]">
              <Sparkles className="h-3.5 w-3.5" />
              {rewardToast.role === 'elder' ? '父母避险奖励' : '亲人关照奖励'} +{rewardToast.delta} 分！
              {rewardToast.leveledUp && rewardToast.newTitle && (
                <span className="rounded-full bg-[#C96B28] px-2 py-0.5 text-[10px] text-white">
                  晋升「{rewardToast.newTitle}」
                </span>
              )}
            </div>
            <div className="mt-0.5 text-xs text-emerald-100/90">{rewardToast.reason}</div>
          </div>
        </div>
      )}

      {!isPureMobileElder && (
        <header className="glass-bar sticky top-0 z-30">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1B6458] to-[#12453D] text-[#FFFDF8] shadow-sm">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-base font-black tracking-tight text-[#1D2521]">亲声替班 · KinRelay</span>
                  <span className="hidden md:inline-flex items-center rounded-full bg-[#E5F1EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#154D44]">
                    适老护眼 · 六大方言 · 商业级健康守护
                  </span>
                </div>
              </div>
            </div>

            <nav className="flex items-center rounded-full bg-[#EFE8DA] p-1 ring-1 ring-[#E2D8C5]">
              {[
                { id: 'demo', label: '双端演示台', icon: MonitorSmartphone },
                { id: 'elder', label: '父母手机端', icon: Smartphone },
                { id: 'child', label: '子女守护端', icon: UserCheck }
              ].map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setMode(item.id as ViewMode)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition-all duration-200 ${
                      active ? 'bg-[#185B50] text-[#FFFDF8] shadow-sm' : 'text-[#535E58] hover:text-[#1D2521]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              onClick={() => setQrOpen(true)}
              className="flex items-center gap-1.5 rounded-full bg-[#1D2521] px-3.5 py-1.5 text-xs font-extrabold text-[#FFFDF8] shadow-sm transition hover:bg-[#2F3A35]"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">手机扫码 / 模型</span>
              <span className="sm:hidden">扫码</span>
            </button>
          </div>
        </header>
      )}

      <main>
        {mode === 'demo' && (
          <DemoStudio
            state={state}
            onStateChange={setState}
            onOpenEmergencyCard={() => setEmergencyCardOpen(true)}
            onOpenWeeklyReport={() => setWeeklyOpen(true)}
            onOpenProfileEdit={() => setProfileEditOpen(true)}
            onOpenRewards={() => setRewardsOpen(true)}
            onOpenAvatarPicker={(r) => setAvatarPickerRole(r)}
            onReward={showRewardToast}
            latestTrace={latestTrace}
            onAiTrace={setLatestTrace}
            latestChildToast={latestChildToast}
            onDismissChildToast={() => setLatestChildToast(null)}
          />
        )}

        {mode === 'elder' && (
          <ElderView
            state={state}
            onStateChange={setState}
            onOpenEmergencyCard={() => setEmergencyCardOpen(true)}
            onOpenRewards={() => setRewardsOpen(true)}
            onOpenAvatarPicker={(r) => setAvatarPickerRole(r)}
            onReward={showRewardToast}
            onAiTrace={setLatestTrace}
            latestChildToast={latestChildToast}
            onDismissChildToast={() => setLatestChildToast(null)}
          />
        )}

        {mode === 'child' && (
          <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6">
            <ChildView
              state={state}
              onStateChange={setState}
              onOpenEmergencyCard={() => setEmergencyCardOpen(true)}
              onOpenWeeklyReport={() => setWeeklyOpen(true)}
              onOpenProfileEdit={() => setProfileEditOpen(true)}
              onOpenRewards={() => setRewardsOpen(true)}
              onOpenAvatarPicker={(r) => setAvatarPickerRole(r)}
              onReward={showRewardToast}
              onAiTrace={setLatestTrace}
            />
          </div>
        )}
      </main>

      <EmergencyCardModal open={emergencyCardOpen} onClose={() => setEmergencyCardOpen(false)} state={state} />
      <QrConnectModal open={qrOpen} onClose={() => setQrOpen(false)} state={state} onLlmUpdated={refreshState} />
      <WeeklyReportModal
        open={weeklyOpen}
        onClose={() => setWeeklyOpen(false)}
        state={state}
        onStateChange={setState}
        onReward={showRewardToast}
      />
      <ProfileEditModal
        open={profileEditOpen}
        onClose={() => setProfileEditOpen(false)}
        state={state}
        onStateChange={setState}
      />
      <RewardsModal open={rewardsOpen} onClose={() => setRewardsOpen(false)} state={state} />
      {avatarPickerRole && (
        <AvatarPickerModal
          open={Boolean(avatarPickerRole)}
          role={avatarPickerRole}
          currentValue={avatarPickerRole === 'elder' ? state.profile.elder_avatar : state.profile.child_avatar}
          onClose={() => setAvatarPickerRole(null)}
          onStateChange={setState}
        />
      )}
    </div>
  );
}
