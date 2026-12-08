import React from "react";

interface TelegramDoodleBgProps {
  customBackgroundUrl?: string | null;
}

/**
 * Authentic Telegram iOS olive-mint gradient wallpaper with seamless
 * translucent line-art doodle pattern (food, drinks, pets, plants, everyday icons).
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
        background:
          "linear-gradient(158deg, #DCE8CE 0%, #CEE0BC 38%, #C3D6B4 72%, #D1E1C2 100%)",
      }}
    >
      {/* Subtle organic radial light blooms characteristic of Telegram gradient wallpapers */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 20% 22%, rgba(255, 252, 232, 0.45) 0%, transparent 52%), radial-gradient(circle at 82% 76%, rgba(169, 199, 148, 0.35) 0%, transparent 55%)",
        }}
      />

      {/* Seamless SVG Doodle Line-Art Pattern */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.42]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="tg-doodle-tile"
            width="240"
            height="240"
            patternUnits="userSpaceOnUse"
          >
            <g
              fill="none"
              stroke="#5A7D4A"
              strokeWidth="1.45"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.55"
            >
              {/* 1. Coffee Cup with steam */}
              <g transform="translate(18, 16) rotate(-10)">
                <path d="M4 10h16v8a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-8z" />
                <path d="M20 12h2.5a2.5 2.5 0 0 1 0 5H20" />
                <path d="M2 24h20" />
                <path d="M9 5c0-2 1.5-2.5 1.5-4" />
                <path d="M14 5c0-2 1.5-2.5 1.5-4" />
              </g>

              {/* 2. Crescent Moon & Stars */}
              <g transform="translate(76, 18) rotate(12)">
                <path d="M16 4a10 10 0 1 0 10 10 7.5 7.5 0 0 1-10-10z" />
                <path d="M22 3l1 2.5L25.5 6.5 23 7.5 22 10l-1-2.5-2.5-1 2.5-1z" />
              </g>

              {/* 3. Slice of Pizza */}
              <g transform="translate(136, 14) rotate(18)">
                <path d="M12 2L22 22c-6 3-14 3-20 0L12 2z" />
                <path d="M4 19c5 2 11 2 16 0" />
                <circle cx="11" cy="12" r="1.6" />
                <circle cx="15" cy="15" r="1.4" />
                <circle cx="9" cy="16" r="1.2" />
              </g>

              {/* 4. Cat Face */}
              <g transform="translate(190, 20) rotate(-8)">
                <path d="M4 10L6 3l5 4h6l5-4 2 7v5c0 5-4 8-10 8S4 20 4 15v-5z" />
                <circle cx="10" cy="13" r="1" fill="#5A7D4A" />
                <circle cx="18" cy="13" r="1" fill="#5A7D4A" />
                <path d="M13 16l1 1 1-1" />
                <path d="M2 14h3M2 16.5h3M23 14h3M23 16.5h3" />
              </g>

              {/* 5. Botanical Leaf / Monstera */}
              <g transform="translate(26, 76) rotate(22)">
                <path d="M12 24V4" />
                <path d="M12 4C6 6 3 12 5 18c2 3 5 4 7 4s5-1 7-4c2-6-1-12-7-14z" />
                <path d="M12 10l-4-2M12 15l-5-2M12 12l4-2M12 17l5-2" />
              </g>

              {/* 6. Headphones */}
              <g transform="translate(82, 72) rotate(-14)">
                <path d="M4 16v-3a9 9 0 0 1 18 0v3" />
                <rect x="2" y="15" width="4.5" height="8" rx="2" />
                <rect x="19.5" y="15" width="4.5" height="8" rx="2" />
              </g>

              {/* 7. Croissant */}
              <g transform="translate(142, 74) rotate(-6)">
                <path d="M4 16c0-5 5-9 10-9s10 4 10 9c-2 2-5 2-7 0-2 2-4 2-6 0-2 2-5 2-7 0z" />
                <path d="M10 8l1 8M18 8l-1 8M14 7v9" />
              </g>

              {/* 8. Paper Plane (Telegram signature) */}
              <g transform="translate(194, 80) rotate(14)">
                <path d="M22 3L2 12l7 3 10-9-7 11 6 4 4-18z" />
                <path d="M9 15v5l3.5-3" />
              </g>

              {/* 9. Ice Cream Cone */}
              <g transform="translate(16, 134) rotate(-15)">
                <path d="M6 12a6 6 0 0 1 12 0c0 1.5-1 2.5-2.5 2.5h-7C7 14.5 6 13.5 6 12z" />
                <path d="M7.5 14.5L12 26l4.5-11.5" />
                <path d="M9.5 18.5h5M10.8 22h2.4" />
              </g>

              {/* 10. Retro Camera */}
              <g transform="translate(74, 132) rotate(9)">
                <rect x="2" y="7" width="22" height="15" rx="3" />
                <path d="M8 7l2-3h6l2 3" />
                <circle cx="13" cy="14.5" r="4" />
                <circle cx="20" cy="10.5" r="0.8" fill="#5A7D4A" />
              </g>

              {/* 11. Paw Print */}
              <g transform="translate(136, 136) rotate(25)">
                <ellipse cx="12" cy="16" rx="5" ry="4" />
                <circle cx="6" cy="10" r="1.8" />
                <circle cx="10" cy="7.5" r="1.8" />
                <circle cx="14.5" cy="7.5" r="1.8" />
                <circle cx="18" cy="10" r="1.8" />
              </g>

              {/* 12. Cupcake */}
              <g transform="translate(192, 134) rotate(-10)">
                <path d="M5 14h14l-2 9H7l-2-9z" />
                <path d="M4 14c0-3 2.5-5 5-5 1-2.5 5-2.5 6 0 2.5 0 5 2 5 5" />
                <circle cx="12" cy="5.5" r="1.5" />
                <path d="M9 14v9M15 14v9" />
              </g>

              {/* 13. Potted Cactus */}
              <g transform="translate(28, 190) rotate(8)">
                <path d="M7 18h10l-1.2 6H8.2L7 18z" />
                <path d="M12 18V7a2.5 2.5 0 0 1 5 0v3" />
                <path d="M12 14H9a2 2 0 0 1-2-2v-2" />
                <path d="M12 12h3a2 2 0 0 0 2-2" />
              </g>

              {/* 14. Heart & Sparkle */}
              <g transform="translate(88, 192) rotate(-12)">
                <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
                <circle cx="21" cy="5" r="1" />
              </g>

              {/* 15. Sunglasses / Glasses */}
              <g transform="translate(142, 194) rotate(6)">
                <circle cx="6.5" cy="10" r="4.5" />
                <circle cx="18.5" cy="10" r="4.5" />
                <path d="M11 10c1-1 2-1 3 0" />
                <path d="M2 9l2-5M23 9l-2-5" />
              </g>

              {/* 16. Music Note & Small Stars */}
              <g transform="translate(198, 190) rotate(-14)">
                <path d="M9 18V6l10-2v12" />
                <circle cx="6.5" cy="18" r="2.5" />
                <circle cx="16.5" cy="16" r="2.5" />
              </g>

              {/* Micro filler stars & dots for organic density */}
              <circle cx="56" cy="48" r="1.2" fill="#5A7D4A" />
              <circle cx="122" cy="54" r="1" fill="#5A7D4A" />
              <circle cx="176" cy="60" r="1.2" fill="#5A7D4A" />
              <circle cx="60" cy="116" r="1" fill="#5A7D4A" />
              <circle cx="122" cy="114" r="1.3" fill="#5A7D4A" />
              <circle cx="182" cy="118" r="1" fill="#5A7D4A" />
              <circle cx="58" cy="172" r="1.3" fill="#5A7D4A" />
              <circle cx="124" cy="176" r="1" fill="#5A7D4A" />
              <circle cx="180" cy="178" r="1.2" fill="#5A7D4A" />
              <path d="M226 108l2 2-2 2-2-2z" />
              <path d="M12 108l2 2-2 2-2-2z" />
              <path d="M118 224l2 2-2 2-2-2z" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#tg-doodle-tile)" />
      </svg>
    </div>
  );
};
