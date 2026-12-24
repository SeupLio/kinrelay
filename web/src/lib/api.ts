import type { AppState, AlertItem, AiTraceStep, RewardEvent } from '../types';
import { staticApi, subscribeStaticSync } from './staticEngine';

let backendAvailable: boolean | null = null;
let probePromise: Promise<boolean> | null = null;

async function isBackendAlive(): Promise<boolean> {
  if (backendAvailable !== null) return backendAvailable;
  if (!probePromise) {
    probePromise = (async () => {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 900);
        const res = await fetch('/api/health', { signal: controller.signal });
        window.clearTimeout(timer);
        if (res.ok) {
          const j = await res.json().catch(() => null);
          backendAvailable = Boolean(j?.ok);
          return backendAvailable;
        }
      } catch {
        // Static HTTPS hosting (e.g. GitHub Pages)
      }
      backendAvailable = false;
      return false;
    })();
  }
  return probePromise;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `请求失败 (${res.status})` }));
    throw new Error(err.error || `请求失败 (${res.status})`);
  }
  return res.json();
}

export const api = {
  getState: async () => ((await isBackendAlive()) ? request<AppState>('/api/state') : (staticApi.getState() as Promise<AppState>)),

  setRegionOrWeather: async (payload: { regionId?: string; simulatedWeatherMode?: string; dialectId?: string; syncDialect?: boolean }) =>
    (await isBackendAlive())
      ? request<AppState>('/api/profile/region', { method: 'POST', body: JSON.stringify(payload) })
      : (staticApi.setRegionOrWeather(payload) as Promise<AppState>),

  setDialect: async (dialectId: string) =>
    (await isBackendAlive())
      ? request<AppState>('/api/profile/dialect', { method: 'POST', body: JSON.stringify({ dialectId }) })
      : (staticApi.setDialect(dialectId) as Promise<AppState>),

  updateProfile: async (patch: Record<string, unknown>) =>
    (await isBackendAlive())
      ? request<{ state: AppState }>('/api/profile/update', { method: 'POST', body: JSON.stringify(patch) })
      : (staticApi.updateProfile(patch) as Promise<{ state: AppState }>),

  updateAvatar: async (role: 'elder' | 'child', avatar: string) =>
    (await isBackendAlive())
      ? request<{ state: AppState }>('/api/profile/avatar', { method: 'POST', body: JSON.stringify({ role, avatar }) })
      : (staticApi.updateAvatar(role, avatar) as Promise<{ state: AppState }>),

  logChildContact: async (channel?: string) =>
    (await isBackendAlive())
      ? request<{ reward: RewardEvent; state: AppState }>('/api/contact/log', { method: 'POST', body: JSON.stringify({ channel }) })
      : (staticApi.logChildContact(channel) as Promise<{ reward: RewardEvent; state: AppState }>),

  simulateContactGap: async () =>
    (await isBackendAlive())
      ? request<{ createdAlert: AlertItem; state: AppState }>('/api/contact/simulate-gap', { method: 'POST' })
      : (staticApi.simulateContactGap() as Promise<{ createdAlert: AlertItem; state: AppState }>),

  awardWeeklyShare: async () =>
    (await isBackendAlive())
      ? request<{ reward: RewardEvent; state: AppState }>('/api/rewards/weekly-share', { method: 'POST' })
      : (staticApi.awardWeeklyShare() as Promise<{ reward: RewardEvent; state: AppState }>),

  updateLlmSettings: async (payload: { apiKey?: string; baseUrl?: string; model?: string; visionModel?: string }) =>
    (await isBackendAlive())
      ? request<AppState['llmStatus']>('/api/settings/llm', { method: 'POST', body: JSON.stringify(payload) })
      : (staticApi.updateLlmSettings(payload) as Promise<AppState['llmStatus']>),

  elderChat: async (text: string) =>
    (await isBackendAlive())
      ? request<{
          result: { agentType: string; riskLevel: string; elderReply: string; aiTrace: AiTraceStep[] };
          createdAlert: AlertItem | null;
          state: AppState;
        }>('/api/elder/chat', { method: 'POST', body: JSON.stringify({ text }) })
      : (staticApi.elderChat(text) as Promise<{
          result: { agentType: string; riskLevel: string; elderReply: string; aiTrace: AiTraceStep[] };
          createdAlert: AlertItem | null;
          state: AppState;
        }>),

  polishChildReply: async (text: string) =>
    (await isBackendAlive())
      ? request<{ original: string; polished: string; toneShift: string; aiTrace: AiTraceStep[] }>('/api/child/polish', {
          method: 'POST',
          body: JSON.stringify({ text })
        })
      : (staticApi.polishChildReply(text) as Promise<{ original: string; polished: string; toneShift: string; aiTrace: AiTraceStep[] }>),

  sendChildMessage: async (text: string, polishedFromText: string | null = null) =>
    (await isBackendAlive())
      ? request<{ reward?: RewardEvent; state: AppState }>('/api/child/message', {
          method: 'POST',
          body: JSON.stringify({ text, polishedFromText })
        })
      : (staticApi.sendChildMessage(text, polishedFromText) as Promise<{ reward?: RewardEvent; state: AppState }>),

  checkScam: async (text: string) =>
    (await isBackendAlive())
      ? request<{
          result: {
            scamType: string;
            riskScore: number;
            riskLevel: string;
            tactics: string[];
            gentleReply: string;
            emotionalGapInsight: string;
            shouldAlertChild: boolean;
            aiTrace: AiTraceStep[];
          };
          createdAlert: AlertItem | null;
          reward?: RewardEvent;
          state: AppState;
        }>('/api/scam/check', { method: 'POST', body: JSON.stringify({ text }) })
      : (staticApi.checkScam(text) as Promise<{
          result: {
            scamType: string;
            riskScore: number;
            riskLevel: string;
            tactics: string[];
            gentleReply: string;
            emotionalGapInsight: string;
            shouldAlertChild: boolean;
            aiTrace: AiTraceStep[];
          };
          createdAlert: AlertItem | null;
          reward?: RewardEvent;
          state: AppState;
        }>),

  scanMedical: async (payload: {
    scanType?: 'medication' | 'lab';
    presetId?: string | null;
    rawText?: string;
    imageDataUrl?: string | null;
    addToCabinet?: boolean;
  }) =>
    (await isBackendAlive())
      ? request<{
          result: {
            scanType: 'medication' | 'lab';
            plainSummary: string;
            conflicts: Array<{
              severity: string;
              type: string;
              involved: string[];
              ingredient: string;
              clinicalReason: string;
              action: string;
            }>;
            storageWarnings: string[];
            findings?: Array<{ metric: string; value: string; ref?: string; status: string; plain?: string }>;
            incomingDrugs?: Array<{ name: string; brand_name: string; generic_ingredient: string; warningNote?: string }>;
            riskLevel?: string;
            aiTrace: AiTraceStep[];
          };
          createdAlert: AlertItem | null;
          reward?: RewardEvent;
          state: AppState;
        }>('/api/meds/scan', { method: 'POST', body: JSON.stringify(payload) })
      : (staticApi.scanMedical(payload) as Promise<{
          result: {
            scanType: 'medication' | 'lab';
            plainSummary: string;
            conflicts: Array<{
              severity: string;
              type: string;
              involved: string[];
              ingredient: string;
              clinicalReason: string;
              action: string;
            }>;
            storageWarnings: string[];
            findings?: Array<{ metric: string; value: string; ref?: string; status: string; plain?: string }>;
            incomingDrugs?: Array<{ name: string; brand_name: string; generic_ingredient: string; warningNote?: string }>;
            riskLevel?: string;
            aiTrace: AiTraceStep[];
          };
          createdAlert: AlertItem | null;
          reward?: RewardEvent;
          state: AppState;
        }>),

  toggleMed: async (id: number) =>
    (await isBackendAlive())
      ? request<{ reward?: RewardEvent | null; state: AppState }>(`/api/meds/${id}/toggle`, { method: 'POST' })
      : (staticApi.toggleMed(id) as Promise<{ reward?: RewardEvent | null; state: AppState }>),

  refillMed: async (id: number) =>
    (await isBackendAlive())
      ? request<{ reward?: RewardEvent; state: AppState }>(`/api/meds/${id}/refill`, { method: 'POST' })
      : (staticApi.refillMed(id) as Promise<{ reward?: RewardEvent; state: AppState }>),

  triggerSafety: async (type: 'sos' | 'fall' | 'inactivity', detail?: string, coords?: string | null) =>
    (await isBackendAlive())
      ? request<{ createdAlert: AlertItem; state: AppState }>('/api/safety/trigger', {
          method: 'POST',
          body: JSON.stringify({ type, detail, coords })
        })
      : (staticApi.triggerSafety(type, detail, coords) as Promise<{ createdAlert: AlertItem; state: AppState }>),

  checkinSafety: async (source?: string, detail?: string) =>
    (await isBackendAlive())
      ? request<{ reward?: RewardEvent; state: AppState }>('/api/safety/checkin', { method: 'POST', body: JSON.stringify({ source, detail }) })
      : (staticApi.checkinSafety(source, detail) as Promise<{ reward?: RewardEvent; state: AppState }>),

  updateAlertStatus: async (id: number, status: 'acknowledged' | 'resolved') =>
    (await isBackendAlive())
      ? request<{ reward?: RewardEvent | null; state: AppState }>(`/api/alerts/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) })
      : (staticApi.updateAlertStatus(id, status) as Promise<{ reward?: RewardEvent | null; state: AppState }>),

  markSignalDone: async (id: number) =>
    (await isBackendAlive())
      ? request<{ reward?: RewardEvent; state: AppState }>(`/api/signals/${id}/done`, { method: 'POST' })
      : (staticApi.markSignalDone(id) as Promise<{ reward?: RewardEvent; state: AppState }>),

  resetDemo: async () =>
    (await isBackendAlive())
      ? request<{ state: AppState }>('/api/demo/reset', { method: 'POST' })
      : (staticApi.resetDemo() as Promise<{ state: AppState }>)
};

export function connectRealtime(onEvent: (msg: { type: string; payload?: unknown; ts?: string }) => void) {
  let ws: WebSocket | null = null;
  let closed = false;
  let retryTimer: number | null = null;
  const unsubStatic = subscribeStaticSync(onEvent);

  isBackendAlive().then((alive) => {
    if (!alive || closed) return;
    function open() {
      if (closed) return;
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const url = `${proto}://${window.location.host}/ws`;
      ws = new WebSocket(url);
      ws.onmessage = (ev) => {
        try {
          onEvent(JSON.parse(ev.data));
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        if (!closed) {
          retryTimer = window.setTimeout(open, 2500);
        }
      };
    }
    open();
  });

  return () => {
    closed = true;
    unsubStatic();
    if (retryTimer) window.clearTimeout(retryTimer);
    ws?.close();
  };
}
