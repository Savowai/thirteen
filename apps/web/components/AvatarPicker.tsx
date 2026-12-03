import { AVATAR_COUNT } from "@thirteen/shared";
import { Avatar } from "./Avatar.tsx";

export function AvatarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="grid grid-cols-4 gap-3" role="radiogroup" aria-label="Avatar">
      {Array.from({ length: AVATAR_COUNT }, (_, i) => (
        <button type="button" key={i} role="radio" aria-checked={value === i} aria-label={`Avatar ${i + 1}`} onClick={() => onChange(i)} className={`justify-self-center rounded-full ${value === i ? "ring-4 ring-gold-light" : "opacity-70"}`}>
          <Avatar avatar={i} className="size-14" />
        </button>
      ))}
    </div>
  );
}
