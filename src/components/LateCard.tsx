"use client";

/** Replaces a card when a student has missed the deadline: the "already late" picture plus what it was for. */
export function LateCard({ title, sub, hint, onClick }: { title: string; sub: string; hint?: string; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-[#fdfbf5] text-left transition hover:shadow-md">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/already-late.jpg" alt="Already late" className="aspect-square w-full object-cover" draggable={false} />
      <div className="mt-auto border-t border-line bg-white px-5 py-4">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="truncate text-xs text-muted">{sub}</p>
        {hint && <p className="mt-2 text-[11px] text-ink/60 group-hover:text-ink">{hint}</p>}
      </div>
    </Tag>
  );
}
