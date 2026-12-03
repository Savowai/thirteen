/** Eight original emblem avatars. */
const AVATARS: [background: string, shape: string][] = [
  ["#7d2f2a", "M14 44 18 22l9 10 5-15 5 15 9-10 4 22z"], // crown
  ["#1f4e6b", "M32 13l5.500 12 13 1.500-10 9 3 13L32 42l-11.500 6.500 3-13-10-9 13-1.500z"], // star
  ["#44306b", "M40 14a19 19 0 1 0 10 28 16 16 0 0 1-10-28z"], // moon
  ["#8a4b14", "M33 12c2 10 14 14 14 26a15 15 0 0 1-30 0c0-6 3-10 7-13 0 5 2 7 4 8-2-8 1-15 5-21z"], // flame
  ["#2f5d2c", "M50 14C26 14 14 26 17 44l-4 7 5 1 3-5c18 5 30-9 29-33z"], // leaf
  ["#2c3b4f", "M32 12a6 6 0 0 1 2 11.700V27h8v5h-8v15c6-1 10-5 11-10l-4 1 7-9 4 11-3-1c-2 9-9 14-17 14s-15-5-17-14l-3 1 4-11 7 9-4-1c1 5 5 9 11 10V32h-8v-5h8v-3.300A6 6 0 0 1 32 12z"], // anchor
  ["#6b5a12", "M37 10 17 36h12l-4 18 22-28H34z"], // bolt
  ["#12605c", "M21 17h22l9 12-20 23-20-23z"], // gem
];

export function Avatar({ avatar, className }: { avatar: number; className?: string }) {
  const [background, shape] = AVATARS[avatar % AVATARS.length]!;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="32" fill={background} />
      <circle cx="32" cy="32" r="27" fill="none" stroke="#f0d58a" strokeOpacity=".35" strokeWidth="1.500" />
      <path d={shape} fill="#f6e3ab" />
    </svg>
  );
}
