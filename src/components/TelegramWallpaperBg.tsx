import React from "react";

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
  wallpaperZoom?: number; // 50 to 150 (percentage)
  overlayOpacity?: number;
}

export const TelegramWallpaperBg: React.FC<TelegramWallpaperBgProps> = ({
  wallpaperId = "wp-1",
  customBackgroundUrl,
  customPresets = {},
  wallpaperZoom = 100,
  overlayOpacity = 0.22,
}) => {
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

  const zoomPercent = Math.max(50, Math.min(250, wallpaperZoom));

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        backgroundColor: activeTheme === "dark" ? "#18222D" : "#C8DAB8",
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${activeUrl})`,
          backgroundRepeat: "repeat",
          backgroundPosition: "top center",
          backgroundSize: `${zoomPercent}% auto`,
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
