"use client";

import { useRef, type HTMLAttributes, type PointerEvent } from "react";
import { clsx } from "clsx";

// Leans toward the pointer in 3D (mouse and pen only, so touch scrolling stays still).
export function TiltCard({ className, children, max = 8, ...props }: HTMLAttributes<HTMLDivElement> & { max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    ref.current.style.setProperty("--tilt-y", `${x * max * 2}deg`);
    ref.current.style.setProperty("--tilt-x", `${-y * max * 2}deg`);
  }
  function leave() {
    ref.current?.style.setProperty("--tilt-x", "0deg");
    ref.current?.style.setProperty("--tilt-y", "0deg");
  }
  return <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={clsx("tilt", className)} {...props}>{children}</div>;
}
