// 适老化方言亲声语音播报（支持粤语 zh-HK 原生音色及各地方言慢速暖声）、方言麦克风语音输入与紧急提示音

export interface VoiceOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

export function speakWarmly(text: string, options: VoiceOptions | number = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
  const opts: VoiceOptions = typeof options === 'number' ? { rate: options } : options;
  const targetLang = opts.lang || 'zh-CN';
  const rate = opts.rate ?? 0.9;
  const pitch = opts.pitch ?? 1.02;

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = targetLang;
    utter.rate = rate;
    utter.pitch = pitch;

    const voices = window.speechSynthesis.getVoices();
    let chosen = null;
    if (targetLang.toLowerCase() === 'zh-hk') {
      // Prioritize genuine Cantonese voices (Sinji on macOS/iOS, Hong Kong Chinese on Chrome/Windows)
      chosen =
        voices.find((v) => /zh[-_]HK/i.test(v.lang) && /Sinji|HiuMaan|WanLung|Google|Cantonese/i.test(v.name)) ||
        voices.find((v) => /zh[-_]HK/i.test(v.lang)) ||
        voices.find((v) => /yue|cantonese/i.test(`${v.lang} ${v.name}`));
    }
    if (!chosen) {
      chosen =
        voices.find((v) => /zh[-_]CN/i.test(v.lang) && /Tingting|Xiaoxiao|Mei-Jia|Google/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().includes('zh'));
    }
    if (chosen) utter.voice = chosen;

    utter.onstart = () => opts.onStart?.();
    utter.onend = () => opts.onEnd?.();
    utter.onerror = () => opts.onEnd?.();
    window.speechSynthesis.speak(utter);
  } catch {
    opts.onEnd?.();
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function playAlertTone(kind: 'emergency' | 'gentle' = 'emergency') {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = kind === 'emergency' ? [880, 660, 880, 660] : [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'emergency' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.16);
      gain.gain.setValueAtTime(kind === 'emergency' ? 0.13 : 0.08, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.15);
    });
  } catch {
    // AudioContext blocked before user gesture
  }
}

interface SimpleSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function startVoiceRecognition(
  onTranscript: (text: string) => void,
  onStatus: (listening: boolean, errMsg?: string) => void,
  lang = 'zh-CN'
): (() => void) | null {
  if (typeof window === 'undefined') return null;
  const SpeechRec =
    (
      window as unknown as {
        SpeechRecognition?: new () => SimpleSpeechRecognition;
        webkitSpeechRecognition?: new () => SimpleSpeechRecognition;
      }
    ).SpeechRecognition ||
    (
      window as unknown as {
        webkitSpeechRecognition?: new () => SimpleSpeechRecognition;
      }
    ).webkitSpeechRecognition;

  if (!SpeechRec) {
    onStatus(false, '当前浏览器暂不支持麦克风免插件转写，可直接点下方方言快捷语或打字体验（iPhone Safari / Chrome 支持语音）。');
    return null;
  }

  try {
    const rec = new SpeechRec();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      if (text) onTranscript(text);
    };
    rec.onerror = () => {
      onStatus(false, '未获取到麦克风权限，您可直接点选下方方言快捷语音场景测试。');
    };
    rec.onend = () => onStatus(false);
    onStatus(true);
    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  } catch {
    onStatus(false, '语音识别初始化失败，请直接点下方方言短语体验。');
    return null;
  }
}

export function notifyDesktopIfSupported(title: string, body: string) {
  if (typeof window === 'undefined') return;
  const kinDesktop = (window as unknown as { kinRelayDesktop?: { notify: (t: string, b: string) => void } }).kinRelayDesktop;
  if (kinDesktop?.notify) {
    kinDesktop.notify(title, body);
    return;
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}
