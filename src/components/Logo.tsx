import Link from "next/link";

/** A menu card inside scan brackets. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none" strokeLinecap="round">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--color-saffron)" />
      <g stroke="var(--color-ink)" strokeWidth="2">
        <path d="M7 11V8.5A1.5 1.5 0 0 1 8.5 7H11M21 7h2.5A1.5 1.5 0 0 1 25 8.5V11M25 21v2.5a1.5 1.5 0 0 1-1.5 1.5H21M11 25H8.5A1.5 1.5 0 0 1 7 23.5V21" />
        <path d="M12 13h8M12 16.5h5M12 20h7" strokeWidth="1.8" />
      </g>
    </svg>
  );
}

export default function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5">
      <LogoMark className="size-7 transition-transform duration-500 group-hover:rotate-[-8deg]" />
      <span className="whitespace-nowrap font-serif text-[1.45rem] leading-none tracking-tight">
        Menu <em className="text-saffron">Decoder</em>
      </span>
    </Link>
  );
}
