"use client";

import type { Card } from "@thirteen/rules";
import { Reorder } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { CardFace } from "./Card.tsx";

interface HandProps {
  cards: Card[];
  selected: Set<Card>;
  onToggle: (card: Card) => void;
  onArrange: (cards: Card[]) => void;
}

/** A fanned, overlapping row. Tap to select, drag sideways to rearrange. */
export function Hand({ cards, selected, onToggle, onArrange }: HandProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);
  const [order, setOrder] = useState(cards);
  const dragging = useRef(false);
  const key = cards.join(",");

  useEffect(() => setOrder(cards), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const cardWidth = Math.min(72, Math.max(56, width / 6));
  const step = order.length > 1 ? Math.min(cardWidth * 0.75, (width - cardWidth - 28) / (order.length - 1)) : cardWidth;
  const middle = (order.length - 1) / 2;

  return (
    <div ref={box} className="w-full" data-testid="hand">
      <Reorder.Group axis="x" values={order} onReorder={setOrder} className="flex justify-center pt-6 pb-2" style={{ height: cardWidth * 1.4 + 48 }}>
        {order.map((card, i) => (
          <Reorder.Item
            key={card}
            value={card}
            className="relative shrink-0 cursor-pointer touch-none"
            style={{ width: i === order.length - 1 ? cardWidth : step }}
            onDragStart={() => (dragging.current = true)}
            onDragEnd={() => {
              onArrange(order);
              setTimeout(() => (dragging.current = false), 50);
            }}
          >
            <button
              type="button"
              aria-pressed={selected.has(card)}
              data-card={card}
              className="block origin-bottom transition-transform duration-150"
              style={{
                width: cardWidth,
                transform: `translateY(${Math.abs(i - middle) ** 2 * 0.3 - (selected.has(card) ? 20 : 0)}px) rotate(${(i - middle) * 1.7}deg)`,
              }}
              onClick={() => !dragging.current && onToggle(card)}
            >
              <CardFace card={card} className={`w-full rounded-lg drop-shadow-md ${selected.has(card) ? "ring-2 ring-gold-light" : ""}`} />
            </button>
          </Reorder.Item>
        ))}
      </Reorder.Group>
    </div>
  );
}
