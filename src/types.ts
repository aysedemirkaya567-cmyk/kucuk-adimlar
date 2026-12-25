export type Setting = 'okul' | 'ev';
export type RewardStyle = 'bilye' | 'yildiz' | 'cikartma';
export type Frequency = 'yok' | 'bazen' | 'sik';
export type Duration = 'alti-aydan-az' | 'alti-ay-ve-uzeri' | 'emin-degilim';

export interface Child {
  id: string;
  name: string;
  age: number;
  avatar: string;
  /** Veli açık rızası (KVKK) — sesli not ve hassas veri için */
  consent: { audio: boolean; date?: string };
}

export interface AudioNote {
  /** base64 data URL (gerçek kayıt) — simülasyonda yok */
  dataUrl?: string;
  durationSec: number;
  transcript: string;
  simulated: boolean;
}

/** Yapılandırılmış gözlem: öncesinde ne oldu / ne yaptı / ne yardımcı oldu */
export interface ObservationAbc {
  once: string;
  davranis: string;
  yardim: string;
}

export interface Observation {
  id: string;
  childId: string;
  at: string; // ISO
  setting: Setting;
  author: string;
  text: string;
  abc?: ObservationAbc;
  tags: string[];
  audio?: AudioNote;
  /** Veli özetinde paylaşılsın mı */
  shareWithParent: boolean;
}

export interface Goal {
  id: string;
  childId: string;
  title: string;
  icon: string;
  target: number;
  reward: string; // kararlaştırılan küçük ödül
  /** Davranışı adlandıran övgü parçası, ör. "Sıranı beklediğin için" */
  praise: string;
  /** Veli özetinde kullanılan 3. tekil hâli, ör. "sırasını beklediği için" */
  praiseParent: string;
  round: number; // kaçıncı kavanoz
}

export interface TokenEvent {
  id: string;
  childId: string;
  goalId: string;
  round: number;
  setting: Setting;
  at: string;
}

export interface ScheduleItem {
  id: string;
  icon: string;
  title: string;
  time?: string;
  done: boolean;
}

export interface RoutineStep {
  id: string;
  icon: string;
  title: string;
  done: boolean;
}

export interface Routine {
  id: string;
  title: string;
  icon: string;
  steps: RoutineStep[];
}

export interface ChecklistEntry {
  okul: Frequency;
  ev: Frequency;
}

export interface Checklist {
  entries: Record<string, ChecklistEntry>;
  duration: Duration;
  /** Güçlü yönler ve ilgi alanları — dengeli bir resim için */
  strengths: string;
  updatedAt?: string;
}

export interface AppSettings {
  pin: string;
  rewardStyle: RewardStyle;
  reduceMotion: boolean;
  largeText: boolean;
  autoTranscribe: boolean;
  /** Yetişkinin kendi sesiyle kaydettiği kısa övgüler (data URL, yalnızca bu tarayıcıda) */
  praiseClips?: PraiseClip[];
  /** Doğru cevapta kayıtlı sesi çal */
  customPraise?: boolean;
}

export interface PraiseClip {
  id: string;
  label: string;
  data: string;
  createdAt: string;
}

export interface AppState {
  version: number;
  children: Child[];
  parentChildId: string;
  selectedChildId: string;
  observations: Observation[];
  goals: Goal[];
  tokens: TokenEvent[];
  schedule: ScheduleItem[];
  routines: Routine[];
  checklists: Record<string, Checklist>;
  settings: AppSettings;
}
