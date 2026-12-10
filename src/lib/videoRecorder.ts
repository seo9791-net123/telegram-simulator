import { domToCanvas } from "modern-screenshot";
import type { RecordingConfig } from "../types";

export const PHONE_WIDTH = 390;
export const PHONE_HEIGHT = 844;
export const RECORD_SCALE = 2;
export const CANVAS_WIDTH = PHONE_WIDTH * RECORD_SCALE;
export const CANVAS_HEIGHT = PHONE_HEIGHT * RECORD_SCALE;

export type VideoFormatPreference = "auto" | "mp4" | "webm";

export interface RecordedMsgSnapshot {
  canvas: HTMLCanvasElement;
  y: number;
  height: number;
}

export interface ChatSceneSnapshots {
  baseColor: string;
  bgCanvas: HTMLCanvasElement;
  headerCanvas: HTMLCanvasElement;
  headerHeight: number;
  footerCanvas: HTMLCanvasElement;
  footerHeight: number;
  feedCanvas: HTMLCanvasElement;
  feedTotalHeight: number;
  datePillCanvas: HTMLCanvasElement | null;
  datePillY: number;
  msgItems: RecordedMsgSnapshot[];
}

function loadImageElement(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    if (!url.startsWith("data:") && !url.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

async function buildOpaqueBackgroundCanvas(
  screenEl: HTMLElement,
  bgEl: HTMLElement,
): Promise<{ baseColor: string; bgCanvas: HTMLCanvasElement }> {
  const wpEl =
    bgEl.querySelector<HTMLElement>("[data-wallpaper-type]") || bgEl;
  const wpType = wpEl.getAttribute("data-wallpaper-type");
  const wpTheme = wpEl.getAttribute("data-wallpaper-theme");
  const wpUrl = wpEl.getAttribute("data-wallpaper-url") || "";
  const wpZoom = Number(wpEl.getAttribute("data-wallpaper-zoom") || "100");
  const wpOverlay = Number(wpEl.getAttribute("data-wallpaper-overlay") || "0.22");
  const wpBaseAttr = wpEl.getAttribute("data-wallpaper-base");

  const computedBg = window.getComputedStyle(screenEl).backgroundColor;
  const fallbackBase =
    wpBaseAttr ||
    (wpType === "kakao"
      ? "#B2C7D9"
      : wpTheme === "dark"
        ? "#18222D"
        : "#C8DAB8");
  const baseColor =
    computedBg &&
    computedBg !== "rgba(0, 0, 0, 0)" &&
    computedBg !== "transparent"
      ? computedBg
      : fallbackBase;

  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = CANVAS_WIDTH;
  bgCanvas.height = CANVAS_HEIGHT;
  const bCtx = bgCanvas.getContext("2d", { alpha: false });
  if (!bCtx) {
    return { baseColor, bgCanvas };
  }

  // Always fill 100% opaque solid base color first
  bCtx.fillStyle = baseColor;
  bCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (wpType === "telegram" && wpUrl) {
    const img = await loadImageElement(wpUrl);
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      // Create vertically mirrored double tile (original + scaleY(-1))
      const tileCanvas = document.createElement("canvas");
      tileCanvas.width = iw;
      tileCanvas.height = ih * 2;
      const tCtx = tileCanvas.getContext("2d");
      if (tCtx) {
        tCtx.drawImage(img, 0, 0, iw, ih);
        tCtx.save();
        tCtx.translate(0, ih * 2);
        tCtx.scale(1, -1);
        tCtx.drawImage(img, 0, 0, iw, ih);
        tCtx.restore();

        const zoom = Math.max(50, Math.min(200, wpZoom || 100));
        const tileW = CANVAS_WIDTH * (zoom / 100);
        const tileH = CANVAS_HEIGHT * ((zoom * 2) / 100);

        if (tileW > 0 && tileH > 0) {
          const centerStartX = (CANVAS_WIDTH - tileW) / 2;
          let startX = centerStartX;
          while (startX > 0) startX -= tileW;

          for (let x = startX; x < CANVAS_WIDTH; x += tileW) {
            for (let y = 0; y < CANVAS_HEIGHT; y += tileH) {
              bCtx.drawImage(tileCanvas, x, y, tileW, tileH);
            }
          }
        }
      }
    }

    const clampedOverlay = Math.max(0, Math.min(0.85, wpOverlay));
    if (clampedOverlay > 0) {
      bCtx.fillStyle = `rgba(0, 0, 0, ${clampedOverlay})`;
      bCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  } else if (wpType === "kakao" && wpUrl) {
    const img = await loadImageElement(wpUrl);
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const imgRatio = iw / ih;
      const targetRatio = CANVAS_WIDTH / CANVAS_HEIGHT;
      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;
      if (imgRatio > targetRatio) {
        sw = ih * targetRatio;
        sx = (iw - sw) / 2;
      } else {
        sh = iw / targetRatio;
        sy = (ih - sh) / 2;
      }
      bCtx.drawImage(img, sx, sy, sw, sh, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      bCtx.fillStyle = "rgba(0, 0, 0, 0.05)";
      bCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  } else {
    // Generic fallback capture onto opaque bgCanvas
    try {
      const domBg = await domToCanvas(bgEl, {
        width: PHONE_WIDTH,
        height: PHONE_HEIGHT,
        scale: RECORD_SCALE,
        backgroundColor: baseColor,
        style: {
          position: "relative",
          inset: "auto",
          width: `${PHONE_WIDTH}px`,
          height: `${PHONE_HEIGHT}px`,
        },
      });
      if (domBg.width > 0 && domBg.height > 0) {
        bCtx.drawImage(domBg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
    } catch {
      // Base opaque fill remains intact
    }
  }

  return { baseColor, bgCanvas };
}

export function getBestSupportedMimeType(
  preference: VideoFormatPreference = "auto",
): { mimeType: string; extension: "mp4" | "webm" } {
  const webmCandidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  const mp4Candidates = [
    "video/mp4;codecs=avc1.42E01E",
    "video/mp4;codecs=avc1",
    "video/mp4",
  ];

  const ordered =
    preference === "mp4"
      ? [...mp4Candidates, ...webmCandidates]
      : [...webmCandidates, ...mp4Candidates];

  if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported) {
    for (const mime of ordered) {
      try {
        if (MediaRecorder.isTypeSupported(mime)) {
          return {
            mimeType: mime,
            extension: mime.startsWith("video/mp4") ? "mp4" : "webm",
          };
        }
      } catch {
        // Ignore unsupported query errors
      }
    }
  }

  return { mimeType: "video/webm", extension: "webm" };
}

export function computeTimelineDurations(
  snapshots: ChatSceneSnapshots,
  config: RecordingConfig,
  hasIntro: boolean,
  introVideoDuration: number,
) {
  const introDuration = hasIntro
    ? Math.max(
        0.5,
        Math.min(
          config.transitionTime,
          introVideoDuration > 0 ? introVideoDuration : config.transitionTime,
        ),
      )
    : 0;

  const transitionDuration =
    hasIntro && config.transitionType === "slide" ? 0.38 : 0;

  let chatDuration = 3.5;
  const preHold = 0.55;
  let scrollDuration = 2.2;
  let postHold = 0.85;
  const maxScroll = Math.max(0, snapshots.feedTotalHeight - PHONE_HEIGHT);

  if (config.animationMode === "scroll") {
    const speedPxPerSec =
      config.scrollSpeed === "slow"
        ? 65
        : config.scrollSpeed === "fast"
          ? 210
          : 120;
    scrollDuration =
      maxScroll > 12 ? Math.max(2.2, maxScroll / speedPxPerSec) : 2.2;
    chatDuration = preHold + scrollDuration + postHold;
  } else {
    const interval = Math.max(0.25, config.messageInterval || 0.8);
    const initialDelay = 0.35;
    postHold = 1.1;
    const count = Math.max(1, snapshots.msgItems.length);
    chatDuration = initialDelay + count * interval + postHold;
  }

  return {
    introDuration,
    transitionDuration,
    chatDuration,
    preHold,
    scrollDuration,
    postHold,
    maxScroll,
    totalDuration: introDuration + transitionDuration + chatDuration,
  };
}

export async function prepareChatSceneSnapshots(
  screenEl: HTMLElement,
  mode: "scroll" | "realtime",
): Promise<ChatSceneSnapshots> {
  const bgEl = screenEl.querySelector<HTMLElement>('[data-rec-part="bg"]');
  const headerEl = screenEl.querySelector<HTMLElement>(
    '[data-rec-part="header"]',
  );
  const footerEl = screenEl.querySelector<HTMLElement>(
    '[data-rec-part="footer"]',
  );
  const feedContentEl = screenEl.querySelector<HTMLElement>(
    '[data-rec-part="feed-content"]',
  );
  const datePillEl = screenEl.querySelector<HTMLElement>(
    '[data-rec-part="date-pill"]',
  );
  const msgEls = Array.from(
    screenEl.querySelectorAll<HTMLElement>("[data-rec-msg-index]"),
  );

  if (!bgEl || !headerEl || !footerEl || !feedContentEl) {
    throw new Error("화면 캡처 요소를 찾을 수 없습니다.");
  }

  const headerHeight = headerEl.offsetHeight || 108;
  const footerHeight = footerEl.offsetHeight || 82;
  const feedTotalHeight = Math.max(PHONE_HEIGHT, feedContentEl.scrollHeight);

  const [{ baseColor, bgCanvas }, headerCanvas, footerCanvas, feedCanvas] =
    await Promise.all([
      buildOpaqueBackgroundCanvas(screenEl, bgEl),
      domToCanvas(headerEl, {
        width: PHONE_WIDTH,
        height: headerHeight,
        scale: RECORD_SCALE,
        backgroundColor: null,
      }),
      domToCanvas(footerEl, {
        width: PHONE_WIDTH,
        height: footerHeight,
        scale: RECORD_SCALE,
        backgroundColor: null,
      }),
      mode === "scroll"
        ? domToCanvas(feedContentEl, {
            width: PHONE_WIDTH,
            height: feedTotalHeight,
            scale: RECORD_SCALE,
            backgroundColor: null,
          })
        : Promise.resolve(document.createElement("canvas")),
    ]);

  let datePillCanvas: HTMLCanvasElement | null = null;
  let datePillY = 102;
  const msgItems: RecordedMsgSnapshot[] = [];

  if (mode === "realtime") {
    const feedRect = feedContentEl.getBoundingClientRect();
    const cssScale = feedRect.width > 0 ? feedRect.width / PHONE_WIDTH : 1;
    if (datePillEl) {
      const pillRect = datePillEl.getBoundingClientRect();
      datePillY = (pillRect.top - feedRect.top) / cssScale;
      datePillCanvas = await domToCanvas(datePillEl, {
        width: PHONE_WIDTH,
        height: Math.max(24, datePillEl.offsetHeight),
        scale: RECORD_SCALE,
        backgroundColor: null,
      });
    }

    for (const msgEl of msgEls) {
      const rect = msgEl.getBoundingClientRect();
      const h = Math.max(20, msgEl.offsetHeight);
      const canvas = await domToCanvas(msgEl, {
        width: PHONE_WIDTH,
        height: h,
        scale: RECORD_SCALE,
        backgroundColor: null,
      });
      msgItems.push({
        canvas,
        y: (rect.top - feedRect.top) / cssScale,
        height: h,
      });
    }
  }

  return {
    baseColor,
    bgCanvas,
    headerCanvas,
    headerHeight,
    footerCanvas,
    footerHeight,
    feedCanvas,
    feedTotalHeight,
    datePillCanvas,
    datePillY,
    msgItems,
  };
}

export function drawVideoCover(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  targetW: number,
  targetH: number,
  clearFirst = true,
) {
  if (clearFirst) {
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, targetW, targetH);
  }

  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, targetW, targetH);
    return;
  }

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const videoRatio = vw / vh;
  const targetRatio = targetW / targetH;

  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;

  if (videoRatio > targetRatio) {
    sw = vh * targetRatio;
    sx = (vw - sw) / 2;
  } else {
    sh = vw / targetRatio;
    sy = (vh - sh) / 2;
  }

  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
}

export function easeInOutQuad(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

export function drawChatCompositeFrame(
  ctx: CanvasRenderingContext2D,
  snapshots: ChatSceneSnapshots,
  options: {
    mode: "scroll" | "realtime";
    scrollY: number;
    offsetX?: number;
    visibleCount?: number;
    lastMsgAge?: number;
    chatElapsed: number;
  },
) {
  const {
    mode,
    scrollY,
    offsetX = 0,
    visibleCount = snapshots.msgItems.length,
    lastMsgAge = 1,
    chatElapsed,
  } = options;

  ctx.save();

  // Always reset entire canvas before drawing a clean non-ghosting frame
  if (offsetX <= 0.5) {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = snapshots.baseColor || "#FFFFFF";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else {
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = -8;
  }

  ctx.translate(offsetX * RECORD_SCALE, 0);

  if (offsetX > 0.5) {
    // Paint opaque base fill for incoming chat sheet & clear shadow before drawing interior layers
    ctx.fillStyle = snapshots.baseColor || "#FFFFFF";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
  }

  ctx.beginPath();
  ctx.rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.clip();

  // 1. Opaque Background layer (subtle parallax drift in realtime mode)
  if (snapshots.bgCanvas.width > 0 && snapshots.bgCanvas.height > 0) {
    if (mode === "realtime") {
      const scale = 1.05;
      const extraH = CANVAS_HEIGHT * (scale - 1);
      const extraW = CANVAS_WIDTH * (scale - 1);
      const drift =
        ((Math.sin(chatElapsed * 0.55 - Math.PI / 2) + 1) / 2) * extraH;
      ctx.drawImage(
        snapshots.bgCanvas,
        -extraW / 2,
        -drift,
        CANVAS_WIDTH * scale,
        CANVAS_HEIGHT * scale,
      );
    } else {
      ctx.drawImage(snapshots.bgCanvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  // 2. Message feed layer (single pre-rendered offscreen snapshot sliced by scrollY)
  if (mode === "scroll") {
    if (snapshots.feedCanvas.width > 0 && snapshots.feedCanvas.height > 0) {
      const maxSy = Math.max(0, snapshots.feedCanvas.height - CANVAS_HEIGHT);
      const sy = Math.max(0, Math.min(maxSy, scrollY * RECORD_SCALE));
      const sh = Math.min(CANVAS_HEIGHT, snapshots.feedCanvas.height - sy);
      if (sh > 0) {
        ctx.drawImage(
          snapshots.feedCanvas,
          0,
          sy,
          snapshots.feedCanvas.width,
          sh,
          0,
          0,
          CANVAS_WIDTH,
          sh,
        );
      }
    }
  } else {
    if (
      snapshots.datePillCanvas &&
      snapshots.datePillCanvas.width > 0 &&
      snapshots.datePillCanvas.height > 0
    ) {
      ctx.drawImage(
        snapshots.datePillCanvas,
        0,
        (snapshots.datePillY - scrollY) * RECORD_SCALE,
      );
    }

    const clampedCount = Math.min(visibleCount, snapshots.msgItems.length);
    for (let i = 0; i < clampedCount; i++) {
      const item = snapshots.msgItems[i];
      if (item.canvas.width <= 0 || item.canvas.height <= 0) continue;
      const drawY = (item.y - scrollY) * RECORD_SCALE;
      const drawH = item.height * RECORD_SCALE;
      if (drawY + drawH < -40 || drawY > CANVAS_HEIGHT + 40) continue;

      if (i === clampedCount - 1 && lastMsgAge < 0.26) {
        const popT = easeOutCubic(lastMsgAge / 0.26);
        const dy = (1 - popT) * 14 * RECORD_SCALE;
        const scale = 0.96 + 0.04 * popT;
        ctx.save();
        ctx.globalAlpha = popT;
        ctx.translate(CANVAS_WIDTH / 2, drawY + drawH / 2 + dy);
        ctx.scale(scale, scale);
        ctx.drawImage(item.canvas, -CANVAS_WIDTH / 2, -drawH / 2);
        ctx.restore();
      } else {
        ctx.drawImage(item.canvas, 0, drawY);
      }
    }
  }

  // 3. Header & Footer overlays
  if (snapshots.headerCanvas.width > 0 && snapshots.headerCanvas.height > 0) {
    ctx.drawImage(
      snapshots.headerCanvas,
      0,
      0,
      CANVAS_WIDTH,
      snapshots.headerHeight * RECORD_SCALE,
    );
  }
  if (snapshots.footerCanvas.width > 0 && snapshots.footerCanvas.height > 0) {
    ctx.drawImage(
      snapshots.footerCanvas,
      0,
      (PHONE_HEIGHT - snapshots.footerHeight) * RECORD_SCALE,
      CANVAS_WIDTH,
      snapshots.footerHeight * RECORD_SCALE,
    );
  }

  ctx.restore();
}
