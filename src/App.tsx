/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { domToPng } from "modern-screenshot";
import { Camera, PanelLeftOpen, Unlock } from "lucide-react";
import { ControlPanel } from "./components/ControlPanel";
import { TelegramScreen } from "./components/TelegramScreen";
import { KakaoTalkScreen } from "./components/KakaoTalkScreen";
import {
  DEFAULT_CONFIG,
  DEFAULT_MESSAGES,
  type ChatConfig,
  type ChatMessage,
  type SenderType,
} from "./types";
import {
  clearLocalState,
  loadInitialSimulatorState,
  persistSimulatorState,
  uploadSimulatorImage,
} from "./lib/storageService";

export default function App() {
  const [config, setConfig] = useState<ChatConfig>(DEFAULT_CONFIG);
  const [messages, setMessages] = useState<ChatMessage[]>(DEFAULT_MESSAGES);
  const hasLoadedInitialRef = useRef(false);
  const isHydratingRef = useRef(false);

  const [isPanelOpen, setIsPanelOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true,
  );
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    null,
  );

  // Admin state (Bearer token stored strictly in React memory)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // AI generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // PNG capture state
  const [isCapturing, setIsCapturing] = useState(false);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);
  const [scrollResetTrigger, setScrollResetTrigger] = useState(0);

  const screenRef = useRef<HTMLDivElement | null>(null);
  const isAdmin = Boolean(adminToken);

  // Fit desktop iPhone bezel cleanly inside compact laptop viewport heights
  const [desktopScale, setDesktopScale] = useState(1);
  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw >= 640) {
        setDesktopScale(Math.min(1, Math.max(0.72, (vh - 40) / 866)));
      } else {
        setDesktopScale(1);
      }
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  // Load initial state from browser IndexedDB / localStorage on mount
  useEffect(() => {
    let active = true;

    void loadInitialSimulatorState().then((initial) => {
      if (!active) return;
      isHydratingRef.current = true;
      setConfig(initial.config);
      setMessages(initial.messages);
      hasLoadedInitialRef.current = true;
      requestAnimationFrame(() => {
        isHydratingRef.current = false;
      });
    });

    return () => {
      active = false;
    };
  }, []);

  // Auto-save edits (messages, avatar, wallpaper, settings) to browser storage
  useEffect(() => {
    if (!hasLoadedInitialRef.current || isHydratingRef.current) return;
    const timer = window.setTimeout(() => {
      void persistSimulatorState({
        config,
        messages,
        updatedAt: Date.now(),
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [config, messages]);

  const handleChangeConfig = useCallback((patch: Partial<ChatConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateMessage = useCallback(
    (id: string, patch: Partial<ChatMessage>) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      );
    },
    [],
  );

  const handleDeleteMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    setSelectedMessageId((curr) => (curr === id ? null : curr));
  }, []);

  const handleMoveMessage = useCallback(
    (id: string, direction: "up" | "down") => {
      setMessages((prev) => {
        const index = prev.findIndex((m) => m.id === id);
        if (index === -1) return prev;
        const target = direction === "up" ? index - 1 : index + 1;
        if (target < 0 || target >= prev.length) return prev;
        const copy = [...prev];
        const [item] = copy.splice(index, 1);
        copy.splice(target, 0, item);
        return copy;
      });
    },
    [],
  );

  const handleReorderMessages = useCallback(
    (fromIndex: number, toIndex: number) => {
      setMessages((prev) => {
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= prev.length ||
          toIndex >= prev.length ||
          fromIndex === toIndex
        ) {
          return prev;
        }
        const copy = [...prev];
        const [moved] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, moved);
        return copy;
      });
    },
    [],
  );

  const handleInsertMessageAfter = useCallback((afterId: string) => {
    const newId = `msg-${Date.now()}`;
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === afterId);
      const refMsg = idx >= 0 ? prev[idx] : prev[prev.length - 1];
      const nextMsg: ChatMessage = {
        id: newId,
        sender: refMsg?.sender === "me" ? "other" : "me",
        type: "text",
        text: "새 메시지 내용을 입력하세요",
        time: refMsg?.time || "11:30",
        readStatus: refMsg?.sender === "me" ? "none" : "read",
      };
      if (idx === -1) return [...prev, nextMsg];
      const copy = [...prev];
      copy.splice(idx + 1, 0, nextMsg);
      return copy;
    });
    setSelectedMessageId(newId);
  }, []);

  const handleAddMessage = useCallback((msg: Omit<ChatMessage, "id">) => {
    const newId = `msg-${Date.now()}`;
    setMessages((prev) => [...prev, { ...msg, id: newId }]);
  }, []);

  const handleQuickSendMessage = useCallback(
    (text: string, sender: SenderType = "me") => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const lastTime =
        messages[messages.length - 1]?.time || `${hh}:${mm}`;
      handleAddMessage({
        sender,
        type: "text",
        text,
        time: lastTime,
        readStatus: sender === "me" ? "read" : "none",
      });
    },
    [handleAddMessage, messages],
  );

  const handleQuickImageAttach = useCallback(
    async (file: File) => {
      try {
        const { url } = await uploadSimulatorImage(file);
        const lastTime = messages[messages.length - 1]?.time || "11:30";
        handleAddMessage({
          sender: "me",
          type: "image",
          text: "",
          imageUrl: url,
          time: lastTime,
          readStatus: "read",
        });
      } catch (err) {
        console.error("Image attach error:", err);
      }
    },
    [handleAddMessage, messages],
  );

  const handleAdminLogin = useCallback(
    async (username: string, password: string) => {
      setIsLoggingIn(true);
      setLoginError(null);
      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as {
          token?: string;
          username?: string;
          error?: string;
        };
        if (!res.ok || !data.token) {
          setLoginError(data.error || "로그인에 실패했습니다.");
          return;
        }
        setAdminToken(data.token);
        setAdminUsername(data.username || username);
      } catch {
        setLoginError("서버와 통신할 수 없습니다.");
      } finally {
        setIsLoggingIn(false);
      }
    },
    [],
  );

  const handleAdminLogout = useCallback(() => {
    setAdminToken(null);
    setAdminUsername(null);
    setSelectedMessageId(null);
    setLoginError(null);
  }, []);

  const handleGenerateChat = useCallback(async () => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch("/api/generate-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: config.platform || "telegram",
          myName: config.myName,
          otherName: config.otherName,
          otherStatus: config.otherStatus,
          ageGroup: config.ageGroup,
          topic: config.topic,
          tone: config.tone,
          burstMode: config.burstMode || "natural",
          startTime: "11:15",
        }),
      });
      const data = (await res.json()) as {
        messages?: ChatMessage[];
        error?: string;
      };
      if (!res.ok || !data.messages) {
        setGenerateError(
          data.error || "대화를 생성하지 못했습니다. 다시 시도해 주세요.",
        );
        return;
      }
      setMessages(data.messages);
      setSelectedMessageId(null);
      setIsPanelOpen(false);
      setScrollResetTrigger((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setGenerateError("네트워크 오류로 대화 생성에 실패했습니다.");
    } finally {
      setIsGenerating(false);
    }
  }, [config]);

  const handleResetSample = useCallback(() => {
    clearLocalState();
    setConfig(DEFAULT_CONFIG);
    setMessages(DEFAULT_MESSAGES);
    setSelectedMessageId(null);
    setGenerateError(null);
    void persistSimulatorState({
      config: DEFAULT_CONFIG,
      messages: DEFAULT_MESSAGES,
      updatedAt: Date.now(),
    });
  }, []);

  const handleCapturePng = useCallback(async () => {
    if (!screenRef.current) return;
    setIsCapturing(true);
    setCaptureNotice(null);

    try {
      // Allow React to clear admin outlines/toolbars before snapshot
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );

      const isKakao = config.platform === "kakaotalk";
      const dataUrl = await domToPng(screenRef.current, {
        scale: 3,
        width: 390,
        height: 844,
        backgroundColor: isKakao ? "#BACEE0" : "#C8DAB8",
      });

      const link = document.createElement("a");
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
        2,
        "0",
      )}${String(now.getDate()).padStart(2, "0")}-${String(
        now.getHours(),
      ).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
      link.download = `${isKakao ? "kakaotalk" : "telegram"}-ios-${stamp}.png`;
      link.href = dataUrl;
      link.click();

      setCaptureNotice("PNG 이미지가 저장되었습니다.");
      setTimeout(() => setCaptureNotice(null), 3000);
    } catch (err) {
      console.error("PNG capture error:", err);
      setCaptureNotice("이미지 저장 중 오류가 발생했습니다.");
      setTimeout(() => setCaptureNotice(null), 3500);
    } finally {
      setIsCapturing(false);
    }
  }, [config.platform]);

  return (
    <div className="relative flex min-h-dvh w-full overflow-x-hidden bg-[#EEF1F5]">
      {/* Left Collapsible Control Panel */}
      {isPanelOpen && (
        <div className="fixed inset-y-0 left-0 z-40 h-full w-full shadow-xl sm:max-w-[410px] lg:static lg:z-auto lg:h-screen lg:shadow-none">
          <ControlPanel
            config={config}
            onChangeConfig={handleChangeConfig}
            messages={messages}
            selectedMessageId={selectedMessageId}
            onUpdateMessage={handleUpdateMessage}
            onDeleteMessage={handleDeleteMessage}
            onMoveMessage={handleMoveMessage}
            onAddMessage={handleAddMessage}
            onGenerateChat={handleGenerateChat}
            isGenerating={isGenerating}
            generateError={generateError}
            onResetSample={handleResetSample}
            onCapturePng={handleCapturePng}
            isCapturing={isCapturing}
            isAdmin={isAdmin}
            adminUsername={adminUsername}
            onAdminLogin={handleAdminLogin}
            onAdminLogout={handleAdminLogout}
            loginError={loginError}
            isLoggingIn={isLoggingIn}
            onClosePanel={() => setIsPanelOpen(false)}
          />
        </div>
      )}

      {/* Main Centered Phone Viewport Stage */}
      <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-start sm:justify-center sm:px-6 sm:py-4">
        {/* Mobile Native iPhone Header Strip (sits cleanly ABOVE Telegram status bar) */}
        <div className="flex h-[48px] w-full shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 sm:hidden">
          <button
            type="button"
            onClick={() => setIsPanelOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[12.5px] font-semibold text-slate-800 active:bg-slate-100"
          >
            <PanelLeftOpen className="h-3.5 w-3.5 text-[#007AFF]" />
            <span>설정 · 생성</span>
          </button>

          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                <Unlock className="h-3 w-3" />
                편집중
              </span>
            )}
            <button
              type="button"
              disabled={isCapturing}
              onClick={handleCapturePng}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[12.5px] font-semibold text-white active:bg-slate-800 disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{isCapturing ? "저장중" : "PNG 저장"}</span>
            </button>
          </div>
        </div>

        {/* Desktop Floating Controls when Panel is Hidden */}
        <div className="pointer-events-none fixed top-4 right-4 left-4 z-30 hidden items-center justify-between sm:flex">
          <div className="pointer-events-auto flex items-center gap-2">
            {!isPanelOpen && (
              <button
                type="button"
                onClick={() => setIsPanelOpen(true)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2 text-[13px] font-semibold text-slate-800 shadow-sm backdrop-blur-md transition-colors hover:bg-white"
              >
                <PanelLeftOpen className="h-4 w-4 text-[#007AFF]" />
                <span>설정 및 대화 생성</span>
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {isAdmin && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/95 px-3 py-1.5 text-[12px] font-semibold text-emerald-700 shadow-xs">
                <Unlock className="h-3.5 w-3.5" />
                관리자 편집 중
              </span>
            )}
            {!isPanelOpen && (
              <button
                type="button"
                disabled={isCapturing}
                onClick={handleCapturePng}
                className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                <Camera className="h-4 w-4" />
                <span>{isCapturing ? "저장 중..." : "PNG 저장"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Capture Toast Feedback */}
        {captureNotice && (
          <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2 text-[13px] font-medium text-white shadow-lg">
            {captureNotice}
          </div>
        )}

        {/* Phone Stage: Full-bleed iPhone screen on mobile, Bezel Frame on Desktop */}
        <div
          style={
            desktopScale < 1
              ? {
                  width: `${Math.round(412 * desktopScale)}px`,
                  height: `${Math.round(866 * desktopScale)}px`,
                }
              : undefined
          }
          className="flex h-[calc(100dvh-48px)] w-full max-w-[430px] items-center justify-center sm:h-auto sm:w-auto sm:max-w-none"
        >
          <div
            style={
              desktopScale < 1
                ? {
                    transform: `scale(${desktopScale})`,
                    transformOrigin: "center center",
                  }
                : undefined
            }
            className="h-full w-full sm:h-auto sm:w-auto sm:rounded-[52px] sm:bg-[#1C1C1E] sm:p-[11px] sm:shadow-[0_28px_70px_-15px_rgba(15,23,42,0.38)] sm:ring-1 sm:ring-black/15"
          >
            <div
              className={`h-full w-full overflow-hidden sm:h-auto sm:w-auto sm:rounded-[42px] ${
                config.platform === "kakaotalk"
                  ? "bg-[#BACEE0]"
                  : "bg-[#C8DAB8]"
              }`}
            >
              {config.platform === "kakaotalk" ? (
                <KakaoTalkScreen
                  config={config}
                  messages={messages}
                  isAdmin={isAdmin}
                  isCapturing={isCapturing}
                  selectedMessageId={selectedMessageId}
                  onSelectMessage={setSelectedMessageId}
                  onUpdateMessage={handleUpdateMessage}
                  onDeleteMessage={handleDeleteMessage}
                  onMoveMessage={handleMoveMessage}
                  onInsertMessageAfter={handleInsertMessageAfter}
                  onReorderMessages={handleReorderMessages}
                  onQuickSendMessage={handleQuickSendMessage}
                  onQuickImageAttach={handleQuickImageAttach}
                  scrollResetTrigger={scrollResetTrigger}
                  screenRef={screenRef}
                />
              ) : (
                <TelegramScreen
                  config={config}
                  messages={messages}
                  isAdmin={isAdmin}
                  isCapturing={isCapturing}
                  selectedMessageId={selectedMessageId}
                  onSelectMessage={setSelectedMessageId}
                  onUpdateMessage={handleUpdateMessage}
                  onDeleteMessage={handleDeleteMessage}
                  onMoveMessage={handleMoveMessage}
                  onInsertMessageAfter={handleInsertMessageAfter}
                  onReorderMessages={handleReorderMessages}
                  onQuickSendMessage={handleQuickSendMessage}
                  onQuickImageAttach={handleQuickImageAttach}
                  scrollResetTrigger={scrollResetTrigger}
                  screenRef={screenRef}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
