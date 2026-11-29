"use client";
import type { AnchorHTMLAttributes, MouseEvent } from "react";

 type Props = AnchorHTMLAttributes<HTMLAnchorElement>;
export default function NewsStoryLink({ onClick, ...props }: Props) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      try {
        sessionStorage.setItem("mcn-news-scroll-y", String(window.scrollY));
      } catch {}
    }
    onClick?.(event);
  };
  return <a {...props} onClick={handleClick} />;
}
