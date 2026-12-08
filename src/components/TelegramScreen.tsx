import React, { useRef, useState } from "react";
import {
  ChevronLeft,
  Paperclip,
  Mic,
  Smile,
  Send,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Check,
  X,
  ArrowLeftRight,
} from "lucide-react";
import type { ChatConfig, ChatMessage, ReadStatus, SenderType } from "../types";
import { TelegramDoodleBg } from "./TelegramDoodleBg";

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
  onReorderMessages: (fromIndex: number, toIndex: number) => void;
  onQuickSendMessage: (text: string, sender?: SenderType) => void;
  onQuickImageAttach?: (file: File) => void;
  screenRef: React.RefObject<HTMLDivElement | null>;
}

const TelegramCheckIcon: React.FC<{ status: ReadStatus }> = ({ status }) => {
  if (status === "none") return null;
  if (status === "sent") {
    return (
      <svg
        width="13"
        height="11"
        viewBox="0 0 13 11"
        fill="none"
        className="inline-block shrink-0"
        aria-label="전송됨"
      >
        <path
          d="M1.8 5.8L4.7 8.7L11.2 2.2"
          stroke="#4FA84B"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      width="16"
      height="11"
      viewBox="0 0 16 11"
      fill="none"
      className="inline-block shrink-0"
      aria-label="읽음"
    >
      <path
        d="M1.4 5.8L4.3 8.7L10.8 2.2"
        stroke="#4FA84B"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.6 5.8L8.5 8.7L15 2.2"
        stroke="#4FA84B"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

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
  onReorderMessages,
  onQuickSendMessage,
  onQuickImageAttach,
  screenRef,
}) => {
  const [draftText, setDraftText] = useState("");
  const [showEmojiBar, setShowEmojiBar] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const showAdminUi = isAdmin && !isCapturing;

  return (
    <div
      ref={screenRef}
      className="telegram-ios-font relative flex h-[844px] w-[390px] shrink-0 flex-col overflow-hidden bg-[#C8DAB8] text-black select-none"
    >
      {/* Background Layer */}
      <TelegramDoodleBg customBackgroundUrl={config.customBackgroundUrl} />

      {/* Top Overlay: iOS Status Bar + Blurred Chat Header */}
      <header className="relative z-20 shrink-0 border-b border-black/[0.08] bg-white/75 backdrop-blur-xl">
        {/* iOS Status Bar */}
        <div className="flex h-[46px] items-center justify-between px-5 pt-1.5">
          {/* Left: Time */}
          <div className="w-[74px] text-left">
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-black tabular-nums">
              {config.statusBarTime || "15:36"}
            </span>
          </div>

          {/* Center: Blue Capsule 'TELEGRAM' */}
          <div className="flex items-center justify-center">
            <div className="flex h-[22px] items-center justify-center rounded-full bg-[#007AFF] px-3 shadow-[0_1px_2px_rgba(0,122,255,0.28)]">
              <span className="text-[10.5px] font-bold tracking-[0.06em] text-white">
                TELEGRAM
              </span>
            </div>
          </div>

          {/* Right: Cellular, Wi-Fi, Battery */}
          <div className="flex w-[74px] items-center justify-end gap-[5px]">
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

        {/* Chat Room Navigation Bar */}
        <div className="flex h-[48px] items-center justify-between px-3 pb-1.5">
          {/* Left: Circular Frosted Back Button */}
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => onSelectMessage(null)}
            className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-black/[0.05] bg-white/85 text-[#007AFF] shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-transform active:scale-95"
          >
            <ChevronLeft className="h-[22px] w-[22px] -translate-x-[1px]" strokeWidth={2.3} />
          </button>

          {/* Center: Contact Nickname & Status */}
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-2 text-center">
            <div className="max-w-[244px] truncate text-[15.5px] leading-[1.2] font-semibold tracking-[-0.02em] text-black">
              {config.otherName || "상대방"}
            </div>
            <div className="mt-[2px] max-w-[210px] truncate text-[11.5px] leading-[1.15] font-normal text-[#6C7278]">
              {config.otherStatus || "방금까지 접속함"}
            </div>
          </div>

          {/* Right: Circular Profile Avatar */}
          <div className="relative h-[36px] w-[36px] shrink-0 overflow-hidden rounded-full border border-black/[0.08] bg-[#B4C8A6] shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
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
                {(config.otherName || "김").replace(/[^\w가-힣]/g, "").slice(0, 1) || "T"}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Scrollable Chat Message Feed */}
      <main
        className="no-scrollbar relative z-10 flex-1 overflow-y-auto px-[10px] pt-[12px] pb-[14px]"
        onClick={() => {
          if (showAdminUi) {
            onSelectMessage(null);
            setInlineEditingId(null);
          }
        }}
      >
        {/* Subtle Date Pill */}
        <div className="mb-3 flex justify-center">
          <span className="rounded-full bg-black/[0.18] px-3 py-[3px] text-[12px] font-medium text-white backdrop-blur-sm">
            12월 8일
          </span>
        </div>

        <div className="flex flex-col">
          {messages.map((msg, idx) => {
            const prev = idx > 0 ? messages[idx - 1] : null;
            const next = idx < messages.length - 1 ? messages[idx + 1] : null;
            const isSameAsPrev = prev?.sender === msg.sender;
            const isLastInGroup = next?.sender !== msg.sender;
            const isMe = msg.sender === "me";
            const isSelected = showAdminUi && selectedMessageId === msg.id;
            const isInlineEditing = showAdminUi && inlineEditingId === msg.id;

            return (
              <div
                key={msg.id}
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
                className={`group relative flex flex-col ${
                  isMe ? "items-end" : "items-start"
                } ${isSameAsPrev ? "mt-[2.5px]" : "mt-[9px]"} ${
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
                    className="w-[310px] rounded-2xl border border-[#007AFF]/40 bg-white p-2.5 shadow-lg"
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
                ) : (
                  /* Authentic iOS Telegram Speech Bubble */
                  <div
                    className={`relative max-w-[288px] break-words transition-shadow ${
                      isMe
                        ? `bg-[#EEFFDE] ${
                            isLastInGroup
                              ? "rounded-[17px] rounded-br-[4px]"
                              : "rounded-[17px]"
                          }`
                        : `bg-[#FFFFFF] ${
                            isLastInGroup
                              ? "rounded-[17px] rounded-bl-[4px]"
                              : "rounded-[17px]"
                          }`
                    } ${
                      msg.type === "image" && msg.imageUrl
                        ? "p-[3px]"
                        : "px-[11px] pt-[6.5px] pb-[6px]"
                    } ${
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
                    {/* Image Attachment */}
                    {msg.type === "image" && msg.imageUrl ? (
                      <div className="relative overflow-hidden rounded-[14px]">
                        <img
                          src={msg.imageUrl}
                          alt={msg.text || "첨부 이미지"}
                          referrerPolicy="no-referrer"
                          className="max-h-[240px] w-full min-w-[180px] object-cover"
                        />
                        {msg.text ? (
                          <div className="px-[8px] pt-[5px] pb-[4px] text-[15px] leading-[1.34] tracking-[-0.01em] text-black">
                            <span>{msg.text}</span>
                            <span
                              className={`float-right mt-[4px] ml-[8px] inline-flex items-center gap-[3px] text-[11px] leading-none tabular-nums ${
                                isMe ? "text-[#4FA84B]" : "text-[#8E959C]"
                              }`}
                            >
                              <span>{msg.time}</span>
                              {isMe && (
                                <TelegramCheckIcon status={msg.readStatus} />
                              )}
                            </span>
                          </div>
                        ) : (
                          <span className="absolute right-[6px] bottom-[6px] inline-flex items-center gap-[3px] rounded-full bg-black/45 px-[7px] py-[2.5px] text-[11px] leading-none text-white tabular-nums backdrop-blur-sm">
                            <span>{msg.time}</span>
                            {isMe && (
                              <span className="text-white">
                                {msg.readStatus === "read" ? "✓✓" : "✓"}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    ) : (
                      /* Standard Text Message with Inline/Bottom-Right Timestamp */
                      <div className="text-[15px] leading-[1.34] tracking-[-0.012em] whitespace-pre-wrap text-black">
                        <span>{msg.text}</span>
                        <span
                          className={`float-right mt-[5px] ml-[7px] inline-flex items-center gap-[3px] text-[11px] leading-none tabular-nums ${
                            isMe ? "text-[#4FA84B]" : "text-[#8E959C]"
                          }`}
                        >
                          <span>{msg.time}</span>
                          {isMe && (
                            <TelegramCheckIcon status={msg.readStatus} />
                          )}
                        </span>
                      </div>
                    )}

                    {/* Telegram Speech Tail SVG (only on last bubble in consecutive group) */}
                    {isLastInGroup && !isMe && (
                      <svg
                        width="11"
                        height="16"
                        viewBox="0 0 11 16"
                        fill="none"
                        className="pointer-events-none absolute bottom-0 -left-[5px]"
                        aria-hidden="true"
                      >
                        <path
                          d="M6 0C6 7.5 3.5 13 0 15.5C3.5 15.8 7.5 15 11 12.5V0H6Z"
                          fill="#FFFFFF"
                        />
                      </svg>
                    )}

                    {isLastInGroup && isMe && (
                      <svg
                        width="11"
                        height="16"
                        viewBox="0 0 11 16"
                        fill="none"
                        className="pointer-events-none absolute right-[-5px] bottom-0"
                        aria-hidden="true"
                      >
                        <path
                          d="M5 0C5 7.5 7.5 13 11 15.5C7.5 15.8 3.5 15 0 12.5V0H5Z"
                          fill="#EEFFDE"
                        />
                      </svg>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* Quick Emoji Tray (when toggled) */}
      {showEmojiBar && !isCapturing && (
        <div className="relative z-20 mx-3 mb-1.5 flex items-center justify-between rounded-2xl border border-black/10 bg-white/90 px-3 py-1.5 shadow-md backdrop-blur-md">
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

      {/* Bottom Input Bar (Blurred Frosted Glass) */}
      <footer className="relative z-20 shrink-0 border-t border-black/[0.06] bg-white/75 px-[10px] pt-[7px] pb-[20px] backdrop-blur-xl">
        <div className="flex items-center gap-[8px]">
          {/* Paperclip Button */}
          <button
            type="button"
            onClick={handleAttachClick}
            aria-label="파일 첨부"
            className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-black/[0.06] bg-white/85 text-[#5E6368] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-transform active:scale-95"
          >
            <Paperclip className="h-[18px] w-[18px] -rotate-45" strokeWidth={1.9} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Capsule Input */}
          <div className="flex h-[34px] flex-1 items-center rounded-full border border-black/[0.07] bg-white/85 pr-2 pl-3.5 shadow-[inset_0_1px_1px_rgba(0,0,0,0.03)]">
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="메시지"
              className="w-full bg-transparent text-[15px] text-black placeholder:text-[#8E959C] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowEmojiBar((v) => !v)}
              aria-label="스티커 및 이모티콘"
              className="ml-1 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[#7A8188] hover:text-black"
            >
              <Smile className="h-[19px] w-[19px]" strokeWidth={1.8} />
            </button>
          </div>

          {/* Microphone / Send Button */}
          {draftText.trim() ? (
            <button
              type="button"
              onClick={handleSend}
              aria-label="메시지 보내기"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#007AFF] text-white shadow-[0_1px_3px_rgba(0,122,255,0.3)] transition-transform active:scale-95"
            >
              <Send className="h-[16px] w-[16px] translate-x-[0.5px]" strokeWidth={2.2} />
            </button>
          ) : (
            <button
              type="button"
              aria-label="음성 메시지"
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-black/[0.06] bg-white/85 text-[#5E6368] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-transform active:scale-95"
            >
              <Mic className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>
          )}
        </div>

        {/* iOS Home Indicator */}
        <div className="pointer-events-none absolute right-0 bottom-[6px] left-0 flex justify-center">
          <div className="h-[4.5px] w-[134px] rounded-full bg-black/80" />
        </div>
      </footer>
    </div>
  );
};
