// A short burst of confetti falling in its (relatively positioned) parent. Decorative only;
// hidden with reduced motion (motion.css). Positions are fixed so the render is stable.
const COLORS = ["var(--saffron)", "var(--mastery)", "#F2C14E", "#E8845C", "#fffcf7"];
const PIECES = Array.from({ length: 22 }, (_, index) => ({
  left: (index * 37 + 11) % 100,
  delay: (index * 73) % 600,
  drift: ((index * 29) % 80) - 40,
  spin: ((index * 97) % 540) - 270,
  color: COLORS[index % COLORS.length],
}));

export function Confetti() {
  return (
    <span aria-hidden className="confetti">
      {PIECES.map((piece, index) => (
        <i key={index} style={{ left: `${piece.left}%`, background: piece.color, animationDelay: `${piece.delay}ms`, ["--drift" as string]: `${piece.drift}px`, ["--spin" as string]: `${piece.spin}deg` }} />
      ))}
    </span>
  );
}
