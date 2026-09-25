import type { ElementType, ReactNode } from "react";
import { clsx } from "clsx";

type ArabicTextProps = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
};

// Arabic is never rendered below 20px. The generated CSS puts `text-[20px]` after the named
// sizes, so it used to override a larger `text-5xl` passed in: it now yields to sizes of 20px
// (`text-xl`) and up, while smaller ones still get the 20px floor.
const LARGER_SIZE = /(^|\s)text-(xl|[2-9]xl|\[[^\]]+\])(?=\s|$)/;

export function ArabicText({ as: Tag = "bdi", className, children }: ArabicTextProps) {
  const sized = className !== undefined && LARGER_SIZE.test(className);
  return (
    <Tag dir="rtl" lang="ar" className={clsx("font-arabic leading-[1.8]", !sized && "text-[20px]", className)}>
      {children}
    </Tag>
  );
}
