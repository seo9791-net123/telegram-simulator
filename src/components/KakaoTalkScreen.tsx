import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Search,
  Menu,
  Plus,
  Smile,
  Hash,
  Mic,
  ArrowUp,
  ArrowDown,
  Trash2,
  Check,
  X,
  ArrowLeftRight,
} from "lucide-react";
import {
  formatKakaoDateLabel,
  formatKakaoTime,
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
  onReorderMessages: (fromIndex: number, toIndex: number) => void;
  onQuickSendMessage: (text: string, sender?: SenderType) => void;
  onQuickImageAttach?: (file: File) => void;
  scrollResetTrigger?: number;
  visibleMessageCount?: number;
  screenRef: React.RefObject<HTMLDivElement | null>;
}

const QUICK_EMOJIS = ["👍", "😊", "🙏", "ㅎㅎ", "ㅋㅋㅋ", "넵!"];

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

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
      className={`telegram-ios-font relative flex shrink-0 flex-col overflow-hidden bg-[#BACEE0] text-[#111111] select-none ${
        isCapturing
          ? "h-[844px] w-[390px]"
          : "h-full w-full sm:h-[844px] sm:w-[390px]"
      }`}
    >
      {/* Background Layer: Classic KakaoTalk #BACEE0 or Custom Uploaded Wallpaper */}
      <div data-rec-part="bg" className="pointer-events-none absolute inset-0">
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
          <div className="pointer-events-none absolute inset-0 bg-[#BACEE0]" />
        )}
      </div>

      {/* Top Overlay: Clean Standard iOS Status Bar + KakaoTalk Header */}
      <header
        data-rec-part="header"
        className="absolute inset-x-0 top-0 z-20"
        style={{
          backgroundColor: config.customBackgroundUrl
            ? "rgba(186, 206, 224, 0.86)"
            : "rgba(186, 206, 224, 0.94)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      >
        {/* Standard iOS Status Bar (no Telegram pill) */}
        <div className="flex h-[44px] items-center justify-between px-5 pt-1.5">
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

        {/* KakaoTalk Navigation Header */}
        <div className="relative flex h-[46px] items-center justify-between px-3 pb-1">
          {/* Left: Back Arrow + Optional Unread Count */}
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => onSelectMessage(null)}
            className="flex items-center gap-0.5 py-1 pr-2 text-[#111111] transition-opacity active:opacity-60"
          >
            <ChevronLeft className="h-[24px] w-[24px]" strokeWidth={1.9} />
            {config.kakaoUnreadCount?.trim() && (
              <span className="-ml-0.5 text-[15.5px] font-medium text-[#111111] tabular-nums">
                {config.kakaoUnreadCount.trim()}
              </span>
            )}
          </button>

          {/* Center: Bold Black Opponent Nickname */}
          <div className="pointer-events-none absolute inset-x-[86px] flex items-center justify-center">
            <span className="truncate text-[16.5px] font-semibold tracking-[-0.02em] text-[#111111]">
              {config.otherName || "상대방"}
            </span>
          </div>

          {/* Right: Search Magnifier + Hamburger Menu */}
          <div className="flex items-center gap-[14px] pr-1 text-[#111111]">
            <button
              type="button"
              aria-label="대화 내용 검색"
              className="flex h-[28px] w-[28px] items-center justify-center transition-opacity active:opacity-60"
            >
              <Search className="h-[20px] w-[20px]" strokeWidth={1.85} />
            </button>
            <button
              type="button"
              aria-label="채팅방 메뉴"
              className="flex h-[28px] w-[28px] items-center justify-center transition-opacity active:opacity-60"
            >
              <Menu className="h-[21px] w-[21px]" strokeWidth={1.85} />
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
          className="relative pt-[100px] pb-[78px]"
        >
          {/* KakaoTalk Translucent Date Divider Pill */}
          <div
            data-rec-part="date-pill"
            className="mb-3.5 flex justify-center px-[12px]"
          >
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-[4px] text-[11.5px] font-normal text-white"
              style={{ backgroundColor: "rgba(0, 0, 0, 0.15)" }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 14 14"
                fill="none"
                aria-hidden="true"
                className="shrink-0 opacity-90"
              >
                <rect
                  x="1.5"
                  y="2.5"
                  width="11"
                  height="9.5"
                  rx="1.8"
                  stroke="#FFFFFF"
                  strokeWidth="1.25"
                />
                <path
                  d="M1.5 5.5H12.5M4.5 1.3V3.2M9.5 1.3V3.2"
                  stroke="#FFFFFF"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
              </svg>
              <span>{formatKakaoDateLabel(config.dateLabel)}</span>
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
              const formattedTime = formatKakaoTime(msg.time);
              const isSameAsPrev = Boolean(
                prev &&
                  prev.sender === msg.sender &&
                  formatKakaoTime(prev.time) === formattedTime,
              );
              const isFirstInGroup = !isSameAsPrev;
              const isMe = msg.sender === "me";
              const hideTimeSameMinute = Boolean(
                next &&
                  next.sender === msg.sender &&
                  formatKakaoTime(next.time) === formattedTime,
              );
              const isUnread = msg.readStatus === "sent";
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
                  className={`group relative flex flex-col px-[12px] ${
                    isMe ? "items-end" : "items-start"
                  } ${isSameAsPrev ? "mt-[5px]" : "mt-[11px]"} ${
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
                      <input
                        type="text"
                        value={msg.time}
                        onChange={(e) =>
                          onUpdateMessage(msg.id, { time: e.target.value })
                        }
                        placeholder="11:28"
                        className="w-[62px] rounded-md border border-slate-200 px-2 py-1 text-[12px] tabular-nums focus:border-[#007AFF] focus:outline-none"
                      />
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
                ) : isMe ? (
                  /* === MY MESSAGE (Right-aligned #FEE500 bubble + outside left metadata) === */
                  <div className="flex max-w-[84%] items-end justify-end gap-[5px]">
                    {/* Outside Left Metadata: Yellow '1' on top, Time on bottom */}
                    {(isUnread || !hideTimeSameMinute) && (
                      <div className="mb-[1px] flex shrink-0 flex-col items-end justify-end leading-none">
                        {isUnread && (
                          <span className="text-[11px] leading-[1.15] font-bold text-[#FEE500]">
                            1
                          </span>
                        )}
                        {!hideTimeSameMinute && (
                          <span className="mt-[1px] text-[10.5px] leading-[1.15] tracking-[-0.01em] whitespace-nowrap text-[#4B5B69] tabular-nums">
                            {formattedTime}
                          </span>
                        )}
                      </div>
                    )}

                    {/* KakaoTalk Yellow Speech Bubble */}
                    <div
                      className={`relative max-w-[244px] break-words bg-[#FEE500] text-[#111111] transition-shadow ${
                        isFirstInGroup
                          ? "rounded-[14px] rounded-tr-[4px]"
                          : "rounded-[14px]"
                      } ${
                        msg.type === "image" && msg.imageUrl
                          ? "p-[3px]"
                          : "px-[11px] py-[7px]"
                      } ${
                        showAdminUi
                          ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                              isSelected ? "ring-2 ring-[#007AFF]" : ""
                            }`
                          : ""
                      }`}
                      style={{
                        boxShadow: "0 0.5px 1px rgba(0, 0, 0, 0.06)",
                      }}
                    >
                      {msg.type === "image" && msg.imageUrl ? (
                        <div className="overflow-hidden rounded-[11px]">
                          <img
                            src={msg.imageUrl}
                            alt={msg.text || "첨부 이미지"}
                            referrerPolicy="no-referrer"
                            className="max-h-[240px] w-full min-w-[160px] object-cover"
                          />
                          {msg.text && (
                            <div className="px-[7px] pt-[5px] pb-[4px] text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                              {msg.text}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                          {msg.text}
                        </div>
                      )}

                      {/* Top-right tail on first bubble in group */}
                      {isFirstInGroup && (
                        <svg
                          width="9"
                          height="10"
                          viewBox="0 0 9 10"
                          fill="none"
                          className="pointer-events-none absolute top-[2px] -right-[5px]"
                          aria-hidden="true"
                        >
                          <path
                            d="M0 0H7.5C8.5 0 8.8 1.2 7.8 2C5.2 4 3.6 6.8 3.2 9.5H0V0Z"
                            fill="#FEE500"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                ) : (
                  /* === OPPONENT MESSAGE (Left-aligned avatar + name + #FFFFFF bubble + outside right metadata) === */
                  <div
                    className={`flex max-w-[88%] items-start gap-[8px] ${
                      isFirstInGroup ? "" : "pl-[46px]"
                    }`}
                  >
                    {/* Opponent Avatar (Squircle) on first message of consecutive group */}
                    {isFirstInGroup && (
                      <div className="relative h-[38px] w-[38px] shrink-0 overflow-hidden rounded-[14px] bg-[#A5BDD3] shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
                        {config.avatarUrl && !avatarFailed ? (
                          <img
                            src={config.avatarUrl}
                            alt={config.otherName}
                            referrerPolicy="no-referrer"
                            onError={() => setAvatarFailed(true)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#7D9BB8] text-[14px] font-bold text-white">
                            {(config.otherName || "김")
                              .replace(/[^\w가-힣]/g, "")
                              .slice(0, 1) || "K"}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex min-w-0 flex-col items-start">
                      {/* Opponent Name above first bubble */}
                      {isFirstInGroup && (
                        <span className="mb-[4px] max-w-[210px] truncate text-[12px] leading-[1.2] font-normal text-[#2D3842]">
                          {config.otherName || "상대방"}
                        </span>
                      )}

                      <div className="flex items-end gap-[5px]">
                        {/* Pure White Speech Bubble */}
                        <div
                          className={`relative max-w-[234px] break-words bg-[#FFFFFF] text-[#111111] transition-shadow ${
                            isFirstInGroup
                              ? "rounded-[14px] rounded-tl-[4px]"
                              : "rounded-[14px]"
                          } ${
                            msg.type === "image" && msg.imageUrl
                              ? "p-[3px]"
                              : "px-[11px] py-[7px]"
                          } ${
                            showAdminUi
                              ? `cursor-pointer hover:ring-2 hover:ring-[#007AFF]/50 ${
                                  isSelected ? "ring-2 ring-[#007AFF]" : ""
                                }`
                              : ""
                          }`}
                          style={{
                            boxShadow: "0 0.5px 1px rgba(0, 0, 0, 0.06)",
                          }}
                        >
                          {msg.type === "image" && msg.imageUrl ? (
                            <div className="overflow-hidden rounded-[11px]">
                              <img
                                src={msg.imageUrl}
                                alt={msg.text || "첨부 이미지"}
                                referrerPolicy="no-referrer"
                                className="max-h-[240px] w-full min-w-[160px] object-cover"
                              />
                              {msg.text && (
                                <div className="px-[7px] pt-[5px] pb-[4px] text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                                  {msg.text}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-[14.5px] leading-[1.36] tracking-[-0.01em] whitespace-pre-wrap text-[#111111]">
                              {msg.text}
                            </div>
                          )}

                          {/* Top-left tail on first bubble in group */}
                          {isFirstInGroup && (
                            <svg
                              width="9"
                              height="10"
                              viewBox="0 0 9 10"
                              fill="none"
                              className="pointer-events-none absolute top-[2px] -left-[5px]"
                              aria-hidden="true"
                            >
                              <path
                                d="M9 0H1.5C0.5 0 0.2 1.2 1.2 2C3.8 4 5.4 6.8 5.8 9.5H9V0Z"
                                fill="#FFFFFF"
                              />
                            </svg>
                          )}
                        </div>

                        {/* Outside Right Metadata: Yellow '1' on top, Time on bottom */}
                        {(isUnread || !hideTimeSameMinute) && (
                          <div className="mb-[1px] flex shrink-0 flex-col items-start justify-end leading-none">
                            {isUnread && (
                              <span className="text-[11px] leading-[1.15] font-bold text-[#FEE500]">
                                1
                              </span>
                            )}
                            {!hideTimeSameMinute && (
                              <span className="mt-[1px] text-[10.5px] leading-[1.15] tracking-[-0.01em] whitespace-nowrap text-[#4B5B69] tabular-nums">
                                {formattedTime}
                              </span>
                            )}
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
        <div className="absolute inset-x-3 bottom-[74px] z-30 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 py-1.5 shadow-md">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setDraftText((prev) => `${prev}${emoji}`)}
              className="rounded-lg px-2 py-1 text-[13px] font-medium hover:bg-slate-100"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Bottom KakaoTalk White Input Bar */}
      <footer
        data-rec-part="footer"
        className={`absolute inset-x-0 bottom-0 z-20 border-t border-black/[0.06] bg-[#FFFFFF] px-[10px] pt-[7px] ${
          isCapturing
            ? "pb-[22px]"
            : "pb-[max(20px,calc(env(safe-area-inset-bottom)+10px))] sm:pb-[22px]"
        }`}
      >
        <div className="flex items-center gap-[8px]">
          {/* Plus Attachment Button */}
          <button
            type="button"
            onClick={handleAttachClick}
            aria-label="플러스 메뉴 / 이미지 첨부"
            className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-slate-100 hover:text-[#111111]"
          >
            <Plus className="h-[22px] w-[22px]" strokeWidth={1.85} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Light Gray Capsule Input with Smile & # Icons */}
          <div className="flex h-[36px] flex-1 items-center rounded-full border border-black/[0.04] bg-[#F5F5F5] pr-2 pl-3.5">
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="메시지"
              className="w-full bg-transparent text-[15px] text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none"
            />
            <div className="ml-1 flex shrink-0 items-center gap-[4px] text-[#6B7280]">
              <button
                type="button"
                onClick={() => setShowEmojiBar((v) => !v)}
                aria-label="이모티콘"
                className="flex h-[26px] w-[26px] items-center justify-center rounded-full transition-colors hover:text-[#111111]"
              >
                <Smile className="h-[19px] w-[19px]" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label="샵검색"
                className="flex h-[26px] w-[26px] items-center justify-center rounded-full transition-colors hover:text-[#111111]"
              >
                <Hash className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </button>
            </div>
          </div>

          {/* Right Microphone (when empty) / Yellow #FEE500 Send Button (when text entered) */}
          {draftText.trim() ? (
            <button
              type="button"
              onClick={handleSend}
              aria-label="메시지 보내기"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#FEE500] text-[#111111] transition-transform active:scale-95"
            >
              <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </button>
          ) : (
            <button
              type="button"
              aria-label="음성 메시지"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-slate-100 hover:text-[#111111]"
            >
              <Mic className="h-[20px] w-[20px]" strokeWidth={1.85} />
            </button>
          )}
        </div>

        {/* iOS Home Indicator */}
        <div className="pointer-events-none absolute right-0 bottom-[6px] left-0 flex justify-center">
          <div className="h-[4.5px] w-[134px] rounded-full bg-black/85" />
        </div>
      </footer>
    </div>
  );
};
