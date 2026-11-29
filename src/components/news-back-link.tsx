"use client";
import type { AnchorHTMLAttributes, MouseEvent } from "react";

 type Props = AnchorHTMLAttributes<HTMLAnchorElement>;
export default function NewsBackLink({ onClick, ...props }: Props) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    try { sessionStorage.setItem("mcn-news-restore", "1"); } catch {}
    onClick?.(event);
  };
  return <a href="/#explore-news" {...props} onClick={handleClick} />;
}
