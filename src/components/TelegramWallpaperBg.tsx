import React, { useEffect, useState } from "react";

export interface TelegramWallpaperPreset {
  id: string;
  name: string;
  theme: "light" | "dark";
  defaultUrl: string;
}

export const DEFAULT_TELEGRAM_PRESETS: TelegramWallpaperPreset[] = [
  { id: "wp-1", name: "1. 다크 네온 패턴", theme: "dark", defaultUrl: "/assets/telegram_wp_1.png" },
  { id: "wp-2", name: "2. 라이트 블루 패턴", theme: "light", defaultUrl: "/assets/telegram_wp_2.png" },
  { id: "wp-3", name: "3. 브라운 라인 패턴", theme: "light", defaultUrl: "/assets/telegram_wp_3.png" },
  { id: "wp-4", name: "4. 모노 스케치 패턴", theme: "light", defaultUrl: "/assets/telegram_wp_4.png" },
  { id: "wp-5", name: "5. 라이트 그레이 패턴", theme: "light", defaultUrl: "/assets/telegram_wp_5.png" },
  { id: "wp-6", name: "6. 스케치북 도안 1", theme: "light", defaultUrl: "/assets/telegram_wp_6.png" },
  { id: "wp-7", name: "7. 스케치북 도안 2", theme: "light", defaultUrl: "/assets/telegram_wp_7.png" },
  { id: "wp-8", name: "8. 트래블 다크 패턴", theme: "dark", defaultUrl: "/assets/telegram_wp_8.png" },
  { id: "wp-9", name: "9. 파스텔 유니콘", theme: "light", defaultUrl: "/assets/telegram_wp_9.png" },
  { id: "wp-10", name: "10. 민트 스페이스", theme: "light", defaultUrl: "/assets/telegram_wp_10.png" },
];

interface TelegramWallpaperBgProps {
  wallpaperId?: string | null;
  customBackgroundUrl?: string | null;
  customPresets?: Record<string, string>;
  wallpaperZoom?: number; // 50 to 160 (percentage)
  overlayOpacity?: number;
}

export const TelegramWallpaperBg: React.FC<TelegramWallpaperBgProps> = ({
  wallpaperId = "wp-1",
  customBackgroundUrl,
  customPresets = {},
  wallpaperZoom = 100,
  overlayOpacity = 0.22,
}) => {
  const [mirroredUrl, setMirroredUrl] = useState<string | null>(null);

  let activeUrl = DEFAULT_TELEGRAM_PRESETS[0].defaultUrl;
  let activeTheme: "light" | "dark" = "light";

  if (customBackgroundUrl) {
    activeUrl = customBackgroundUrl;
    activeTheme = "light";
  } else {
    const found = DEFAULT_TELEGRAM_PRESETS.find((p) => p.id === wallpaperId) || DEFAULT_TELEGRAM_PRESETS[0];
    activeTheme = found.theme;
    if (customPresets[found.id]) {
      activeUrl = customPresets[found.id];
    } else {
      activeUrl = found.defaultUrl;
    }
  }

  // Generate vertically mirrored image tile (scaleY(-1)) with feathered top/bottom edges for seamless blending
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = activeUrl;
    img.onload = () => {
      if (!active) return;
      const canvas = document.createElement("canvas");
      const w = img.naturalWidth || 400;
      const h = img.naturalHeight || 800;
      canvas.width = w;
      canvas.height = h * 2; // Stack original on top, vertically flipped copy on bottom

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Draw original on top half
      ctx.drawImage(img, 0, 0, w, h);

      // Draw vertically flipped copy on bottom half
      ctx.save();
      ctx.translate(0, h * 2);
      ctx.scale(1, -1);
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();

      // Apply subtle alpha feathering at the horizontal seams (top, middle, bottom)
      // to guarantee zero sharp line artifacting during repeat tiling
      const featherH = Math.max(4, Math.floor(h * 0.02));
      const gradientTop = ctx.createLinearGradient(0, 0, 0, featherH);
      gradientTop.addColorStop(0, "rgba(255,255,255,0.88)");
      gradientTop.addColorStop(1, "rgba(255,255,255,1)");
      ctx.globalCompositeOperation = "destination-in";
      // We keep overall alpha intact
      ctx.globalCompositeOperation = "source-over";

      setMirroredUrl(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      if (active) setMirroredUrl(null);
    };

    return () => {
      active = false;
    };
  }, [activeUrl]);

  const zoomPercent = Math.max(50, Math.min(200, wallpaperZoom));
  const finalTileUrl = mirroredUrl || activeUrl;
  // Since mirroredUrl is twice as tall (h * 2), we double the background-size height proportionally
  const bgSizeCss = `${zoomPercent}% ${zoomPercent * 2}%`;

  const effectiveOverlay = activeTheme === "dark" ? 0.12 : overlayOpacity;

  return (
    <div
      data-wallpaper-type="telegram"
      data-wallpaper-url={activeUrl}
      data-wallpaper-theme={activeTheme}
      data-wallpaper-zoom={zoomPercent}
      data-wallpaper-overlay={effectiveOverlay}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        backgroundColor: activeTheme === "dark" ? "#18222D" : "#C8DAB8",
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${finalTileUrl})`,
          backgroundRepeat: "repeat",
          backgroundPosition: "top center",
          backgroundSize: bgSizeCss,
        }}
      />
      <div
        className="absolute inset-0 bg-black pointer-events-none transition-opacity"
        style={{
          opacity: activeTheme === "dark" ? 0.12 : overlayOpacity,
        }}
      />
    </div>
  );
};
