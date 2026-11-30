/* eslint-disable react-refresh/only-export-components */
import type { AvatarPresetId } from "../../types";

interface PresetDef {
  label: string;
  from: string;
  to: string;
  skin: string;
  hair: string;
  style: "short" | "long" | "bun" | "curly";
  glasses?: boolean;
}

export const PRESET_DEFS: Record<AvatarPresetId, PresetDef> = {
  aurora: { label: "Aurora", from: "#6366f1", to: "#0ea5e9", skin: "#f1c9a5", hair: "#3b2a1e", style: "short" },
  sunset: { label: "Sunset", from: "#f97316", to: "#ec4899", skin: "#e8b287", hair: "#1f2937", style: "long" },
  forest: { label: "Forest", from: "#10b981", to: "#14b8a6", skin: "#c98a5b", hair: "#111827", style: "curly" },
  ocean: { label: "Ocean", from: "#0ea5e9", to: "#2563eb", skin: "#f5d0b0", hair: "#7c3aed", style: "bun" },
  candy: { label: "Candy", from: "#ec4899", to: "#d946ef", skin: "#f7d9c4", hair: "#db2777", style: "long", glasses: true },
  ember: { label: "Ember", from: "#ef4444", to: "#f59e0b", skin: "#b9794a", hair: "#0f172a", style: "short", glasses: true },
  violet: { label: "Violet", from: "#8b5cf6", to: "#6366f1", skin: "#f0c4a0", hair: "#4c1d95", style: "curly" },
  mint: { label: "Mint", from: "#22c55e", to: "#06b6d4", skin: "#d8a06f", hair: "#065f46", style: "bun" },
};

export const PRESET_ORDER: AvatarPresetId[] = [
  "aurora",
  "sunset",
  "forest",
  "ocean",
  "candy",
  "ember",
  "violet",
  "mint",
];

function renderHair(preset: PresetDef) {
  switch (preset.style) {
    case "short":
      return (
        <path
          d="M17 28c0-9 7-15 15-15s15 6 15 15c0 0-5-5-15-5s-15 5-15 5z"
          fill={preset.hair}
        />
      );
    case "long":
      return (
        <path
          d="M16 44V28c0-9 7-16 16-16s16 7 16 16v16h-5V28c0-5-5-8-11-8s-11 3-11 8v16z"
          fill={preset.hair}
        />
      );
    case "bun":
      return (
        <>
          <circle cx="32" cy="10" r="6" fill={preset.hair} />
          <path
            d="M17 28c0-9 7-15 15-15s15 6 15 15c0 0-5-5-15-5s-15 5-15 5z"
            fill={preset.hair}
          />
        </>
      );
    case "curly":
    default:
      return (
        <>
          <circle cx="21" cy="20" r="6" fill={preset.hair} />
          <circle cx="32" cy="14" r="7" fill={preset.hair} />
          <circle cx="43" cy="20" r="6" fill={preset.hair} />
          <circle cx="18" cy="28" r="5" fill={preset.hair} />
          <circle cx="46" cy="28" r="5" fill={preset.hair} />
        </>
      );
  }
}

interface PresetAvatarProps {
  id: AvatarPresetId;
  className?: string;
}

export function PresetAvatar({ id, className = "" }: PresetAvatarProps) {
  const preset = PRESET_DEFS[id];
  const gradientId = `avatar-bg-${id}`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label={`${preset.label} avatar`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={preset.from} />
          <stop offset="100%" stopColor={preset.to} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="32" fill={`url(#${gradientId})`} />
      <path d="M12 64c0-11 9-18 20-18s20 7 20 18z" fill={preset.skin} opacity="0.92" />
      <circle cx="32" cy="28" r="14" fill={preset.skin} />
      {renderHair(preset)}
      <circle cx="26" cy="28" r="1.8" fill="#1f2937" />
      <circle cx="38" cy="28" r="1.8" fill="#1f2937" />
      <path
        d="M26.5 34c1.8 2.2 9.2 2.2 11 0"
        stroke="#1f2937"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
      {preset.glasses && (
        <g stroke="#1f2937" strokeWidth="1.4" fill="none">
          <circle cx="26" cy="28" r="4.5" />
          <circle cx="38" cy="28" r="4.5" />
          <path d="M30.5 28h3" />
        </g>
      )}
    </svg>
  );
}
