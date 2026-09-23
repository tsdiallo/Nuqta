import type { ElementType, ReactNode } from "react";
import { clsx } from "clsx";

type ArabicTextProps = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
};

export function ArabicText({ as: Tag = "bdi", className, children }: ArabicTextProps) {
  return (
    <Tag dir="rtl" lang="ar" className={clsx("font-arabic text-[20px] leading-[1.8]", className)}>
      {children}
    </Tag>
  );
}
