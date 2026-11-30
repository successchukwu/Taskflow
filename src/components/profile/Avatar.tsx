import type { Profile } from "../../types";
import { initialsFromName } from "../../lib/utils";
import { PresetAvatar } from "./avatarPresets";

type AvatarSize = "sm" | "md" | "lg";

const SIZES: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
};

interface AvatarProps {
  profile: Profile;
  size?: AvatarSize;
  className?: string;
}

export function Avatar({ profile, size = "md", className = "" }: AvatarProps) {
  const base = `${SIZES[size]} shrink-0 overflow-hidden rounded-full ${className}`;
  const avatar = profile.avatar;

  if (avatar?.kind === "upload") {
    return (
      <img
        src={avatar.dataUrl}
        alt={profile.name ? `${profile.name}'s avatar` : "Your avatar"}
        className={`${base} object-cover`}
      />
    );
  }

  if (avatar?.kind === "preset") {
    return <PresetAvatar id={avatar.id} className={base} />;
  }

  const initials = initialsFromName(profile.name);
  return (
    <span
      aria-hidden="true"
      className={`${base} flex items-center justify-center bg-primary/15 font-semibold text-primary`}
    >
      {initials || (
        <span className="material-symbols-rounded text-[1.25em]">person</span>
      )}
    </span>
  );
}
