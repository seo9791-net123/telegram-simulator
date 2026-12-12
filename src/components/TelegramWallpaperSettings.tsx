import React, { useRef } from "react";
import { Upload, RotateCcw } from "lucide-react";
import { DEFAULT_TELEGRAM_PRESETS, TelegramWallpaperPreset } from "./TelegramWallpaperBg";

interface TelegramWallpaperSettingsProps {
  wallpaperId: string;
  customPresets: Record<string, string>;
  wallpaperZoom: number;
  wallpaperOverlay: number;
  customBackgroundUrl: string | null;
  onChangeWallpaper: (patch: {
    wallpaperId?: string;
    customPresets?: Record<string, string>;
    wallpaperZoom?: number;
    wallpaperOverlay?: number;
    customBackgroundUrl?: string | null;
  }) => void;
}

export const TelegramWallpaperSettings: React.FC<TelegramWallpaperSettingsProps> = ({
  wallpaperId,
  customPresets,
  wallpaperZoom,
  wallpaperOverlay,
  customBackgroundUrl,
  onChangeWallpaper,
}) => {
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const singleSlotInputRef = useRef<HTMLInputElement | null>(null);
  const slotTargetRef = useRef<string | null>(null);

  const handleMultipleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    let processedCount = 0;
    const nextPresets = { ...customPresets };

    files.forEach((file, index) => {
      if (index >= DEFAULT_TELEGRAM_PRESETS.length) return;
      const targetPresetId = DEFAULT_TELEGRAM_PRESETS[index].id;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          nextPresets[targetPresetId] = reader.result;
          processedCount++;
          if (processedCount === Math.min(files.length, DEFAULT_TELEGRAM_PRESETS.length)) {
            onChangeWallpaper({
              customPresets: nextPresets,
              customBackgroundUrl: null,
            });
          }
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleSingleSlotFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = slotTargetRef.current;
    if (!file || !targetId) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChangeWallpaper({
          customPresets: { ...customPresets, [targetId]: reader.result },
          customBackgroundUrl: null,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
    slotTargetRef.current = null;
  };

  const handleResetAllPresets = () => {
    onChangeWallpaper({
      customPresets: {},
      customBackgroundUrl: null,
      wallpaperZoom: 100,
      wallpaperOverlay: 0.22,
    });
  };

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between">
        <label className="text-[12px] font-medium text-slate-600">
          텔레그램 배경화면 프리셋 (10장)
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => multiInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md bg-[#007AFF] px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs hover:bg-[#0066D6]"
          >
            <Upload className="h-3 w-3" />
            <span>프리셋 일괄 등록(다중 선택)</span>
          </button>
          <button
            type="button"
            onClick={handleResetAllPresets}
            title="기본 이미지로 초기화"
            className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
        <input
          ref={multiInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleMultipleFiles}
          className="hidden"
        />
        <input
          ref={singleSlotInputRef}
          type="file"
          accept="image/*"
          onChange={handleSingleSlotFile}
          className="hidden"
        />
      </div>

      {/* 5x2 Thumbnail Grid */}
      <div className="grid grid-cols-5 gap-1.5">
        {DEFAULT_TELEGRAM_PRESETS.map((wp) => {
          const isSelected =
            !customBackgroundUrl && (wallpaperId || "wp-1") === wp.id;
          const currentImg = customPresets[wp.id] || wp.defaultUrl;

          return (
            <div key={wp.id} className="relative flex flex-col items-center">
              <button
                type="button"
                onClick={() =>
                  onChangeWallpaper({
                    wallpaperId: wp.id,
                    customBackgroundUrl: null,
                  })
                }
                className={`group relative flex w-full flex-col items-center overflow-hidden rounded-lg border p-1 text-center transition-all ${
                  isSelected
                    ? "border-[#007AFF] ring-2 ring-[#007AFF]/30 bg-blue-50/50"
                    : "border-slate-200 bg-slate-50 hover:border-slate-300"
                }`}
              >
                <div className="relative h-[42px] w-full overflow-hidden rounded-md border border-black/10 bg-slate-200">
                  <img
                    src={currentImg}
                    alt={wp.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <span className="mt-1 w-full truncate text-[10px] font-medium text-slate-700">
                  {wp.name.split(". ")[1] || wp.name}
                </span>
              </button>

              <button
                type="button"
                title="개별 이미지 교체"
                onClick={(e) => {
                  e.stopPropagation();
                  slotTargetRef.current = wp.id;
                  singleSlotInputRef.current?.click();
                }}
                className="absolute top-1.5 right-1.5 z-10 rounded bg-black/60 px-1 py-0.5 text-[9px] font-bold text-white opacity-0 transition-opacity hover:bg-black/80 group-hover:opacity-100"
              >
                교체
              </button>
            </div>
          );
        })}
      </div>

      {/* Tiling Zoom Scale Slider (70% ~ 130%) */}
      <div className="pt-2">
        <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-600">
          <span>배경 패턴 크기 (배율)</span>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold tabular-nums text-slate-800">
              {wallpaperZoom}%
            </span>
            {wallpaperZoom !== 100 && (
              <button
                type="button"
                onClick={() => onChangeWallpaper({ wallpaperZoom: 100 })}
                className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-slate-100"
              >
                원본(100%)
              </button>
            )}
          </div>
        </div>
        <input
          type="range"
          min={70}
          max={130}
          step={1}
          value={Math.max(70, Math.min(130, wallpaperZoom))}
          onChange={(e) =>
            onChangeWallpaper({ wallpaperZoom: Number(e.target.value) })
          }
          className="mt-1.5 w-full accent-[#007AFF]"
        />
        <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
          <span>70% (작게)</span>
          <span>100% (원본 비율)</span>
          <span>130% (크게)</span>
        </div>
      </div>

      {/* Overlay Opacity Slider */}
      <div className="pt-1">
        <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-600">
          <span>배경 오버레이 명암 (가독성 조절)</span>
          <span className="tabular-nums">
            {Math.round(wallpaperOverlay * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0.02}
          max={0.55}
          step={0.02}
          value={wallpaperOverlay}
          onChange={(e) =>
            onChangeWallpaper({ wallpaperOverlay: Number(e.target.value) })
          }
          className="mt-1 w-full accent-[#007AFF]"
        />
      </div>
    </div>
  );
};
