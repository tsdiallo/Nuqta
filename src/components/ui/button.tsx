import type { ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "accent" | "success";
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        "min-h-12 rounded-2xl px-5 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-50",
        {
          "btn-3d btn-primary": variant === "primary",
          "btn-3d btn-soft": variant === "secondary",
          "btn-3d btn-accent": variant === "accent",
          "btn-3d btn-success": variant === "success",
          "bg-transparent text-ink": variant === "ghost",
        },
        className,
      )}
      {...props}
    />
  );
}
