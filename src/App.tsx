/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { domToPng } from "modern-screenshot";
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
  DEFAULT_MESSAGES,
  DEFAULT_RECORDING_CONFIG,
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
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  computeTimelineDurations,
  drawChatCompositeFrame,
  drawVideoCover,
  easeInOutQuad,
  easeOutCubic,
  getBestSupportedMimeType,
  PHONE_HEIGHT,
  PHONE_WIDTH,
  prepareChatSceneSnapshots,
  type VideoFormatPreference,
} from "./lib/videoRecorder";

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

  // Video Recording & Intro Video state
  const [introVideoUrl, setIntroVideoUrl] = useState<string | null>(null);
  const [introVideoName, setIntroVideoName] = useState<string | null>(null);
  const [introVideoDuration, setIntroVideoDuration] = useState<number>(0);
  const [videoFormat, setVideoFormat] =
    useState<VideoFormatPreference>("auto");
  const [isRecording, setIsRecording] = useState(false);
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

  // Revoke intro video object URL on unmount or change
  useEffect(() => {
    return () => {
      if (introVideoUrl) {
        URL.revokeObjectURL(introVideoUrl);
      }
    };
  }, [introVideoUrl]);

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
        backgroundColor: isKakao ? "#B2C7D9" : "#C8DAB8",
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

  const handleUploadIntroVideo = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setIntroVideoUrl(url);
    setIntroVideoName(file.name);
    setIntroVideoDuration(0);
    setConfig((prev) => ({
      ...prev,
      recordingConfig: {
        ...DEFAULT_RECORDING_CONFIG,
        ...(prev.recordingConfig || {}),
        includeIntro: true,
      },
    }));
  }, []);

  const handleClearIntroVideo = useCallback(() => {
    setIntroVideoUrl(null);
    setIntroVideoName(null);
    setIntroVideoDuration(0);
  }, []);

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

        const introEl = introVideoRef.current;
        const hasIntro = Boolean(
          introVideoUrl &&
            recConfig.includeIntro &&
            introEl &&
            recConfig.transitionTime > 0,
        );

        if (hasIntro && introEl) {
          if (Math.abs(introEl.currentTime) > 0.04) {
            await new Promise<void>((resolve) => {
              const onSeeked = () => {
                introEl.removeEventListener("seeked", onSeeked);
                resolve();
              };
              introEl.addEventListener("seeked", onSeeked);
              introEl.currentTime = 0;
              window.setTimeout(resolve, 400);
            });
          }
          introEl.muted = true;
        }

        const timeline = computeTimelineDurations(
          snapshots,
          recConfig,
          hasIntro,
          introVideoDuration,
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
        if (hasIntro && introEl) {
          drawVideoCover(ctx, introEl, CANVAS_WIDTH, CANVAS_HEIGHT, false);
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

        if (hasIntro && introEl) {
          try {
            await introEl.play();
          } catch {
            // Ignore autoplay restriction if already muted
          }
        }

        let introPausedAtTransition = false;
        let realtimeScrollY = 0;

        const finishSequence = () => {
          if (introEl) introEl.pause();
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

          if (hasIntro && introEl && elapsed < timeline.introDuration) {
            isManualChatPhaseRef.current = false;
            setRecordingPhaseLabel("인트로 영상 재생 중");
            drawVideoCover(ctx, introEl, CANVAS_WIDTH, CANVAS_HEIGHT, false);
          } else if (
            hasIntro &&
            introEl &&
            elapsed < timeline.introDuration + timeline.transitionDuration
          ) {
            if (!introPausedAtTransition) {
              introEl.pause();
              introPausedAtTransition = true;
            }
            isManualChatPhaseRef.current = false;
            setRecordingPhaseLabel("대화창으로 전환 중");
            const t =
              (elapsed - timeline.introDuration) / timeline.transitionDuration;
            const ease = easeOutCubic(t);

            // Outgoing intro screen slides left and dims slightly like iOS Push
            ctx.save();
            ctx.translate(-0.28 * ease * CANVAS_WIDTH, 0);
            drawVideoCover(ctx, introEl, CANVAS_WIDTH, CANVAS_HEIGHT, false);
            ctx.fillStyle = `rgba(0, 0, 0, ${0.22 * ease})`;
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.restore();

            // Incoming virtual chat screen slides in from right
            drawChatCompositeFrame(ctx, snapshots, {
              mode: recConfig.animationMode,
              scrollY: isManualScroll ? clampedInitialScroll : 0,
              offsetX: (1 - ease) * PHONE_WIDTH,
              visibleCount: recConfig.animationMode === "realtime" ? 0 : undefined,
              chatElapsed: 0,
            });
          } else {
            if (hasIntro && introEl && !introPausedAtTransition) {
              introEl.pause();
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
      config.platform,
      config.recordingConfig,
      introVideoDuration,
      introVideoUrl,
      isPreviewing,
      isRecording,
      resetPlaybackUiState,
      videoFormat,
    ],
  );

  return (
    <div className="relative flex min-h-dvh w-full overflow-x-hidden bg-[#EEF1F5]">
      {/* Hidden hardware-decoded intro video source for canvas compositing */}
      {introVideoUrl && (
        <video
          ref={introVideoRef}
          src={introVideoUrl}
          playsInline
          muted
          preload="auto"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              setIntroVideoDuration(dur);
            }
          }}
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
            introVideoDuration={introVideoDuration}
            onUploadIntroVideo={handleUploadIntroVideo}
            onClearIntroVideo={handleClearIntroVideo}
            videoFormat={videoFormat}
            onChangeVideoFormat={setVideoFormat}
            isRecording={isRecording}
            isPreviewing={isPreviewing}
            recordingElapsed={recordingElapsed}
            onStartPreview={() => void runPlaybackSequence(false)}
            onStopPreview={stopActivePlayback}
            onStartRecording={() => void runPlaybackSequence(true)}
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
                  : () => void runPlaybackSequence(true)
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
                  : () => void runPlaybackSequence(true)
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
