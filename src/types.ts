export type ChatPlatform = "telegram" | "kakaotalk";
export type SenderType = "me" | "other";
export type ReadStatus = "none" | "sent" | "read";
export type AgeGroup = "10대" | "20대" | "30대" | "40대" | "50대 이상";
export type BurstMode = "single" | "natural" | "chatty";
export type VideoAnimationMode = "scroll" | "realtime";
export type VideoTransitionType = "slide" | "instant";
export type ScrollSpeedPreset = "slow" | "normal" | "fast";
export type ScrollModeType = "manual" | "auto";
export type TimeFormatMode = "auto" | "ampm" | "24h";

export interface KakaoIntroMaskConfig {
  enabled: boolean;
  blurStart: number;
  blurEnd: number;
  highlightY: number;
  highlightHeight: number;
  blurRadius: number;
  overrideRow: boolean;
  previewText: string;
  previewTime: string;
  unreadBadge: string;
}

export const DEFAULT_KAKAO_INTRO_MASK: KakaoIntroMaskConfig = {
  enabled: true,
  blurStart: 3.6,
  blurEnd: 6.5,
  highlightY: 382,
  highlightHeight: 68,
  blurRadius: 10,
  overrideRow: true,
  previewText: "",
  previewTime: "",
  unreadBadge: "",
};

export interface TelegramExtraChatRow {
  id: string;
  name: string;
  message: string;
  time: string;
  unreadCount?: string;
  avatarColor: string;
}

export interface TelegramIntroMaskConfig {
  enabled: boolean;
  listStart: number;
  listEnd: number;
  rowY: number;
  rowHeight: number;
  mainTitle: string;
  showVerifiedBadge: boolean;
  mainPreviewText: string;
  mainTime: string;
  extraRowCount: number;
  blurRadius: number;
  extraChats: TelegramExtraChatRow[];
}

export const DEFAULT_TELEGRAM_EXTRA_CHATS: TelegramExtraChatRow[] = [
  {
    id: "tg-extra-1",
    name: "박지훈 팀장",
    message: "오늘 저녁 라운딩 일정 공유드립니다.",
    time: "14:22",
    unreadCount: "2",
    avatarColor: "#5B9BD5",
  },
  {
    id: "tg-extra-2",
    name: "김태호 대표",
    message: "자료 확인했습니다. 내일 오전 미팅 때 뵙죠.",
    time: "13:05",
    unreadCount: "",
    avatarColor: "#70AD47",
  },
  {
    id: "tg-extra-3",
    name: "강남 102호 예약실",
    message: "금요일 19시 룸 세팅 완료되었습니다.",
    time: "어제",
    unreadCount: "5",
    avatarColor: "#ED7D31",
  },
  {
    id: "tg-extra-4",
    name: "이수진 실장",
    message: "명단 수정본 다시 전달드렸습니다!",
    time: "어제",
    unreadCount: "",
    avatarColor: "#A569BD",
  },
  {
    id: "tg-extra-5",
    name: "최민수 이사",
    message: "네 확인 후 바로 연락드리겠습니다.",
    time: "03/09",
    unreadCount: "",
    avatarColor: "#45B39D",
  },
  {
    id: "tg-extra-6",
    name: "VIP 골프 모임",
    message: "이번 주 토요일 티오프 시간 공지",
    time: "03/08",
    unreadCount: "12",
    avatarColor: "#EC7063",
  },
];

export const DEFAULT_TELEGRAM_INTRO_MASK: TelegramIntroMaskConfig = {
  enabled: true,
  listStart: 2.3,
  listEnd: 4.2,
  rowY: 204,
  rowHeight: 72,
  mainTitle: "",
  showVerifiedBadge: true,
  mainPreviewText: "",
  mainTime: "03/10",
  extraRowCount: 5,
  blurRadius: 6,
  extraChats: DEFAULT_TELEGRAM_EXTRA_CHATS,
};

export interface RecordingConfig {
  includeIntro: boolean;
  transitionTime: number;
  transitionType: VideoTransitionType;
  animationMode: VideoAnimationMode;
  scrollMode?: ScrollModeType;
  scrollSpeed: ScrollSpeedPreset;
  messageInterval: number;
  kakaoMask?: KakaoIntroMaskConfig;
  telegramMask?: TelegramIntroMaskConfig;
}

export const DEFAULT_RECORDING_CONFIG: RecordingConfig = {
  includeIntro: true,
  transitionTime: 4.2,
  transitionType: "slide",
  animationMode: "scroll",
  scrollMode: "manual",
  scrollSpeed: "normal",
  messageInterval: 0.8,
  kakaoMask: DEFAULT_KAKAO_INTRO_MASK,
  telegramMask: DEFAULT_TELEGRAM_INTRO_MASK,
};

export interface ChatMessage {
  id: string;
  sender: SenderType;
  type: "text" | "image" | "file" | "date";
  text: string;
  imageUrl?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
  fileType?: string;
  time: string;
  readStatus: ReadStatus;
}

export interface ChatConfig {
  platform?: ChatPlatform;
  myName: string;
  otherName: string;
  otherStatus: string;
  verifiedBadge?: boolean;
  kakaoUnreadCount?: string;
  dateLabel?: string;
  statusBarTime: string;
  timeFormat?: TimeFormatMode;
  timeFontSize?: number;
  batteryLevel: number;
  avatarUrl: string;
  customBackgroundUrl: string | null;
  wallpaperId?: string;
  customPresets?: Record<string, string>;
  wallpaperZoom?: number;
  wallpaperOverlay?: number;
  ageGroup: AgeGroup;
  topic: string;
  tone: string;
  burstMode?: BurstMode;
  recordingConfig?: RecordingConfig;
}

export const DEFAULT_AVATAR_KIM =
  "/src/assets/images/avatar_kim_manager_1796720796812.jpg";
export const DEFAULT_AVATAR_CASUAL =
  "/src/assets/images/avatar_default_contact_1796720796652.jpg";

export const DEFAULT_CONFIG: ChatConfig = {
  platform: "telegram",
  myName: "나",
  otherName: "민지 (Minji)",
  otherStatus: "온라인",
  verifiedBadge: false,
  kakaoUnreadCount: "",
  dateLabel: "10월 3일",
  statusBarTime: "14:15",
  timeFormat: "auto",
  timeFontSize: 11,
  batteryLevel: 85,
  avatarUrl: DEFAULT_AVATAR_CASUAL,
  customBackgroundUrl: null,
  wallpaperId: "wp-1",
  customPresets: {},
  wallpaperZoom: 100,
  wallpaperOverlay: 0.15,
  ageGroup: "20대",
  topic: "한강 산책 및 저녁 치맥 약속",
  tone: "친근함",
  burstMode: "natural",
  recordingConfig: DEFAULT_RECORDING_CONFIG,
};

function parseClockParts(rawTime: string): { hour24: number; minute: string } | null {
  const trimmed = rawTime.trim();
  if (!trimmed) return null;

  const korMatch = trimmed.match(/^(오전|오후)\s*(\d{1,2}):(\d{2})$/);
  if (korMatch) {
    let h = Number(korMatch[2]);
    const m = korMatch[3];
    if (Number.isNaN(h) || h < 1 || h > 12) return null;
    if (korMatch[1] === "오전" && h === 12) h = 0;
    else if (korMatch[1] === "오후" && h < 12) h += 12;
    return { hour24: h, minute: m };
  }

  const enMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (enMatch) {
    let h = Number(enMatch[1]);
    const m = enMatch[2];
    const period = enMatch[3].toUpperCase();
    if (Number.isNaN(h) || h < 1 || h > 12) return null;
    if (period === "AM" && h === 12) h = 0;
    else if (period === "PM" && h < 12) h += 12;
    return { hour24: h, minute: m };
  }

  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h = Number(match24[1]);
    const m = match24[2];
    if (Number.isNaN(h) || h < 0 || h > 23) return null;
    return { hour24: h, minute: m };
  }

  return null;
}

export function formatKakaoTime(rawTime: string): string {
  const trimmed = rawTime.trim();
  if (!trimmed) return "16:11";
  const ampmMatch = trimmed.match(/^(오전|오후)\s*(\d{1,2}):(\d{2})$/);
  if (ampmMatch) {
    const period = ampmMatch[1];
    let h = Number(ampmMatch[2]);
    const m = ampmMatch[3];
    if (period === "오전" && h === 12) h = 0;
    else if (period === "오후" && h < 12) h += 12;
    return `${String(h).padStart(2, "0")}:${m}`;
  }
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return trimmed;
  const hour24 = Number(match[1]);
  const minute = match[2];
  if (Number.isNaN(hour24) || hour24 < 0 || hour24 > 23) return trimmed;
  return `${String(hour24).padStart(2, "0")}:${minute}`;
}

export function formatChatMessageTime(
  rawTime: string,
  mode: TimeFormatMode = "auto",
  platform: ChatPlatform = "telegram",
): string {
  const trimmed = rawTime.trim();
  if (!trimmed) return platform === "kakaotalk" ? "16:11" : "14:12";

  if (mode === "ampm") {
    const parsed = parseClockParts(trimmed);
    if (!parsed) return trimmed;
    const period = parsed.hour24 >= 12 ? "PM" : "AM";
    const hour12 = parsed.hour24 % 12 === 0 ? 12 : parsed.hour24 % 12;
    return `${hour12}:${parsed.minute} ${period}`;
  }

  if (mode === "24h") {
    const parsed = parseClockParts(trimmed);
    if (!parsed) return trimmed;
    return `${String(parsed.hour24).padStart(2, "0")}:${parsed.minute}`;
  }

  // "auto": preserve explicitly entered AM/PM or custom strings, normalize Korean 오전/오후 on KakaoTalk
  return platform === "kakaotalk" ? formatKakaoTime(trimmed) : trimmed;
}

export function applyTimePeriod(
  rawTime: string,
  period: "AM" | "PM",
): string {
  const trimmed = rawTime.trim() || "11:30";
  const parsed = parseClockParts(trimmed);
  if (!parsed) {
    const clean = trimmed.replace(/\s*(AM|PM)$/i, "").trim();
    return `${clean} ${period}`;
  }
  const hour12 = parsed.hour24 % 12 === 0 ? 12 : parsed.hour24 % 12;
  return `${hour12}:${parsed.minute} ${period}`;
}

const KOREAN_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function formatKakaoDateLabel(rawDate?: string): string {
  const trimmed = (rawDate || "").trim();
  if (!trimmed) return "2026년 12월 8일 화요일";
  if (trimmed.includes("년")) return trimmed;

  const mdMatch = trimmed.match(/^(\d{1,2})월\s*(\d{1,2})일$/);
  if (mdMatch) {
    const month = Number(mdMatch[1]);
    const day = Number(mdMatch[2]);
    const d = new Date(2026, month - 1, day);
    if (!Number.isNaN(d.getTime())) {
      const weekday = KOREAN_WEEKDAYS[d.getDay()];
      return `2026년 ${month}월 ${day}일 ${weekday}요일`;
    }
  }
  return trimmed;
}

export const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    id: "m-1",
    sender: "other",
    type: "text",
    text: "오늘 날씨 진짜 좋다! ☀️",
    time: "14:12",
    readStatus: "none",
  },
  {
    id: "m-2",
    sender: "other",
    type: "text",
    text: "오랜만에 한강 산책하기 딱 좋은 날씨야",
    time: "14:12",
    readStatus: "none",
  },
  {
    id: "m-3",
    sender: "me",
    type: "text",
    text: "그러게! 하늘 엄청 맑네 ㅎㅎ",
    time: "14:13",
    readStatus: "read",
  },
  {
    id: "m-4",
    sender: "me",
    type: "text",
    text: "오늘 저녁에 치맥할까? 🍗🍺",
    time: "14:13",
    readStatus: "read",
  },
  {
    id: "m-5",
    sender: "other",
    type: "text",
    text: "완전 좋지! 이따 6시쯤 여의나루역에서 볼래?",
    time: "14:14",
    readStatus: "none",
  },
  {
    id: "m-6",
    sender: "me",
    type: "text",
    text: "콜! 6시에 역 앞에서 만나자 👍",
    time: "14:14",
    readStatus: "read",
  },
  {
    id: "m-7",
    sender: "other",
    type: "text",
    text: "웅 이따 봐! (하트 이모티콘)",
    time: "14:15",
    readStatus: "none",
  },
];

export const TOPIC_PRESETS = [
  "식당 예약 문의 및 취소",
  "중고거래 네고",
  "연인 간의 사소한 다툼",
  "직장 상사와의 업무 보고",
  "12/8 57팀 단체 예약 일정 및 인원 최종 확인",
];

export const AGE_GROUPS: AgeGroup[] = [
  "10대",
  "20대",
  "30대",
  "40대",
  "50대 이상",
];

export const TONE_OPTIONS = [
  "비즈니스",
  "정중함",
  "친근함",
  "다급함",
  "무뚝뚝함",
  "유머러스",
];

export const BURST_MODE_OPTIONS: Array<{
  value: BurstMode;
  title: string;
  subtitle: string;
  description: string;
}> = [
  {
    value: "single",
    title: "1개씩",
    subtitle: "단답형",
    description: "한 사람이 말풍선 1개 보내고 상대가 1개 답장하는 간결한 호흡",
  },
  {
    value: "natural",
    title: "2~3개씩",
    subtitle: "자연스러운 호흡",
    description: "한 사람이 짧은 말풍선 2~3개로 끊어 보내고 답장하는 기본 호흡",
  },
  {
    value: "chatty",
    title: "3~5개씩",
    subtitle: "수다/설명형",
    description: "한 사람이 3~5개 말풍선으로 연속해서 길게 이어가는 호흡",
  },
];
