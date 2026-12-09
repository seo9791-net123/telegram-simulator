import React from "react";

export interface TelegramWallpaperPreset {
  id: string;
  name: string;
  theme: "light" | "dark";
  imageUrl: string;
}

export const TELEGRAM_WALLPAPER_PRESETS: TelegramWallpaperPreset[] = [
  { id: "wp-1", name: "1. 다크 네온 패턴", theme: "dark", imageUrl: "/assets/telegram_wp_1.png" },
  { id: "wp-2", name: "2. 라이트 블루 패턴", theme: "light", imageUrl: "/assets/telegram_wp_2.png" },
  { id: "wp-3", name: "3. 브라운 라인 패턴", theme: "light", imageUrl: "/assets/telegram_wp_3.png" },
  { id: "wp-4", name: "4. 모노 스케치 패턴", theme: "light", imageUrl: "/assets/telegram_wp_4.png" },
  { id: "wp-5", name: "5. 라이트 그레이 패턴", theme: "light", imageUrl: "/assets/telegram_wp_5.png" },
  { id: "wp-6", name: "6. 스케치북 도안 1", theme: "light", imageUrl: "/assets/telegram_wp_6.png" },
  { id: "wp-7", name: "7. 스케치북 도안 2", theme: "light", imageUrl: "/assets/telegram_wp_7.png" },
  { id: "wp-8", name: "8. 트래블 다크 패턴", theme: "dark", imageUrl: "/assets/telegram_wp_8.png" },
  { id: "wp-9", name: "9. 파스텔 유니콘", theme: "light", imageUrl: "/assets/telegram_wp_9.png" },
  { id: "wp-10", name: "10. 민트 스페이스", theme: "light", imageUrl: "/assets/telegram_wp_10.png" },
];

interface TelegramWallpaperBgProps {
  wallpaperId?: string | null;
  customBackgroundUrl?: string | null;
  overlayOpacity?: number;
}

export const TelegramWallpaperBg: React.FC<TelegramWallpaperBgProps> = ({
  wallpaperId = "wp-1",
  customBackgroundUrl,
  overlayOpacity = 0.22,
}) => {
  const activeUrl = customBackgroundUrl
    ? customBackgroundUrl
    : (TELEGRAM_WALLPAPER_PRESETS.find((p) => p.id === wallpaperId) ||
        TELEGRAM_WALLPAPER_PRESETS[0]).imageUrl;

  const preset = TELEGRAM_WALLPAPER_PRESETS.find((p) => p.id === wallpaperId);
  const isDark = customBackgroundUrl ? false : preset?.theme === "dark";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#18222D]">
      <img
        src={activeUrl}
        alt="Telegram chat wallpaper"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
      <div
        className="absolute inset-0 bg-black pointer-events-none transition-opacity"
        style={{ opacity: isDark ? 0.12 : overlayOpacity }}
      />
    </div>
  );
};
