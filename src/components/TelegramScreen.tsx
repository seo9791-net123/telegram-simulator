import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Send,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Check,
  X,
  ArrowLeftRight,
  FileText,
} from "lucide-react";
import {
  applyTimePeriod,
  formatChatMessageTime,
  type ChatConfig,
  type ChatMessage,
  type ReadStatus,
  type SenderType,
} from "../types";
import { TelegramWallpaperBg, DEFAULT_TELEGRAM_PRESETS } from "./TelegramWallpaperBg";

interface TelegramScreenProps {
  config: ChatConfig;
  messages: ChatMessage[];
  isAdmin: boolean;
  isCapturing: boolean;
  selectedMessageId: string | null;
  onSelectMessage: (id: string | null) => void;
  onUpdateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  onDeleteMessage: (id: string) => void;
  onMoveMessage: (id: string, direction: "up" | "down") => void;
  onInsertMessageAfter: (afterId: string) => void;
  onInsertDateAfter?: (afterId: string) => void;
  onReorderMessages: (fromIndex: number, toIndex: number) => void;
  onQuickSendMessage: (text: string, sender?: SenderType) => void;
  onQuickImageAttach?: (file: File) => void;
  scrollResetTrigger?: number;
  visibleMessageCount?: number;
  screenRef: React.RefObject<HTMLDivElement | null>;
}

const TelegramCheckIcon: React.FC<{ status: ReadStatus; scale?: number }> = ({
  status,
  scale = 1,
}) => {
  if (status === "none") return null;
  if (status === "sent") {
    return (
      <svg
        width={Math.round(13 * scale * 10) / 10}
        height={Math.round(11 * scale * 10) / 10}
        viewBox="0 0 13 11"
        fill="none"
        className="inline-block shrink-0"
        aria-label="전송됨"
      >
        <path
          d="M1.8 5.8L4.7 8.7L11.2 2.2"
          stroke="#4FAE4E"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      width={Math.round(16 * scale * 10) / 10}
      height={Math.round(11 * scale * 10) / 10}
      viewBox="0 0 16 11"
      fill="none"
      className="inline-block shrink-0"
      aria-label="읽음"
    >
      <path
        d="M1.4 5.8L4.3 8.7L10.8 2.2"
        stroke="#4FAE4E"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.6 5.8L8.5 8.7L15 2.2"
        stroke="#4FAE4E"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** Authentic iOS Telegram 45-degree tilted thin-line paperclip icon */
const TelegramPaperclipIcon: React.FC = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M15.8 6.8L8.4 14.2C7.15 15.45 7.15 17.45 8.4 18.7C9.65 19.95 11.65 19.95 12.9 18.7L20.3 11.3C22.25 9.35 22.25 6.2 20.3 4.25C18.35 2.3 15.2 2.3 13.25 4.25L5.85 11.65C3.2 14.3 3.2 18.6 5.85 21.25C8.5 23.9 12.8 23.9 15.45 21.25L21.1 15.6"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Authentic iOS Telegram round sticker icon with bottom-right folded corner */
const TelegramStickerIcon: React.FC = () => (
  <svg
    width="21"
    height="21"
    viewBox="0 0 22 22"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M19.35 12.2A8.45 8.45 0 1 0 12.2 19.35"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12.2 19.35C15.4 18.65 18.65 15.4 19.35 12.2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12.2 19.35C12.2 15.1 15.1 12.2 19.35 12.2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Authentic iOS Telegram hollow thin-line microphone icon */
const TelegramMicIcon: React.FC = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect
      x="9"
      y="3.5"
      width="6"
      height="10.5"
      rx="3"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M5.75 11.25C5.75 14.7 8.55 17.5 12 17.5C15.45 17.5 18.25 14.7 18.25 11.25"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M12 17.5V20.75M9 20.75H15"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/** Authentic Telegram scalloped blue verified checkmark badge */
const TelegramVerifiedBadge: React.FC = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 20 20"
    fill="none"
    className="inline-block shrink-0"
    aria-label="인증됨"
  >
    <path
      d="M10 1.4L12.1 2.9L14.7 2.6L15.8 5L18.1 6.2L17.6 8.8L18.9 11L17.1 12.9L17.2 15.5L14.7 16.4L13.3 18.6L10.8 17.9L8.4 18.9L6.7 16.9L4.1 16.6L3.6 14L1.5 12.3L2.5 9.9L1.6 7.4L3.8 5.9L4.2 3.3L6.8 3.1L8.5 1.1L10 1.4Z"
      fill="#2B96E8"
    />
    <path
      d="M6.7 10.2L8.9 12.4L13.6 7.7"
      stroke="#FFFFFF"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const QUICK_EMOJIS = ["👍", "😊", "🙏", "ㅎㅎ", "넵!", "확인했습니다"];

export const TelegramScreen: React.FC<TelegramScreenProps> = ({
  config,
  messages,
  isAdmin,
  isCapturing,
  selectedMessageId,
  onSelectMessage,
  onUpdateMessage,
  onDeleteMessage,
  onMoveMessage,
  onInsertMessageAfter,
  onInsertDateAfter,
  onReorderMessages,
  onQuickSendMessage,
  onQuickImageAttach,
  scrollResetTrigger = 0,
  visibleMessageCount,
  screenRef,
}) => {
  const [draftText, setDraftText] = useState("");
  const [showEmojiBar, setShowEmojiBar] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [activeUploadMsgId, setActiveUploadMsgId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!scrollResetTrigger) return;
    setInlineEditingId(null);
    const raf = requestAnimationFrame(() => {
      const el = mainScrollRef.current;
      if (!el) return;
      el.scrollTo({ top: 0, behavior: "smooth" });
      const distanceFromBottom = el.scrollHeight - el.clientHeight;
      setShowScrollBottom(distanceFromBottom > 64);
    });
    return () => cancelAnimationFrame(raf);
  }, [scrollResetTrigger]);

  const batteryClamped = Math.max(1, Math.min(100, Math.round(config.batteryLevel || 73)));

  const handleSend = () => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    onQuickSendMessage(trimmed, "me");
    setDraftText("");
    setShowEmojiBar(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleAttachClick = () => {
    if (isAdmin && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onQuickImageAttach) {
      onQuickImageAttach(file);
    }
    e.target.value = "";
  };

  const handleFeedScroll = () => {
    const el = mainScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 64);
  };

  const scrollToBottom = () => {
    mainScrollRef.current?.scrollTo({
      top: mainScrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  };

  const showAdminUi = isAdmin && !isCapturing;

  const activePreset =
    DEFAULT_TELEGRAM_PRESETS.find((p) => p.id === (config.wallpaperId || "wp-1")) ||
    DEFAULT_TELEGRAM_PRESETS[0];
  const isDarkTheme = !config.customBackgroundUrl && activePreset.theme === "dark";

  return (
    <div
      ref={screenRef}
      className={`telegram-ios-font relative flex h-full w-full shrink-0 flex-col overflow-hidden select-none sm:h-[844px] sm:w-[390px] ${
        isDarkTheme ? "bg-[#18222D] text-white" : "bg-[#C8DAB8] text-black"
      }`}
    >
      {/* Background Layer (full-bleed behind floating glass header & footer) */}
      <div data-rec-part="bg" className="pointer-events-none absolute inset-0">
        <TelegramWallpaperBg
          wallpaperId={config.wallpaperId || "wp-1"}
          customBackgroundUrl={config.customBackgroundUrl}
          customPresets={config.customPresets || {}}
          wallpaperZoom={config.wallpaperZoom ?? 100}
          overlayOpacity={config.wallpaperOverlay ?? 0.22}
        />
      </div>

      {/* Top Overlay: Soft Liquid-Glass Scrim + iOS Status Bar + Floating Header Pills */}
      <header
        data-rec-part="header"
        className="pointer-events-none absolute inset-x-0 top-0 z-20"
      >
        {/* Soft top blur fade behind floating pills */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[108px]"
          style={{
            background:
              "linear-gradient(to bottom, rgba(212, 227, 184, 0.72) 0%, rgba(212, 227, 184, 0.34) 64%, rgba(212, 227, 184, 0) 100%)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 100%)",
          }}
        />

        {/* iOS Status Bar */}
        <div className="relative z-10 flex h-[44px] items-center justify-between px-4 pt-1.5 sm:px-5">
          {/* Left: Time */}
          <div className="w-[64px] text-left sm:w-[74px]">
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-black tabular-nums">
              {config.statusBarTime || "15:36"}
            </span>
          </div>

          {/* Right: Cellular, Wi-Fi, Battery */}
          <div className="flex w-[64px] items-center justify-end gap-[5px] sm:w-[74px]">
            {/* Cellular 4-bar signal */}
            <svg
              width="17"
              height="11"
              viewBox="0 0 17 11"
              fill="none"
              aria-hidden="true"
            >
              <rect x="0.5" y="7" width="2.8" height="3.5" rx="0.8" fill="#000" />
              <rect x="4.5" y="5" width="2.8" height="5.5" rx="0.8" fill="#000" />
              <rect x="8.5" y="2.8" width="2.8" height="7.7" rx="0.8" fill="#000" />
              <rect
                x="12.5"
                y="0.5"
                width="2.8"
                height="10"
                rx="0.8"
                fill="#000"
                fillOpacity="0.28"
              />
            </svg>

            {/* Wi-Fi Icon */}
            <svg
              width="15"
              height="11"
              viewBox="0 0 16 12"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M8 9.6a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Z"
                fill="#000"
              />
              <path
                d="M4.8 7.6a4.6 4.6 0 0 1 6.4 0"
                stroke="#000"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M2.2 5a8.2 8.2 0 0 1 11.6 0"
                stroke="#000"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>

            {/* iOS Battery with numeric inside */}
            <div className="flex items-center">
              <div className="relative flex h-[13px] w-[25px] items-center justify-center overflow-hidden rounded-[4px] border border-black/35 bg-black/[0.06] p-[1px]">
                <div
                  className="absolute top-[1px] bottom-[1px] left-[1px] rounded-[2.5px] transition-all"
                  style={{
                    width: `calc(${batteryClamped}% - 2px)`,
                    backgroundColor:
                      batteryClamped <= 20 ? "#FF3B30" : "#1C1C1E",
                  }}
                />
                <span
                  className="relative z-10 text-[9px] leading-none font-bold tracking-tight tabular-nums"
                  style={{
                    color: batteryClamped >= 52 ? "#FFFFFF" : "#000000",
                    textShadow:
                      batteryClamped >= 52
                        ? "0 0 1px rgba(0,0,0,0.45)"
                        : "none",
                  }}
                >
                  {batteryClamped}
                </span>
              </div>
              <div className="ml-[1px] h-[4.5px] w-[1.8px] rounded-r-full bg-black/40" />
            </div>
          </div>
        </div>

        {/* Floating Chat Room Navigation Pills */}
        <div className="pointer-events-auto relative z-10 flex h-[48px] items-center justify-between px-3 pb-1">
          {/* Left: Circular Frosted Back Button (Black Chevron) */}
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => onSelectMessage(null)}
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/70 text-[#111111] shadow-[0_2px_8px_rgba(0,0,0,0.06)] backdrop-blur-lg transition-transform active:scale-95"
            style={{ backgroundColor: "rgba(235, 243, 214, 0.74)" }}
          >
            <ChevronLeft
              className="h-[21px] w-[21px] -translate-x-[1px]"
              strokeWidth={2}
            />
          </button>

          {/* Center: Floating Translucent Pill with Nickname + Verified Badge + Status */}
          <div className="flex min-w-0 flex-1 items-center justify-center px-2">
            <div
              className="flex min-h-[38px] max-w-[240px] flex-col items-center justify-center rounded-full border border-white/70 px-4 py-[4px] text-center shadow-[0_2px_8px_rgba(0,0,0,0.06)] backdrop-blur-lg sm:max-w-[252px]"
              style={{ backgroundColor: "rgba(236, 244, 216, 0.76)" }}
            >
              <div className="flex w-full items-center justify-center gap-[4px]">
                <span className="truncate text-[14.5px] leading-[1.18] font-semibold tracking-[-0.02em] text-black">
                  {config.otherName || "상대방"}
                </span>
                {config.verifiedBadge !== false && <TelegramVerifiedBadge />}
              </div>
              <div
                className={`mt-[1px] max-w-[200px] truncate text-[11px] leading-[1.15] font-medium ${
                  (config.otherStatus || "온라인").includes("온라인")
                    ? "text-[#4E829B]"
                    : "text-[#637163]"
                }`}
              >
                {config.otherStatus || "온라인"}
              </div>
            </div>
          </div>

          {/* Right: Circular Profile Avatar */}
          <div className="relative h-[38px] w-[38px] shrink-0 overflow-hidden rounded-full border border-white/75 bg-[#B4C8A6] shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
            {config.avatarUrl && !avatarFailed ? (
              <img
                src={config.avatarUrl}
                alt={config.otherName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5CA46D] to-[#3B7C4B] text-[14px] font-bold text-white">
                {(config.otherName || "김")
                  .replace(/[^\w가-힣]/g, "")
                  .slice(0, 1) || "T"}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Scrollable Chat Message Feed (scrolls behind floating header & footer) */}
      <main
        ref={mainScrollRef}
        data-rec-part="feed"
        onScroll={handleFeedScroll}
        className="no-scrollbar relative z-10 h-full overflow-y-auto"
        onClick={() => {
          if (showAdminUi) {
            onSelectMessage(null);
            setInlineEditingId(null);
          }
        }}
      >
        <div
          data-rec-part="feed-content"
          className="relative pt-[102px] pb-[78px]"
        >
          {/* Translucent Olive-Green Date Divider Pill */}
          <div
            data-rec-part="date-pill"
            className="mb-3 flex justify-center px-[10px]"
          >
            <span
              className="rounded-full px-3 py-[3px] text-[12px] font-medium text-white backdrop-blur-sm"
              style={{ backgroundColor: "rgba(105, 129, 89, 0.62)" }}
            >
              {config.dateLabel || "10월 3일"}
            </span>
          </div>

          <div className="flex flex-col">
            {(visibleMessageCount !== undefined
              ? messages.slice(0, visibleMessageCount)
              : messages
            ).map((msg, idx, displayedList) => {
              const prev = idx > 0 ? displayedList[idx - 1] : null;
              const next =
                idx < displayedList.length - 1 ? displayedList[idx + 1] : null;
              const isDateDivider = msg.type === "date";
              const isSameAsPrev = Boolean(
                !isDateDivider &&
                  prev &&
                  prev.type !== "date" &&
                  prev.sender === msg.sender,
              );
              const isLastInGroup = Boolean(
                !isDateDivider &&
                  (!next || next.type === "date" || next.sender !== msg.sender),
              );
              const isMe = msg.sender === "me";
              const isPurePhoto =
                msg.type === "image" && Boolean(msg.imageUrl) && !msg.text;
              const timeFontSize = Math.min(
                18,
                Math.max(8, config.timeFontSize ?? 11),
              );
              const timeScale = Math.max(0.75, timeFontSize / 11);
              const formattedTime = formatChatMessageTime(
                msg.time,
                config.timeFormat || "auto",
                "telegram",
              );
              const isSelected = showAdminUi && selectedMessageId === msg.id;
              const isInlineEditing = showAdminUi && inlineEditingId === msg.id;

              return (
                <div
                  key={msg.id}
                  data-rec-msg-index={idx}
                  draggable={showAdminUi && !isInlineEditing}
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    if (!showAdminUi) return;
                    e.preventDefault();
                    setDragOverIndex(idx);
                  }}
                  onDragLeave={() => setDragOverIndex(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== idx) {
                      onReorderMessages(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onClick={(e) => {
                    if (!showAdminUi) return;
                    e.stopPropagation();
                    onSelectMessage(msg.id);
                    setInlineEditingId(msg.id);
                  }}
                  className={`group relative flex flex-col px-[10px] ${
                    isDateDivider
                      ? "my-[9px] items-center"
                      : `${isMe ? "items-end" : "items-start"} ${
                          isSameAsPrev ? "mt-[2.5px]" : "mt-[9px]"
                        }`
                  } ${
                    visibleMessageCount !== undefined ? "animate-chat-pop" : ""
                  } ${
                    dragOverIndex === idx
                      ? "ring-2 ring-[#007AFF]/50 rounded-xl"
                      : ""
                  }`}
                >
                {/* Admin Hover Quick Toolbar */}
                {showAdminUi && !isInlineEditing && (
                  <div
                    className={`mb-1 hidden items-center gap-0.5 rounded-lg bg-slate-900/90 px-1.5 py-0.5 text-white shadow-md group-hover:flex ${
                      isSelected ? "!flex" : ""
                    }`}
                  >
                    <button
                      type="button"
                      title="위로 이동"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveMessage(msg.id, "up");
                      }}
                      className="rounded p-1 hover:bg-white/15"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="아래로 이동"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveMessage(msg.id, "down");
                      }}
                      className="rounded p-1 hover:bg-white/15"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    {!isDateDivider && (
                      <button
                        type="button"
                        title="발신자 전환"
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextSender = isMe ? "other" : "me";
                          onUpdateMessage(msg.id, {
                            sender: nextSender,
                            readStatus: nextSender === "me" ? "read" : "none",
                          });
                        }}
                        className="rounded p-1 hover:bg-white/15"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="아래에 말풍선 추가"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInsertMessageAfter(msg.id);
                      }}
                      className="rounded p-1 hover:bg-white/15"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    {onInsertDateAfter && (
                      <button
                        type="button"
                        title="아래에 날짜 추가"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInsertDateAfter(msg.id);
                        }}
                        className="rounded px-1.5 py-1 text-[12px] leading-none hover:bg-white/15"
                      >
                        📅
                      </button>
                    )}
                    {!isDateDivider && (
                      <>
                        <button
                          type="button"
                          title="사진 첨부"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveUploadMsgId(msg.id);
                            photoInputRef.current?.click();
                          }}
                          className="rounded px-1.5 py-1 text-[12px] leading-none hover:bg-white/15"
                        >
                          📷
                        </button>
                        <button
                          type="button"
                          title="파일 첨부"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveUploadMsgId(msg.id);
                            fileUploadInputRef.current?.click();
                          }}
                          className="rounded px-1.5 py-1 text-[12px] leading-none hover:bg-white/15"
                        >
                          📎
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      title="삭제"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteMessage(msg.id);
                      }}
                      className="rounded p-1 text-rose-300 hover:bg-rose-500/30"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {/* Inline Editor Card when clicked in Admin Mode */}
                {isInlineEditing ? (
                  isDateDivider ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-w-[280px] rounded-2xl border border-[#007AFF]/40 bg-white p-2.5 shadow-lg"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>날짜 구분선 수정</span>
                        <button
                          type="button"
                          onClick={() => setInlineEditingId(null)}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={msg.text}
                          onChange={(e) =>
                            onUpdateMessage(msg.id, { text: e.target.value })
                          }
                          placeholder="10월 4일"
                          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-[#007AFF] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setInlineEditingId(null)}
                          className="flex shrink-0 items-center gap-1 rounded-md bg-[#007AFF] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0066D6]"
                        >
                          <Check className="h-3 w-3" />
                          완료
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-w-[310px] rounded-2xl border border-[#007AFF]/40 bg-white p-2.5 shadow-lg"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                        <span>말풍선 인라인 수정</span>
                        <button
                          type="button"
                          onClick={() => setInlineEditingId(null)}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={msg.text}
                        onChange={(e) =>
                          onUpdateMessage(msg.id, { text: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[13px] text-slate-900 focus:border-[#007AFF] focus:outline-none"
                      />
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={msg.time}
                            onChange={(e) =>
                              onUpdateMessage(msg.id, { time: e.target.value })
                            }
                            placeholder="2:12 PM"
                            className="w-[86px] rounded-md border border-slate-200 px-2 py-1 text-[12px] tabular-nums focus:border-[#007AFF] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMessage(msg.id, {
                                time: applyTimePeriod(msg.time, "AM"),
                              })
                            }
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            AM
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMessage(msg.id, {
                                time: applyTimePeriod(msg.time, "PM"),
                              })
                            }
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            PM
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextSender = isMe ? "other" : "me";
                            onUpdateMessage(msg.id, {
                              sender: nextSender,
                              readStatus: nextSender === "me" ? "read" : "none",
                            });
                          }}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {isMe ? "나 → 상대" : "상대 → 나"}
                        </button>
                        {isMe && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMessage(msg.id, {
                                readStatus:
                                  msg.readStatus === "read" ? "sent" : "read",
                              })
                            }
                            className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            {msg.readStatus === "read" ? "✓✓ 읽음" : "✓ 전송됨"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInlineEditingId(null)}
                          className="ml-auto flex items-center gap-1 rounded-md bg-[#007AFF] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0066D6]"
                        >
                          <Check className="h-3 w-3" />
                          완료
                        </button>
                      </div>
                    </div>
                  )
                ) : isDateDivider ? (
                  /* Inline Mid-Conversation Date Divider Pill */
                  <span
                    className={`rounded-full px-3 py-[3px] text-[12px] font-medium text-white backdrop-blur-sm ${
                      showAdminUi
                        ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/60 ${
                            isSelected ? "ring-2 ring-[#007AFF]" : ""
                          }`
                        : ""
                    }`}
                    style={{ backgroundColor: "rgba(105, 129, 89, 0.62)" }}
                  >
                    {msg.text || "10월 4일"}
                  </span>
                ) : isPurePhoto ? (
                  /* Borderless Pure Image Attachment (padding: 0, no outer bubble color/tail) */
                  <div
                    className={`relative max-w-[76%] overflow-hidden rounded-[16px] p-0 transition-shadow sm:max-w-[288px] ${
                      showAdminUi
                        ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                            isSelected ? "ring-2 ring-[#007AFF]" : ""
                          }`
                        : ""
                    }`}
                    style={{
                      boxShadow: "0 1px 1.5px rgba(0, 0, 0, 0.08)",
                    }}
                  >
                    <img
                      src={msg.imageUrl}
                      alt="첨부 이미지"
                      referrerPolicy="no-referrer"
                      className="block max-h-[260px] w-full min-w-[180px] object-cover"
                    />
                    <span
                      className="absolute right-[7px] bottom-[7px] inline-flex items-center gap-[3px] rounded-full px-[7px] py-[2.5px] leading-none whitespace-nowrap text-white tabular-nums backdrop-blur-sm"
                      style={{
                        backgroundColor: "rgba(0, 0, 0, 0.45)",
                        fontSize: `${timeFontSize}px`,
                      }}
                    >
                      <span>{formattedTime}</span>
                      {isMe && msg.readStatus !== "none" && (
                        <span className="text-white">
                          {msg.readStatus === "read" ? "✓✓" : "✓"}
                        </span>
                      )}
                    </span>
                  </div>
                ) : (() => {
                  const useImageBubble =
                    !isDarkTheme && !(msg.type === "image" && msg.imageUrl);
                  const bubbleImgUrl = isMe
                    ? isLastInGroup
                      ? "/assets/tg_bubble_me.png"
                      : "/assets/tg_bubble_me_notail.png"
                    : isLastInGroup
                      ? "/assets/tg_bubble_other.png"
                      : "/assets/tg_bubble_other_notail.png";
                  const bubbleSlice = isMe
                    ? isLastInGroup
                      ? "82 104 83 84 fill"
                      : "82 84 83 84 fill"
                    : isLastInGroup
                      ? "92 92 95 108 fill"
                      : "92 92 95 92 fill";
                  const bubbleBorderWidth = isMe
                    ? isLastInGroup
                      ? "21px 27px 22px 22px"
                      : "21px 22px 22px 22px"
                    : isLastInGroup
                      ? "22px 22px 23px 27px"
                      : "22px 22px 23px 22px";
                  const bubblePadding = isMe
                    ? isLastInGroup
                      ? "8.5px 20px 12.5px 15px"
                      : "8.5px 15px 12.5px 15px"
                    : isLastInGroup
                      ? "9px 17px 13.5px 20px"
                      : "9px 17px 13.5px 17px";

                  return (
                  <div
                    className={`relative max-w-[76%] break-words transition-all sm:max-w-[288px] ${
                      useImageBubble
                        ? "-my-[2px] text-black"
                        : `${
                            isMe
                              ? `${
                                  isDarkTheme ? "bg-[#2B5278] text-white" : "bg-[#E0F3D3] text-black"
                                } rounded-[19px]`
                              : `${
                                  isDarkTheme ? "bg-[#18222D] text-white border border-white/10" : "bg-[#FFFFFF] text-black"
                                } rounded-[19px]`
                          } ${
                            msg.type === "image" && msg.imageUrl
                              ? "p-0"
                              : "px-[14px] pt-[6px] pb-[9px]"
                          }`
                    } ${
                      showAdminUi
                        ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                            isSelected ? "ring-2 ring-[#007AFF]" : ""
                          }`
                        : ""
                    }`}
                    style={
                      useImageBubble
                        ? {
                            borderStyle: "solid",
                            borderWidth: "0px",
                            borderColor: "transparent",
                            borderImageSource: `url('${bubbleImgUrl}')`,
                            borderImageSlice: bubbleSlice,
                            borderImageWidth: bubbleBorderWidth,
                            borderImageRepeat: "stretch",
                            padding: bubblePadding,
                            marginRight: isMe && !isLastInGroup ? "4.5px" : undefined,
                            marginLeft: !isMe && !isLastInGroup ? "3px" : undefined,
                          }
                        : {
                            filter: "drop-shadow(0 1px 2.5px rgba(0, 0, 0, 0.09))",
                          }
                    }
                  >
                    <div className="relative z-10">
                      {/* Image Attachment with Caption */}
                      {msg.type === "image" && msg.imageUrl ? (
                        <div className="relative overflow-hidden rounded-t-[19px]">
                          <img
                            src={msg.imageUrl}
                            alt={msg.text || "첨부 이미지"}
                            referrerPolicy="no-referrer"
                            className="block max-h-[240px] w-full min-w-[180px] object-cover"
                          />
                          {msg.text ? (
                            <div className={`px-[14px] pt-[6px] pb-[9px] text-[15px] leading-[1.34] tracking-[-0.01em] ${isDarkTheme ? "text-white" : "text-black"}`}>
                              <span>{msg.text}</span>
                              <span
                                className={`relative float-right ml-[8px] inline-flex items-center gap-[3px] leading-none whitespace-nowrap tabular-nums ${
                                  isMe ? (isDarkTheme ? "text-[#78B5E0]" : "text-[#6E8D63]") : (isDarkTheme ? "text-[#87A2B8]" : "text-[#8E8E93]")
                                }`}
                                style={{
                                  fontSize: `${timeFontSize}px`,
                                  marginTop: `${Math.max(2, Math.round((20 - timeFontSize) * 0.45))}px`,
                                  top: "4.5px",
                                }}
                              >
                                <span>{formattedTime}</span>
                                {isMe && (
                                  <TelegramCheckIcon
                                    status={msg.readStatus}
                                    scale={timeScale}
                                  />
                                )}
                              </span>
                            </div>
                          ) : (
                            <span
                              className="absolute right-[7px] bottom-[7px] inline-flex items-center gap-[3px] rounded-full px-[7px] py-[2.5px] leading-none whitespace-nowrap text-white tabular-nums backdrop-blur-sm"
                              style={{
                                backgroundColor: "rgba(0, 0, 0, 0.45)",
                                fontSize: `${timeFontSize}px`,
                              }}
                            >
                              <span>{formattedTime}</span>
                              {isMe && msg.readStatus !== "none" && (
                                <span className="text-white">
                                  {msg.readStatus === "read" ? "✓✓" : "✓"}
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      ) : msg.type === "file" ? (
                        /* Document / File Attachment Message */
                        <div className="flex flex-col">
                          <div className="flex items-center gap-3 pr-2 py-1">
                            <div
                              className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full shadow-xs ${
                                isMe
                                  ? "bg-[#3372B0] text-white"
                                  : "bg-[#2B96E8] text-white"
                              }`}
                            >
                              <FileText className="h-[22px] w-[22px]" strokeWidth={1.8} />
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col">
                              <span className={`truncate text-[14.5px] font-semibold tracking-[-0.01em] ${isDarkTheme ? "text-white" : "text-black"}`}>
                                {msg.fileName || "문서파일.pdf"}
                              </span>
                              <span className={`text-[12px] leading-tight ${isDarkTheme ? "text-slate-300" : "text-slate-500"}`}>
                                {msg.fileSize || "1.4 MB"}
                              </span>
                            </div>
                          </div>

                          {msg.text ? (
                            <div className={`px-[2px] pt-[5px] pb-[3px] text-[15px] leading-[1.34] tracking-[-0.01em] ${isDarkTheme ? "text-white" : "text-black"}`}>
                              <span>{msg.text}</span>
                              <span
                                className={`relative float-right ml-[8px] inline-flex items-center gap-[3px] leading-none whitespace-nowrap tabular-nums ${
                                  isMe ? (isDarkTheme ? "text-[#78B5E0]" : "text-[#6E8D63]") : (isDarkTheme ? "text-[#87A2B8]" : "text-[#8E8E93]")
                                }`}
                                style={{
                                  fontSize: `${timeFontSize}px`,
                                  marginTop: `${Math.max(2, Math.round((20 - timeFontSize) * 0.45))}px`,
                                  top: "4.5px",
                                }}
                              >
                                <span>{formattedTime}</span>
                                {isMe && (
                                  <TelegramCheckIcon
                                    status={msg.readStatus}
                                    scale={timeScale}
                                  />
                                )}
                              </span>
                            </div>
                          ) : (
                            <div className="mt-1 flex justify-end">
                              <span
                                className={`inline-flex items-center gap-[3px] leading-none whitespace-nowrap tabular-nums ${
                                  isMe ? (isDarkTheme ? "text-[#78B5E0]" : "text-[#6E8D63]") : (isDarkTheme ? "text-[#87A2B8]" : "text-[#8E8E93]")
                                }`}
                                style={{ fontSize: `${timeFontSize}px` }}
                              >
                                <span>{formattedTime}</span>
                                {isMe && (
                                  <TelegramCheckIcon
                                    status={msg.readStatus}
                                    scale={timeScale}
                                  />
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Standard Text Message with Inline/Bottom-Right Staggered Timestamp */
                        <div className={`text-[15px] leading-[1.34] tracking-[-0.012em] whitespace-pre-wrap ${isDarkTheme ? "text-white" : "text-black"}`}>
                          <span>{msg.text}</span>
                          <span
                            className={`relative float-right ml-[8px] inline-flex items-center gap-[3px] leading-none whitespace-nowrap tabular-nums ${
                              isMe ? (isDarkTheme ? "text-[#78B5E0]" : "text-[#6E8D63]") : (isDarkTheme ? "text-[#87A2B8]" : "text-[#8E8E93]")
                            }`}
                            style={{
                              fontSize: `${timeFontSize}px`,
                              marginTop: `${Math.max(2, Math.round((20 - timeFontSize) * 0.45))}px`,
                              top: "4.5px",
                            }}
                          >
                            <span>{formattedTime}</span>
                            {isMe && (
                              <TelegramCheckIcon
                                status={msg.readStatus}
                                scale={timeScale}
                              />
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Speech Tail SVG only for dark theme or image+caption bubbles */}
                    {!useImageBubble && isLastInGroup && !isMe && (
                      <svg
                        width="26"
                        height="18"
                        viewBox="0 0 26 18"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="pointer-events-none absolute bottom-0 -left-[6px] z-0"
                        aria-hidden="true"
                      >
                        <path
                          d="M6 0C6 8 4.4 14.3 0.5 17.05C0.05 17.35 0.2 18 1 18H26V0H6Z"
                          fill={isDarkTheme ? "#18222D" : "#FFFFFF"}
                        />
                      </svg>
                    )}

                    {!useImageBubble && isLastInGroup && isMe && (
                      <svg
                        width="26"
                        height="18"
                        viewBox="0 0 26 18"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="pointer-events-none absolute bottom-0 -right-[6px] z-0"
                        aria-hidden="true"
                      >
                        <path
                          d="M20 0C20 8 21.6 14.3 25.5 17.05C25.95 17.35 25.8 18 25 18H0V0H20Z"
                          fill={isDarkTheme ? "#2B5278" : "#E0F3D3"}
                        />
                      </svg>
                    )}
                  </div>
                  );
                })()}
              </div>
            );
          })}
          </div>
        </div>
      </main>

      {/* Scroll-to-bottom floating button (visible only when scrolled up) */}
      {showScrollBottom && !isCapturing && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="맨 아래로 이동"
          className="absolute right-[10px] bottom-[72px] z-20 flex h-[40px] w-[40px] items-center justify-center rounded-full text-[#111111] transition-transform active:scale-95"
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.48)",
            border: "1px solid rgba(255, 255, 255, 0.35)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3.5 6L8 10.5L12.5 6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      {/* Quick Emoji Tray (when toggled) */}
      {showEmojiBar && !isCapturing && (
        <div className="absolute inset-x-3 bottom-[72px] z-30 flex items-center justify-between rounded-2xl border border-white/60 bg-white/90 px-3 py-1.5 shadow-md backdrop-blur-md">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setDraftText((prev) => `${prev}${emoji}`)}
              className="rounded-lg px-2 py-1 text-[13px] font-medium hover:bg-black/5"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Bottom Input Bar (Transparent bar + frosted glass 40px floating pills) */}
      <footer
        data-rec-part="footer"
        className={`absolute inset-x-0 bottom-0 z-20 bg-transparent px-[10px] pt-[6px] ${
          isCapturing
            ? "pb-[22px]"
            : "pb-[max(20px,calc(env(safe-area-inset-bottom)+10px))] sm:pb-[22px]"
        }`}
      >
        <div className="flex items-center gap-[8px]">
          {/* Paperclip Button (40px glass circle, 45deg tilted thin black clip) */}
          <button
            type="button"
            onClick={handleAttachClick}
            aria-label="파일 첨부"
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-[#111111] transition-transform active:scale-95"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.48)",
              border: "1px solid rgba(255, 255, 255, 0.35)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            }}
          >
            <TelegramPaperclipIcon />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Translucent Glass Capsule Input (40px height, folded-corner sticker icon) */}
          <div
            className="flex h-[40px] flex-1 items-center rounded-full pr-2.5 pl-4"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.48)",
              border: "1px solid rgba(255, 255, 255, 0.35)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            }}
          >
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="메시지"
              className="w-full bg-transparent text-[15px] text-black placeholder:text-black/45 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowEmojiBar((v) => !v)}
              aria-label="스티커 및 이모티콘"
              className="ml-1 flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full text-[#111111] transition-opacity hover:opacity-80"
            >
              <TelegramStickerIcon />
            </button>
          </div>

          {/* Microphone / Send Button (40px glass circle, hollow thin-line iOS mic) */}
          {draftText.trim() ? (
            <button
              type="button"
              onClick={handleSend}
              aria-label="메시지 보내기"
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[#1A84F0] text-white shadow-[0_2px_8px_rgba(26,132,240,0.32)] transition-transform active:scale-95"
            >
              <Send
                className="h-[17px] w-[17px] translate-x-[0.5px]"
                strokeWidth={2.2}
              />
            </button>
          ) : (
            <button
              type="button"
              aria-label="음성 메시지"
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-[#111111] transition-transform active:scale-95"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.48)",
                border: "1px solid rgba(255, 255, 255, 0.35)",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              }}
            >
              <TelegramMicIcon />
            </button>
          )}
        </div>

        {/* iOS Home Indicator */}
        <div className="pointer-events-none absolute right-0 bottom-[6px] left-0 flex justify-center">
          <div className="h-[4.5px] w-[134px] rounded-full bg-black/85" />
        </div>
      </footer>

      {/* Hidden file inputs for floating toolbar attachments */}
      <input
        type="file"
        ref={photoInputRef}
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !activeUploadMsgId) return;
          const reader = new FileReader();
          reader.onload = (evt) => {
            const result = evt.target?.result as string;
            if (result) {
              onUpdateMessage(activeUploadMsgId, {
                type: "image",
                imageUrl: result,
                text: "",
              });
            }
            setActiveUploadMsgId(null);
          };
          reader.readAsDataURL(file);
          e.target.value = "";
        }}
      />
      <input
        type="file"
        ref={fileUploadInputRef}
        accept="*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file || !activeUploadMsgId) return;
          const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
          const fileSizeStr = `${sizeMb} MB`;
          const reader = new FileReader();
          reader.onload = (evt) => {
            const result = evt.target?.result as string;
            onUpdateMessage(activeUploadMsgId, {
              type: "file",
              fileName: file.name,
              fileSize: fileSizeStr,
              fileUrl: result || "",
              text: "",
            });
            setActiveUploadMsgId(null);
          };
          reader.readAsDataURL(file);
          e.target.value = "";
        }}
      />
    </div>
  );
};
