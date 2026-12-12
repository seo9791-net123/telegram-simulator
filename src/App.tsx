/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createContext,
  destroyContext,
  domToCanvas,
  domToPng,
} from "modern-screenshot";
import {
  Camera,
  Download,
  ExternalLink,
  PanelLeftOpen,
  Play,
  Square,
  Unlock,
  X,
} from "lucide-react";
import { ControlPanel } from "./components/ControlPanel";
import { TelegramScreen } from "./components/TelegramScreen";
import { KakaoTalkScreen } from "./components/KakaoTalkScreen";
import {
  DEFAULT_CONFIG,
  DEFAULT_KAKAO_INTRO_MASK,
  DEFAULT_MESSAGES,
  DEFAULT_RECORDING_CONFIG,
  DEFAULT_TELEGRAM_INTRO_MASK,
  formatKakaoTime,
  type ChatConfig,
  type ChatMessage,
  type ChatPlatform,
  type SenderType,
} from "./types";
import {
  clearLocalState,
  loadInitialSimulatorState,
  persistSimulatorState,
  uploadSimulatorImage,
} from "./lib/storageService";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  computeTimelineDurations,
  drawChatCompositeFrame,
  drawImageCover,
  drawKakaoIntroMaskedFrame,
  drawTelegramIntroMaskedFrame,
  drawVideoCover,
  easeInOutQuad,
  easeOutCubic,
  getBestSupportedMimeType,
  loadImageElement,
  PHONE_HEIGHT,
  PHONE_WIDTH,
  prepareChatSceneSnapshots,
  type VideoFormatPreference,
} from "./lib/videoRecorder";

interface IntroMediaEntry {
  url: string | null;
  name: string | null;
  mediaType: "video" | "image";
  duration: number;
  isBlob: boolean;
}

const BUILT_IN_INTROS: Record<ChatPlatform, IntroMediaEntry> = {
  telegram: {
    url: null,
    name: null,
    mediaType: "video",
    duration: 0,
    isBlob: false,
  },
  kakaotalk: {
    url: null,
    name: null,
    mediaType: "video",
    duration: 0,
    isBlob: false,
  },
};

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

  // Video Recording & Per-Platform Intro Media state
  const [platformIntros, setPlatformIntros] = useState<
    Record<ChatPlatform, IntroMediaEntry>
  >({
    telegram: { ...BUILT_IN_INTROS.telegram },
    kakaotalk: { ...BUILT_IN_INTROS.kakaotalk },
  });
  const activePlatform: ChatPlatform =
    config.platform === "kakaotalk" ? "kakaotalk" : "telegram";
  const activeIntro = platformIntros[activePlatform];
  const introVideoUrl = activeIntro.url;
  const introVideoName = activeIntro.name;
  const introMediaType = activeIntro.mediaType;
  const introVideoDuration = activeIntro.duration;
  const [videoFormat, setVideoFormat] =
    useState<VideoFormatPreference>("auto");
  const [isRecording, setIsRecording] = useState(false);
  const [isLiveDomRecording, setIsLiveDomRecording] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPlaybackOverlayVisible, setIsPlaybackOverlayVisible] =
    useState(false);
  const [recordingElapsed, setRecordingElapsed] = useState(0);
  const [recordingTotal, setRecordingTotal] = useState(0);
  const [recordingPhaseLabel, setRecordingPhaseLabel] = useState("");
  const [isManualScrollModeActive, setIsManualScrollModeActive] =
    useState(false);
  const [recordedResult, setRecordedResult] = useState<{
    url: string;
    filename: string;
    sizeText: string;
    durationText: string;
  } | null>(null);

  const screenRef = useRef<HTMLDivElement | null>(null);
  const playbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const introImageRef = useRef<HTMLImageElement | null>(null);
  const blobUrlsRef = useRef<string[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recorderStreamRef = useRef<MediaStream | null>(null);
  const recorderStopTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const cancelPlaybackRef = useRef(false);
  const manualScrollTargetRef = useRef(0);
  const manualScrollCurrentRef = useRef(0);
  const manualMaxScrollRef = useRef(0);
  const isManualChatPhaseRef = useRef(false);
  const dragScrollRef = useRef<{
    active: boolean;
    startY: number;
    startScroll: number;
  }>({ active: false, startY: 0, startScroll: 0 });
  const isAdmin = Boolean(adminToken);

  // Fit desktop iPhone bezel cleanly inside compact laptop viewport heights
  const [desktopScale, setDesktopScale] = useState(1);
  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw >= 640) {
        setDesktopScale(Math.min(1, Math.max(0.68, (vh - 104) / 866)));
      } else {
        setDesktopScale(1);
      }
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  // Revoke uploaded blob URLs on unmount
  useEffect(() => {
    const urlsRef = blobUrlsRef;
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    };
  }, []);

  // Revoke recorded video result URL on unmount or replace
  useEffect(() => {
    return () => {
      if (recordedResult?.url) {
        URL.revokeObjectURL(recordedResult.url);
      }
    };
  }, [recordedResult]);

  // Non-passive wheel listener on playback canvas so manual mouse scroll moves chat smoothly without scrolling the outer page
  useEffect(() => {
    const canvas = playbackCanvasRef.current;
    if (!canvas || !isPlaybackOverlayVisible || !isManualScrollModeActive) {
      return;
    }

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!isManualChatPhaseRef.current) return;
      const next = Math.max(
        0,
        Math.min(
          manualMaxScrollRef.current,
          manualScrollTargetRef.current + e.deltaY,
        ),
      );
      manualScrollTargetRef.current = next;
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", handleWheel);
    };
  }, [isPlaybackOverlayVisible, isManualScrollModeActive]);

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
    setConfig((prev) => {
      const next: ChatConfig = { ...prev, ...patch };
      if (patch.platform && patch.platform !== prev.platform) {
        const rec = {
          ...DEFAULT_RECORDING_CONFIG,
          ...(next.recordingConfig || {}),
        };
        if (
          patch.platform === "kakaotalk" &&
          (rec.transitionTime === 4.2 || rec.transitionTime === 4.5)
        ) {
          rec.transitionTime = 6.5;
          rec.transitionType = "slide";
        } else if (patch.platform === "telegram" && rec.transitionTime === 6.5) {
          rec.transitionTime = 4.2;
        }
        next.recordingConfig = rec;
      }
      return next;
    });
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

  const handleInsertDateAfter = useCallback(
    (afterId: string) => {
      const newId = `date-${Date.now()}`;
      const defaultDateText =
        config.platform === "kakaotalk"
          ? "2026년 12월 12일 토요일"
          : "10월 4일";
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === afterId);
        const dateMsg: ChatMessage = {
          id: newId,
          sender: "other",
          type: "date",
          text: defaultDateText,
          time: "",
          readStatus: "none",
        };
        if (idx === -1) return [...prev, dateMsg];
        const copy = [...prev];
        copy.splice(idx + 1, 0, dateMsg);
        return copy;
      });
      setSelectedMessageId(newId);
    },
    [config.platform],
  );

  const handleAddMessage = useCallback((msg: Omit<ChatMessage, "id">) => {
    const newId = `msg-${Date.now()}`;
    setMessages((prev) => [...prev, { ...msg, id: newId }]);
  }, []);

  const handleQuickSendMessage = useCallback(
    (text: string, sender: SenderType = "me") => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const lastChatMsg = [...messages]
        .reverse()
        .find((m) => m.type !== "date");
      const lastTime = lastChatMsg?.time || `${hh}:${mm}`;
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
    const el = screenRef.current;
    if (!el) return;

    const feedEl = el.querySelector<HTMLElement>('[data-rec-part="feed"]');
    const savedScrollTop = feedEl ? feedEl.scrollTop : 0;

    setIsCapturing(true);
    setCaptureNotice(null);

    try {
      // Allow React to clear admin outlines/toolbars before snapshot
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );

      if (feedEl && Math.abs(feedEl.scrollTop - savedScrollTop) > 0.5) {
        feedEl.scrollTop = savedScrollTop;
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
      }

      const isKakao = config.platform === "kakaotalk";
      const w = el.offsetWidth || 390;
      const h = el.offsetHeight || 844;
      const bgColor = isKakao ? "#B2C7D9" : "#C8DAB8";

      const dataUrl = await domToPng(el, {
        scale: 3,
        width: w,
        height: h,
        backgroundColor: bgColor,
        features: {
          restoreScrollPosition: true,
        },
        onCloneEachNode: (cloned) => {
          if (
            cloned instanceof HTMLElement &&
            cloned.dataset.recPart === "feed"
          ) {
            cloned.style.overflow = "hidden";
          }
        },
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

      setCaptureNotice("현재 화면이 PNG로 저장되었습니다.");
      setTimeout(() => setCaptureNotice(null), 3000);
    } catch (err) {
      console.error("PNG capture error:", err);
      setCaptureNotice("이미지 저장 중 오류가 발생했습니다.");
      setTimeout(() => setCaptureNotice(null), 3500);
    } finally {
      if (feedEl && Math.abs(feedEl.scrollTop - savedScrollTop) > 0.5) {
        feedEl.scrollTop = savedScrollTop;
      }
      setIsCapturing(false);
    }
  }, [config.platform]);

  const handleUploadIntroVideo = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      blobUrlsRef.current.push(url);
      const isImage = file.type.startsWith("image/");
      setPlatformIntros((prev) => ({
        ...prev,
        [activePlatform]: {
          url,
          name: file.name,
          mediaType: isImage ? "image" : "video",
          duration: isImage ? 3 : 0,
          isBlob: true,
        },
      }));
      setConfig((prev) => ({
        ...prev,
        recordingConfig: {
          ...DEFAULT_RECORDING_CONFIG,
          ...(prev.recordingConfig || {}),
          includeIntro: true,
        },
      }));
    },
    [activePlatform],
  );

  const handleClearIntroVideo = useCallback(() => {
    setPlatformIntros((prev) => ({
      ...prev,
      [activePlatform]: {
        url: null,
        name: null,
        mediaType: "video",
        duration: 0,
        isBlob: false,
      },
    }));
  }, [activePlatform]);

  const handleRestoreDefaultIntro = useCallback(() => {
    setPlatformIntros((prev) => ({
      ...prev,
      [activePlatform]: { ...BUILT_IN_INTROS[activePlatform] },
    }));
    setConfig((prev) => ({
      ...prev,
      recordingConfig: {
        ...DEFAULT_RECORDING_CONFIG,
        ...(prev.recordingConfig || {}),
        includeIntro: true,
      },
    }));
  }, [activePlatform]);

  const resetPlaybackUiState = useCallback(() => {
    if (recorderStopTimerRef.current !== null) {
      window.clearTimeout(recorderStopTimerRef.current);
      recorderStopTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (introVideoRef.current) {
      introVideoRef.current.pause();
    }
    if (recorderStreamRef.current) {
      recorderStreamRef.current.getTracks().forEach((t) => t.stop());
      recorderStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    isManualChatPhaseRef.current = false;
    setIsRecording(false);
    setIsLiveDomRecording(false);
    setIsPreviewing(false);
    setIsCapturing(false);
    setIsPlaybackOverlayVisible(false);
    setIsManualScrollModeActive(false);
    setRecordingPhaseLabel("");
  }, []);

  const stopActivePlayback = useCallback(() => {
    cancelPlaybackRef.current = true;
    isManualChatPhaseRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (introVideoRef.current) {
      introVideoRef.current.pause();
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        if (recorder.state === "recording") {
          recorder.requestData();
        }
      } catch {
        // Ignore requestData errors
      }
      try {
        recorder.stop();
      } catch {
        resetPlaybackUiState();
        return;
      }
      // Failsafe in case browser stalls onstop event
      if (recorderStopTimerRef.current !== null) {
        window.clearTimeout(recorderStopTimerRef.current);
      }
      recorderStopTimerRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current) {
          resetPlaybackUiState();
        }
      }, 1500);
    } else {
      resetPlaybackUiState();
    }
  }, [resetPlaybackUiState]);

  const runPlaybackSequence = useCallback(
    async (shouldRecord: boolean) => {
      if (!screenRef.current || !playbackCanvasRef.current) return;
      if (isRecording || isPreviewing) return;

      cancelPlaybackRef.current = false;
      setCaptureNotice(null);
      setSelectedMessageId(null);
      setIsCapturing(true);
      if (shouldRecord) {
        setRecordedResult(null);
        setIsRecording(true);
      } else {
        setIsPreviewing(true);
      }
      setRecordingElapsed(0);
      setRecordingPhaseLabel("화면 레이어 준비 중...");

      const recConfig = {
        ...DEFAULT_RECORDING_CONFIG,
        ...(config.recordingConfig || {}),
      };

      try {
        // Wait 2 animation frames so React strips admin UI outlines/toolbars cleanly
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        if (cancelPlaybackRef.current || !screenRef.current) {
          throw new Error("CANCELLED");
        }

        const snapshots = await prepareChatSceneSnapshots(
          screenRef.current,
          recConfig.animationMode,
        );
        if (cancelPlaybackRef.current) {
          throw new Error("CANCELLED");
        }

        const kakaoMask = {
          ...DEFAULT_KAKAO_INTRO_MASK,
          ...(recConfig.kakaoMask || {}),
        };
        const telegramMask = {
          ...DEFAULT_TELEGRAM_INTRO_MASK,
          ...(recConfig.telegramMask || {}),
        };
        const isKakaoMaskedIntro =
          activePlatform === "kakaotalk" && kakaoMask.enabled;
        const isTelegramMaskedIntro =
          activePlatform === "telegram" && telegramMask.enabled;

        const avatarImg =
          ((isKakaoMaskedIntro && kakaoMask.overrideRow) ||
            isTelegramMaskedIntro) &&
          config.avatarUrl
            ? await loadImageElement(config.avatarUrl)
            : null;
        if (cancelPlaybackRef.current) {
          throw new Error("CANCELLED");
        }

        const lastMessage =
          [...messages].reverse().find((m) => m.type !== "date") || null;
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

        const introVideoEl =
          introMediaType === "video" ? introVideoRef.current : null;
        const introImgEl =
          introMediaType === "image" ? introImageRef.current : null;
        const hasIntro = Boolean(
          introVideoUrl &&
            recConfig.includeIntro &&
            recConfig.transitionTime > 0 &&
            ((introMediaType === "video" && introVideoEl) ||
              (introMediaType === "image" && introImgEl)),
        );

        if (hasIntro && introVideoEl) {
          if (Math.abs(introVideoEl.currentTime) > 0.04) {
            await new Promise<void>((resolve) => {
              const onSeeked = () => {
                introVideoEl.removeEventListener("seeked", onSeeked);
                resolve();
              };
              introVideoEl.addEventListener("seeked", onSeeked);
              introVideoEl.currentTime = 0;
              window.setTimeout(resolve, 400);
            });
          }
          introVideoEl.muted = true;
        }

        const timeline = computeTimelineDurations(
          snapshots,
          recConfig,
          hasIntro,
          introMediaType === "image"
            ? recConfig.transitionTime
            : introVideoDuration,
        );

        // Preview mode ALWAYS plays the clean finite simulation; Manual scroll applies ONLY during actual recording
        const isManualScroll =
          shouldRecord &&
          recConfig.animationMode === "scroll" &&
          (recConfig.scrollMode || "manual") === "manual";

        manualMaxScrollRef.current = timeline.maxScroll;
        const existingFeedScroll =
          !hasIntro && isManualScroll && screenRef.current
            ? screenRef.current.querySelector<HTMLElement>(
                '[data-rec-part="feed"]',
              )?.scrollTop || 0
            : 0;
        const clampedInitialScroll = Math.max(
          0,
          Math.min(timeline.maxScroll, existingFeedScroll),
        );
        manualScrollTargetRef.current = clampedInitialScroll;
        manualScrollCurrentRef.current = clampedInitialScroll;
        isManualChatPhaseRef.current = !hasIntro && isManualScroll;
        setIsManualScrollModeActive(isManualScroll);
        setRecordingTotal(isManualScroll ? 0 : timeline.totalDuration);

        const canvas = playbackCanvasRef.current;
        const ctx =
          canvas.getContext("2d", { alpha: false }) || canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas context unavailable");

        // Paint initial opaque cleared frame before revealing overlay / starting MediaRecorder
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = hasIntro ? "#000000" : snapshots.baseColor;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        if (hasIntro && introVideoEl) {
          drawVideoCover(ctx, introVideoEl, CANVAS_WIDTH, CANVAS_HEIGHT, false);
        } else if (hasIntro && introImgEl) {
          drawImageCover(ctx, introImgEl, CANVAS_WIDTH, CANVAS_HEIGHT, false);
        } else {
          drawChatCompositeFrame(ctx, snapshots, {
            mode: recConfig.animationMode,
            scrollY: isManualScroll ? clampedInitialScroll : 0,
            visibleCount: recConfig.animationMode === "realtime" ? 0 : undefined,
            chatElapsed: 0,
          });
        }

        setIsPlaybackOverlayVisible(true);

        let recorder: MediaRecorder | null = null;
        const chunks: BlobPart[] = [];
        let chosenFormat = getBestSupportedMimeType(videoFormat);
        const startMs = performance.now();

        if (shouldRecord) {
          if (typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
            throw new Error("RECORDER_UNSUPPORTED");
          }

          const stream = canvas.captureStream(60);
          recorderStreamRef.current = stream;

          const fallbackMimes = [
            chosenFormat.mimeType,
            "video/webm;codecs=vp9",
            "video/webm;codecs=vp8",
            "video/webm",
            "video/mp4",
          ];

          for (const mime of fallbackMimes) {
            try {
              recorder = new MediaRecorder(stream, {
                mimeType: mime,
                videoBitsPerSecond: 5_000_000,
              });
              chosenFormat = {
                mimeType: mime,
                extension: mime.startsWith("video/mp4") ? "mp4" : "webm",
              };
              break;
            } catch {
              recorder = null;
            }
          }

          if (!recorder) {
            recorder = new MediaRecorder(stream);
            chosenFormat = {
              mimeType: recorder.mimeType || "video/webm",
              extension: (recorder.mimeType || "").startsWith("video/mp4")
                ? "mp4"
                : "webm",
            };
          }

          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              chunks.push(ev.data);
            }
          };

          recorder.onerror = () => {
            setCaptureNotice("녹화 중 인코딩 오류가 발생했습니다.");
            window.setTimeout(() => setCaptureNotice(null), 3500);
            resetPlaybackUiState();
          };

          recorder.onstop = () => {
            const finalElapsed = (performance.now() - startMs) / 1000;
            resetPlaybackUiState();

            if (chunks.length > 0) {
              const blob = new Blob(chunks, { type: chosenFormat.mimeType });
              if (blob.size > 0) {
                const url = URL.createObjectURL(blob);
                const now = new Date();
                const stamp = `${now.getFullYear()}${String(
                  now.getMonth() + 1,
                ).padStart(2, "0")}${String(now.getDate()).padStart(
                  2,
                  "0",
                )}-${String(now.getHours()).padStart(2, "0")}${String(
                  now.getMinutes(),
                ).padStart(2, "0")}`;
                const prefix =
                  config.platform === "kakaotalk" ? "kakaotalk" : "telegram";
                const filename = `${prefix}_record_${stamp}.${chosenFormat.extension}`;
                const sizeMb = blob.size / (1024 * 1024);
                const sizeText =
                  sizeMb >= 1
                    ? `${sizeMb.toFixed(1)} MB`
                    : `${Math.max(1, Math.round(blob.size / 1024))} KB`;

                setRecordedResult({
                  url,
                  filename,
                  sizeText,
                  durationText: `${finalElapsed.toFixed(1)}초`,
                });
                return;
              }
            }

            setCaptureNotice("녹화된 영상 데이터가 없습니다. 조금 더 길게 녹화해 주세요.");
            window.setTimeout(() => setCaptureNotice(null), 3500);
          };

          mediaRecorderRef.current = recorder;
          recorder.start(250);
        }

        if (hasIntro && introVideoEl) {
          try {
            await introVideoEl.play();
          } catch {
            // Ignore autoplay restriction if already muted
          }
        }

        let introPausedAtTransition = false;
        let realtimeScrollY = 0;

        const drawIntroFrame = (mediaTime: number, isTapping = false) => {
          const media = introVideoEl || introImgEl;
          if (!media) return;
          if (isKakaoMaskedIntro) {
            drawKakaoIntroMaskedFrame(ctx, media, {
              mask: kakaoMask,
              mediaTime,
              isTapping,
              otherName: config.otherName || "김소희",
              avatarImg,
              lastMsgText: autoLastMsgText,
              lastMsgTime: autoLastMsgTime,
            });
          } else if (isTelegramMaskedIntro) {
            drawTelegramIntroMaskedFrame(ctx, media, {
              mask: telegramMask,
              mediaTime,
              isTapping,
              otherName: config.otherName || "",
              verifiedBadge: config.verifiedBadge !== false,
              avatarImg,
              lastMsgText: autoLastMsgText,
              lastMsgTime: autoLastMsgTime,
            });
          } else if (media instanceof HTMLVideoElement) {
            drawVideoCover(ctx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
          } else {
            drawImageCover(ctx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
          }
        };

        const finishSequence = () => {
          if (introVideoEl) introVideoEl.pause();
          if (shouldRecord && recorder && recorder.state !== "inactive") {
            try {
              if (recorder.state === "recording") {
                recorder.requestData();
              }
            } catch {
              // Ignore
            }
            try {
              recorder.stop();
            } catch {
              resetPlaybackUiState();
            }
            if (recorderStopTimerRef.current !== null) {
              window.clearTimeout(recorderStopTimerRef.current);
            }
            recorderStopTimerRef.current = window.setTimeout(() => {
              if (mediaRecorderRef.current) {
                resetPlaybackUiState();
              }
            }, 1500);
          } else {
            resetPlaybackUiState();
          }
        };

        const tick = () => {
          if (cancelPlaybackRef.current) {
            finishSequence();
            return;
          }

          const elapsed = (performance.now() - startMs) / 1000;
          setRecordingElapsed(
            isManualScroll ? elapsed : Math.min(elapsed, timeline.totalDuration),
          );

          // Reset entire canvas every single frame before drawing
          ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

          if (hasIntro && elapsed < timeline.introDuration) {
            isManualChatPhaseRef.current = false;
            const currentMediaTime = introVideoEl
              ? introVideoEl.currentTime || elapsed
              : elapsed;
            const isTappingNow =
              (isKakaoMaskedIntro || isTelegramMaskedIntro) &&
              currentMediaTime >= timeline.introDuration - 0.14;
            setRecordingPhaseLabel(
              isKakaoMaskedIntro &&
                currentMediaTime >= kakaoMask.blurStart &&
                currentMediaTime <= kakaoMask.blurEnd
                ? "목록 블러 & 방 선택 연출 중"
                : isTelegramMaskedIntro &&
                    currentMediaTime >= telegramMask.listStart &&
                    currentMediaTime <= telegramMask.listEnd
                  ? "대화 목록 편집 & 블러 연출 중"
                  : introMediaType === "image"
                    ? "인트로 화면 표시 중"
                    : "인트로 영상 재생 중",
            );
            drawIntroFrame(currentMediaTime, isTappingNow);
          } else if (
            hasIntro &&
            elapsed < timeline.introDuration + timeline.transitionDuration
          ) {
            if (!introPausedAtTransition) {
              if (introVideoEl) introVideoEl.pause();
              introPausedAtTransition = true;
            }
            isManualChatPhaseRef.current = false;
            setRecordingPhaseLabel("대화창으로 전환 중");
            const t =
              (elapsed - timeline.introDuration) / timeline.transitionDuration;
            const ease = easeOutCubic(t);

            // Outgoing intro screen (with frozen blur mask) slides slightly left & dims like iOS Push
            ctx.save();
            ctx.translate(-0.28 * ease * CANVAS_WIDTH, 0);
            drawIntroFrame(timeline.introDuration, true);
            ctx.fillStyle = `rgba(0, 0, 0, ${0.22 * ease})`;
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.restore();

            // Incoming virtual chat screen slides in from right (translateX 100% -> 0%)
            drawChatCompositeFrame(ctx, snapshots, {
              mode: recConfig.animationMode,
              scrollY: isManualScroll ? clampedInitialScroll : 0,
              offsetX: (1 - ease) * PHONE_WIDTH,
              visibleCount: recConfig.animationMode === "realtime" ? 0 : undefined,
              chatElapsed: 0,
            });
          } else {
            if (hasIntro && !introPausedAtTransition) {
              if (introVideoEl) introVideoEl.pause();
              introPausedAtTransition = true;
            }

            const chatElapsed =
              elapsed - timeline.introDuration - timeline.transitionDuration;

            if (recConfig.animationMode === "scroll") {
              if (isManualScroll) {
                isManualChatPhaseRef.current = true;
                setRecordingPhaseLabel("마우스 휠/드래그로 위아래 스크롤하세요");
                manualScrollCurrentRef.current +=
                  (manualScrollTargetRef.current -
                    manualScrollCurrentRef.current) *
                  0.28;
                drawChatCompositeFrame(ctx, snapshots, {
                  mode: "scroll",
                  scrollY: manualScrollCurrentRef.current,
                  chatElapsed,
                });
              } else {
                setRecordingPhaseLabel(
                  shouldRecord ? "대화 내용 스크롤 녹화 중" : "대화 내용 스크롤 미리보기",
                );
                const p =
                  (chatElapsed - timeline.preHold) / timeline.scrollDuration;
                const scrollY = timeline.maxScroll * easeInOutQuad(p);
                drawChatCompositeFrame(ctx, snapshots, {
                  mode: "scroll",
                  scrollY,
                  chatElapsed,
                });
              }
            } else {
              setRecordingPhaseLabel(
                shouldRecord
                  ? "실시간 대화 전송 녹화 중"
                  : "실시간 대화 전송 미리보기",
              );
              const interval = Math.max(0.25, recConfig.messageInterval || 0.8);
              const initialDelay = 0.35;
              const visibleCount =
                chatElapsed < initialDelay
                  ? 0
                  : Math.min(
                      snapshots.msgItems.length,
                      Math.floor((chatElapsed - initialDelay) / interval) + 1,
                    );
              const lastAppear =
                initialDelay + Math.max(0, visibleCount - 1) * interval;
              const lastMsgAge = chatElapsed - lastAppear;

              let targetScrollY = 0;
              if (visibleCount > 0) {
                const lastItem = snapshots.msgItems[visibleCount - 1];
                targetScrollY = Math.max(
                  0,
                  lastItem.y + lastItem.height + 78 - PHONE_HEIGHT,
                );
              }
              realtimeScrollY += (targetScrollY - realtimeScrollY) * 0.16;

              drawChatCompositeFrame(ctx, snapshots, {
                mode: "realtime",
                scrollY: realtimeScrollY,
                visibleCount,
                lastMsgAge,
                chatElapsed,
              });
            }
          }

          if (!isManualScroll && elapsed >= timeline.totalDuration) {
            finishSequence();
            return;
          }

          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
      } catch (err) {
        const msg = (err as Error)?.message;
        if (msg === "RECORDER_UNSUPPORTED") {
          setCaptureNotice("이 브라우저는 화면 녹화 API를 지원하지 않습니다.");
          window.setTimeout(() => setCaptureNotice(null), 3500);
        } else if (msg !== "CANCELLED") {
          console.error("Video recording error:", err);
          setCaptureNotice("화면 녹화 준비 중 오류가 발생했습니다.");
          window.setTimeout(() => setCaptureNotice(null), 3500);
        }
        resetPlaybackUiState();
      }
    },
    [
      activePlatform,
      config.avatarUrl,
      config.otherName,
      config.platform,
      config.recordingConfig,
      config.verifiedBadge,
      introMediaType,
      introVideoDuration,
      introVideoUrl,
      isPreviewing,
      isRecording,
      messages,
      resetPlaybackUiState,
      videoFormat,
    ],
  );

  // Dedicated live DOM screen recorder for the 🔴 화면 녹화 저장 button
  const handleStartRecording = useCallback(async () => {
    const screenEl = screenRef.current;
    const canvas = playbackCanvasRef.current;
    if (!screenEl || !canvas) return;
    if (isRecording || isPreviewing) return;

    if (
      typeof canvas.captureStream !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setCaptureNotice("이 브라우저는 화면 녹화 API를 지원하지 않습니다.");
      window.setTimeout(() => setCaptureNotice(null), 3500);
      return;
    }

    const DURATION_SEC = 4.0;
    const isKakao = config.platform === "kakaotalk";
    const baseColor = isKakao ? "#B2C7D9" : "#C8DAB8";

    cancelPlaybackRef.current = false;
    setCaptureNotice(null);
    setSelectedMessageId(null);
    setRecordedResult(null);
    setIsCapturing(true);
    setIsRecording(true);
    setIsLiveDomRecording(true);
    setIsPlaybackOverlayVisible(false);
    setIsManualScrollModeActive(false);
    setRecordingElapsed(0);
    setRecordingTotal(DURATION_SEC);
    setRecordingPhaseLabel("우측 미리보기 화면 녹화 준비 중...");

    let captureCtx: Awaited<ReturnType<typeof createContext>> | null = null;

    try {
      // Wait 2 animation frames so React hides admin edit outlines and mounts the recording canvas
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      if (cancelPlaybackRef.current || !screenRef.current) {
        throw new Error("CANCELLED");
      }

      const w = screenEl.offsetWidth || PHONE_WIDTH;
      const h = screenEl.offsetHeight || PHONE_HEIGHT;
      const targetWidth = Math.round(w * 2);
      const targetHeight = Math.round(h * 2);
      if (canvas.width !== targetWidth) canvas.width = targetWidth;
      if (canvas.height !== targetHeight) canvas.height = targetHeight;

      const ctx =
        canvas.getContext("2d", { alpha: false }) || canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      const scrollEl = screenEl.querySelector<HTMLElement>(
        '[data-rec-part="feed"]',
      );
      if (scrollEl) {
        scrollEl.scrollTop = 0;
      }

      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      if (cancelPlaybackRef.current) {
        throw new Error("CANCELLED");
      }

      captureCtx = await createContext(screenEl, {
        scale: 2,
        width: w,
        height: h,
        backgroundColor: baseColor,
        autoDestruct: false,
        features: {
          restoreScrollPosition: true,
        },
        onCloneEachNode: (cloned) => {
          if (
            cloned instanceof HTMLElement &&
            cloned.dataset.recPart === "feed"
          ) {
            cloned.style.overflow = "hidden";
          }
        },
      });
      if (cancelPlaybackRef.current) {
        throw new Error("CANCELLED");
      }

      // Draw initial top frame directly from screenRef DOM before starting MediaRecorder
      captureCtx.drawImageCount = 0;
      const firstFrameCanvas = await domToCanvas(captureCtx);
      if (cancelPlaybackRef.current) {
        throw new Error("CANCELLED");
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(firstFrameCanvas, 0, 0, canvas.width, canvas.height);

      const stream = canvas.captureStream(30);
      recorderStreamRef.current = stream;

      let chosenFormat = getBestSupportedMimeType(videoFormat);
      const fallbackMimes = [
        chosenFormat.mimeType,
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4",
      ];

      let recorder: MediaRecorder | null = null;
      for (const mime of fallbackMimes) {
        try {
          recorder = new MediaRecorder(stream, {
            mimeType: mime,
            videoBitsPerSecond: 5_000_000,
          });
          chosenFormat = {
            mimeType: mime,
            extension: mime.startsWith("video/mp4") ? "mp4" : "webm",
          };
          break;
        } catch {
          recorder = null;
        }
      }

      if (!recorder) {
        recorder = new MediaRecorder(stream);
        chosenFormat = {
          mimeType: recorder.mimeType || "video/webm",
          extension: (recorder.mimeType || "").startsWith("video/mp4")
            ? "mp4"
            : "webm",
        };
      }

      const chunks: BlobPart[] = [];
      const recordStartMs = performance.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onerror = () => {
        setCaptureNotice("녹화 중 인코딩 오류가 발생했습니다.");
        window.setTimeout(() => setCaptureNotice(null), 3500);
        resetPlaybackUiState();
      };

      recorder.onstop = () => {
        const finalElapsed = (performance.now() - recordStartMs) / 1000;
        resetPlaybackUiState();

        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: chosenFormat.mimeType });
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob);
            const now = new Date();
            const stamp = `${now.getFullYear()}${String(
              now.getMonth() + 1,
            ).padStart(2, "0")}${String(now.getDate()).padStart(
              2,
              "0",
            )}-${String(now.getHours()).padStart(2, "0")}${String(
              now.getMinutes(),
            ).padStart(2, "0")}`;
            const prefix = isKakao ? "kakaotalk" : "telegram";
            const filename = `${prefix}_record_${stamp}.${chosenFormat.extension}`;
            const sizeMb = blob.size / (1024 * 1024);
            const sizeText =
              sizeMb >= 1
                ? `${sizeMb.toFixed(1)} MB`
                : `${Math.max(1, Math.round(blob.size / 1024))} KB`;

            setRecordedResult({
              url,
              filename,
              sizeText,
              durationText: `${finalElapsed.toFixed(1)}초`,
            });
            return;
          }
        }

        setCaptureNotice(
          "녹화된 영상 데이터가 없습니다. 조금 더 길게 녹화해 주세요.",
        );
        window.setTimeout(() => setCaptureNotice(null), 3500);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecordingPhaseLabel("실제 대화 화면 스크롤 녹화 중");

      const animStartMs = performance.now();
      while (!cancelPlaybackRef.current) {
        const elapsed = (performance.now() - animStartMs) / 1000;
        const progress = Math.min(1, elapsed / DURATION_SEC);
        const maxScroll = scrollEl
          ? Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight)
          : 0;

        if (scrollEl) {
          scrollEl.scrollTop = maxScroll * easeInOutQuad(progress);
        }
        setRecordingElapsed(Math.min(elapsed, DURATION_SEC));

        // Let the browser paint the updated scrollTop before capturing screenRef DOM
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
        if (cancelPlaybackRef.current) break;

        captureCtx.drawImageCount = 0;
        const frameCanvas = await domToCanvas(captureCtx);
        if (cancelPlaybackRef.current) break;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(frameCanvas, 0, 0, canvas.width, canvas.height);

        if (elapsed >= DURATION_SEC) {
          break;
        }
      }

      // Hold the final bottom frame briefly so MediaRecorder flushes it cleanly
      if (!cancelPlaybackRef.current) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 150));
      }

      if (recorder.state !== "inactive") {
        try {
          if (recorder.state === "recording") {
            recorder.requestData();
          }
        } catch {
          // Ignore requestData errors
        }
        try {
          recorder.stop();
        } catch {
          resetPlaybackUiState();
        }
        if (recorderStopTimerRef.current !== null) {
          window.clearTimeout(recorderStopTimerRef.current);
        }
        recorderStopTimerRef.current = window.setTimeout(() => {
          if (mediaRecorderRef.current) {
            resetPlaybackUiState();
          }
        }, 1500);
      } else {
        resetPlaybackUiState();
      }
    } catch (err) {
      const msg = (err as Error)?.message;
      if (msg !== "CANCELLED") {
        console.error("Live DOM recording error:", err);
        setCaptureNotice("화면 녹화 중 오류가 발생했습니다.");
        window.setTimeout(() => setCaptureNotice(null), 3500);
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          resetPlaybackUiState();
        }
      } else {
        resetPlaybackUiState();
      }
    } finally {
      if (captureCtx) {
        destroyContext(captureCtx);
      }
    }
  }, [
    config.platform,
    isPreviewing,
    isRecording,
    resetPlaybackUiState,
    videoFormat,
  ]);

  return (
    <div className="relative flex min-h-dvh w-full overflow-x-hidden bg-[#EEF1F5]">
      {/* Hidden hardware-decoded intro media source for canvas compositing */}
      {introVideoUrl && introMediaType === "video" && (
        <video
          key={introVideoUrl}
          ref={introVideoRef}
          src={introVideoUrl}
          playsInline
          muted
          preload="auto"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setPlatformIntros((prev) => ({
                ...prev,
                [activePlatform]: {
                  ...prev[activePlatform],
                  duration: dur,
                },
              }));
            }
          }}
          className="pointer-events-none fixed top-0 left-0 h-px w-px opacity-[0.001]"
        />
      )}
      {introVideoUrl && introMediaType === "image" && (
        <img
          key={introVideoUrl}
          ref={introImageRef}
          src={introVideoUrl}
          alt="인트로 이미지"
          className="pointer-events-none fixed top-0 left-0 h-px w-px opacity-[0.001]"
        />
      )}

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
            introVideoUrl={introVideoUrl}
            introVideoName={introVideoName}
            introMediaType={introMediaType}
            introVideoDuration={introVideoDuration}
            onUploadIntroVideo={handleUploadIntroVideo}
            onClearIntroVideo={handleClearIntroVideo}
            onRestoreDefaultIntro={handleRestoreDefaultIntro}
            videoFormat={videoFormat}
            onChangeVideoFormat={setVideoFormat}
            isRecording={isRecording}
            isPreviewing={isPreviewing}
            recordingElapsed={recordingElapsed}
            onStartPreview={() => void runPlaybackSequence(false)}
            onStopPreview={stopActivePlayback}
            onStartRecording={() => void handleStartRecording()}
            onStopRecording={stopActivePlayback}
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
      <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-start sm:justify-center sm:px-6 sm:py-3">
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
              disabled={isCapturing || isRecording || isPreviewing}
              onClick={handleCapturePng}
              className="flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[12px] font-semibold text-white active:bg-slate-800 disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{isCapturing && !isRecording ? "저장중" : "PNG"}</span>
            </button>
            <button
              type="button"
              onClick={
                isRecording
                  ? stopActivePlayback
                  : () => void handleStartRecording()
              }
              disabled={(isCapturing && !isRecording) || isPreviewing}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-white disabled:opacity-60 ${
                isRecording
                  ? "bg-rose-600 active:bg-rose-700"
                  : "bg-[#E11D48] active:bg-[#BE123C]"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  <span className="tabular-nums">
                    {recordingElapsed.toFixed(0)}s
                  </span>
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-white" />
                  <span>녹화</span>
                </>
              )}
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
          </div>
        </div>

        {/* Capture Toast Feedback */}
        {captureNotice && (
          <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2 text-[13px] font-medium text-white shadow-lg">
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
              className={`relative h-full w-full overflow-hidden sm:h-auto sm:w-auto sm:rounded-[42px] ${
                config.platform === "kakaotalk"
                  ? "bg-[#B2C7D9]"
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
                  onInsertDateAfter={handleInsertDateAfter}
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
                  onInsertDateAfter={handleInsertDateAfter}
                  onReorderMessages={handleReorderMessages}
                  onQuickSendMessage={handleQuickSendMessage}
                  onQuickImageAttach={handleQuickImageAttach}
                  scrollResetTrigger={scrollResetTrigger}
                  screenRef={screenRef}
                />
              )}

              {/* Live Playback / Recording Compositor Canvas Overlay */}
              <canvas
                ref={playbackCanvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                onPointerDown={(e) => {
                  if (!isManualScrollModeActive || !isManualChatPhaseRef.current)
                    return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragScrollRef.current = {
                    active: true,
                    startY: e.clientY,
                    startScroll: manualScrollTargetRef.current,
                  };
                }}
                onPointerMove={(e) => {
                  if (!dragScrollRef.current.active) return;
                  const scaleFactor = desktopScale > 0 ? desktopScale : 1;
                  const dy =
                    (dragScrollRef.current.startY - e.clientY) / scaleFactor;
                  manualScrollTargetRef.current = Math.max(
                    0,
                    Math.min(
                      manualMaxScrollRef.current,
                      dragScrollRef.current.startScroll + dy,
                    ),
                  );
                }}
                onPointerUp={() => {
                  dragScrollRef.current.active = false;
                }}
                onPointerCancel={() => {
                  dragScrollRef.current.active = false;
                }}
                className={
                  isPlaybackOverlayVisible
                    ? `absolute inset-0 z-40 h-full w-full ${
                        isManualScrollModeActive
                          ? "cursor-grab touch-none active:cursor-grabbing"
                          : "pointer-events-none"
                      }`
                    : isLiveDomRecording
                      ? "pointer-events-none fixed top-0 left-0 h-[844px] w-[390px] opacity-[0.001]"
                      : "hidden"
                }
              />
            </div>
          </div>
        </div>

        {/* Bottom Phone Preview Action Bar (Desktop): PNG Save + Video Recording */}
        <div className="mt-3 hidden flex-col items-center gap-1.5 sm:flex">
          {(isRecording || isPreviewing) && (
            <div className="flex items-center gap-2 rounded-full bg-slate-900/90 px-3.5 py-1 text-[11.5px] font-medium text-white shadow-sm backdrop-blur-md">
              <span
                className={`h-2 w-2 rounded-full ${
                  isRecording ? "animate-pulse bg-rose-500" : "bg-sky-400"
                }`}
              />
              <span>{recordingPhaseLabel || "재생 중"}</span>
              <span className="text-white/70 tabular-nums">
                {isManualScrollModeActive
                  ? `${recordingElapsed.toFixed(1)}s`
                  : `${recordingElapsed.toFixed(1)}s / ${recordingTotal.toFixed(1)}s`}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 p-1.5 shadow-sm backdrop-blur-md">
            <button
              type="button"
              disabled={isCapturing || isRecording || isPreviewing}
              onClick={handleCapturePng}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>
                {isCapturing && !isRecording ? "저장 중..." : "PNG 화면 저장"}
              </span>
            </button>

            <button
              type="button"
              onClick={
                isRecording
                  ? stopActivePlayback
                  : () => void handleStartRecording()
              }
              disabled={(isCapturing && !isRecording) || isPreviewing}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors disabled:opacity-60 ${
                isRecording
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-[#E11D48] hover:bg-[#BE123C]"
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span className="tabular-nums">
                    녹화 중지 및 저장 ({recordingElapsed.toFixed(1)}s)
                  </span>
                </>
              ) : (
                <>
                  <span className="h-2.5 w-2.5 rounded-full bg-white shadow-xs" />
                  <span>화면 녹화 저장</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isRecording || (isCapturing && !isPreviewing)}
              onClick={
                isPreviewing
                  ? stopActivePlayback
                  : () => void runPlaybackSequence(false)
              }
              title="연출 미리보기"
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
            >
              {isPreviewing ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>정지</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current text-[#007AFF]" />
                  <span>미리보기</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Recorded Video Completion Modal (guarantees 100% download inside sandboxed iframes) */}
      {recordedResult && (
        <div
          onClick={() => setRecordedResult(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">
                  녹화 완료 미리보기
                </h3>
                <p className="mt-0.5 text-[11.5px] text-slate-500">
                  {recordedResult.filename} · {recordedResult.sizeText} ·{" "}
                  {recordedResult.durationText}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecordedResult(null)}
                aria-label="모달 닫기"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-3">
              <video
                src={recordedResult.url}
                controls
                autoPlay
                playsInline
                loop
                className="mx-auto max-h-[54vh] w-full rounded-2xl object-contain"
              />
            </div>

            <div className="space-y-2 p-4">
              <a
                href={recordedResult.url}
                download={recordedResult.filename}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 py-3 text-[13.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0066D6]"
              >
                <Download className="h-4 w-4" />
                <span>📥 영상 파일 다운로드</span>
              </a>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={recordedResult.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>새 탭에서 열기</span>
                </a>
                <button
                  type="button"
                  onClick={() => setRecordedResult(null)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
