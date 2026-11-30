import { useMemo, useRef, useState } from "react";
import { useDiscardGuard } from "../../lib/useDiscardGuard";
import type { AvatarPresetId, AvatarRef } from "../../types";
import { PRESET_ORDER, PresetAvatar } from "./avatarPresets";
import { Avatar } from "./Avatar";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { useStore } from "../../lib/store";
import { useToast } from "../ui/Toast";
import { fileToAvatarDataUrl } from "./imageUtils";

interface ProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileDialog({ open, onClose }: ProfileDialogProps) {
  if (!open) return null;
  return <ProfileForm onClose={onClose} />;
}

function ProfileForm({ onClose }: { onClose: () => void }) {
  const { settings, updateSettings } = useStore();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const initial = useMemo(
    () => ({
      name: settings.profile.name,
      avatar: settings.profile.avatar,
    }),
    [settings.profile],
  );

  const [name, setName] = useState(initial.name);
  const [avatar, setAvatar] = useState<AvatarRef | null>(initial.avatar);
  const [busy, setBusy] = useState(false);

  const avatarKey = avatar ? (avatar.kind === "preset" ? `preset:${avatar.id}` : `upload:${avatar.dataUrl}`) : "none";
  const initialAvatarKey = initial.avatar ? (initial.avatar.kind === "preset" ? `preset:${initial.avatar.id}` : `upload:${initial.avatar.dataUrl}`) : "none";
  const dirty = name !== initial.name || avatarKey !== initialAvatarKey;
  const { requestClose, discardDialog } = useDiscardGuard(dirty, () => onClose());

  const previewProfile = { name, avatar };

  const selectPreset = (id: AvatarPresetId) => {
    setAvatar({ kind: "preset", id });
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    const result = await fileToAvatarDataUrl(file);
    setBusy(false);
    if (!result.ok) {
      toast(result.error, "error");
      return;
    }
    setAvatar({ kind: "upload", dataUrl: result.dataUrl });
  };

  const handleSave = () => {
    updateSettings({ profile: { name: name.trim(), avatar } });
    toast("Profile saved.", "success");
    onClose();
  };

  return (
    <>
      <Modal
      open
      onClose={requestClose}
      title="Edit profile"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={requestClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={busy}>
            Save profile
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-2">
        <Avatar profile={previewProfile} size="lg" />
        <p className="text-sm text-muted">This avatar stays only in your browser.</p>
      </div>

      <Input
        label="Display name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="How should we greet you?"
        maxLength={60}
        autoFocus
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-text">Choose an avatar</legend>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {PRESET_ORDER.map((id) => {
            const active = avatar?.kind === "preset" && avatar.id === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectPreset(id)}
                aria-label={`Use the ${id} avatar`}
                aria-pressed={active}
                className={`rounded-full p-0.5 transition-transform hover:scale-105 ${
                  active ? "ring-2 ring-primary" : "ring-1 ring-border"
                }`}
              >
                <PresetAvatar id={id} className="h-12 w-12 rounded-full" />
              </button>
            );
          })}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              upload
            </span>
            {busy ? "Processing…" : "Upload from device"}
          </Button>
          {avatar && (
            <Button variant="ghost" onClick={() => setAvatar(null)}>
              Remove photo
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void handleUpload(file);
            }}
          />
        </div>
      </fieldset>

      <p className="text-xs text-muted">
        Uploaded images are cropped to a square and resized on your device before being saved.
      </p>
    </Modal>
      {discardDialog}
    </>
  );
}
