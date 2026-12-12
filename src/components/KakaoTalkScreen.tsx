import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Phone,
  Menu,
  Plus,
  Smile,
  Hash,
  AudioLines,
  ArrowUp,
  ArrowDown,
  Trash2,
  Check,
  X,
  ArrowLeftRight,
  ImagePlus,
  Paperclip,
  FileText,
} from "lucide-react";
import {
  applyTimePeriod,
  formatChatMessageTime,
  formatKakaoDateLabel,
  type ChatConfig,
  type ChatMessage,
  type SenderType,
} from "../types";

interface KakaoTalkScreenProps {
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

const QUICK_EMOJIS = ["👍", "😊", "🙏", "ㅎㅎ", "ㅋㅋㅋ", "넵!"];

const KakaoShareArrowIcon: React.FC = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M8 2.5V10.2M8 2.5L5.2 5.3M8 2.5L10.8 5.3"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3.5 9.5V12.2C3.5 12.9 4.05 13.45 4.75 13.45H11.25C11.95 13.45 12.5 12.9 12.5 12.2V9.5"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const KakaoTalkScreen: React.FC<KakaoTalkScreenProps> = ({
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
  const [activeUploadMsgId, setActiveUploadMsgId] = useState<string | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [config.avatarUrl]);

  useEffect(() => {
    if (!scrollResetTrigger) return;
    setInlineEditingId(null);
    const raf = requestAnimationFrame(() => {
      mainScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(raf);
  }, [scrollResetTrigger]);

  const batteryClamped = Math.max(
    1,
    Math.min(100, Math.round(config.batteryLevel || 73)),
  );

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

  const showAdminUi = isAdmin && !isCapturing;

  return (
    <div
      ref={screenRef}
      className="telegram-ios-font relative flex h-full w-full shrink-0 flex-col overflow-hidden bg-[#B2C7D9] text-[#111111] select-none sm:h-[844px] sm:w-[390px]"
    >
      {/* Background Layer: Classic KakaoTalk #B2C7D9 or Custom Uploaded Wallpaper */}
      <div
        data-rec-part="bg"
        data-wallpaper-type="kakao"
        data-wallpaper-url={config.customBackgroundUrl || ""}
        data-wallpaper-base="#B2C7D9"
        className="pointer-events-none absolute inset-0"
      >
        {config.customBackgroundUrl ? (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={config.customBackgroundUrl}
              alt="Custom chat wallpaper"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-black/5" />
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-0 bg-[#B2C7D9]" />
        )}
      </div>

      {/* Top Overlay: Latest iOS Liquid Glass Floating Pills + Status Bar */}
      <header
        data-rec-part="header"
        className="pointer-events-none absolute inset-x-0 top-0 z-20"
      >
        {/* Subtle translucent top fade scrim behind floating pills */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[106px]"
          style={{
            background:
              "linear-gradient(to bottom, rgba(178, 199, 217, 0.78) 0%, rgba(178, 199, 217, 0.36) 64%, rgba(178, 199, 217, 0) 100%)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 100%)",
          }}
        />

        {/* Standard iOS Status Bar */}
        <div className="relative z-10 flex h-[44px] items-center justify-between px-5 pt-1.5">
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111] tabular-nums">
            {config.statusBarTime || "15:36"}
          </span>

          <div className="flex items-center gap-[5px]">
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

        {/* Floating iOS Liquid-Glass KakaoTalk Navigation Pills */}
        <div className="pointer-events-auto relative z-10 flex h-[46px] items-center justify-between px-3 pb-1">
          {/* Left Pill: < 999 */}
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => onSelectMessage(null)}
            className="flex h-[38px] min-w-[38px] items-center justify-center gap-[1px] rounded-full border border-white/65 px-2.5 text-[#111111] shadow-[0_2px_10px_rgba(0,0,0,0.06)] backdrop-blur-xl transition-transform active:scale-95"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.72)" }}
          >
            <ChevronLeft
              className="-ml-[2px] h-[20px] w-[20px]"
              strokeWidth={2.1}
            />
            {config.kakaoUnreadCount?.trim() && (
              <span className="pr-0.5 text-[14.5px] font-medium tracking-[-0.02em] text-[#111111] tabular-nums">
                {config.kakaoUnreadCount.trim()}
              </span>
            )}
          </button>

          {/* Center Title: Opponent Name */}
          <div className="pointer-events-none absolute inset-x-[122px] flex items-center justify-center">
            <span className="truncate text-[16.5px] font-semibold tracking-[-0.02em] text-[#111111]">
              {config.otherName || "김소희"}
            </span>
          </div>

          {/* Right Pill: Search + Phone + Menu */}
          <div
            className="flex h-[38px] items-center gap-[12px] rounded-full border border-white/65 px-3 text-[#111111] shadow-[0_2px_10px_rgba(0,0,0,0.06)] backdrop-blur-xl"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.72)" }}
          >
            <button
              type="button"
              aria-label="대화 내용 검색"
              className="flex h-[24px] w-[20px] items-center justify-center transition-opacity active:opacity-60"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              aria-label="음성통화"
              className="flex h-[24px] w-[20px] items-center justify-center transition-opacity active:opacity-60"
            >
              <Phone className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              aria-label="채팅방 메뉴"
              className="flex h-[24px] w-[20px] items-center justify-center transition-opacity active:opacity-60"
            >
              <Menu className="h-[19px] w-[19px]" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable KakaoTalk Message Feed */}
      <main
        ref={mainScrollRef}
        data-rec-part="feed"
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
          className="relative pt-[102px] pb-[84px]"
        >
          {/* KakaoTalk Translucent Dark Date Divider Pill: 2026년 12월 6일 일요일 > */}
          <div
            data-rec-part="date-pill"
            className="mb-3.5 flex justify-center px-[12px]"
          >
            <span
              className="inline-flex items-center gap-[2px] rounded-full px-3.5 py-[4.5px] text-[12px] font-normal tracking-[-0.01em] text-white"
              style={{ backgroundColor: "rgba(0, 0, 0, 0.22)" }}
            >
              <span>{formatKakaoDateLabel(config.dateLabel)}</span>
              <ChevronRight
                className="h-[12.5px] w-[12.5px] translate-y-[0.5px] opacity-85"
                strokeWidth={2}
              />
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
              const timeFormatMode = config.timeFormat || "auto";
              const timeFontSize = Math.min(
                18,
                Math.max(8, config.timeFontSize ?? 11),
              );
              const formattedTime = formatChatMessageTime(
                msg.time,
                timeFormatMode,
                "kakaotalk",
              );
              const isSameAsPrev = Boolean(
                !isDateDivider &&
                  prev &&
                  prev.type !== "date" &&
                  prev.sender === msg.sender &&
                  formatChatMessageTime(prev.time, timeFormatMode, "kakaotalk") ===
                    formattedTime,
              );
              const isFirstInGroup = !isDateDivider && !isSameAsPrev;
              const isMe = msg.sender === "me";
              const hideTimeSameMinute = Boolean(
                !isDateDivider &&
                  next &&
                  next.type !== "date" &&
                  next.sender === msg.sender &&
                  formatChatMessageTime(next.time, timeFormatMode, "kakaotalk") ===
                    formattedTime,
              );
              const isUnread = msg.readStatus === "sent";
              const isSelected = showAdminUi && selectedMessageId === msg.id;
              const isInlineEditing = showAdminUi && inlineEditingId === msg.id;
              const isPurePhoto =
                msg.type === "image" && Boolean(msg.imageUrl) && !msg.text;
              const isPhotoWithCaption =
                msg.type === "image" && Boolean(msg.imageUrl) && Boolean(msg.text);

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
                  className={`group relative flex flex-col px-[12px] ${
                    isDateDivider
                      ? "my-[11px] items-center"
                      : `${isMe ? "items-end" : "items-start"} ${
                          isSameAsPrev ? "mt-[5px]" : "mt-[11px]"
                        }`
                  } ${
                    visibleMessageCount !== undefined ? "animate-chat-pop" : ""
                  } ${
                    dragOverIndex === idx
                      ? "rounded-xl ring-2 ring-[#007AFF]/50"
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
                              readStatus:
                                msg.readStatus === "sent" ? "sent" : "read",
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
                            className="rounded p-1 hover:bg-white/15"
                          >
                            <ImagePlus className="h-3 w-3 text-sky-300" />
                          </button>
                          <button
                            type="button"
                            title="파일 첨부"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveUploadMsgId(msg.id);
                              fileUploadInputRef.current?.click();
                            }}
                            className="rounded p-1 hover:bg-white/15"
                          >
                            <Paperclip className="h-3 w-3 text-emerald-300" />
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
                            placeholder="2026년 12월 12일 토요일"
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
                          <span>카카오톡 말풍선 수정</span>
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
                              placeholder="4:11 PM"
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
                                readStatus:
                                  msg.readStatus === "sent" ? "sent" : "read",
                              });
                            }}
                            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {isMe ? "나 → 상대" : "상대 → 나"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMessage(msg.id, {
                                readStatus:
                                  msg.readStatus === "sent" ? "read" : "sent",
                              })
                            }
                            className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                              msg.readStatus === "sent"
                                ? "border-amber-300 bg-[#FEE500]/75 text-slate-900"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {msg.readStatus === "sent"
                              ? "안 읽음 (1 표시)"
                              : "읽음 (1 없음)"}
                          </button>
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
                    /* Inline Mid-Conversation KakaoTalk Date Divider Pill */
                    <span
                      className={`inline-flex items-center gap-[2px] rounded-full px-3.5 py-[4.5px] text-[12px] font-normal tracking-[-0.01em] text-white ${
                        showAdminUi
                          ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/60 ${
                              isSelected ? "ring-2 ring-[#007AFF]" : ""
                            }`
                          : ""
                      }`}
                      style={{ backgroundColor: "rgba(0, 0, 0, 0.22)" }}
                    >
                      <span>
                        {formatKakaoDateLabel(
                          msg.text || "2026년 12월 12일 토요일",
                        )}
                      </span>
                      <ChevronRight
                        className="h-[12.5px] w-[12.5px] translate-y-[0.5px] opacity-85"
                        strokeWidth={2}
                      />
                    </span>
                  ) : isMe ? (
                    /* === MY MESSAGE (Right-aligned #FEE500 bubble or borderless photo + outside left metadata) === */
                    <div className="flex max-w-[84%] items-end justify-end gap-[5px]">
                      {/* Share Circle Icon for Photo Message (Left of Metadata/Image) */}
                      {(isPurePhoto || isPhotoWithCaption) && (
                        <div className="mb-[1px] flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full bg-black/20 text-white">
                          <KakaoShareArrowIcon />
                        </div>
                      )}

                      {/* Outside Left Metadata: Yellow '1' on top, Time on bottom */}
                      {(isUnread || !hideTimeSameMinute) && (
                        <div className="mb-[1px] flex shrink-0 flex-col items-end justify-end leading-none">
                          {isUnread && (
                            <span
                              className="leading-[1.15] font-bold text-[#FEE500]"
                              style={{ fontSize: `${Math.max(9, timeFontSize)}px` }}
                            >
                              1
                            </span>
                          )}
                          {!hideTimeSameMinute && (
                            <span
                              className="mt-[1px] leading-[1.15] tracking-[-0.01em] whitespace-nowrap text-[#4B5B69] tabular-nums"
                              style={{ fontSize: `${timeFontSize}px` }}
                            >
                              {formattedTime}
                            </span>
                          )}
                        </div>
                      )}

                      {isPurePhoto ? (
                        /* Pure Borderless Rounded Image Box (rounded-16px, no bubble border/tail) */
                        <div
                          className={`relative max-w-[216px] overflow-hidden rounded-[16px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] ${
                            showAdminUi
                              ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                                  isSelected ? "ring-2 ring-[#007AFF]" : ""
                                }`
                              : ""
                          }`}
                        >
                          <img
                            src={msg.imageUrl}
                            alt="첨부 이미지"
                            referrerPolicy="no-referrer"
                            className="block max-h-[250px] w-full min-w-[165px] object-cover"
                          />
                        </div>
                      ) : isPhotoWithCaption ? (
                        /* Photo + Caption Bubble */
                        <div
                          className={`flex max-w-[232px] flex-col items-end gap-1 ${
                            showAdminUi
                              ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                                  isSelected ? "ring-2 ring-[#007AFF]" : ""
                                }`
                              : ""
                          }`}
                        >
                          <div className="w-full overflow-hidden rounded-[16px] shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
                            <img
                              src={msg.imageUrl}
                              alt={msg.text || "첨부 이미지"}
                              referrerPolicy="no-referrer"
                              className="block max-h-[240px] w-full min-w-[165px] object-cover"
                            />
                          </div>
                          <div
                            className="text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]"
                            style={{
                              borderStyle: "solid",
                              borderWidth: "0px",
                              borderColor: "transparent",
                              borderImageSource: "url('/assets/kakao_bubble_me_notail.png')",
                              borderImageSlice: "88 80 84 80 fill",
                              borderImageWidth: "20px 18.5px 19.5px 18.5px",
                              borderImageRepeat: "stretch",
                              padding: "9px 14px 11px 14px",
                            }}
                          >
                            {msg.text}
                          </div>
                        </div>
                      ) : (
                        /* KakaoTalk Yellow Speech Bubble (Uploaded Image 9-Slice) */
                        <div
                          className={`relative -my-[2px] max-w-[244px] break-words text-[#111111] transition-all ${
                            showAdminUi
                              ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                                  isSelected ? "ring-2 ring-[#007AFF]" : ""
                                }`
                              : ""
                          }`}
                          style={{
                            borderStyle: "solid",
                            borderWidth: "0px",
                            borderColor: "transparent",
                            borderImageSource: `url('${
                              isFirstInGroup
                                ? "/assets/kakao_bubble_me.png"
                                : "/assets/kakao_bubble_me_notail.png"
                            }')`,
                            borderImageSlice: isFirstInGroup
                              ? "88 112 84 80 fill"
                              : "88 80 84 80 fill",
                            borderImageWidth: isFirstInGroup
                              ? "20px 26px 19.5px 18.5px"
                              : "20px 18.5px 19.5px 18.5px",
                            borderImageRepeat: "stretch",
                            padding: isFirstInGroup
                              ? "9px 21px 11px 14px"
                              : "9px 14px 11px 14px",
                            marginRight: isFirstInGroup ? undefined : "7px",
                          }}
                        >
                          <div className="relative z-10">
                            {msg.type === "file" ? (
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2.5 py-0.5 pr-1">
                                  <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#111111]/10 text-[#111111]">
                                    <FileText
                                      className="h-[19px] w-[19px]"
                                      strokeWidth={1.85}
                                    />
                                  </div>
                                  <div className="flex min-w-0 flex-1 flex-col">
                                    <span className="truncate text-[14px] font-semibold tracking-[-0.01em] text-[#111111]">
                                      {msg.fileName || "문서파일.pdf"}
                                    </span>
                                    <span className="text-[11.5px] text-[#4B4411]">
                                      {msg.fileSize || "1.4 MB"}
                                    </span>
                                  </div>
                                </div>
                                {msg.text && (
                                  <div className="pt-1.5 text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                                    {msg.text}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                                {msg.text}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* === OPPONENT MESSAGE (Left-aligned squircle avatar + name + #FFFFFF bubble + outside right metadata) === */
                    <div
                      className={`flex max-w-[88%] items-start gap-[8px] ${
                        isFirstInGroup ? "" : "pl-[46px]"
                      }`}
                    >
                      {/* Opponent Avatar (Squircle 38x38 border-radius: 14px) on first message of consecutive group */}
                      {isFirstInGroup && (
                        <div
                          className="relative shrink-0 overflow-hidden bg-[#9BD4D0] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                          style={{
                            width: "38px",
                            height: "38px",
                            borderRadius: "14px",
                          }}
                        >
                          {config.avatarUrl && !avatarFailed ? (
                            <img
                              src={config.avatarUrl}
                              alt={config.otherName}
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarFailed(true)}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#A9DCD8] to-[#8DCBC8] text-white/95">
                              <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                aria-hidden="true"
                              >
                                <circle cx="12" cy="8.5" r="4" />
                                <path d="M4.5 20.5C4.5 16.6 7.8 14 12 14C16.2 14 19.5 16.6 19.5 20.5" />
                              </svg>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex min-w-0 flex-col items-start">
                        {/* Opponent Name above first bubble (12px, #4A5568, 4px gap) */}
                        {isFirstInGroup && (
                          <span className="mb-[4px] max-w-[210px] truncate text-[12px] leading-[1.2] font-normal text-[#4A5568]">
                            {config.otherName || "김소희"}
                          </span>
                        )}

                        <div className="flex items-end gap-[5px]">
                          {isPurePhoto ? (
                            /* Pure Borderless Rounded Image Box */
                            <div
                              className={`relative max-w-[210px] overflow-hidden rounded-[16px] shadow-[0_1px_2px_rgba(0,0,0,0.08)] ${
                                showAdminUi
                                  ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                                      isSelected ? "ring-2 ring-[#007AFF]" : ""
                                    }`
                                  : ""
                              }`}
                            >
                              <img
                                src={msg.imageUrl}
                                alt="첨부 이미지"
                                referrerPolicy="no-referrer"
                                className="block max-h-[250px] w-full min-w-[160px] object-cover"
                              />
                            </div>
                          ) : isPhotoWithCaption ? (
                            /* Photo + Caption */
                            <div
                              className={`flex max-w-[224px] flex-col items-start gap-1 ${
                                showAdminUi
                                  ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                                      isSelected ? "ring-2 ring-[#007AFF]" : ""
                                    }`
                                  : ""
                              }`}
                            >
                              <div className="w-full overflow-hidden rounded-[16px] shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
                                <img
                                  src={msg.imageUrl}
                                  alt={msg.text || "첨부 이미지"}
                                  referrerPolicy="no-referrer"
                                  className="block max-h-[240px] w-full min-w-[160px] object-cover"
                                />
                              </div>
                              <div
                                className="text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]"
                                style={{
                                  borderStyle: "solid",
                                  borderWidth: "0px",
                                  borderColor: "transparent",
                                  borderImageSource: "url('/assets/kakao_bubble_other_notail.png')",
                                  borderImageSlice: "112 105 109 105 fill",
                                  borderImageWidth: "20px 19px 19.5px 19px",
                                  borderImageRepeat: "stretch",
                                  padding: "9.5px 14.5px 11px 14.5px",
                                }}
                              >
                                {msg.text}
                              </div>
                            </div>
                          ) : (
                            /* KakaoTalk White Speech Bubble (Uploaded Image 9-Slice) */
                            <div
                              className={`relative -my-[2px] max-w-[234px] break-words text-[#111111] transition-all ${
                                showAdminUi
                                  ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                                      isSelected ? "ring-2 ring-[#007AFF]" : ""
                                    }`
                                  : ""
                              }`}
                              style={{
                                borderStyle: "solid",
                                borderWidth: "0px",
                                borderColor: "transparent",
                                borderImageSource: `url('${
                                  isFirstInGroup
                                    ? "/assets/kakao_bubble_other.png"
                                    : "/assets/kakao_bubble_other_notail.png"
                                }')`,
                                borderImageSlice: isFirstInGroup
                                  ? "112 105 109 137 fill"
                                  : "112 105 109 105 fill",
                                borderImageWidth: isFirstInGroup
                                  ? "20px 19px 19.5px 24.5px"
                                  : "20px 19px 19.5px 19px",
                                borderImageRepeat: "stretch",
                                padding: isFirstInGroup
                                  ? "9.5px 14.5px 11px 20.5px"
                                  : "9.5px 14.5px 11px 14.5px",
                                marginLeft: isFirstInGroup ? undefined : "6px",
                              }}
                            >
                              <div className="relative z-10">
                                {msg.type === "file" ? (
                                  <div className="flex flex-col">
                                    <div className="flex items-center gap-2.5 py-0.5 pr-1">
                                      <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#E8EEF4] text-[#4A6B8A]">
                                        <FileText
                                          className="h-[19px] w-[19px]"
                                          strokeWidth={1.85}
                                        />
                                      </div>
                                      <div className="flex min-w-0 flex-1 flex-col">
                                        <span className="truncate text-[14px] font-semibold tracking-[-0.01em] text-[#111111]">
                                          {msg.fileName || "문서파일.pdf"}
                                        </span>
                                        <span className="text-[11.5px] text-[#6B7280]">
                                          {msg.fileSize || "1.4 MB"}
                                        </span>
                                      </div>
                                    </div>
                                    {msg.text && (
                                      <div className="pt-1.5 text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                                        {msg.text}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                                    {msg.text}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Outside Right Metadata: Yellow '1' on top, Time on bottom */}
                          {(isUnread || !hideTimeSameMinute) && (
                            <div className="mb-[1px] flex shrink-0 flex-col items-start justify-end leading-none">
                              {isUnread && (
                                <span
                                  className="leading-[1.15] font-bold text-[#FEE500]"
                                  style={{ fontSize: `${Math.max(9, timeFontSize)}px` }}
                                >
                                  1
                                </span>
                              )}
                              {!hideTimeSameMinute && (
                                <span
                                  className="mt-[1px] leading-[1.15] tracking-[-0.01em] whitespace-nowrap text-[#4B5B69] tabular-nums"
                                  style={{ fontSize: `${timeFontSize}px` }}
                                >
                                  {formattedTime}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Share Circle Icon for Opponent Photo Message */}
                          {(isPurePhoto || isPhotoWithCaption) && (
                            <div className="mb-[1px] flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full bg-black/20 text-white">
                              <KakaoShareArrowIcon />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Quick Emoji Tray (when toggled) */}
      {showEmojiBar && !isCapturing && (
        <div className="absolute inset-x-3 bottom-[76px] z-30 flex items-center justify-between rounded-2xl border border-white/60 bg-white/90 px-3 py-1.5 shadow-md backdrop-blur-md">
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

      {/* Bottom Floating Liquid-Glass Input Bar */}
      <footer
        data-rec-part="footer"
        className={`absolute inset-x-0 bottom-0 z-20 bg-transparent px-[10px] pt-[6px] ${
          isCapturing
            ? "pb-[22px]"
            : "pb-[max(20px,calc(env(safe-area-inset-bottom)+10px))] sm:pb-[22px]"
        }`}
      >
        <div className="flex items-center gap-[8px]">
          {/* Independent Circular Floating '+' Button */}
          <button
            type="button"
            onClick={handleAttachClick}
            aria-label="플러스 메뉴 / 이미지 첨부"
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-white/65 text-[#111111] shadow-[0_2px_10px_rgba(0,0,0,0.06)] backdrop-blur-xl transition-transform active:scale-95"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.78)" }}
          >
            <Plus className="h-[22px] w-[22px]" strokeWidth={1.9} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Floating Rounded Pill Input ('메시지 입력' + Smile, #, Voice Waveform / Send) */}
          <div
            className="flex h-[40px] flex-1 items-center rounded-full border border-white/65 pr-2 pl-4 shadow-[0_2px_10px_rgba(0,0,0,0.06)] backdrop-blur-xl"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.78)" }}
          >
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="메시지 입력"
              className="w-full bg-transparent text-[15px] text-[#111111] placeholder:text-[#6B7682] focus:outline-none"
            />
            <div className="ml-1 flex shrink-0 items-center gap-[4px] text-[#374151]">
              <button
                type="button"
                onClick={() => setShowEmojiBar((v) => !v)}
                aria-label="이모티콘"
                className="flex h-[28px] w-[26px] items-center justify-center rounded-full transition-opacity hover:opacity-70"
              >
                <Smile className="h-[19px] w-[19px]" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                aria-label="샵검색"
                className="flex h-[28px] w-[26px] items-center justify-center rounded-full transition-opacity hover:opacity-70"
              >
                <Hash className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </button>
              {draftText.trim() ? (
                <button
                  type="button"
                  onClick={handleSend}
                  aria-label="메시지 보내기"
                  className="ml-0.5 flex h-[28px] w-[28px] items-center justify-center rounded-full bg-[#FEE500] text-[#111111] transition-transform active:scale-95"
                >
                  <ArrowUp className="h-[16px] w-[16px]" strokeWidth={2.3} />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="음성 메시지"
                  className="flex h-[28px] w-[26px] items-center justify-center rounded-full transition-opacity hover:opacity-70"
                >
                  <AudioLines className="h-[18px] w-[18px]" strokeWidth={1.9} />
                </button>
              )}
            </div>
          </div>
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
