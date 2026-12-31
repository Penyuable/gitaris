"use client";
import { useEffect, useRef, type PointerEvent } from "react";
import { Hand, Move } from "lucide-react";
import { joystickVector, shortNames, type stationAt } from "@/game/mobile";
import { useGame } from "@/stores/game";

export type Stick = { x: number; y: number };
export default function TouchControls({
  stick,
  near,
}: {
  stick: Stick;
  near: ReturnType<typeof stationAt>;
}) {
  const pointer = useRef<number | null>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const setPanel = useGame((s) => s.setPanel);
  useEffect(() => {
    function reset() {
      pointer.current = null;
      stick.x = stick.y = 0;
      if (thumb.current) thumb.current.style.transform = "";
    }
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      reset();
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [stick]);
  function move(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== pointer.current) return;
    const r = e.currentTarget.getBoundingClientRect(),
      radius = r.width * 0.32;
    const { x, y } = joystickVector(
      e.clientX - r.left - r.width / 2,
      e.clientY - r.top - r.height / 2,
      radius,
    );
    stick.x = x;
    stick.y = y;
    if (thumb.current)
      thumb.current.style.transform = `translate(${x * radius}px,${y * radius}px)`;
  }
  function stop(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    stick.x = stick.y = 0;
    if (thumb.current) thumb.current.style.transform = "";
  }
  return (
    <>
      <div
        className="touch-stick"
        role="group"
        aria-label="Geser untuk berjalan"
        onPointerDown={(e) => {
          if (pointer.current !== null) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.current = e.pointerId;
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
      >
        <span ref={thumb}>
          <Move size={19} />
        </span>
      </div>
      <button className="touch-action" onClick={() => setPanel(near)}>
        <Hand size={21} />
        {shortNames[near]}
      </button>
    </>
  );
}
