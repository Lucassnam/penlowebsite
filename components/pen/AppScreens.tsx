"use client";

import { useEffect, useState } from "react";
import { motion, useMotionTemplate, useTransform, type MotionValue } from "framer-motion";

/**
 * prefers-reduced-motion, read after mount and kept live. framer-motion's
 * `useReducedMotion` kept its server value (null) after a clean hydration here, so the
 * sweep still played for people who asked for less motion.
 */
function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduce;
}

/**
 * What plays inside the hero iPad: two real captures of the Caret app (13-inch iPad,
 * landscape), not mock-ups. First a Word essay marked up in red ink; then, as you
 * scroll, a red scan line sweeps down and leaves Caret's review screen behind it,
 * with each mark turned into a suggested change waiting for Accept / Don't accept.
 *
 * Driven by the same scroll progress as the old IpadSlides: the marked page holds while
 * the device lays flat (0 -> ~0.42), the sweep runs 0.5 -> 0.78, then the review holds.
 *
 * The red marks in the capture are generated strokes drawn by the app's real ink engine
 * (a simulator has no Apple Pencil); the review screen is the app's real output for them.
 */
const SCAN_START = 0.5;
const SCAN_END = 0.78;

export function AppScreens({ progress }: { progress: MotionValue<number> }) {
  const reduce = usePrefersReducedMotion();
  const reveal = useTransform(progress, [SCAN_START, SCAN_END], [0, 100]);
  const hidden = useTransform(reveal, (v) => 100 - v);
  const clipPath = useMotionTemplate`inset(0% 0% ${hidden}% 0%)`;
  const lineTop = useMotionTemplate`${reveal}%`;
  const lineOpacity = useTransform(progress, (p) =>
    p <= SCAN_START || p >= SCAN_END
      ? 0
      : Math.min(1, (p - SCAN_START) / 0.015, (SCAN_END - p) / 0.015),
  );

  // contain, not cover: on a phone the device box is narrower than 4:3, and cover cropped
  // the right edge (the Convert button, the review cards) off both captures.
  const img = "absolute inset-0 h-full w-full select-none object-contain object-top";
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#FCFAF8]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/app-screen-marked.webp"
        alt="Caret on iPad: an essay marked up in red ink, with words struck out and new words written above them"
        className={img}
        draggable={false}
        fetchPriority="high"
      />
      {/* Always rendered: `useReducedMotion` is null on the server and true on a
          reduced-motion client, so adding/removing elements on it is a hydration
          mismatch (React #418). Reduced motion hides the sweep instead. */}
      <motion.img
        src="/app-screen-review.webp"
        alt="Caret's review screen: each mark shown as a tracked change, with Accept and Don't accept for every edit"
        className={img}
        style={{ clipPath, visibility: reduce ? "hidden" : "visible" }}
        draggable={false}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 h-[3px] bg-[#E63027]"
        style={{
          top: lineTop,
          opacity: lineOpacity,
          visibility: reduce ? "hidden" : "visible",
          boxShadow: "0 0 22px 6px rgba(230,48,39,0.45)",
        }}
      />
    </div>
  );
}
