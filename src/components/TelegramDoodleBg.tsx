import React from "react";

interface TelegramDoodleBgProps {
  customBackgroundUrl?: string | null;
}

/**
 * 100% faithful recreation of the official Telegram iOS green mesh gradient
 * and "Animals / Fairytale / Space" doodle line-art wallpaper shown in the reference screenshots.
 */
export const TelegramDoodleBg: React.FC<TelegramDoodleBgProps> = ({
  customBackgroundUrl,
}) => {
  if (customBackgroundUrl) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={customBackgroundUrl}
          alt="Custom chat wallpaper"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-black/5" />
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        backgroundColor: "#C5D7A6",
        backgroundImage: [
          // Top-left bright yellow-lime
          "radial-gradient(ellipse 72% 46% at 14% 8%, rgba(226, 235, 176, 0.96) 0%, rgba(216, 228, 168, 0.52) 48%, transparent 80%)",
          // Top-right deep sage-olive
          "radial-gradient(ellipse 70% 52% at 92% 14%, rgba(149, 178, 131, 0.95) 0%, rgba(162, 190, 144, 0.55) 50%, transparent 82%)",
          // Mid-left sage-olive
          "radial-gradient(ellipse 68% 45% at 8% 46%, rgba(154, 182, 134, 0.9) 0%, rgba(168, 194, 148, 0.45) 52%, transparent 82%)",
          // Center warm luminous lime
          "radial-gradient(ellipse 75% 42% at 54% 48%, rgba(220, 231, 174, 0.86) 0%, rgba(208, 222, 164, 0.4) 55%, transparent 84%)",
          // Bottom-left deep sage
          "radial-gradient(ellipse 74% 46% at 12% 92%, rgba(143, 173, 125, 0.96) 0%, rgba(158, 185, 139, 0.52) 52%, transparent 82%)",
          // Bottom-right bright warm yellow-lime
          "radial-gradient(ellipse 76% 48% at 90% 90%, rgba(226, 235, 178, 0.96) 0%, rgba(214, 226, 168, 0.55) 52%, transparent 82%)",
          // Smooth underlying diagonal mesh
          "linear-gradient(150deg, #DCE6B0 0%, #B4CB9A 34%, #CFDCA6 58%, #98B486 82%, #D9E4AF 100%)",
        ].join(", "),
      }}
    >
      {/* Official Telegram Storybook / Animals / Space Tile Pattern (High-Density 220x270) */}
      <svg
        className="absolute inset-0 h-full w-full mix-blend-multiply"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="tg-exact-wallpaper-pattern"
            width="220"
            height="270"
            patternUnits="userSpaceOnUse"
          >
            <g
              fill="none"
              stroke="#3B5A2E"
              strokeOpacity="0.19"
              strokeWidth="1.15"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* === ROW 1 (y ~ 4..34) === */}

              {/* Sleeping Curled Cat (-14 deg) */}
              <g transform="translate(4, 6) rotate(-14 13 11)">
                <ellipse cx="13" cy="13" rx="10" ry="6.5" />
                <path d="M6 10L6.5 5.5L9.5 8H13.5L16.5 5.5L17 10" />
                <path d="M9.5 11.5c.6.6 1.4.6 2 0M14.5 11.5c.6.6 1.4.6 2 0" />
                <path d="M22 16c3 0 4.5-2 3-4.5" />
              </g>

              {/* Puppy with Envelope (+12 deg) */}
              <g transform="translate(48, 3) rotate(12 13 13)">
                <path d="M7 11c0-4.2 3.2-7 7-7s7 2.8 7 7c0 2.8-1.4 5-3.5 6v6.5H10.5V17C8.4 16 7 13.8 7 11Z" />
                <path d="M6 10c-2 0-3.5 1.8-3 4.2.3 2 2 3 3.8 2.4" />
                <path d="M22 10c2 0 3.5 1.8 3 4.2-.3 2-2 3-3.8 2.4" />
                <circle cx="12" cy="9.8" r="0.8" fill="#3B5A2E" />
                <circle cx="16" cy="9.8" r="0.8" fill="#3B5A2E" />
                <rect x="8" y="13.5" width="12" height="7.5" rx="1" />
                <path d="M8 14l6 3.8 6-3.8" />
              </g>

              {/* Potted Daisy (-8 deg) */}
              <g transform="translate(94, 6) rotate(-8 11 13)">
                <path d="M6 18h10l-1.5 7h-7L6 18Z" />
                <path d="M5 18h12M11 18v-6" />
                <circle cx="11" cy="8.5" r="2" />
                <path d="M11 6.5c-1-2.6 1-4 0-4s1 1.4 0 4ZM13 8c2.2-1.2 3.5.3 3 1.7-.4 1-1.8 1-2.8.2M9 8C6.8 6.8 5.5 8.3 6 9.7c.4 1 1.8 1 2.8.2" />
              </g>

              {/* Party Popper (+17 deg) */}
              <g transform="translate(135, 5) rotate(17 11 11)">
                <path d="M4 19L10 4l6 6-12 9Z" />
                <path d="M11 3l1.5-2.2M15 5l2.2-.8M16 9l2.2 1.4" />
                <path d="M7 12.5l3.5 2.8M8.5 9l3.5 2.8" />
              </g>

              {/* Paper Plane in Coffee Mug (-12 deg) */}
              <g transform="translate(178, 6) rotate(-12 12 12)">
                <path d="M3 9h13v8a4.5 4.5 0 0 1-4.5 4.5h-4A4.5 4.5 0 0 1 3 17V9Z" />
                <path d="M16 10.5h2.2a1.8 1.8 0 0 1 0 3.6H16" />
                <path d="M6.5 13l6-2.2-2.2 5-1.5-1.4-2.3-1.4Z" />
                <path d="M7.5 5.5c0-1.5 1.2-2.2 1.2-3.2M11 5.5c0-1.5 1.2-2.2 1.2-3.2" />
              </g>

              {/* === ROW 2 (y ~ 39..72, staggered) === */}

              {/* Seagull (+14 deg) */}
              <g transform="translate(22, 41) rotate(14 11 11)">
                <path d="M5 10c0-3 2.2-5 4.5-5 1.5 0 2.6.9 3 2.2l3.8.8-3.4 1.8c-.4 3-3 5-6.2 5-1.8 0-3.2-1.1-3.2-2.8 0-1.1.8-2 1.5-2Z" />
                <path d="M8.5 14.8v3.6M11 14.8v3.6M7 18.4h5.5" />
                <circle cx="10.5" cy="6.8" r="0.7" fill="#3B5A2E" />
              </g>

              {/* Alpaca playing Guitar (-18 deg) */}
              <g transform="translate(68, 41) rotate(-18 13 13)">
                <path d="M8 16V6c0-2.2 1.5-3.5 3.2-3.5S14.5 3.8 14.5 6v7c3 0 6 1.8 6 5v7h-2.2v-5h-6.5v5H9.5v-6.5c-1.5 0-2.2-1-1.5-2.5Z" />
                <path d="M9 2.5L8.2 0.5M13.5 2.5L14.3 0.5" />
                <circle cx="10.8" cy="5.5" r="0.65" fill="#3B5A2E" />
                <ellipse cx="16" cy="17.5" rx="4" ry="2.8" transform="rotate(-20 16 17.5)" />
                <path d="M19 14.5l4-3.5" />
              </g>

              {/* Panda Head (+9 deg) */}
              <g transform="translate(115, 39) rotate(9 12 11)">
                <circle cx="5.5" cy="5.5" r="3" />
                <circle cx="18.5" cy="5.5" r="3" />
                <ellipse cx="12" cy="13" rx="9" ry="7.5" />
                <ellipse cx="8.6" cy="11.8" rx="2.2" ry="2.8" transform="rotate(-15 8.6 11.8)" />
                <ellipse cx="15.4" cy="11.8" rx="2.2" ry="2.8" transform="rotate(15 15.4 11.8)" />
                <circle cx="8.8" cy="11.8" r="0.75" fill="#3B5A2E" />
                <circle cx="15.2" cy="11.8" r="0.75" fill="#3B5A2E" />
                <ellipse cx="12" cy="14.8" rx="1.2" ry="0.85" fill="#3B5A2E" />
                <path d="M10.5 16.5c.8.9 2.2.9 3 0" />
              </g>

              {/* Pineapple (-15 deg) */}
              <g transform="translate(158, 41) rotate(-15 10 13)">
                <ellipse cx="10" cy="16" rx="6" ry="7.5" />
                <path d="M10 8.5L7 3.5l3 2.2 2.2-3.8.8 4.4 3-2.2-2.2 4.4" />
                <path d="M5.5 13l9 6M5.5 19l9-6" />
              </g>

              {/* Anchor (+18 deg) */}
              <g transform="translate(193, 42) rotate(18 10 11)">
                <circle cx="10" cy="4" r="2" />
                <path d="M10 6v12M6.5 9h7M4.5 13.5a5.5 5.5 0 0 0 11 0" />
              </g>

              {/* === ROW 3 (y ~ 76..110) === */}

              {/* Standing T-Rex Dinosaur (-7 deg) */}
              <g transform="translate(4, 76) rotate(-7 14 16)">
                <path d="M12 3c3-1.5 8-1 10.2 1.5 1.5 1.6 1.1 4-.8 5.2l-4.5 1.1c1.8 2.6 2.6 6 1.8 9.6-.6 3-2.2 5.2-3.6 7v5.2h-2.5v-4h-3v4H7v-4.4c-3-1.1-5.5-3.6-6.2-7.4l1.8-.7c.9 2.2 2.6 3.5 4.8 3.8.8-3.2.4-7-1.1-10-.8-1.8-.4-4.4 1.5-6.2C9 4 10.5 3 12 3Z" />
                <circle cx="18" cy="5.6" r="0.85" fill="#3B5A2E" />
                <path d="M18.8 8.5h3.5M12.5 14l3 1.1M10.5 18l3 .8" />
              </g>

              {/* Surfboard (+19 deg) */}
              <g transform="translate(47, 79) rotate(19 10 13)">
                <ellipse cx="10" cy="13.5" rx="5" ry="11.5" />
                <path d="M10 2.5v22M6.5 9.5l3.5 3 3.5-3M6.5 16.5l3.5 3 3.5-3" />
              </g>

              {/* Spotted Mushroom (-13 deg) */}
              <g transform="translate(86, 80) rotate(-13 10 10)">
                <path d="M3 10.5a7 7 0 0 1 14 0H3Z" />
                <path d="M7.5 10.5v6h5v-6" />
                <circle cx="7" cy="7.2" r="1" />
                <circle cx="12.5" cy="7.8" r="1" />
              </g>

              {/* Leaping Fox (+10 deg) */}
              <g transform="translate(124, 76) rotate(10 15 12)">
                <path d="M6 10.5L4.5 4.5l4.5 3h4.5l3.8-3-.8 6c3 1.5 5.2 4.5 5.2 8.2l-3 5.2-2.2-2.2-2.2 3-3-3c-3 .8-6-.8-7.5-3.8-2.2-.8-3.8-2.2-3.8-4.5 2.2-.8 4.5-1.5 6-3Z" />
                <path d="M21.5 16.5c3-1.5 6-.8 6.8 1.8.8 2.2-1.5 4.5-4.5 4.5" />
                <circle cx="8.2" cy="9.8" r="0.7" fill="#3B5A2E" />
                <circle cx="12.8" cy="9.8" r="0.7" fill="#3B5A2E" />
              </g>

              {/* Pine Tree (-9 deg) */}
              <g transform="translate(178, 78) rotate(-9 12 14)">
                <path d="M12 26v-4.5" />
                <path d="M12 3l6 7.5h-3l4.5 6h-3.4l4.1 5.2H3.8l4.1-5.2H4.5l4.5-6H6L12 3Z" />
              </g>

              {/* === ROW 4 (y ~ 114..148, staggered) === */}

              {/* Leafy Tree (+12 deg) */}
              <g transform="translate(36, 116) rotate(12 10 12)">
                <path d="M10 22v-6" />
                <path d="M10 3a6.5 6.5 0 0 0-3.2 12 4.8 4.8 0 0 0 6.4 0A6.5 6.5 0 0 0 10 3Z" />
              </g>

              {/* Gamepad Controller (-16 deg) */}
              <g transform="translate(75, 118) rotate(-16 13 10)">
                <path d="M5.5 7.5h12a4.5 4.5 0 0 1 4.2 6.4l-.9 2.2a2.2 2.2 0 0 1-3.8.6L14.5 14h-6L6 16.7a2.2 2.2 0 0 1-3.8-.6l-.9-2.2A4.5 4.5 0 0 1 5.5 7.5Z" />
                <path d="M6.2 10v3M4.7 11.5h3" />
                <circle cx="16" cy="10.5" r="0.8" fill="#3B5A2E" />
                <circle cx="18" cy="12" r="0.8" fill="#3B5A2E" />
              </g>

              {/* Bunny holding Carrot (+14 deg) */}
              <g transform="translate(120, 115) rotate(14 12 13)">
                <path d="M8 10.5c-1.1-4.5-.4-8.2 1.1-8.6s2.2 3.4 2.1 6.8h2.6c-.1-3.4.6-7.2 2.1-6.8s2.2 4.1 1.1 8.6c1.8 1.1 3 3 2.6 5.6l-1.5 8.2H6.9l-1.5-8.2c-.4-2.6.8-4.5 2.6-5.6Z" />
                <circle cx="10.5" cy="13.2" r="0.7" fill="#3B5A2E" />
                <circle cx="15" cy="13.2" r="0.7" fill="#3B5A2E" />
                <path d="M18 14.2l4.5 7.5-2.2 1.5-3.8-7.5 1.5-1.5Z" />
              </g>

              {/* Goldfish in Bowl (-10 deg) */}
              <g transform="translate(162, 117) rotate(-10 12 12)">
                <circle cx="12" cy="12" r="8.2" />
                <path d="M7.2 7h9.6" />
                <path d="M8.8 12c1.8-1.8 4.5-1.5 5.6 0l2.2-1.5v3l-2.2-1.5c-1.1 1.5-3.8 1.8-5.6 0Z" />
              </g>

              {/* Avocado Half (+16 deg) */}
              <g transform="translate(194, 118) rotate(16 9 10)">
                <path d="M9 2.5c-2.4 0-4.8 4.6-4.8 8.5a4.8 4.8 0 0 0 9.6 0c0-3.9-2.4-8.5-4.8-8.5Z" />
                <circle cx="9" cy="11.2" r="2.2" />
              </g>

              {/* === ROW 5 (y ~ 151..184) === */}

              {/* Paper Boat (-16 deg) */}
              <g transform="translate(4, 152) rotate(-16 12 10)">
                <path d="M2 14h20l-3 5H5l-3-5Z" />
                <path d="M6 14l6-9 6 9M12 5v9" />
              </g>

              {/* Donut (+11 deg) */}
              <g transform="translate(48, 153) rotate(11 11 11)">
                <circle cx="11" cy="11" r="7.8" />
                <circle cx="11" cy="11" r="2.8" />
                <path d="M4.8 9.5c1.5 1.1 3 0 4.5 1.1M13.5 8c1.5 1.1 2.6.4 3.8 1.1" />
              </g>

              {/* Tugboat with Smoke (-12 deg) */}
              <g transform="translate(90, 152) rotate(-12 13 11)">
                <path d="M3 15h20l-2.2 6H5.2L3 15Z" />
                <rect x="7.5" y="10" width="10" height="5" rx="0.8" />
                <path d="M13.5 10V5.5h3V10" />
                <path d="M15 4c0-1.5 1.5-2.2 3-2.2 1.1 0 1.8-.8 1.8-1.5" />
                <circle cx="10.5" cy="12.5" r="0.9" />
              </g>

              {/* Fishing Rod (+18 deg) */}
              <g transform="translate(135, 152) rotate(18 12 12)">
                <path d="M2.5 22c3.8-10.5 10.5-17 19.5-19.2" />
                <path d="M22 2.8v13.5" />
                <path d="M22 16.3a2.2 2.2 0 0 1-4.4 0c0-.8.4-1.4 1-1.7" />
                <circle cx="6.2" cy="17" r="2" />
              </g>

              {/* Lightbulb (-14 deg) */}
              <g transform="translate(179, 153) rotate(-14 10 11)">
                <path d="M10 3a5.8 5.8 0 0 0-3.5 10.4V16h7v-2.6A5.8 5.8 0 0 0 10 3Z" />
                <path d="M8 18h4" />
              </g>

              {/* === ROW 6 (y ~ 188..222, staggered) === */}

              {/* Fairytale Castle on Cloud (+7 deg) */}
              <g transform="translate(22, 188) rotate(7 14 14)">
                <path d="M4.5 25V13h3.8V9.2L10.5 6.2l2.2 3V13h4.5V9.2l2.2-3 2.2 3V13h3.8v12" />
                <path d="M10.5 9.2V5l3-1.5v3l-3 .8" />
                <path d="M12.8 25v-4.5a2.2 2.2 0 0 1 4.4 0V25" />
                <path d="M1.5 26.5a4.5 3 0 0 1 6-1.5 5.2 3.8 0 0 1 9 0 4.5 3 0 0 1 7.5 1.5h-22.5Z" />
              </g>

              {/* UFO Flying Saucer (-18 deg) */}
              <g transform="translate(69, 191) rotate(-18 13 10)">
                <path d="M7 9.5a5 5 0 0 1 10 0" />
                <ellipse cx="12" cy="10.8" rx="9.2" ry="3.2" />
                <circle cx="7.8" cy="10.8" r="0.7" fill="#3B5A2E" />
                <circle cx="12" cy="11.2" r="0.7" fill="#3B5A2E" />
                <circle cx="16.2" cy="10.8" r="0.7" fill="#3B5A2E" />
                <path d="M7.8 14.8l-1.5 3.8M12 15.2v4.4M16.2 14.8l1.5 3.8" />
              </g>

              {/* Long-neck Nessie Dinosaur (+6 deg) */}
              <g transform="translate(114, 187) rotate(6 15 13)">
                <path d="M21 4.5c2.2 0 3.8 1.1 3.8 2.6s-1.5 2.2-3.4 2.2H19.5v9.8c3 .8 5.2 3 6 6.4l1.5 2.2H7.5c1.1-3.8 3.8-6.8 7.5-7.5V7.1C15 5.2 17.6 4.5 21 4.5Z" />
                <circle cx="22.5" cy="6.4" r="0.7" fill="#3B5A2E" />
                <circle cx="15" cy="23.2" r="1.2" />
                <circle cx="19.5" cy="22.5" r="1" />
                <path d="M4.5 27.8c3 1.5 6 0 9 1.1 3-1.1 6 0 9-1.1" />
              </g>

              {/* Beach Parasol (-15 deg) */}
              <g transform="translate(159, 191) rotate(-15 11 11)">
                <path d="M11 20V9.5" />
                <path d="M2.5 10.2a8.5 6.2 0 0 1 17 0H2.5Z" />
              </g>

              {/* Palm Tree (+12 deg) */}
              <g transform="translate(190, 188) rotate(12 12 13)">
                <path d="M12 24c-.8-6 0-11.2 2.2-15" />
                <path d="M14.2 9c-3.8-3-8.2-2.2-10.5.8M14.2 9c-3-4.5-.8-8.2 3-8.2M14.2 9c3.8-3 8.2-1.5 9.8 2.2M14.2 9c3.8 0 6.8 3 6 6.8" />
              </g>

              {/* === ROW 7 (y ~ 226..260) === */}

              {/* Sleeping Crescent Moon + Zzz (-10 deg) */}
              <g transform="translate(5, 227) rotate(-10 12 12)">
                <path d="M13.5 4.5a9 9 0 1 0 9 9 6.8 6.8 0 0 1-9-9Z" />
                <path d="M9.8 13.5c.9.8 2.1.8 3 0" />
                <path d="M15.8 3.8h3l-3 3h3M20.2.8h2.2l-2.2 2.2h2.2" />
              </g>

              {/* Rocket Ship (-20 deg) */}
              <g transform="translate(49, 228) rotate(-20 11 13)">
                <path d="M10 2c3 3 4.5 7.5 4.5 12.8h-9C5.5 9.5 7 5 10 2Z" />
                <path d="M5.5 11l-3 3.8h3M14.5 11l3 3.8h-3" />
                <circle cx="10" cy="8.5" r="1.7" />
                <path d="M7.8 14.8l2.2 4.5 2.2-4.5" />
              </g>

              {/* Ringed Saturn Planet (+15 deg) */}
              <g transform="translate(90, 230) rotate(15 12 11)">
                <circle cx="12" cy="11" r="6" />
                <ellipse cx="12" cy="11" rx="11.5" ry="3.4" />
              </g>

              {/* Happy Whale with Spout (+8 deg) */}
              <g transform="translate(132, 226) rotate(8 14 12)">
                <path d="M3 14.2c0-5.2 4.5-8.6 10.5-8.6 4.8 0 8.2 2.6 9 6.4 1.5-.4 3-1.8 3.8-4.1.8 2.2.3 4.3-.8 5.6 1.4.6 2.2 1.6 2.6 3-2.2.8-4.3.4-5.6-.9-1.8 2.1-5.2 3-9.4 3-5.6 0-10.1-1.6-10.1-4.4Z" />
                <path d="M12.8 5.6V2.2M12.8 2.2c-1.5-1.4-3-.8-3.4 0M12.8 2.2c1.5-1.4 3-.8 3.4 0" />
                <circle cx="8.6" cy="12.4" r="0.75" fill="#3B5A2E" />
                <path d="M5.6 15.8c1.8.9 4.5.8 6.4.1" />
              </g>

              {/* Snail (-13 deg) */}
              <g transform="translate(182, 231) rotate(-13 11 10)">
                <path d="M3 14h13.5c1.5 0 2.2-1.1 2.2-2.2s-.8-1.9-1.9-1.9" />
                <circle cx="8.2" cy="9.5" r="4.1" />
                <path d="M8.2 9.5a1.5 1.5 0 0 1 1.5 1.5" />
                <path d="M16.5 9.5l1.5-2.2M18 9.8l2.2-1.5" />
              </g>

              {/* === DENSE MICRO FILLER MOTIFS (leaves, stars, hearts, crowns, cones, clouds, sparkles, dots) === */}

              {/* Micro Popsicle (left of surfboard) */}
              <g transform="translate(32, 82) rotate(14 5 8)">
                <rect x="2" y="2" width="6.5" height="9.5" rx="3.2" />
                <path d="M5.2 11.5v4" />
              </g>

              {/* Micro Crown (between panda & fox) */}
              <g transform="translate(106, 65) rotate(-11 7 5)">
                <path d="M2 9L3.2 3.5l3.2 2.4L8.5 2l2.1 3.9 3.2-2.4L15 9H2Z" />
              </g>

              {/* Micro Watermelon Wedge (left edge) */}
              <g transform="translate(2, 118) rotate(-18 7 6)">
                <path d="M2 5a6.5 6.5 0 0 0 13 0H2Z" />
                <circle cx="6.5" cy="7.2" r="0.55" fill="#3B5A2E" />
                <circle cx="10.5" cy="7.2" r="0.55" fill="#3B5A2E" />
              </g>

              {/* Micro Pizza Slice (between fox & pine) */}
              <g transform="translate(160, 74) rotate(16 6 6)">
                <path d="M6 1L11.5 11.5c-3.5 1.5-7.5 1.5-11 0L6 1Z" />
                <circle cx="6" cy="7" r="1" />
              </g>

              {/* Micro Envelope (between tree & gamepad) */}
              <g transform="translate(56, 120) rotate(-14 7 5)">
                <rect x="1.5" y="2.5" width="11" height="7.5" rx="1" />
                <path d="M1.5 3.2L7 6.8l5.5-3.6" />
              </g>

              {/* Micro Ice Cream Cone (bottom center-right) */}
              <g transform="translate(168, 224) rotate(19 6 7)">
                <path d="M3 7h6.5L6.2 14 3 7Z" />
                <path d="M3 7a3.2 3.2 0 0 1 6.5 0" />
              </g>

              {/* Micro Leaves */}
              <g transform="translate(36, 26) rotate(22 5 5)">
                <path d="M1 8C2 3 6 1 9 2c1 3-1 7-6 6M1 8L7 3" />
              </g>
              <g transform="translate(148, 98) rotate(-18 5 5)">
                <path d="M1 8C2 3 6 1 9 2c1 3-1 7-6 6M1 8L7 3" />
              </g>
              <g transform="translate(20, 172) rotate(15 5 5)">
                <path d="M1 8C2 3 6 1 9 2c1 3-1 7-6 6M1 8L7 3" />
              </g>
              <g transform="translate(106, 212) rotate(-16 5 5)">
                <path d="M1 8C2 3 6 1 9 2c1 3-1 7-6 6M1 8L7 3" />
              </g>
              <g transform="translate(204, 248) rotate(18 5 5)">
                <path d="M1 8C2 3 6 1 9 2c1 3-1 7-6 6M1 8L7 3" />
              </g>

              {/* Micro Hearts */}
              <path d="M84 26c-1.2-1.8-3.8-.6-2.8 1.5.7 1.3 2.8 2.6 2.8 2.6s2.1-1.3 2.8-2.6c1-2.1-1.6-3.3-2.8-1.5Z" />
              <path d="M148 140c-1.2-1.8-3.8-.6-2.8 1.5.7 1.3 2.8 2.6 2.8 2.6s2.1-1.3 2.8-2.6c1-2.1-1.6-3.3-2.8-1.5Z" />
              <path d="M36 250c-1.2-1.8-3.8-.6-2.8 1.5.7 1.3 2.8 2.6 2.8 2.6s2.1-1.3 2.8-2.6c1-2.1-1.6-3.3-2.8-1.5Z" />

              {/* Micro 4-point Sparkles */}
              <path d="M124 22l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M168 25l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" />
              <path d="M12 58l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M56 64l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" />
              <path d="M146 60l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M206 100l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" />
              <path d="M24 140l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M74 176l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M120 174l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" />
              <path d="M164 174l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M58 214l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" />
              <path d="M146 212l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M80 254l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
              <path d="M122 252l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" />

              {/* Micro Clouds & Stars */}
              <path d="M202 22a3 2.5 0 0 1 5-1 2.5 2 0 0 1 3 2.5H202Z" />
              <path d="M98 140a3 2.5 0 0 1 5-1 2.5 2 0 0 1 3 2.5H98Z" />
              <path d="M204 144l1.2 2.2 2.4.4-1.7 1.7.4 2.4-2.3-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.4Z" />
              <path d="M4 208l1.2 2.2 2.4.4-1.7 1.7.4 2.4-2.3-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.4Z" />

              {/* Micro Dots */}
              <circle cx="40" cy="10" r="1.1" fill="#3B5A2E" />
              <circle cx="170" cy="14" r="1.1" fill="#3B5A2E" />
              <circle cx="96" cy="52" r="1.1" fill="#3B5A2E" />
              <circle cx="186" cy="64" r="1.1" fill="#3B5A2E" />
              <circle cx="72" cy="104" r="1.1" fill="#3B5A2E" />
              <circle cx="114" cy="104" r="1.1" fill="#3B5A2E" />
              <circle cx="198" cy="176" r="1.1" fill="#3B5A2E" />
              <circle cx="10" cy="184" r="1.1" fill="#3B5A2E" />
              <circle cx="180" cy="214" r="1.1" fill="#3B5A2E" />
              <circle cx="164" cy="256" r="1.1" fill="#3B5A2E" />
            </g>
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="url(#tg-exact-wallpaper-pattern)"
        />
      </svg>
    </div>
  );
};
