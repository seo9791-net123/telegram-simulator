import { domToCanvas } from "modern-screenshot";
import type {
  KakaoIntroMaskConfig,
  RecordingConfig,
  TelegramIntroMaskConfig,
} from "../types";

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

export function loadImageElement(url: string): Promise<HTMLImageElement | null> {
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
        const tileH = tileW * ((ih * 2) / iw);

        if (tileW > 0 && tileH > 0) {
          const centerX = (CANVAS_WIDTH - tileW) / 2;
          let minCol = 0;
          let maxCol = 0;
          while (centerX + minCol * tileW > 0) minCol--;
          while (centerX + (maxCol + 1) * tileW < CANVAS_WIDTH) maxCol++;

          for (let col = minCol; col <= maxCol; col++) {
            const x = centerX + col * tileW;
            const flipX = Math.abs(col) % 2 === 1;
            for (let y = 0; y < CANVAS_HEIGHT; y += tileH) {
              if (flipX) {
                bCtx.save();
                bCtx.translate(x + tileW, y);
                bCtx.scale(-1, 1);
                bCtx.drawImage(tileCanvas, 0, 0, tileW, tileH);
                bCtx.restore();
              } else {
                bCtx.drawImage(tileCanvas, x, y, tileW, tileH);
              }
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
    hasIntro && config.transitionType === "slide" ? 0.3 : 0;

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

export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  targetW: number,
  targetH: number,
  clearFirst = true,
) {
  if (clearFirst) {
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, targetW, targetH);
  }

  if (!image.complete || !image.naturalWidth || !image.naturalHeight) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, targetW, targetH);
    return;
  }

  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  const imgRatio = iw / ih;
  const targetRatio = targetW / targetH;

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

  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, targetW, targetH);
}

let cachedBlurCanvas: HTMLCanvasElement | null = null;

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
) {
  if (maxWidth <= 0) return;
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (ctx.measureText(singleLine).width <= maxWidth) {
    ctx.fillText(singleLine, x, y);
    return;
  }
  const ellipsis = "…";
  const ellipsisW = ctx.measureText(ellipsis).width;
  let lo = 0;
  let hi = singleLine.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(singleLine.slice(0, mid)).width + ellipsisW <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  ctx.fillText(singleLine.slice(0, lo) + ellipsis, x, y);
}

export interface KakaoIntroOverlayOptions {
  mask: KakaoIntroMaskConfig;
  mediaTime: number;
  isTapping?: boolean;
  otherName: string;
  avatarImg: HTMLImageElement | null;
  lastMsgText: string;
  lastMsgTime: string;
}

export function drawKakaoIntroMaskedFrame(
  ctx: CanvasRenderingContext2D,
  media: HTMLVideoElement | HTMLImageElement,
  options: KakaoIntroOverlayOptions | null,
) {
  const isVideo = media instanceof HTMLVideoElement;
  if (isVideo) {
    drawVideoCover(ctx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
  } else {
    drawImageCover(ctx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
  }

  if (!options) return;
  const {
    mask,
    mediaTime,
    isTapping = false,
    otherName,
    avatarImg,
    lastMsgText,
    lastMsgTime,
  } = options;

  if (
    !mask.enabled ||
    mediaTime < mask.blurStart ||
    mediaTime > mask.blurEnd + 0.05
  ) {
    return;
  }

  const clearTop = Math.max(
    0,
    Math.min(CANVAS_HEIGHT - 40, mask.highlightY * RECORD_SCALE),
  );
  const clearH = Math.max(40 * RECORD_SCALE, mask.highlightHeight * RECORD_SCALE);
  const clearBottom = Math.min(CANVAS_HEIGHT, clearTop + clearH);

  // 1. Gaussian blur top and bottom chat rows while leaving center row unblurred
  if (!cachedBlurCanvas) {
    cachedBlurCanvas = document.createElement("canvas");
    cachedBlurCanvas.width = CANVAS_WIDTH;
    cachedBlurCanvas.height = CANVAS_HEIGHT;
  }
  const bCtx = cachedBlurCanvas.getContext("2d");
  if (bCtx) {
    bCtx.save();
    bCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    bCtx.fillStyle = "#FFFFFF";
    bCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const blurPx = Math.max(4, Math.min(20, mask.blurRadius || 10));
    bCtx.filter = `blur(${blurPx * RECORD_SCALE}px)`;
    if (isVideo) {
      drawVideoCover(bCtx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
    } else {
      drawImageCover(bCtx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
    }
    bCtx.filter = "none";
    bCtx.restore();

    ctx.save();
    ctx.beginPath();
    if (clearTop > 0) {
      ctx.rect(0, 0, CANVAS_WIDTH, clearTop);
    }
    if (clearBottom < CANVAS_HEIGHT) {
      ctx.rect(0, clearBottom, CANVAS_WIDTH, CANVAS_HEIGHT - clearBottom);
    }
    ctx.clip();
    ctx.drawImage(cachedBlurCanvas, 0, 0);
    // Subtle frosted veil so blurred personal chats are 100% unreadable
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  // 2. Crisp Virtual KakaoTalk Chat List Row Overlay over the center window
  if (mask.overrideRow) {
    const rowH = clearBottom - clearTop;
    ctx.save();
    ctx.fillStyle = isTapping ? "#F1F3F5" : "#FFFFFF";
    ctx.fillRect(0, clearTop, CANVAS_WIDTH, rowH);

    // Subtle hairline dividers matching iOS KakaoTalk list rows
    ctx.fillStyle = "rgba(0, 0, 0, 0.045)";
    ctx.fillRect(0, clearTop, CANVAS_WIDTH, 1);
    ctx.fillRect(0, clearBottom - 1, CANVAS_WIDTH, 1);

    // Squircle Avatar (48x48pt -> 96x96px)
    const avatarSize = 48 * RECORD_SCALE;
    const avatarX = 16 * RECORD_SCALE;
    const avatarY = clearTop + (rowH - avatarSize) / 2;
    const avatarR = 18 * RECORD_SCALE;

    ctx.save();
    drawRoundedRectPath(ctx, avatarX, avatarY, avatarSize, avatarSize, avatarR);
    ctx.clip();
    if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
      const iw = avatarImg.naturalWidth;
      const ih = avatarImg.naturalHeight;
      const minSide = Math.min(iw, ih);
      const sx = (iw - minSide) / 2;
      const sy = (ih - minSide) / 2;
      ctx.drawImage(
        avatarImg,
        sx,
        sy,
        minSide,
        minSide,
        avatarX,
        avatarY,
        avatarSize,
        avatarSize,
      );
    } else {
      const grad = ctx.createLinearGradient(0, avatarY, 0, avatarY + avatarSize);
      grad.addColorStop(0, "#A9DCD8");
      grad.addColorStop(1, "#8DCBC8");
      ctx.fillStyle = grad;
      ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
      // White silhouette
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      const cx = avatarX + avatarSize / 2;
      ctx.beginPath();
      ctx.arc(
        cx,
        avatarY + avatarSize * 0.36,
        avatarSize * 0.165,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.beginPath();
      ctx.arc(
        cx,
        avatarY + avatarSize * 0.88,
        avatarSize * 0.31,
        Math.PI,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();

    // Right column: Time & optional Unread Pill
    const rightMargin = 16 * RECORD_SCALE;
    const timeText = (mask.previewTime || lastMsgTime || "").trim();
    const badgeText = (mask.unreadBadge || "").trim();
    let rightColWidth = 10 * RECORD_SCALE;

    if (timeText) {
      ctx.font = `400 ${11.5 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
      ctx.fillStyle = "#9CA3AF";
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText(timeText, CANVAS_WIDTH - rightMargin, clearTop + 14 * RECORD_SCALE);
      rightColWidth = Math.max(rightColWidth, ctx.measureText(timeText).width);
    }

    if (badgeText) {
      ctx.font = `700 ${10.5 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif`;
      const tw = ctx.measureText(badgeText).width;
      const pillH = 18 * RECORD_SCALE;
      const pillW = Math.max(pillH, tw + 11 * RECORD_SCALE);
      const pillX = CANVAS_WIDTH - rightMargin - pillW;
      const pillY = clearTop + 34 * RECORD_SCALE;
      ctx.fillStyle = "#F44D36";
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, pillX + pillW / 2, pillY + pillH / 2 + 0.5 * RECORD_SCALE);
      rightColWidth = Math.max(rightColWidth, pillW);
    }

    // Center text stack: Opponent Name + Last Message Preview
    const textX = avatarX + avatarSize + 12 * RECORD_SCALE;
    const maxTextW = CANVAS_WIDTH - textX - rightMargin - rightColWidth - 10 * RECORD_SCALE;

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `600 ${15 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    ctx.fillStyle = "#111111";
    drawTruncatedText(
      ctx,
      otherName || "김소희",
      textX,
      clearTop + 13 * RECORD_SCALE,
      maxTextW,
    );

    ctx.font = `400 ${13 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    ctx.fillStyle = "#737B84";
    drawTruncatedText(
      ctx,
      mask.previewText || lastMsgText || "메시지를 보냈습니다.",
      textX,
      clearTop + 36 * RECORD_SCALE,
      maxTextW,
    );

    ctx.restore();
  }
}

let cachedTgExtraCanvas: HTMLCanvasElement | null = null;

function drawTelegramVerifiedBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
) {
  ctx.save();
  // Scalloped blue circle matching iOS Telegram verified badge
  const spikes = 8;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.84;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = "#3390EC";
  ctx.fill();

  // Crisp white checkmark
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.36, cy + radius * 0.02);
  ctx.lineTo(cx - radius * 0.08, cy + radius * 0.3);
  ctx.lineTo(cx + radius * 0.4, cy - radius * 0.28);
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = Math.max(2, radius * 0.22);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

export interface TelegramIntroOverlayOptions {
  mask: TelegramIntroMaskConfig;
  mediaTime: number;
  isTapping?: boolean;
  otherName: string;
  verifiedBadge: boolean;
  avatarImg: HTMLImageElement | null;
  lastMsgText: string;
  lastMsgTime: string;
}

export function drawTelegramIntroMaskedFrame(
  ctx: CanvasRenderingContext2D,
  media: HTMLVideoElement | HTMLImageElement,
  options: TelegramIntroOverlayOptions | null,
) {
  const isVideo = media instanceof HTMLVideoElement;
  if (isVideo) {
    drawVideoCover(ctx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
  } else {
    drawImageCover(ctx, media, CANVAS_WIDTH, CANVAS_HEIGHT, false);
  }

  if (!options) return;
  const {
    mask,
    mediaTime,
    isTapping = false,
    otherName,
    verifiedBadge,
    avatarImg,
    lastMsgText,
    lastMsgTime,
  } = options;

  if (
    !mask.enabled ||
    mediaTime < mask.listStart ||
    mediaTime > mask.listEnd + 0.05
  ) {
    return;
  }

  const clearTop = Math.max(
    80 * RECORD_SCALE,
    Math.min(CANVAS_HEIGHT - 160 * RECORD_SCALE, mask.rowY * RECORD_SCALE),
  );
  const rowH = Math.max(52 * RECORD_SCALE, mask.rowHeight * RECORD_SCALE);
  const clearBottom = Math.min(CANVAS_HEIGHT - 80 * RECORD_SCALE, clearTop + rowH);
  const bottomSafeY = 746 * RECORD_SCALE;

  // 1. Paint Row 1 (Crisp Main Chat Room matching iOS Telegram list)
  const avatarSize = Math.min(56 * RECORD_SCALE, rowH - 14 * RECORD_SCALE);
  const avatarX = 12 * RECORD_SCALE;
  const avatarY = clearTop + (rowH - avatarSize) / 2;
  const textX = avatarX + avatarSize + 11 * RECORD_SCALE;
  const rightMargin = 14 * RECORD_SCALE;

  ctx.save();
  ctx.fillStyle = isTapping ? "#F2F2F7" : "#FFFFFF";
  ctx.fillRect(0, clearTop, CANVAS_WIDTH, rowH);

  // Subtle top hairline only when moved from default edge, and iOS bottom inset hairline
  ctx.fillStyle = "rgba(60, 60, 67, 0.14)";
  ctx.fillRect(textX, clearBottom - 1, CANVAS_WIDTH - textX, 1);

  // Circular Avatar
  ctx.save();
  ctx.beginPath();
  ctx.arc(
    avatarX + avatarSize / 2,
    avatarY + avatarSize / 2,
    avatarSize / 2,
    0,
    Math.PI * 2,
  );
  ctx.clip();
  if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
    const iw = avatarImg.naturalWidth;
    const ih = avatarImg.naturalHeight;
    const minSide = Math.min(iw, ih);
    const sx = (iw - minSide) / 2;
    const sy = (ih - minSide) / 2;
    ctx.drawImage(
      avatarImg,
      sx,
      sy,
      minSide,
      minSide,
      avatarX,
      avatarY,
      avatarSize,
      avatarSize,
    );
  } else {
    const grad = ctx.createLinearGradient(0, avatarY, 0, avatarY + avatarSize);
    grad.addColorStop(0, "#64B5F6");
    grad.addColorStop(1, "#3390EC");
    ctx.fillStyle = grad;
    ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
    const initial = (mask.mainTitle || otherName || "김")
      .replace(/^[^\p{L}\p{N}]+/u, "")
      .slice(0, 1) || "김";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `700 ${21 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      initial,
      avatarX + avatarSize / 2,
      avatarY + avatarSize / 2 + 1 * RECORD_SCALE,
    );
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(
    avatarX + avatarSize / 2,
    avatarY + avatarSize / 2,
    avatarSize / 2,
    0,
    Math.PI * 2,
  );
  ctx.strokeStyle = "rgba(0, 0, 0, 0.06)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Right-aligned Time/Date
  const timeText = (mask.mainTime || lastMsgTime || "03/10").trim();
  let timeWidth = 0;
  if (timeText) {
    ctx.font = `400 ${13.5 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    ctx.fillStyle = "#8E8E93";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(timeText, CANVAS_WIDTH - rightMargin, clearTop + 13 * RECORD_SCALE);
    timeWidth = ctx.measureText(timeText).width;
  }

  // Title + Optional Blue Verified Badge
  const showBadge = mask.showVerifiedBadge ?? verifiedBadge;
  const badgeReserve = showBadge ? 22 * RECORD_SCALE : 0;
  const titleText = (mask.mainTitle || otherName || "김부장·12/10 105팀 예약중").trim();
  const maxTitleW = Math.max(
    60 * RECORD_SCALE,
    CANVAS_WIDTH - textX - rightMargin - timeWidth - 12 * RECORD_SCALE - badgeReserve,
  );

  ctx.font = `600 ${15.5 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
  ctx.fillStyle = "#000000";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const titleY = clearTop + 11 * RECORD_SCALE;
  drawTruncatedText(ctx, titleText, textX, titleY, maxTitleW);

  if (showBadge) {
    const measuredTitleW = Math.min(ctx.measureText(titleText).width, maxTitleW);
    const badgeRadius = 7.5 * RECORD_SCALE;
    drawTelegramVerifiedBadge(
      ctx,
      textX + measuredTitleW + badgeRadius + 5 * RECORD_SCALE,
      titleY + 9 * RECORD_SCALE,
      badgeRadius,
    );
  }

  // Message Preview Line
  const previewText = (mask.mainPreviewText || lastMsgText || "네 알겠습니다.").trim();
  ctx.font = `400 ${14 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
  ctx.fillStyle = "#8E8E93";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  drawTruncatedText(
    ctx,
    previewText,
    textX,
    clearTop + 34 * RECORD_SCALE,
    CANVAS_WIDTH - textX - rightMargin - 8 * RECORD_SCALE,
  );
  ctx.restore();

  // 2. Extra Blurred Chat Rows below Row 1 (protecting bottom tab bar at y = 746)
  const extraCount = Math.max(
    0,
    Math.min(mask.extraChats.length, Math.round(mask.extraRowCount || 0)),
  );
  if (extraCount > 0 && clearBottom < bottomSafeY) {
    // Solid opaque white background over the lower chat list region so video noise won't peek through
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, clearBottom, CANVAS_WIDTH, bottomSafeY - clearBottom);
    ctx.restore();

    if (!cachedTgExtraCanvas) {
      cachedTgExtraCanvas = document.createElement("canvas");
      cachedTgExtraCanvas.width = CANVAS_WIDTH;
      cachedTgExtraCanvas.height = CANVAS_HEIGHT;
    }
    const eCtx = cachedTgExtraCanvas.getContext("2d");
    if (eCtx) {
      eCtx.save();
      eCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      // Fill full white before drawing rows so Gaussian blur never bleeds dark/transparent edges
      eCtx.fillStyle = "#FFFFFF";
      eCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      const extraRowH = 70 * RECORD_SCALE;
      const exAvatarSize = 54 * RECORD_SCALE;
      const exAvatarX = 12 * RECORD_SCALE;
      const exTextX = exAvatarX + exAvatarSize + 11 * RECORD_SCALE;

      for (let i = 0; i < extraCount; i++) {
        const row = mask.extraChats[i];
        const y0 = clearBottom + i * extraRowH;
        if (y0 >= bottomSafeY) break;

        const exAvatarY = y0 + (extraRowH - exAvatarSize) / 2;

        // Colored circular avatar with initial
        eCtx.save();
        eCtx.beginPath();
        eCtx.arc(
          exAvatarX + exAvatarSize / 2,
          exAvatarY + exAvatarSize / 2,
          exAvatarSize / 2,
          0,
          Math.PI * 2,
        );
        eCtx.fillStyle = row.avatarColor || "#5B9BD5";
        eCtx.fill();

        const exInitial = (row.name || "채")
          .replace(/^[^\p{L}\p{N}]+/u, "")
          .slice(0, 1) || "채";
        eCtx.fillStyle = "#FFFFFF";
        eCtx.font = `700 ${19 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
        eCtx.textAlign = "center";
        eCtx.textBaseline = "middle";
        eCtx.fillText(
          exInitial,
          exAvatarX + exAvatarSize / 2,
          exAvatarY + exAvatarSize / 2 + 1 * RECORD_SCALE,
        );
        eCtx.restore();

        // Time
        let exTimeW = 0;
        if (row.time) {
          eCtx.font = `400 ${13 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif`;
          eCtx.fillStyle = "#8E8E93";
          eCtx.textAlign = "right";
          eCtx.textBaseline = "top";
          eCtx.fillText(
            row.time,
            CANVAS_WIDTH - rightMargin,
            y0 + 13 * RECORD_SCALE,
          );
          exTimeW = eCtx.measureText(row.time).width;
        }

        // Unread Badge
        const badgeText = (row.unreadCount || "").trim();
        let badgeW = 0;
        if (badgeText) {
          eCtx.font = `600 ${12 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, sans-serif`;
          const tw = eCtx.measureText(badgeText).width;
          const pillH = 20 * RECORD_SCALE;
          const pillW = Math.max(pillH, tw + 12 * RECORD_SCALE);
          const pillX = CANVAS_WIDTH - rightMargin - pillW;
          const pillY = y0 + 35 * RECORD_SCALE;
          eCtx.fillStyle = "#3390EC";
          drawRoundedRectPath(eCtx, pillX, pillY, pillW, pillH, pillH / 2);
          eCtx.fill();
          eCtx.fillStyle = "#FFFFFF";
          eCtx.textAlign = "center";
          eCtx.textBaseline = "middle";
          eCtx.fillText(
            badgeText,
            pillX + pillW / 2,
            pillY + pillH / 2 + 0.5 * RECORD_SCALE,
          );
          badgeW = pillW + 8 * RECORD_SCALE;
        }

        // Title
        eCtx.font = `600 ${15.5 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
        eCtx.fillStyle = "#000000";
        eCtx.textAlign = "left";
        eCtx.textBaseline = "top";
        drawTruncatedText(
          eCtx,
          row.name || "대화방",
          exTextX,
          y0 + 12 * RECORD_SCALE,
          CANVAS_WIDTH - exTextX - rightMargin - exTimeW - 10 * RECORD_SCALE,
        );

        // Message preview
        eCtx.font = `400 ${14 * RECORD_SCALE}px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
        eCtx.fillStyle = "#8E8E93";
        eCtx.textAlign = "left";
        eCtx.textBaseline = "top";
        drawTruncatedText(
          eCtx,
          row.message || "",
          exTextX,
          y0 + 35 * RECORD_SCALE,
          CANVAS_WIDTH - exTextX - rightMargin - badgeW - 6 * RECORD_SCALE,
        );

        // Divider hairline
        eCtx.fillStyle = "rgba(60, 60, 67, 0.14)";
        eCtx.fillRect(exTextX, y0 + extraRowH - 1, CANVAS_WIDTH - exTextX, 1);
      }
      eCtx.restore();

      // Composite extra chat rows into bottom area with Gaussian blur (default 6px)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, clearBottom, CANVAS_WIDTH, bottomSafeY - clearBottom);
      ctx.clip();
      const blurPx = Math.max(0, Math.min(18, mask.blurRadius ?? 6));
      if (blurPx > 0) {
        ctx.filter = `blur(${blurPx * RECORD_SCALE}px)`;
      }
      ctx.drawImage(cachedTgExtraCanvas, 0, 0);
      ctx.filter = "none";
      if (blurPx > 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.fillRect(0, clearBottom, CANVAS_WIDTH, bottomSafeY - clearBottom);
      }
      ctx.restore();

      // Re-draw razor-sharp hairline between Row 1 and blurred rows below
      ctx.save();
      ctx.fillStyle = "rgba(60, 60, 67, 0.14)";
      ctx.fillRect(textX, clearBottom - 1, CANVAS_WIDTH - textX, 1);
      ctx.restore();
    }
  }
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
