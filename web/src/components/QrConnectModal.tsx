import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Cpu, Smartphone, Wifi, X } from 'lucide-react';
import type { AppState } from '../types';
import { api } from '../lib/api';

interface Props {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onLlmUpdated: () => void;
}

export const QrConnectModal: React.FC<Props> = ({ open, onClose, state, onLlmUpdated }) => {
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState(state.llmStatus.baseUrl || 'https://api.openai.com/v1');
  const [model, setModel] = useState(state.llmStatus.model || 'gpt-4o-mini');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  if (!open) return null;

  const isHttpsPublic = window.location.protocol === 'https:';
  const basePublic = `${window.location.origin}${window.location.pathname}`;
  const currentPort = window.location.port || String(state.network.port);
  const elderScanUrl = isHttpsPublic ? `${basePublic}?mode=elder` : `http://${state.network.lanIp}:${currentPort}/?mode=elder`;
  const childScanUrl = isHttpsPublic ? `${basePublic}?mode=child` : `http://${state.network.lanIp}:${currentPort}/?mode=child`;

  async function handleSaveLlm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await api.updateLlmSettings({ apiKey, baseUrl, model, visionModel: model });
      setSavedMsg('模型接口已热更新！所有智能体立即生效。');
      onLlmUpdated();
    } catch (err) {
      setSavedMsg(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">多平台真机联调 &amp; AI 模型配置</h2>
            <p className="text-xs text-slate-500">支持 iOS/Android 扫码直连 PWA + 实时接入 OpenAI / DeepSeek / 通义千问 / Gemini 兼容模型</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
          {/* Left: Real Phone QR Code */}
          <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 space-y-3">
            <div className="flex items-center gap-2 font-bold text-teal-900">
              <Smartphone className="h-5 w-5 text-teal-700" />
              iPhone / 安卓手机真机扫码体验
            </div>
            <p className="text-xs leading-relaxed text-teal-800">
              确保手机与当前电脑处于同一 Wi-Fi，打开 iOS 相机或微信扫一扫，即可直接以 <strong>父母端 PWA</strong> 连入当前实时后端（支持添加到 iPhone 主屏幕全屏运行！）：
            </p>
            <div className="flex flex-col items-center rounded-2xl bg-white p-4 shadow-sm border border-teal-100">
              <QRCodeSVG value={elderScanUrl} size={156} />
              <div className="mt-2.5 flex items-center gap-1.5 text-xs font-mono text-slate-700 break-all text-center">
                <Wifi className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                {elderScanUrl}
              </div>
            </div>
            <div className="rounded-xl bg-white/80 p-2.5 text-[11px] text-slate-600 space-y-1 border border-teal-100">
              <div><strong>子女端手机地址：</strong><span className="font-mono">{childScanUrl}</span></div>
              <div><strong>跨平台支持：</strong>iOS / Android（PWA &amp; Capacitor 原生）· macOS / Windows（Electron 桌面应用）</div>
            </div>
          </div>

          {/* Right: Live LLM API Settings */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Cpu className="h-5 w-5 text-indigo-600" />
                多模态大模型热插拔设置
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  state.llmStatus.configured
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {state.llmStatus.configured ? '实时 LLM 混合增强中' : '本地临床引擎运行中'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              不填 Key 也可 100% 离线流畅演示全部五大智能体与药物冲突算法；填入任意 OpenAI 兼容 API Key 后，拍图视觉识别、反诈拆解与代际润色将实时叠加云端多模态大模型能力。
            </p>
            <form onSubmit={handleSaveLlm} className="space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">API Base URL</label>
                <input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                  placeholder="https://api.openai.com/v1 或 DeepSeek/DashScope 地址"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">模型名称（支持视觉多模态更佳）</label>
                <input
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                  placeholder="gpt-4o-mini / qwen-vl-max / deepseek-chat"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">API Key（仅存当前进程内存，不落盘）</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                  placeholder="sk-..."
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                {saving ? '保存中...' : '保存并立即生效'}
              </button>
              {savedMsg && <div className="text-xs font-semibold text-emerald-700">{savedMsg}</div>}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
