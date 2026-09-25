import type { ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        "min-h-12 rounded-2xl px-5 font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-50",
        {
          "bg-primary text-on-primary": variant === "primary",
          "border border-line bg-surface text-ink": variant === "secondary",
          "bg-transparent text-ink": variant === "ghost",
        },
        className,
      )}
      {...props}
    />
  );
}
