import type { AnchorHTMLAttributes, ReactNode } from "react";

/**
 * Stand-in for next/link in the Anna build. Inside Anna's iframe there are no other site
 * pages, so links render as plain inline elements and never navigate the iframe away.
 */
export default function Link({
  href: _href,
  children,
  className,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode }) {
  void _href;
  const { onClick, title } = rest;
  return (
    <span className={className} onClick={onClick as never} title={title}>
      {children}
    </span>
  );
}
