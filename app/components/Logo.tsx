import Link from "next/link";

export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Hour Bit home" className="inline-flex items-center gap-2.5 no-underline">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-soft text-primary" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 2.5v1.2M21.5 12h-1.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-[19px] font-semibold tracking-[-0.03em] text-foreground">Hour Bit</span>
    </Link>
  );
}
