/** Original SVG cards: large corner index, classic suit shapes. */
import { RANKS, SUITS, rankOf, suitOf, type Card } from "@thirteen/rules";

const SUIT_PATHS = [
  // spades
  "M10 1C10 1 1 8 1 12.6c0 2.6 2 4.4 4.300 4.4 1.5 0 2.800-.7 3.600-1.9-.2 2-1 3.200-2.400 3.900h7c-1.400-.7-2.200-1.900-2.400-3.900.8 1.2 2.100 1.9 3.600 1.9 2.300 0 4.300-1.8 4.300-4.4C19 8 10 1 10 1z",
  // clubs
  "M10 1.500a4.1 4.1 0 0 0-3.3 6.5 4.1 4.1 0 1 0 2.2 6.9c-.2 2-1 3.3-2.4 4.1h7c-1.400-.8-2.200-2.100-2.400-4.100a4.1 4.1 0 1 0 2.200-6.9A4.1 4.1 0 0 0 10 1.500z",
  // diamonds
  "M10 1l7.500 9-7.500 9-7.500-9z",
  // hearts
  "M10 18.500C5 14.300 1 11 1 6.800 1 4 3.200 2 5.700 2c1.9 0 3.400 1 4.3 2.600C10.900 3 12.400 2 14.300 2 16.800 2 19 4 19 6.800c0 4.2-4 7.500-9 11.700z",
];

const colour = (suit: number) => (suit >= 2 ? "#c1202f" : "#17120f");

export function Suit({ suit, x, y, size }: { suit: number; x: number; y: number; size: number }) {
  return <path d={SUIT_PATHS[suit]} fill={colour(suit)} transform={`translate(${x} ${y}) scale(${size / 20})`} />;
}

export function CardFace({ card, className }: { card: Card; className?: string }) {
  const rank = rankOf(card);
  const suit = suitOf(card);
  const label = RANKS[rank]!;
  const court = rank >= 8;
  return (
    <svg viewBox="0 0 100 140" className={className} role="img" aria-label={`${label} of ${SUITS[suit]}`}>
      <rect x="1" y="1" width="98" height="138" rx="10" fill="#fffdf8" stroke="#b9ac91" strokeWidth="1.5" />
      <text x="19" y="35" textAnchor="middle" fontSize={label === "10" ? 30 : 36} fontWeight="700" letterSpacing={label === "10" ? -3 : 0} fill={colour(suit)} fontFamily="var(--font-body), system-ui">
        {label}
      </text>
      <Suit suit={suit} x={7} y={41} size={24} />
      {court ? (
        <g>
          <rect x="38" y="52" width="52" height="76" rx="7" fill="none" stroke="#cfa84a" strokeWidth="2" />
          <text x="64" y="94" textAnchor="middle" fontSize="38" fontWeight="700" fill={colour(suit)} fontFamily="var(--font-serif), Georgia">
            {label}
          </text>
          <Suit suit={suit} x={55} y={101} size={18} />
        </g>
      ) : (
        <Suit suit={suit} x={39} y={72} size={50} />
      )}
    </svg>
  );
}

export function CardBack({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 140" className={className} aria-hidden>
      <rect x="1" y="1" width="98" height="138" rx="10" fill="#4a1a14" stroke="#f0d58a" strokeWidth="3" />
      <rect x="9" y="9" width="82" height="122" rx="6" fill="none" stroke="#cfa84a" strokeWidth="2" />
      <path d="M50 28 82 70 50 112 18 70z" fill="none" stroke="#cfa84a" strokeWidth="3" />
      <text x="50" y="82" textAnchor="middle" fontSize="32" fontWeight="700" fill="#f0d58a" fontFamily="var(--font-serif), Georgia">13</text>
    </svg>
  );
}
