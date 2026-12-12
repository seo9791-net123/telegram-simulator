import React, { useEffect, useState } from "react";

export interface TelegramWallpaperPreset {
  id: string;
  name: string;
  theme: "light" | "dark";
  defaultUrl: string;
}

export const DEFAULT_TELEGRAM_PRESETS: TelegramWallpaperPreset[] = [
  { id: "wp-1", name: "1. 그린 두들 패턴", theme: "light", defaultUrl: "/assets/aistudio/image_730e9d75_dd87f1f9.jpg" },
  { id: "wp-2", name: "2. 민트 옐로우 패턴", theme: "light", defaultUrl: "/assets/aistudio/image_e421fda_ab753943.jpg" },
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
  wallpaperZoom?: number; // 70 to 130 (percentage, default 100)
  overlayOpacity?: number;
}

export const TelegramWallpaperBg: React.FC<TelegramWallpaperBgProps> = ({
  wallpaperId = "wp-1",
  customBackgroundUrl,
  customPresets = {},
  wallpaperZoom = 100,
  overlayOpacity = 0.22,
}) => {
  // Natural height/width ratio of the active wallpaper (defaults to 4/3 = 1.333 for 864x1152 presets)
  const [imgRatio, setImgRatio] = useState<number>(1152 / 864);

  let activeUrl = DEFAULT_TELEGRAM_PRESETS[0].defaultUrl;
  let activeTheme: "light" | "dark" = "light";

  if (customBackgroundUrl) {
    activeUrl = customBackgroundUrl;
    activeTheme = "light";
  } else {
    const found =
      DEFAULT_TELEGRAM_PRESETS.find((p) => p.id === wallpaperId) ||
      DEFAULT_TELEGRAM_PRESETS[0];
    activeTheme = found.theme;
    if (customPresets[found.id]) {
      activeUrl = customPresets[found.id];
    } else {
      activeUrl = found.defaultUrl;
    }
  }

  useEffect(() => {
    setImgRatio(1152 / 864);
  }, [activeUrl]);

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const nw = e.currentTarget.naturalWidth;
    const nh = e.currentTarget.naturalHeight;
    if (nw > 0 && nh > 0) {
      setImgRatio(nh / nw);
    }
  };

  const zoomPercent = Math.max(50, Math.min(200, wallpaperZoom));
  const needsSideCols = zoomPercent < 100;
  const estRowHeight = 390 * (zoomPercent / 100) * Math.max(0.3, imgRatio);
  const rowCount = Math.max(
    2,
    Math.min(8, Math.ceil(920 / Math.max(60, estRowHeight))),
  );
  const effectiveOverlay = activeTheme === "dark" ? 0.12 : overlayOpacity;

  const renderColumn = (colKey: string, flipX: boolean) => (
    <div
      key={colKey}
      className="flex shrink-0 flex-col"
      style={{
        width: needsSideCols ? "33.333333%" : "100%",
        marginLeft: flipX && colKey === "right" ? "-0.5px" : undefined,
        marginRight: flipX && colKey === "left" ? "-0.5px" : undefined,
      }}
    >
      {Array.from({ length: rowCount }).map((_, rIdx) => {
        const flipY = rIdx % 2 === 1;
        let transformValue: string | undefined;
        if (flipX && flipY) transformValue = "scale(-1, -1)";
        else if (flipX) transformValue = "scaleX(-1)";
        else if (flipY) transformValue = "scaleY(-1)";

        return (
          <img
            key={`${colKey}-${rIdx}`}
            src={activeUrl}
            alt=""
            referrerPolicy="no-referrer"
            onLoad={colKey === "center" && rIdx === 0 ? handleImgLoad : undefined}
            draggable={false}
            className="block shrink-0 select-none"
            style={{
              width: "100%",
              height: "auto",
              objectFit: "contain",
              marginTop: rIdx > 0 ? "-1px" : undefined,
              transform: transformValue,
              transformOrigin: "center center",
            }}
          />
        );
      })}
    </div>
  );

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
      <div className="pointer-events-none absolute inset-0 flex items-start justify-center overflow-hidden">
        <div
          className="flex shrink-0 flex-row items-start justify-center"
          style={{
            width: `${needsSideCols ? zoomPercent * 3 : zoomPercent}%`,
          }}
        >
          {needsSideCols && renderColumn("left", true)}
          {renderColumn("center", false)}
          {needsSideCols && renderColumn("right", true)}
        </div>
      </div>

      <div
        className="pointer-events-none absolute inset-0 bg-black transition-opacity"
        style={{
          opacity: effectiveOverlay,
        }}
      />
    </div>
  );
};
