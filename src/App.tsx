/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { domToPng } from "modern-screenshot";
import { Camera, PanelLeftOpen, Unlock } from "lucide-react";
import { ControlPanel } from "./components/ControlPanel";
import { TelegramScreen } from "./components/TelegramScreen";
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
  subscribeSimulatorState,
  uploadSimulatorImage,
} from "./lib/storageService";

export default function App() {
  const [config, setConfig] = useState<ChatConfig>(DEFAULT_CONFIG);
  const [messages, setMessages] = useState<ChatMessage[]>(DEFAULT_MESSAGES);
  const hasLoadedInitialRef = useRef(false);
  const isApplyingRemoteRef = useRef(false);
  const lastSavedAtRef = useRef(0);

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

  const screenRef = useRef<HTMLDivElement | null>(null);
  const isAdmin = Boolean(adminToken);

  // Responsive scale for viewports narrower than 420px
  const [mobileScale, setMobileScale] = useState(1);
  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      if (vw < 420) {
        setMobileScale(Math.max(0.75, (vw - 24) / 390));
      } else {
        setMobileScale(1);
      }
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  // Load initial state from Firestore (with LocalStorage fallback) & subscribe to real-time updates
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    void loadInitialSimulatorState().then((initial) => {
      if (!active) return;
      isApplyingRemoteRef.current = true;
      lastSavedAtRef.current = initial.updatedAt;
      setConfig(initial.config);
      setMessages(initial.messages);
      hasLoadedInitialRef.current = true;
      requestAnimationFrame(() => {
        isApplyingRemoteRef.current = false;
      });

      unsubscribe = subscribeSimulatorState((remote) => {
        if (!active || remote.updatedAt <= lastSavedAtRef.current) return;
        isApplyingRemoteRef.current = true;
        lastSavedAtRef.current = remote.updatedAt;
        setConfig(remote.config);
        setMessages(remote.messages);
        requestAnimationFrame(() => {
          isApplyingRemoteRef.current = false;
        });
      });
    });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Debounced auto-save to LocalStorage & Firestore on edits
  useEffect(() => {
    if (!hasLoadedInitialRef.current || isApplyingRemoteRef.current) return;
    const timer = window.setTimeout(() => {
      const updatedAt = Date.now();
      lastSavedAtRef.current = updatedAt;
      void persistSimulatorState({ config, messages, updatedAt });
    }, 800);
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
        const { url } = await uploadSimulatorImage(file, "messages");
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
          myName: config.myName,
          otherName: config.otherName,
          otherStatus: config.otherStatus,
          ageGroup: config.ageGroup,
          topic: config.topic,
          tone: config.tone,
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
    } catch {
      setGenerateError("네트워크 오류로 대화 생성에 실패했습니다.");
    } finally {
      setIsGenerating(false);
    }
  }, [config]);

  const handleResetSample = useCallback(() => {
    clearLocalState();
    const updatedAt = Date.now();
    lastSavedAtRef.current = updatedAt;
    setConfig(DEFAULT_CONFIG);
    setMessages(DEFAULT_MESSAGES);
    setSelectedMessageId(null);
    setGenerateError(null);
    void persistSimulatorState({
      config: DEFAULT_CONFIG,
      messages: DEFAULT_MESSAGES,
      updatedAt,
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

      const dataUrl = await domToPng(screenRef.current, {
        scale: 3,
        width: 390,
        height: 844,
        backgroundColor: "#C8DAB8",
      });

      const link = document.createElement("a");
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
        2,
        "0",
      )}${String(now.getDate()).padStart(2, "0")}-${String(
        now.getHours(),
      ).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
      link.download = `telegram-ios-${stamp}.png`;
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
  }, []);

  return (
    <div className="relative flex min-h-screen w-full overflow-x-hidden bg-[#EEF1F5]">
      {/* Left Collapsible Control Panel */}
      {isPanelOpen && (
        <div className="fixed inset-y-0 left-0 z-40 h-full w-full max-w-[410px] shadow-xl lg:static lg:z-auto lg:h-screen lg:shadow-none">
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
      <div className="relative flex min-h-screen flex-1 flex-col items-center justify-center px-3 py-6 sm:px-6">
        {/* Top Floating Controls when Panel is Hidden (or quick access on mobile) */}
        <div className="fixed top-4 right-4 left-4 z-30 flex items-center justify-between pointer-events-none">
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
              <span className="hidden items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/95 px-3 py-1.5 text-[12px] font-semibold text-emerald-700 shadow-xs sm:inline-flex">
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

        {/* Realistic iPhone Outer Bezel Frame (does NOT get included in PNG capture) */}
        <div
          style={{
            transform: mobileScale < 1 ? `scale(${mobileScale})` : undefined,
            transformOrigin: "center center",
          }}
          className="rounded-[52px] bg-[#1C1C1E] p-[11px] shadow-[0_28px_70px_-15px_rgba(15,23,42,0.38)] ring-1 ring-black/15"
        >
          <div className="overflow-hidden rounded-[42px] bg-[#C8DAB8]">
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
              screenRef={screenRef}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
