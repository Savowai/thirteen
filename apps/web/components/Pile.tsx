"use client";

import type { PileView } from "@thirteen/shared";
import { AnimatePresence, motion } from "framer-motion";
import { CardFace } from "./Card.tsx";

const NAMES: Record<PileView["type"], string> = {
  single: "Single",
  pair: "Pair",
  triple: "Triple",
  run: "Run",
  tripleRun: "Bomb: triple run",
  pairRun: "Bomb: pair run",
  quad: "Bomb: four of a kind",
};

/** Offsets the cards fly in from, by position: bottom, left, top, right. */
const FROM = [
  { x: 0, y: 160 },
  { x: -150, y: 0 },
  { x: 0, y: -150 },
  { x: 150, y: 0 },
];

export function Pile({ pile, by, position }: { pile: PileView | null; by: string; position: number }) {
  return (
    <AnimatePresence mode="popLayout">
      {pile && (
        <motion.div
          key={pile.cards.join("-")}
          initial={{ ...FROM[position]!, opacity: 0, scale: 0.7 }}
          animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          exit={{ x: 90, opacity: 0, rotate: 12, transition: { duration: 0.28 } }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="flex flex-col items-center gap-2"
          data-testid="pile"
        >
          <div className="flex justify-center pl-7">
            {pile.cards.map((c) => (
              <CardFace key={c} card={c} className="-ml-7 w-12 rounded-md drop-shadow-lg" />
            ))}
          </div>
          <p className="rounded-full bg-black/50 px-3 py-0.5 text-xs">
            <span className="font-semibold text-gold-light">{by}</span> {NAMES[pile.type]}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
