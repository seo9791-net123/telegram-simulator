import React, { useRef, useState } from "react";
import {
  Sparkles,
  Camera,
  RotateCcw,
  Lock,
  Unlock,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  FileText,
  LogOut,
  X,
  Loader2,
  SlidersHorizontal,
  Film,
  Play,
  Square,
  Video,
} from "lucide-react";
import type {
  AgeGroup,
  BurstMode,
  ChatConfig,
  ChatMessage,
  KakaoIntroMaskConfig,
  ReadStatus,
  RecordingConfig,
  ScrollModeType,
  ScrollSpeedPreset,
  SenderType,
  TelegramExtraChatRow,
  TelegramIntroMaskConfig,
  TimeFormatMode,
  VideoAnimationMode,
  VideoTransitionType,
} from "../types";
import {
  AGE_GROUPS,
  applyTimePeriod,
  BURST_MODE_OPTIONS,
  DEFAULT_AVATAR_CASUAL,
  DEFAULT_AVATAR_KIM,
  DEFAULT_KAKAO_INTRO_MASK,
  DEFAULT_RECORDING_CONFIG,
  DEFAULT_TELEGRAM_INTRO_MASK,
  formatKakaoTime,
  TONE_OPTIONS,
  TOPIC_PRESETS,
} from "../types";
import { TelegramWallpaperSettings } from "./TelegramWallpaperSettings";
import { uploadSimulatorImage } from "../lib/storageService";
import type { VideoFormatPreference } from "../lib/videoRecorder";

interface ControlPanelProps {
  config: ChatConfig;
  onChangeConfig: (patch: Partial<ChatConfig>) => void;
  messages: ChatMessage[];
  selectedMessageId: string | null;
  onUpdateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  onDeleteMessage: (id: string) => void;
  onMoveMessage: (id: string, direction: "up" | "down") => void;
  onAddMessage: (msg: Omit<ChatMessage, "id">) => void;
  onGenerateChat: () => Promise<void>;
  isGenerating: boolean;
  generateError: string | null;
  onResetSample: () => void;
  onCapturePng: () => Promise<void>;
  isCapturing: boolean;
  introVideoUrl: string | null;
  introVideoName: string | null;
  introMediaType?: "video" | "image";
  introVideoDuration: number;
  onUploadIntroVideo: (file: File) => void;
  onClearIntroVideo: () => void;
  onRestoreDefaultIntro?: () => void;
  videoFormat: VideoFormatPreference;
  onChangeVideoFormat: (fmt: VideoFormatPreference) => void;
  isRecording: boolean;
  isPreviewing: boolean;
  recordingElapsed: number;
  onStartPreview: () => void;
  onStopPreview: () => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  isAdmin: boolean;
  adminUsername: string | null;
  onAdminLogin: (username: string, password: string) => Promise<void>;
  onAdminLogout: () => void;
  loginError: string | null;
  isLoggingIn: boolean;
  onClosePanel: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  config,
  onChangeConfig,
  messages,
  selectedMessageId,
  onUpdateMessage,
  onDeleteMessage,
  onMoveMessage,
  onAddMessage,
  onGenerateChat,
  isGenerating,
  generateError,
  onResetSample,
  onCapturePng,
  isCapturing,
  introVideoUrl,
  introVideoName,
  introMediaType = "video",
  introVideoDuration,
  onUploadIntroVideo,
  onClearIntroVideo,
  onRestoreDefaultIntro,
  videoFormat,
  onChangeVideoFormat,
  isRecording,
  isPreviewing,
  recordingElapsed,
  onStartPreview,
  onStopPreview,
  onStartRecording,
  onStopRecording,
  isAdmin,
  adminUsername,
  onAdminLogin,
  onAdminLogout,
  loginError,
  isLoggingIn,
  onClosePanel,
}) => {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginId, setLoginId] = useState("");
  const [loginPw, setLoginPw] = useState("");

  // Admin new message builder state
  const [newSender, setNewSender] = useState<SenderType>("me");
  const [newText, setNewText] = useState("");
  const [newTime, setNewTime] = useState(() => {
    const last = messages[messages.length - 1];
    if (last && last.time) return last.time;
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  });
  const [newReadStatus, setNewReadStatus] = useState<ReadStatus>("read");
  const [newImageUrl, setNewImageUrl] = useState<string>("");
  const [newFileUrl, setNewFileUrl] = useState<string>("");
  const [newFileName, setNewFileName] = useState<string>("");
  const [newFileSize, setNewFileSize] = useState<string>("");
  const [newDateText, setNewDateText] = useState<string>("");

  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const msgImageInputRef = useRef<HTMLInputElement | null>(null);
  const msgFileInputRef = useRef<HTMLInputElement | null>(null);
  const introVideoInputRef = useRef<HTMLInputElement | null>(null);
  const introPreviewVideoRef = useRef<HTMLVideoElement | null>(null);

  const [showKakaoMaskPreview, setShowKakaoMaskPreview] = useState(true);
  const [showTelegramMaskPreview, setShowTelegramMaskPreview] = useState(true);

  const recConfig: RecordingConfig = {
    ...DEFAULT_RECORDING_CONFIG,
    ...(config.recordingConfig || {}),
  };

  const kakaoMask: KakaoIntroMaskConfig = {
    ...DEFAULT_KAKAO_INTRO_MASK,
    ...(recConfig.kakaoMask || {}),
  };

  const telegramMask: TelegramIntroMaskConfig = {
    ...DEFAULT_TELEGRAM_INTRO_MASK,
    ...(recConfig.telegramMask || {}),
  };

  const updateRecConfig = (patch: Partial<RecordingConfig>) => {
    onChangeConfig({
      recordingConfig: {
        ...recConfig,
        ...patch,
      },
    });
  };

  const updateKakaoMask = (patch: Partial<KakaoIntroMaskConfig>) => {
    updateRecConfig({
      kakaoMask: {
        ...kakaoMask,
        ...patch,
      },
    });
  };

  const updateTelegramMask = (patch: Partial<TelegramIntroMaskConfig>) => {
    updateRecConfig({
      telegramMask: {
        ...telegramMask,
        ...patch,
      },
    });
  };

  const updateTelegramExtraRow = (
    rowId: string,
    patch: Partial<TelegramExtraChatRow>,
  ) => {
    updateTelegramMask({
      extraChats: telegramMask.extraChats.map((row) =>
        row.id === rowId ? { ...row, ...patch } : row,
      ),
    });
  };

  const lastMessage =
    [...messages].reverse().find((m) => m.type !== "date") ?? null;
  const autoLastMsgText = !lastMessage
    ? "메시지를 보냈습니다."
    : lastMessage.type === "image"
      ? lastMessage.text || "사진을 보냈습니다."
      : lastMessage.type === "file"
        ? lastMessage.fileName || "파일을 보냈습니다."
        : lastMessage.text;
  const autoLastMsgTime = lastMessage
    ? formatKakaoTime(lastMessage.time)
    : "16:12";

  const selectedMessage =
    messages.find((m) => m.id === selectedMessageId) ?? null;

  const handleUploadImage = async (
    file: File,
    cb: (url: string) => void,
  ) => {
    setIsUploadingImage(true);
    try {
      const { url } = await uploadSimulatorImage(file);
      cb(url);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAdminLogin(loginId, loginPw);
  };

  const handleCreateMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim() && !newImageUrl && !newFileUrl) return;

    let msgType: "text" | "image" | "file" = "text";
    if (newFileUrl) msgType = "file";
    else if (newImageUrl) msgType = "image";

    onAddMessage({
      sender: newSender,
      type: msgType,
      text: newText.trim(),
      imageUrl: newImageUrl || undefined,
      fileUrl: newFileUrl || undefined,
      fileName: newFileName || undefined,
      fileSize: newFileSize || undefined,
      time: newTime.trim() || "11:30",
      readStatus: newSender === "me" ? newReadStatus : "none",
    });

    setNewText("");
    setNewImageUrl("");
    setNewFileUrl("");
    setNewFileName("");
    setNewFileSize("");
  };

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-white text-slate-900 sm:max-w-[410px]">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal className="h-4 w-4 text-[#007AFF]" />
          <h1 className="text-[15px] font-semibold tracking-tight text-slate-900">
            대화 생성 및 설정
          </h1>
        </div>
        <button
          type="button"
          onClick={onClosePanel}
          title="설정창 숨기기"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {/* Top Messenger Platform Selector */}
        <section className="space-y-2">
          <div className="text-[12px] font-semibold text-slate-700">
            메신저 플랫폼 선택
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onChangeConfig({ platform: "telegram" })}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold whitespace-nowrap transition-all ${
                (config.platform || "telegram") === "telegram"
                  ? "bg-[#007AFF] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span aria-hidden="true">✈️</span>
              <span>텔레그램</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeConfig({
                  platform: "kakaotalk",
                  ...(config.kakaoUnreadCount ? {} : { kakaoUnreadCount: "999" }),
                })
              }
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold whitespace-nowrap transition-all ${
                config.platform === "kakaotalk"
                  ? "bg-[#FEE500] text-[#111111] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span aria-hidden="true">💬</span>
              <span>카카오톡</span>
            </button>
          </div>
        </section>

        {/* Top Action Strip: PNG Capture, Video Recording & Reset */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isCapturing || isRecording}
              onClick={onCapturePng}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
            >
              {isCapturing && !isRecording ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              <span>{isCapturing && !isRecording ? "저장 중..." : "PNG 화면 저장"}</span>
            </button>

            <button
              type="button"
              onClick={isRecording ? onStopRecording : onStartRecording}
              disabled={(isCapturing && !isRecording) || isPreviewing}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[12px] font-semibold text-white transition-colors disabled:opacity-60 ${
                isRecording
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-[#E11D48] hover:bg-[#BE123C]"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current shrink-0" />
                  <span className="truncate tabular-nums">
                    녹화 중지 및 저장 ({recordingElapsed.toFixed(0)}s)
                  </span>
                </>
              ) : (
                <>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white shadow-xs" />
                  <span>화면 녹화 저장</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            disabled={isRecording}
            onClick={onResetSample}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>기본 샘플 복원</span>
          </button>
        </div>

        {/* Section 1: Basic Profile & Status Bar Settings */}
        <section className="space-y-3 border-t border-slate-100 pt-5">
          <h2 className="text-[13px] font-semibold text-slate-800">
            기본 설정
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-slate-600">
                내 아이디(닉네임)
              </label>
              <input
                type="text"
                value={config.myName}
                onChange={(e) => onChangeConfig({ myName: e.target.value })}
                placeholder="나"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
              />
            </div>

            {config.platform === "kakaotalk" ? (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-slate-600">
                  헤더 안 읽은 수 (선택)
                </label>
                <input
                  type="text"
                  value={config.kakaoUnreadCount || ""}
                  onChange={(e) =>
                    onChangeConfig({ kakaoUnreadCount: e.target.value })
                  }
                  placeholder="예: 999 (비우면 숨김)"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-slate-600">
                  상대방 상태 메시지
                </label>
                <input
                  type="text"
                  value={config.otherStatus}
                  onChange={(e) =>
                    onChangeConfig({ otherStatus: e.target.value })
                  }
                  placeholder="온라인"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-slate-600">
                상대방 아이디(닉네임)
              </label>
              <input
                type="text"
                value={config.otherName}
                onChange={(e) => onChangeConfig({ otherName: e.target.value })}
                placeholder="🟢 김부장·12/8 57팀 예약중"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-slate-600">
                날짜 구분선
              </label>
              <input
                type="text"
                value={config.dateLabel || ""}
                onChange={(e) => onChangeConfig({ dateLabel: e.target.value })}
                placeholder={
                  config.platform === "kakaotalk"
                    ? "2026년 12월 8일 화요일"
                    : "10월 3일"
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-slate-600">
                상단 상태바 시간
              </label>
              <input
                type="text"
                value={config.statusBarTime}
                onChange={(e) =>
                  onChangeConfig({ statusBarTime: e.target.value })
                }
                placeholder="15:36"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-slate-600">
                배터리 잔량 (%)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={config.batteryLevel}
                onChange={(e) =>
                  onChangeConfig({
                    batteryLevel: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Chat Timestamp AM/PM Format & Size Settings */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-slate-700">
                대화 시간 표기 (AM/PM)
              </span>
              <div className="flex gap-1">
                {(
                  [
                    { id: "auto", label: "직접 입력" },
                    { id: "ampm", label: "AM / PM" },
                    { id: "24h", label: "24시간" },
                  ] as const
                ).map((opt) => {
                  const active = (config.timeFormat || "auto") === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          timeFormat: opt.id as TimeFormatMode,
                        })
                      }
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? "bg-[#007AFF] text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] font-medium text-slate-600">
                <span>대화 시간 글자 크기</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {(config.timeFontSize ?? 11)
                      .toFixed(1)
                      .replace(/\.0$/, "")}
                    px
                  </span>
                  {(config.timeFontSize ?? 11) !== 11 && (
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ timeFontSize: 11 })}
                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-slate-100"
                    >
                      기본값
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={8}
                max={16}
                step={0.5}
                value={config.timeFontSize ?? 11}
                onChange={(e) =>
                  onChangeConfig({ timeFontSize: Number(e.target.value) })
                }
                className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
              />
            </div>
          </div>

          {(config.platform || "telegram") === "telegram" && (
            <>
              <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-[12px] font-medium text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={config.verifiedBadge !== false}
                  onChange={(e) =>
                    onChangeConfig({ verifiedBadge: e.target.checked })
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#007AFF] focus:ring-[#007AFF]"
                />
                <span>텔레그램 파란 인증 배지 표시</span>
              </label>

              {/* Wallpaper Picker Section */}
              <TelegramWallpaperSettings
                wallpaperId={config.wallpaperId || "wp-1"}
                customPresets={config.customPresets || {}}
                wallpaperZoom={config.wallpaperZoom ?? 100}
                wallpaperOverlay={config.wallpaperOverlay ?? 0.22}
                customBackgroundUrl={config.customBackgroundUrl}
                onChangeWallpaper={onChangeConfig}
              />
            </>
          )}
        </section>

        {/* Section 1.5: Screen Recording & Intro Video Stitching */}
        <section className="space-y-3.5 border-t border-slate-100 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Video className="h-4 w-4 text-rose-500" />
              <h2 className="text-[13px] font-semibold text-slate-800">
                화면 녹화 & 인트로 영상 연동
              </h2>
            </div>
            {introVideoUrl && (
              <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-600">
                인트로 연결됨
              </span>
            )}
          </div>

          {/* Intro Media Upload Card */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => introVideoInputRef.current?.click()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-[12px] font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-100"
              >
                <Film className="h-3.5 w-3.5 text-[#007AFF]" />
                <span>
                  {introVideoUrl
                    ? "인트로 영상/이미지 교체"
                    : "🎬 인트로 화면 녹화 영상 업로드"}
                </span>
              </button>
              {introVideoUrl ? (
                <button
                  type="button"
                  onClick={onClearIntroVideo}
                  title="인트로 제거"
                  className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : (
                onRestoreDefaultIntro && (
                  <button
                    type="button"
                    onClick={onRestoreDefaultIntro}
                    title="기본 인트로 복원"
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    기본 복원
                  </button>
                )
              )}
            </div>

            <input
              ref={introVideoInputRef}
              type="file"
              accept="video/*,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadIntroVideo(file);
                e.target.value = "";
              }}
            />

            <p className="text-[11px] leading-snug text-slate-500">
              {config.platform === "kakaotalk"
                ? "카카오톡 모드 전용 인트로가 연결되어 있습니다. 실제 카카오톡 실행·목록 녹화 영상을 올리면 바로 교체됩니다."
                : "텔레그램 모드 기본 인트로 영상이 연결되어 있습니다. 지정한 전환 시점에 가상 대화창으로 자연스럽게 이어집니다."}
            </p>

            {introVideoUrl && (
              <div className="space-y-2.5 border-t border-slate-200/80 pt-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span className="max-w-[200px] truncate font-medium text-slate-800">
                    {introVideoName || "intro.mp4"}
                  </span>
                  <span className="tabular-nums text-slate-500">
                    {introMediaType === "image"
                      ? "정지 이미지 인트로"
                      : `총 길이 ${introVideoDuration > 0 ? `${introVideoDuration.toFixed(1)}초` : "확인중"}`}
                  </span>
                </div>

                {introMediaType === "image" ? (
                  <img
                    src={introVideoUrl}
                    alt={introVideoName || "인트로 이미지"}
                    className="max-h-[150px] w-full rounded-lg border border-slate-200 bg-black object-contain"
                  />
                ) : (
                  <div className="relative mx-auto w-full overflow-hidden rounded-lg border border-slate-200 bg-black">
                    <video
                      ref={introPreviewVideoRef}
                      src={introVideoUrl}
                      controls
                      playsInline
                      muted
                      className="mx-auto max-h-[240px] w-full object-contain"
                    />
                    {config.platform === "kakaotalk" &&
                      kakaoMask.enabled &&
                      showKakaoMaskPreview && (
                        <div className="pointer-events-none absolute inset-0 flex justify-center">
                          <div className="relative aspect-[390/844] h-full overflow-hidden">
                            {/* Top Blur Band */}
                            <div
                              className="absolute inset-x-0 top-0 bg-white/15 backdrop-blur-[4px]"
                              style={{
                                height: `${(kakaoMask.highlightY / 844) * 100}%`,
                              }}
                            />
                            {/* Center Highlight / Overridden Row */}
                            <div
                              className="absolute inset-x-0 flex items-center justify-between border-y border-[#007AFF]/70 px-[4%] shadow-xs"
                              style={{
                                top: `${(kakaoMask.highlightY / 844) * 100}%`,
                                height: `${(kakaoMask.highlightHeight / 844) * 100}%`,
                                backgroundColor: kakaoMask.overrideRow
                                  ? "#FFFFFF"
                                  : "transparent",
                              }}
                            >
                              {kakaoMask.overrideRow && (
                                <>
                                  <div className="flex min-w-0 flex-1 items-center gap-[6%]">
                                    <div className="aspect-square h-[68%] shrink-0 overflow-hidden rounded-[32%] bg-[#9BD4D0]">
                                      {config.avatarUrl ? (
                                        <img
                                          src={config.avatarUrl}
                                          alt=""
                                          className="h-full w-full object-cover"
                                        />
                                      ) : null}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="truncate text-[6.5px] leading-tight font-semibold text-[#111111]">
                                        {config.otherName || "김소희"}
                                      </div>
                                      <div className="truncate text-[5.5px] leading-tight text-[#737B84]">
                                        {kakaoMask.previewText || autoLastMsgText}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="ml-1 flex shrink-0 flex-col items-end">
                                    <span className="text-[5px] text-[#9CA3AF]">
                                      {kakaoMask.previewTime || autoLastMsgTime}
                                    </span>
                                    {kakaoMask.unreadBadge?.trim() && (
                                      <span className="mt-0.5 rounded-full bg-[#F44D36] px-1 text-[4.5px] font-bold text-white">
                                        {kakaoMask.unreadBadge.trim()}
                                      </span>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                            {/* Bottom Blur Band */}
                            <div
                              className="absolute inset-x-0 bottom-0 bg-white/15 backdrop-blur-[4px]"
                              style={{
                                top: `${((kakaoMask.highlightY + kakaoMask.highlightHeight) / 844) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                    {(config.platform || "telegram") === "telegram" &&
                      telegramMask.enabled &&
                      showTelegramMaskPreview && (
                        <div className="pointer-events-none absolute inset-0 flex justify-center">
                          <div className="relative aspect-[390/844] h-full overflow-hidden">
                            {/* Crisp Row 1 Override */}
                            <div
                              className="absolute inset-x-0 flex items-center justify-between border-y border-[#007AFF]/70 bg-white px-[3.5%]"
                              style={{
                                top: `${(telegramMask.rowY / 844) * 100}%`,
                                height: `${(telegramMask.rowHeight / 844) * 100}%`,
                              }}
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-[6%]">
                                <div className="aspect-square h-[74%] shrink-0 overflow-hidden rounded-full bg-[#3390EC]">
                                  {config.avatarUrl ? (
                                    <img
                                      src={config.avatarUrl}
                                      alt=""
                                      className="h-full w-full object-cover"
                                    />
                                  ) : null}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-0.5">
                                    <span className="truncate text-[6px] leading-tight font-semibold text-black">
                                      {telegramMask.mainTitle ||
                                        config.otherName ||
                                        "김부장·12/10 105팀 예약중"}
                                    </span>
                                    {(telegramMask.showVerifiedBadge ??
                                      config.verifiedBadge !== false) && (
                                      <span className="inline-block h-[4.5px] w-[4.5px] shrink-0 rounded-full bg-[#3390EC]" />
                                    )}
                                  </div>
                                  <div className="truncate text-[5px] leading-tight text-[#8E8E93]">
                                    {telegramMask.mainPreviewText ||
                                      autoLastMsgText}
                                  </div>
                                </div>
                              </div>
                              <span className="ml-1 shrink-0 self-start pt-[2px] text-[4.5px] text-[#8E8E93]">
                                {telegramMask.mainTime || "03/10"}
                              </span>
                            </div>

                            {/* Blurred Extra Chat Rows below Row 1 */}
                            {telegramMask.extraRowCount > 0 && (
                              <div
                                className="absolute inset-x-0 overflow-hidden bg-white"
                                style={{
                                  top: `${((telegramMask.rowY + telegramMask.rowHeight) / 844) * 100}%`,
                                  bottom: `${((844 - 746) / 844) * 100}%`,
                                }}
                              >
                                <div
                                  className="space-y-0"
                                  style={{
                                    filter: `blur(${Math.max(0, telegramMask.blurRadius * 0.42)}px)`,
                                  }}
                                >
                                  {telegramMask.extraChats
                                    .slice(0, telegramMask.extraRowCount)
                                    .map((row) => (
                                      <div
                                        key={row.id}
                                        className="flex h-[20px] items-center justify-between border-b border-slate-100 px-[3.5%]"
                                      >
                                        <div className="flex min-w-0 flex-1 items-center gap-[6%]">
                                          <div
                                            className="h-[14px] w-[14px] shrink-0 rounded-full"
                                            style={{
                                              backgroundColor: row.avatarColor,
                                            }}
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="truncate text-[5.5px] font-semibold text-black">
                                              {row.name}
                                            </div>
                                            <div className="truncate text-[4.5px] text-[#8E8E93]">
                                              {row.message}
                                            </div>
                                          </div>
                                        </div>
                                        <span className="ml-1 text-[4.5px] text-[#8E8E93]">
                                          {row.time}
                                        </span>
                                      </div>
                                    ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11.5px] font-medium text-slate-700 select-none">
                    <input
                      type="checkbox"
                      checked={recConfig.includeIntro}
                      onChange={(e) =>
                        updateRecConfig({ includeIntro: e.target.checked })
                      }
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#007AFF]"
                    />
                    <span>녹화 시 인트로 포함</span>
                  </label>

                  {introMediaType === "video" && (
                    <button
                      type="button"
                      onClick={() => {
                        const vid = introPreviewVideoRef.current;
                        if (!vid) return;
                        const sec = Math.max(
                          0.5,
                          Number(vid.currentTime.toFixed(1)),
                        );
                        updateRecConfig({
                          transitionTime: sec,
                          includeIntro: true,
                          ...(config.platform === "kakaotalk"
                            ? {
                                kakaoMask: {
                                  ...kakaoMask,
                                  blurEnd: sec,
                                },
                              }
                            : {
                                telegramMask: {
                                  ...telegramMask,
                                  listEnd: sec,
                                },
                              }),
                        });
                      }}
                      className="rounded-md border border-[#007AFF]/30 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-[#007AFF] hover:bg-blue-100"
                    >
                      현재 재생 위치로 전환 시점 지정
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      전환(방 터치) 시점 (초)
                    </label>
                    <input
                      type="number"
                      min={0.5}
                      max={Math.max(30, introVideoDuration || 30)}
                      step={0.1}
                      value={recConfig.transitionTime}
                      onChange={(e) => {
                        const val = Math.max(
                          0.5,
                          Number(e.target.value) || 0.5,
                        );
                        updateRecConfig({
                          transitionTime: val,
                          ...(config.platform === "kakaotalk"
                            ? {
                                kakaoMask: {
                                  ...kakaoMask,
                                  blurEnd: val,
                                },
                              }
                            : {
                                telegramMask: {
                                  ...telegramMask,
                                  listEnd: val,
                                },
                              }),
                        });
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600">
                      화면 전환 효과
                    </label>
                    <select
                      value={recConfig.transitionType}
                      onChange={(e) =>
                        updateRecConfig({
                          transitionType: e.target.value as VideoTransitionType,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] text-slate-900 focus:border-[#007AFF] focus:outline-none"
                    >
                      <option value="slide">iOS 슬라이드 인</option>
                      <option value="instant">즉시 전환 (컷)</option>
                    </select>
                  </div>
                </div>

                {/* KakaoTalk Intro Chat-List Blur Mask & 1-Row Override Controls */}
                {config.platform === "kakaotalk" && (
                  <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11.5px] font-semibold text-slate-800 select-none">
                        <input
                          type="checkbox"
                          checked={kakaoMask.enabled}
                          onChange={(e) =>
                            updateKakaoMask({ enabled: e.target.checked })
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300 text-[#007AFF]"
                        />
                        <span>목록 1줄 강조 & 나머지 블러</span>
                      </label>

                      <div className="flex items-center gap-1">
                        {introMediaType === "video" && (
                          <button
                            type="button"
                            onClick={() => {
                              const vid = introPreviewVideoRef.current;
                              if (vid) {
                                vid.pause();
                                vid.currentTime = Math.min(
                                  Math.max(0, (kakaoMask.blurStart + kakaoMask.blurEnd) / 2),
                                  vid.duration || 5.2,
                                );
                              }
                              setShowKakaoMaskPreview(true);
                            }}
                            className="rounded border border-amber-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-amber-100"
                          >
                            목록 프레임 보기
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setShowKakaoMaskPreview((prev) => !prev)
                          }
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            showKakaoMaskPreview
                              ? "border-[#007AFF]/40 bg-blue-50 text-[#007AFF]"
                              : "border-slate-200 bg-white text-slate-500"
                          }`}
                        >
                          가이드 {showKakaoMaskPreview ? "ON" : "OFF"}
                        </button>
                      </div>
                    </div>

                    {kakaoMask.enabled && (
                      <div className="space-y-2 border-t border-amber-200/70 pt-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-0.5 block text-[10.5px] font-medium text-slate-600">
                              블러 시작 (초)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={30}
                              step={0.1}
                              value={kakaoMask.blurStart}
                              onChange={(e) =>
                                updateKakaoMask({
                                  blurStart: Math.max(
                                    0,
                                    Number(e.target.value) || 0,
                                  ),
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[10.5px] font-medium text-slate-600">
                              블러 종료 (초)
                            </label>
                            <input
                              type="number"
                              min={0.5}
                              max={30}
                              step={0.1}
                              value={kakaoMask.blurEnd}
                              onChange={(e) =>
                                updateKakaoMask({
                                  blurEnd: Math.max(
                                    0.5,
                                    Number(e.target.value) || 0.5,
                                  ),
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-600">
                            <span>강조 1줄 세로 위치 (Y)</span>
                            <span className="tabular-nums text-slate-800">
                              {kakaoMask.highlightY}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={120}
                            max={680}
                            step={2}
                            value={kakaoMask.highlightY}
                            onChange={(e) =>
                              updateKakaoMask({
                                highlightY: Number(e.target.value),
                              })
                            }
                            className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[10.5px] font-medium text-slate-600">
                              <span>줄 높이</span>
                              <span className="tabular-nums">
                                {kakaoMask.highlightHeight}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={52}
                              max={96}
                              step={2}
                              value={kakaoMask.highlightHeight}
                              onChange={(e) =>
                                updateKakaoMask({
                                  highlightHeight: Number(e.target.value),
                                })
                              }
                              className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
                            />
                          </div>
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[10.5px] font-medium text-slate-600">
                              <span>블러 강도</span>
                              <span className="tabular-nums">
                                {kakaoMask.blurRadius}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={4}
                              max={18}
                              step={1}
                              value={kakaoMask.blurRadius}
                              onChange={(e) =>
                                updateKakaoMask({
                                  blurRadius: Number(e.target.value),
                                })
                              }
                              className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
                            />
                          </div>
                        </div>

                        <label className="flex cursor-pointer items-center gap-1.5 pt-0.5 text-[11px] font-medium text-slate-700 select-none">
                          <input
                            type="checkbox"
                            checked={kakaoMask.overrideRow}
                            onChange={(e) =>
                              updateKakaoMask({ overrideRow: e.target.checked })
                            }
                            className="h-3.5 w-3.5 rounded border-slate-300 text-[#007AFF]"
                          />
                          <span>
                            중앙 줄을 가상 채팅방({config.otherName || "김소희"})으로 덮어쓰기
                          </span>
                        </label>

                        {kakaoMask.overrideRow && (
                          <div className="space-y-1.5 rounded-lg border border-amber-200/80 bg-white/80 p-2">
                            <input
                              type="text"
                              value={kakaoMask.previewText}
                              onChange={(e) =>
                                updateKakaoMask({ previewText: e.target.value })
                              }
                              placeholder={`미리보기 글 (비우면 자동: ${autoLastMsgText.slice(0, 14)}...)`}
                              className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] text-slate-900 focus:border-[#007AFF] focus:outline-none"
                            />
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                value={kakaoMask.previewTime}
                                onChange={(e) =>
                                  updateKakaoMask({
                                    previewTime: e.target.value,
                                  })
                                }
                                placeholder={`시간 (자동: ${autoLastMsgTime})`}
                                className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                              />
                              <input
                                type="text"
                                value={kakaoMask.unreadBadge}
                                onChange={(e) =>
                                  updateKakaoMask({
                                    unreadBadge: e.target.value,
                                  })
                                }
                                placeholder="배지 수 (예: 1)"
                                className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Telegram Intro Chat-List Row 1 Editor & Blurred Extra Rows Controls */}
                {(config.platform || "telegram") === "telegram" && (
                  <div className="space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11.5px] font-semibold text-slate-800 select-none">
                        <input
                          type="checkbox"
                          checked={telegramMask.enabled}
                          onChange={(e) =>
                            updateTelegramMask({ enabled: e.target.checked })
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300 text-[#007AFF]"
                        />
                        <span>목록 1번방 편집 & 하단 블러 목록</span>
                      </label>

                      <div className="flex items-center gap-1">
                        {introMediaType === "video" && (
                          <button
                            type="button"
                            onClick={() => {
                              const vid = introPreviewVideoRef.current;
                              if (vid) {
                                vid.pause();
                                vid.currentTime = Math.min(
                                  Math.max(
                                    0,
                                    (telegramMask.listStart +
                                      telegramMask.listEnd) /
                                      2,
                                  ),
                                  vid.duration || 3.2,
                                );
                              }
                              setShowTelegramMaskPreview(true);
                            }}
                            className="rounded border border-sky-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-sky-100"
                          >
                            목록 프레임 보기
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setShowTelegramMaskPreview((prev) => !prev)
                          }
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            showTelegramMaskPreview
                              ? "border-[#007AFF]/40 bg-blue-50 text-[#007AFF]"
                              : "border-slate-200 bg-white text-slate-500"
                          }`}
                        >
                          가이드 {showTelegramMaskPreview ? "ON" : "OFF"}
                        </button>
                      </div>
                    </div>

                    {telegramMask.enabled && (
                      <div className="space-y-2.5 border-t border-sky-200/70 pt-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-0.5 block text-[10.5px] font-medium text-slate-600">
                              목록 구간 시작 (초)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={30}
                              step={0.1}
                              value={telegramMask.listStart}
                              onChange={(e) =>
                                updateTelegramMask({
                                  listStart: Math.max(
                                    0,
                                    Number(e.target.value) || 0,
                                  ),
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[10.5px] font-medium text-slate-600">
                              목록 구간 종료 (초)
                            </label>
                            <input
                              type="number"
                              min={0.5}
                              max={30}
                              step={0.1}
                              value={telegramMask.listEnd}
                              onChange={(e) =>
                                updateTelegramMask({
                                  listEnd: Math.max(
                                    0.5,
                                    Number(e.target.value) || 0.5,
                                  ),
                                })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[10.5px] font-medium text-slate-600">
                              <span>1번방 위치 (Y)</span>
                              <span className="tabular-nums text-slate-800">
                                {telegramMask.rowY}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={130}
                              max={320}
                              step={2}
                              value={telegramMask.rowY}
                              onChange={(e) =>
                                updateTelegramMask({
                                  rowY: Number(e.target.value),
                                })
                              }
                              className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
                            />
                          </div>
                          <div>
                            <div className="mb-0.5 flex items-center justify-between text-[10.5px] font-medium text-slate-600">
                              <span>줄 높이</span>
                              <span className="tabular-nums">
                                {telegramMask.rowHeight}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={56}
                              max={92}
                              step={2}
                              value={telegramMask.rowHeight}
                              onChange={(e) =>
                                updateTelegramMask({
                                  rowHeight: Number(e.target.value),
                                })
                              }
                              className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
                            />
                          </div>
                        </div>

                        {/* Main Row 1 Editable Fields */}
                        <div className="space-y-1.5 rounded-lg border border-sky-200/80 bg-white/90 p-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-700">
                              1번(메인) 채팅방 덮어쓰기
                            </span>
                            <label className="flex cursor-pointer items-center gap-1 text-[10.5px] font-medium text-slate-600 select-none">
                              <input
                                type="checkbox"
                                checked={telegramMask.showVerifiedBadge}
                                onChange={(e) =>
                                  updateTelegramMask({
                                    showVerifiedBadge: e.target.checked,
                                  })
                                }
                                className="h-3 w-3 rounded border-slate-300 text-[#007AFF]"
                              />
                              <span>파란 인증배지</span>
                            </label>
                          </div>

                          <input
                            type="text"
                            value={telegramMask.mainTitle}
                            onChange={(e) =>
                              updateTelegramMask({ mainTitle: e.target.value })
                            }
                            placeholder={`제목 (비우면 자동: ${config.otherName || "김부장·12/10 105팀 예약중"})`}
                            className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] text-slate-900 focus:border-[#007AFF] focus:outline-none"
                          />

                          <div className="grid grid-cols-3 gap-1.5">
                            <input
                              type="text"
                              value={telegramMask.mainPreviewText}
                              onChange={(e) =>
                                updateTelegramMask({
                                  mainPreviewText: e.target.value,
                                })
                              }
                              placeholder={`미리보기 (자동: ${autoLastMsgText.slice(0, 10)}..)`}
                              className="col-span-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] text-slate-900 focus:border-[#007AFF] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={telegramMask.mainTime}
                              onChange={(e) =>
                                updateTelegramMask({ mainTime: e.target.value })
                              }
                              placeholder="03/10"
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-center text-[11.5px] tabular-nums text-slate-900 focus:border-[#007AFF] focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Bottom Extra Blurred Chat Rows */}
                        <div className="space-y-1.5 rounded-lg border border-sky-200/80 bg-white/90 p-2">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <div className="mb-0.5 flex items-center justify-between text-[10.5px] font-medium text-slate-600">
                                <span>하단 블러 목록 수</span>
                                <span className="tabular-nums font-semibold text-slate-800">
                                  {telegramMask.extraRowCount}개
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={telegramMask.extraChats.length}
                                step={1}
                                value={telegramMask.extraRowCount}
                                onChange={(e) =>
                                  updateTelegramMask({
                                    extraRowCount: Number(e.target.value),
                                  })
                                }
                                className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
                              />
                            </div>
                            <div>
                              <div className="mb-0.5 flex items-center justify-between text-[10.5px] font-medium text-slate-600">
                                <span>블러(모자이크) 강도</span>
                                <span className="tabular-nums font-semibold text-slate-800">
                                  {telegramMask.blurRadius}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={14}
                                step={1}
                                value={telegramMask.blurRadius}
                                onChange={(e) =>
                                  updateTelegramMask({
                                    blurRadius: Number(e.target.value),
                                  })
                                }
                                className="h-1.5 w-full cursor-pointer accent-[#007AFF]"
                              />
                            </div>
                          </div>

                          {telegramMask.extraRowCount > 0 && (
                            <div className="max-h-[170px] space-y-1 overflow-y-auto pt-1 pr-0.5">
                              {telegramMask.extraChats
                                .slice(0, telegramMask.extraRowCount)
                                .map((row, idx) => (
                                  <div
                                    key={row.id}
                                    className="grid grid-cols-12 items-center gap-1 rounded border border-slate-100 bg-slate-50/70 p-1"
                                  >
                                    <span
                                      className="col-span-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                                      style={{
                                        backgroundColor: row.avatarColor,
                                      }}
                                    >
                                      {idx + 2}
                                    </span>
                                    <input
                                      type="text"
                                      value={row.name}
                                      onChange={(e) =>
                                        updateTelegramExtraRow(row.id, {
                                          name: e.target.value,
                                        })
                                      }
                                      placeholder="방 이름"
                                      className="col-span-4 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10.5px] text-slate-800 focus:border-[#007AFF] focus:outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={row.message}
                                      onChange={(e) =>
                                        updateTelegramExtraRow(row.id, {
                                          message: e.target.value,
                                        })
                                      }
                                      placeholder="미리보기 내용"
                                      className="col-span-5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10.5px] text-slate-600 focus:border-[#007AFF] focus:outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={row.time}
                                      onChange={(e) =>
                                        updateTelegramExtraRow(row.id, {
                                          time: e.target.value,
                                        })
                                      }
                                      placeholder="시간"
                                      className="col-span-2 rounded border border-slate-200 bg-white px-1 py-0.5 text-center text-[10px] tabular-nums text-slate-500 focus:border-[#007AFF] focus:outline-none"
                                    />
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Animation Mode Selector (Mode A vs Mode B) */}
          <div className="space-y-2">
            <label className="block text-[12px] font-medium text-slate-600">
              가상 대화방 연출 모드
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() =>
                  updateRecConfig({ animationMode: "scroll" as VideoAnimationMode })
                }
                className={`flex flex-col items-center rounded-lg px-2 py-2 text-center transition-all ${
                  recConfig.animationMode === "scroll"
                    ? "bg-white text-[#007AFF] shadow-xs ring-1 ring-[#007AFF]/20"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span className="text-[12px] font-semibold">
                  모드 A · 스크롤 녹화
                </span>
                <span className="mt-0.5 text-[10px] text-slate-400">
                  위→아래 손가락 스크롤
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateRecConfig({ animationMode: "realtime" as VideoAnimationMode })
                }
                className={`flex flex-col items-center rounded-lg px-2 py-2 text-center transition-all ${
                  recConfig.animationMode === "realtime"
                    ? "bg-white text-[#007AFF] shadow-xs ring-1 ring-[#007AFF]/20"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span className="text-[12px] font-semibold">
                  모드 B · 실시간 전송
                </span>
                <span className="mt-0.5 text-[10px] text-slate-400">
                  한 줄씩 톡톡 + 배경 움직임
                </span>
              </button>
            </div>

            {recConfig.animationMode === "scroll" ? (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-medium text-slate-700">
                    스크롤 방식
                  </span>
                  <div className="flex gap-1">
                    {(
                      [
                        { id: "manual", label: "수동 마우스 스크롤" },
                        { id: "auto", label: "자동 스크롤" },
                      ] as const
                    ).map((sm) => {
                      const active =
                        (recConfig.scrollMode || "manual") === sm.id;
                      return (
                        <button
                          key={sm.id}
                          type="button"
                          onClick={() =>
                            updateRecConfig({
                              scrollMode: sm.id as ScrollModeType,
                            })
                          }
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? "bg-[#007AFF] text-white"
                              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {sm.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(recConfig.scrollMode || "manual") === "manual" ? (
                  <p className="text-[11px] leading-snug text-slate-600">
                    녹화 시작 후 오른쪽 스마트폰 화면 위에서{" "}
                    <strong className="font-semibold text-slate-800">
                      마우스 휠이나 드래그로 위·아래 스크롤
                    </strong>
                    하면 움직임이 그대로 녹화됩니다. 완료 시{" "}
                    <strong className="font-semibold text-rose-600">
                      녹화 중지
                    </strong>
                    를 누르면 저장됩니다.
                  </p>
                ) : (
                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-2">
                    <span className="text-[11.5px] font-medium text-slate-700">
                      자동 스크롤 속도
                    </span>
                    <div className="flex gap-1">
                      {(
                        [
                          { id: "slow", label: "느리게" },
                          { id: "normal", label: "보통" },
                          { id: "fast", label: "빠르게" },
                        ] as const
                      ).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() =>
                            updateRecConfig({
                              scrollSpeed: sp.id as ScrollSpeedPreset,
                            })
                          }
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            recConfig.scrollSpeed === sp.id
                              ? "bg-[#007AFF] text-white"
                              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="text-[11.5px] font-medium text-slate-700">
                  메시지 등장 간격 (초)
                </span>
                <div className="flex items-center gap-1.5">
                  {[0.5, 0.8, 1.2].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => updateRecConfig({ messageInterval: sec })}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold tabular-nums ${
                        recConfig.messageInterval === sec
                          ? "bg-[#007AFF] text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0.3}
                    max={5}
                    step={0.1}
                    value={recConfig.messageInterval}
                    onChange={(e) =>
                      updateRecConfig({
                        messageInterval: Math.max(
                          0.3,
                          Number(e.target.value) || 0.8,
                        ),
                      })
                    }
                    className="w-[54px] rounded-md border border-slate-200 bg-white px-1.5 py-1 text-center text-[11.5px] tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Format + Preview & Record Actions */}
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="font-medium text-slate-600">동영상 포맷</span>
            <select
              value={videoFormat}
              onChange={(e) =>
                onChangeVideoFormat(e.target.value as VideoFormatPreference)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11.5px] font-medium text-slate-800"
            >
              <option value="auto">자동 (WebM 호환 우선)</option>
              <option value="webm">WebM (고화질 VP9)</option>
              <option value="mp4">MP4 (지원 브라우저)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isRecording || (isCapturing && !isPreviewing)}
              onClick={isPreviewing ? onStopPreview : onStartPreview}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              {isPreviewing ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current text-slate-700" />
                  <span>미리보기 정지</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current text-[#007AFF]" />
                  <span>미리보기</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={isRecording ? onStopRecording : onStartRecording}
              disabled={(isCapturing && !isRecording) || isPreviewing}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-semibold text-white transition-colors disabled:opacity-60 ${
                isRecording
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-[#E11D48] hover:bg-[#BE123C]"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current shrink-0" />
                  <span className="truncate tabular-nums">
                    녹화 중지 및 저장 ({recordingElapsed.toFixed(0)}s)
                  </span>
                </>
              ) : (
                <>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white" />
                  <span>화면 녹화 저장</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Section 2: AI Virtual Conversation Generator */}
        <section className="space-y-3 border-t border-slate-100 pt-5">
          <h2 className="text-[13px] font-semibold text-slate-800">
            AI 가상 대화 자동 생성
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-slate-600">
                연령층 선택
              </label>
              <select
                value={config.ageGroup}
                onChange={(e) =>
                  onChangeConfig({ ageGroup: e.target.value as AgeGroup })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[13px] text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
              >
                {AGE_GROUPS.map((age) => (
                  <option key={age} value={age}>
                    {age}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-slate-600">
                대화 톤
              </label>
              <select
                value={config.tone}
                onChange={(e) => onChangeConfig({ tone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[13px] text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
              >
                {TONE_OPTIONS.map((tone) => (
                  <option key={tone} value={tone}>
                    {tone}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-slate-600">
              대화 주제 및 형태
            </label>
            <textarea
              rows={2}
              value={config.topic}
              onChange={(e) => onChangeConfig({ topic: e.target.value })}
              placeholder="예: 식당 예약 문의 및 취소, 중고거래 네고, 연인 간의 사소한 다툼"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {TOPIC_PRESETS.slice(0, 4).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeConfig({ topic: preset })}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Burst Mode Selector: Consecutive bubbles per turn */}
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-slate-600">
              1회 턴당 연속 말풍선 수
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {BURST_MODE_OPTIONS.map((opt) => {
                const active = (config.burstMode || "natural") === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ burstMode: opt.value as BurstMode })
                    }
                    className={`flex flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-all ${
                      active
                        ? "bg-white text-[#007AFF] shadow-xs ring-1 ring-[#007AFF]/20"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span className="text-[12.5px] font-semibold leading-tight">
                      {opt.title}
                    </span>
                    <span
                      className={`mt-0.5 text-[10.5px] leading-tight ${
                        active ? "text-[#007AFF]/80" : "text-slate-400"
                      }`}
                    >
                      {opt.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
              {
                (
                  BURST_MODE_OPTIONS.find(
                    (opt) => opt.value === (config.burstMode || "natural"),
                  ) ?? BURST_MODE_OPTIONS[1]
                ).description
              }
            </p>
          </div>

          {generateError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
              {generateError}
            </div>
          )}

          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 py-3 text-[13.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0066D6] disabled:opacity-60"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {isGenerating ? "AI가 대화를 생성 중..." : "대화 생성하기"}
            </span>
          </button>
        </section>

        {/* Section 3: Admin Mode & Manual Message Builder */}
        <section className="space-y-3 border-t border-slate-100 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isAdmin ? (
                <Unlock className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-slate-500" />
              )}
              <h2 className="text-[13px] font-semibold text-slate-800">
                수동 대화 입력 및 관리자 모드
              </h2>
            </div>

            {isAdmin ? (
              <button
                type="button"
                onClick={onAdminLogout}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                <LogOut className="h-3 w-3" />
                <span>로그아웃 ({adminUsername})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal((v) => !v)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                관리자 로그인
              </button>
            )}
          </div>

          {!isAdmin && showLoginModal && (
            <form
              onSubmit={handleLoginSubmit}
              className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
            >
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  아이디
                </label>
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="admin"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] focus:border-[#007AFF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  패스워드
                </label>
                <input
                  type="password"
                  value={loginPw}
                  onChange={(e) => setLoginPw(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] focus:border-[#007AFF] focus:outline-none"
                />
              </div>
              {loginError && (
                <p className="text-[12px] text-rose-600">{loginError}</p>
              )}
              <button
                type="submit"
                disabled={isLoggingIn}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-[12px] font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {isLoggingIn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>로그인 확인</span>
              </button>
            </form>
          )}

          {isAdmin && (
            <div className="space-y-5">
              <p className="text-[12px] leading-relaxed text-slate-600">
                관리자 편집 권한이 활성화되었습니다. 아래에서 수동 메시지(텍스트·사진·파일)를 직접 추가하거나 기존 말풍선을 수정할 수 있습니다.
              </p>

              {/* Profile & Wallpaper Upload */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[12px] font-medium text-slate-700">
                  <span>프로필 사진 변경</span>
                  {isUploadingImage && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#007AFF]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      업로드 중...
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => avatarInputRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>내 디바이스에서 선택</span>
                  </button>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({ avatarUrl: DEFAULT_AVATAR_KIM })
                      }
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-2 text-[11px] text-slate-700 hover:bg-slate-100"
                    >
                      기본 1
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({ avatarUrl: DEFAULT_AVATAR_CASUAL })
                      }
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-2 text-[11px] text-slate-700 hover:bg-slate-100"
                    >
                      기본 2
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ avatarUrl: "" })}
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-2 text-[11px] text-slate-700 hover:bg-slate-100"
                    >
                      실루엣
                    </button>
                  </div>
                </div>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handleUploadImage(file, (url) =>
                        onChangeConfig({ avatarUrl: url }),
                      );
                    }
                    e.target.value = "";
                  }}
                />
              </div>

              {/* Selected Message Editor */}
              {selectedMessage && (
                <div className="space-y-2.5 rounded-xl border border-[#007AFF]/30 bg-blue-50/40 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-slate-800">
                      {selectedMessage.type === "date"
                        ? "선택된 날짜 구분선 편집"
                        : "선택된 말풍선 편집"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onMoveMessage(selectedMessage.id, "up")}
                        className="rounded p-1 text-slate-600 hover:bg-white"
                        title="위로 이동"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onMoveMessage(selectedMessage.id, "down")
                        }
                        className="rounded p-1 text-slate-600 hover:bg-white"
                        title="아래로 이동"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMessage(selectedMessage.id)}
                        className="rounded p-1 text-rose-600 hover:bg-rose-50"
                        title="삭제"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {selectedMessage.type === "date" ? (
                    <input
                      type="text"
                      value={selectedMessage.text}
                      onChange={(e) =>
                        onUpdateMessage(selectedMessage.id, {
                          text: e.target.value,
                        })
                      }
                      placeholder={
                        config.platform === "kakaotalk"
                          ? "2026년 12월 12일 토요일"
                          : "10월 4일"
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] focus:border-[#007AFF] focus:outline-none"
                    />
                  ) : (
                    <>
                      <textarea
                        rows={2}
                        value={selectedMessage.text}
                        onChange={(e) =>
                          onUpdateMessage(selectedMessage.id, {
                            text: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] focus:border-[#007AFF] focus:outline-none"
                      />

                      <div className="grid grid-cols-3 gap-2">
                    <select
                      value={selectedMessage.sender}
                      onChange={(e) => {
                        const sender = e.target.value as SenderType;
                        const isKakao = config.platform === "kakaotalk";
                        onUpdateMessage(selectedMessage.id, {
                          sender,
                          readStatus: isKakao
                            ? selectedMessage.readStatus === "sent"
                              ? "sent"
                              : "read"
                            : sender === "me"
                              ? "read"
                              : "none",
                        });
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px]"
                    >
                      <option value="me">내 메시지</option>
                      <option value="other">상대방</option>
                    </select>

                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={selectedMessage.time}
                        onChange={(e) =>
                          onUpdateMessage(selectedMessage.id, {
                            time: e.target.value,
                          })
                        }
                        placeholder="2:12 PM"
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMessage(selectedMessage.id, {
                            time: applyTimePeriod(selectedMessage.time, "AM"),
                          })
                        }
                        className="rounded border border-slate-200 bg-white px-1 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        AM
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMessage(selectedMessage.id, {
                            time: applyTimePeriod(selectedMessage.time, "PM"),
                          })
                        }
                        className="rounded border border-slate-200 bg-white px-1 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        PM
                      </button>
                    </div>

                    {config.platform === "kakaotalk" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMessage(selectedMessage.id, {
                            readStatus:
                              selectedMessage.readStatus === "sent"
                                ? "read"
                                : "sent",
                          })
                        }
                        className={`rounded-lg border px-2 py-1.5 text-[12px] font-semibold transition-colors ${
                          selectedMessage.readStatus === "sent"
                            ? "border-amber-300 bg-[#FEE500] text-slate-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {selectedMessage.readStatus === "sent"
                          ? "안 읽음 (1)"
                          : "읽음"}
                      </button>
                    ) : (
                      <select
                        disabled={selectedMessage.sender !== "me"}
                        value={selectedMessage.readStatus}
                        onChange={(e) =>
                          onUpdateMessage(selectedMessage.id, {
                            readStatus: e.target.value as ReadStatus,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] disabled:opacity-45"
                      >
                        <option value="read">읽음 (✓✓)</option>
                        <option value="sent">전송됨 (✓)</option>
                        <option value="none">표시 없음</option>
                      </select>
                    )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Add New Message Builder (Manual Input with Photo & File support) */}
              <form
                onSubmit={handleCreateMessage}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
              >
                <div className="text-[12px] font-semibold text-slate-800">
                  수동 대화 직접 입력 (텍스트 / 사진 / 파일)
                </div>

                {/* Sender & Time & Read Status */}
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newSender}
                    onChange={(e) =>
                      setNewSender(e.target.value as SenderType)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] font-medium"
                  >
                    <option value="me">나 (우측 연두)</option>
                    <option value="other">상대방 (좌측 흰색)</option>
                  </select>

                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      placeholder="2:12 PM"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setNewTime((prev) => applyTimePeriod(prev, "AM"))}
                      className="rounded border border-slate-200 bg-white px-1 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewTime((prev) => applyTimePeriod(prev, "PM"))}
                      className="rounded border border-slate-200 bg-white px-1 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      PM
                    </button>
                  </div>

                  <select
                    disabled={
                      config.platform !== "kakaotalk" && newSender !== "me"
                    }
                    value={newReadStatus}
                    onChange={(e) =>
                      setNewReadStatus(e.target.value as ReadStatus)
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] disabled:opacity-45"
                  >
                    {config.platform === "kakaotalk" ? (
                      <>
                        <option value="read">읽음 (1 없음)</option>
                        <option value="sent">안 읽음 (1 표시)</option>
                      </>
                    ) : (
                      <>
                        <option value="read">✓✓ 읽음</option>
                        <option value="sent">✓ 전송</option>
                      </>
                    )}
                  </select>
                </div>

                <textarea
                  rows={2}
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="보낼 텍스트 또는 사진/파일 캡션 내용을 입력하세요"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] focus:border-[#007AFF] focus:outline-none"
                />

                {/* Image / File Attachment Previews inside builder */}
                {newImageUrl && (
                  <div className="relative inline-block overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
                    <img
                      src={newImageUrl}
                      alt="첨부 이미지 미리보기"
                      className="h-16 w-24 object-cover rounded"
                    />
                    <button
                      type="button"
                      onClick={() => setNewImageUrl("")}
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/60 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {newFileUrl && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px]">
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="h-4 w-4 text-[#007AFF] shrink-0" />
                      <span className="truncate font-medium text-slate-800">
                        {newFileName || "첨부파일.pdf"}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        ({newFileSize || "1.2 MB"})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNewFileUrl("");
                        setNewFileName("");
                        setNewFileSize("");
                      }}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => msgImageInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-[#007AFF]" />
                    <span>사진 첨부</span>
                  </button>
                  <input
                    ref={msgImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void handleUploadImage(file, (url) =>
                          setNewImageUrl(url),
                        );
                      }
                      e.target.value = "";
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => msgFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FileText className="h-3.5 w-3.5 text-emerald-600" />
                    <span>파일 첨부</span>
                  </button>
                  <input
                    ref={msgFileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const sizeMb = (file.size / (1024 * 1024)).toFixed(1) + " MB";
                        void handleUploadImage(file, (url) => {
                          setNewFileUrl(url);
                          setNewFileName(file.name);
                          setNewFileSize(sizeMb);
                        });
                      }
                      e.target.value = "";
                    }}
                  />

                  <button
                    type="submit"
                    className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[#007AFF] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-xs hover:bg-[#0066D6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>메시지 추가</span>
                  </button>
                </div>

                {/* Mid/Bottom Date Divider Adder */}
                <div className="flex items-center gap-2 border-t border-slate-200/80 pt-2.5">
                  <input
                    type="text"
                    value={newDateText}
                    onChange={(e) => setNewDateText(e.target.value)}
                    placeholder={
                      config.platform === "kakaotalk"
                        ? "예: 2026년 12월 12일 토요일"
                        : "예: 10월 4일"
                    }
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-900 focus:border-[#007AFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const fallback =
                        config.platform === "kakaotalk"
                          ? "2026년 12월 12일 토요일"
                          : "10월 4일";
                      onAddMessage({
                        sender: "other",
                        type: "date",
                        text: newDateText.trim() || fallback,
                        time: "",
                        readStatus: "none",
                      });
                      setNewDateText("");
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-100"
                  >
                    <span>📅 날짜 구분선 추가</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
