import type { ElementType } from "react";
import { clsx } from "clsx";
import { ArabicText } from "./arabic-text";

type MixedTextProps = {
  as?: ElementType;
  children: string;
  className?: string;
};

const ARABIC_RUN = /([\p{Script=Arabic}\u064B-\u065F\u0670]+(?:\s+[\p{Script=Arabic}\u064B-\u065F\u0670]+)*)/gu;

export function MixedText({ as: Tag = "span", children, className }: MixedTextProps) {
  return (
    <Tag className={clsx(className)}>
      {children.split(ARABIC_RUN).filter(Boolean).map((part, index) => (
        /\p{Script=Arabic}/u.test(part)
          ? <ArabicText key={`${part}-${index}`} as="bdi">{part}</ArabicText>
          : <span key={`${part}-${index}`}>{part}</span>
      ))}
    </Tag>
  );
}
