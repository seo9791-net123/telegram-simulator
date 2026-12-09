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
  LogOut,
  X,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import type {
  AgeGroup,
  BurstMode,
  ChatConfig,
  ChatMessage,
  ReadStatus,
  SenderType,
} from "../types";
import {
  AGE_GROUPS,
  BURST_MODE_OPTIONS,
  DEFAULT_AVATAR_CASUAL,
  DEFAULT_AVATAR_KIM,
  TONE_OPTIONS,
  TOPIC_PRESETS,
} from "../types";
import { TELEGRAM_WALLPAPER_PRESETS } from "./TelegramWallpaperBg";
import { uploadSimulatorImage } from "../lib/storageService";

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
  const [newTime, setNewTime] = useState("11:30");
  const [newReadStatus, setNewReadStatus] = useState<ReadStatus>("read");
  const [newImageUrl, setNewImageUrl] = useState<string>("");

  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const msgImageInputRef = useRef<HTMLInputElement | null>(null);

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
    if (!newText.trim() && !newImageUrl) return;
    onAddMessage({
      sender: newSender,
      type: newImageUrl ? "image" : "text",
      text: newText.trim(),
      imageUrl: newImageUrl || undefined,
      time: newTime.trim() || "11:30",
      readStatus: newSender === "me" ? newReadStatus : "none",
    });
    setNewText("");
    setNewImageUrl("");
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
              onClick={() => onChangeConfig({ platform: "kakaotalk" })}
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

        {/* Top Action Strip: PNG Capture & Reset */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={isCapturing}
            onClick={onCapturePng}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            {isCapturing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
            <span>{isCapturing ? "저장 중..." : "PNG 화면 저장"}</span>
          </button>

          <button
            type="button"
            onClick={onResetSample}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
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
                  placeholder="예: 3 (비우면 숨김)"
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

              {/* Wallpaper Picker Section (10 presets 5x2 + custom upload + overlay opacity) */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-medium text-slate-600">
                    텔레그램 배경화면 선택
                  </label>
                  <button
                    type="button"
                    onClick={() => bgInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
                  >
                    <Upload className="h-3 w-3" />
                    <span>내 이미지 직접 업로드(+)</span>
                  </button>
                  <input
                    ref={bgInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void handleUploadImage(file, (url) =>
                          onChangeConfig({ customBackgroundUrl: url }),
                        );
                      }
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </div>

                {/* 5x2 Thumbnail Grid */}
                <div className="grid grid-cols-5 gap-1.5">
                  {TELEGRAM_WALLPAPER_PRESETS.map((wp) => {
                    const isSelected =
                      !config.customBackgroundUrl &&
                      (config.wallpaperId || "wp-1") === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        title={wp.name}
                        onClick={() =>
                          onChangeConfig({
                            wallpaperId: wp.id,
                            customBackgroundUrl: null,
                          })
                        }
                        className={`group relative flex flex-col items-center overflow-hidden rounded-lg border p-1 text-center transition-all ${
                          isSelected
                            ? "border-[#007AFF] ring-2 ring-[#007AFF]/30 bg-blue-50/50"
                            : "border-slate-200 bg-slate-50 hover:border-slate-300"
                        }`}
                      >
                        <div className="relative h-[42px] w-full overflow-hidden rounded-md border border-black/10">
                          <img
                            src={wp.imageUrl}
                            alt={wp.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="mt-1 w-full truncate text-[10px] font-medium text-slate-700">
                          {wp.name.split(". ")[1] || wp.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Image Preview & Opacity Slider if custom active */}
                {config.customBackgroundUrl && (
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                    <span className="text-[11.5px] font-medium text-slate-700 truncate max-w-[190px]">
                      커스텀 배경 적용 중
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ customBackgroundUrl: null })}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      기본 프리셋으로 복원
                    </button>
                  </div>
                )}

                <div className="pt-1">
                  <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-600">
                    <span>배경 투명도 / 오버레이</span>
                    <span className="tabular-nums">
                      {Math.round((config.wallpaperOverlay ?? 0.22) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.65}
                    step={0.02}
                    value={config.wallpaperOverlay ?? 0.22}
                    onChange={(e) =>
                      onChangeConfig({
                        wallpaperOverlay: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-[#007AFF]"
                  />
                </div>
              </div>
            </>
          )}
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#0066D6] disabled:opacity-60"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {isGenerating ? "대화 생성 중..." : "대화 생성하기"}
            </span>
          </button>
        </section>

        {/* Section 3: Admin Mode */}
        <section className="space-y-3 border-t border-slate-100 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isAdmin ? (
                <Unlock className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-slate-500" />
              )}
              <h2 className="text-[13px] font-semibold text-slate-800">
                관리자 모드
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
                관리자 편집 활성화됨 · 수정한 대화, 프로필 사진, 배경 이미지는
                브라우저 내부 저장소(IndexedDB)에 자동 저장됩니다.
              </p>

              {/* Profile & Wallpaper Upload */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[12px] font-medium text-slate-700">
                  <span>프로필 사진 & 채팅 배경</span>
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
                    <span>프로필 사진 변경</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => bgInputRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>배경 이미지 변경</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ avatarUrl: DEFAULT_AVATAR_KIM })
                    }
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
                  >
                    기본 프로필 1
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ avatarUrl: DEFAULT_AVATAR_CASUAL })
                    }
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
                  >
                    기본 프로필 2
                  </button>
                  {config.customBackgroundUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({ customBackgroundUrl: null })
                      }
                      className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50"
                    >
                      {config.platform === "kakaotalk"
                        ? "기본 카톡 배경 복원"
                        : "기본 텔레그램 배경 복원"}
                    </button>
                  )}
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
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handleUploadImage(file, (url) =>
                        onChangeConfig({ customBackgroundUrl: url }),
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
                      선택된 말풍선 편집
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

                  <textarea
                    rows={3}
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

                    <input
                      type="text"
                      value={selectedMessage.time}
                      onChange={(e) =>
                        onUpdateMessage(selectedMessage.id, {
                          time: e.target.value,
                        })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] tabular-nums"
                    />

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
                </div>
              )}

              {/* Add New Message Builder */}
              <form
                onSubmit={handleCreateMessage}
                className="space-y-2.5 border-t border-slate-100 pt-3"
              >
                <div className="text-[12px] font-medium text-slate-700">
                  새 말풍선 추가 (텍스트 / 이미지)
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newSender}
                    onChange={(e) =>
                      setNewSender(e.target.value as SenderType)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[12px]"
                  >
                    <option value="me">내 메시지</option>
                    <option value="other">상대방</option>
                  </select>

                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="11:30"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[12px] tabular-nums"
                  />

                  <select
                    disabled={
                      config.platform !== "kakaotalk" && newSender !== "me"
                    }
                    value={newReadStatus}
                    onChange={(e) =>
                      setNewReadStatus(e.target.value as ReadStatus)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[12px] disabled:opacity-45"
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
                  placeholder="추가할 메시지 내용을 입력하세요"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] focus:border-[#007AFF] focus:bg-white focus:outline-none"
                />

                {newImageUrl && (
                  <div className="relative inline-block overflow-hidden rounded-lg border border-slate-200">
                    <img
                      src={newImageUrl}
                      alt="첨부 미리보기"
                      className="h-16 w-24 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setNewImageUrl("")}
                      className="absolute top-1 right-1 rounded-full bg-black/60 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => msgImageInputRef.current?.click()}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>이미지 첨부</span>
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
                    type="submit"
                    className="ml-auto flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-[12px] font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>말풍선 추가</span>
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
