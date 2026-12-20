"use client";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { useM } from "@/lib/hooks";
import { uploadFile } from "@/lib/upload";
import { fileIcon, fmtSize, isImage } from "@/lib/filetype";
import { cx } from "./ui";
import { useToast } from "./Toast";

export type Sent = { storageId: Id<"_storage">; name: string; size: number; mime: string };
export type Shown = { name: string; size: number; mime: string; url: string | null };

const BLOCKED = /\.(exe|bat|cmd|com|scr|msi|js|jse|vbs|ps1|sh|jar|apk|dll|reg|lnk)$/i;

/** Holds the files a person has picked and uploads them to storage when it is time to send. */
export function useAttachments(max = 5) {
  const gen = useM(api.files.generateUploadUrl);
  const toast = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const add = (list: FileList | File[] | null) => {
    const next = [...files];
    for (const f of Array.from(list ?? [])) {
      if (next.length >= max) { toast(`You can attach at most ${max} files at a time.`, "err"); break; }
      if (BLOCKED.test(f.name)) { toast(`"${f.name}" cannot be sent. Program files are not allowed.`, "err"); continue; }
      if (f.size > 15 * 1024 * 1024) { toast(`"${f.name}" is larger than 15 MB.`, "err"); continue; }
      next.push(f);
    }
    setFiles(next);
  };
  const remove = (i: number) => setFiles(files.filter((_, k) => k !== i));
  const clear = () => setFiles([]);
  const upload = async (): Promise<Sent[]> => {
    const out: Sent[] = [];
    for (const f of files) out.push({ storageId: await uploadFile(() => gen({}), f), name: f.name, size: f.size, mime: f.type || "application/octet-stream" });
    return out;
  };
  return { files, add, remove, clear, upload };
}

/** Paperclip button that opens the file picker. */
export function AttachButton({ onPick, className }: { onPick: (f: FileList | null) => void; className?: string }) {
  return (
    <label title="Attach images or documents" className={cx("grid h-10 w-10 cursor-pointer place-items-center rounded-full text-ink/70 transition hover:bg-light", className)}>
      <i className="fa-solid fa-paperclip" />
      <input type="file" multiple className="sr-only" onChange={(e) => { onPick(e.target.files); e.target.value = ""; }} />
    </label>
  );
}

/** Chips for files waiting to be sent, with a remove button each. */
export function PendingFiles({ files, remove }: { files: File[]; remove: (i: number) => void }) {
  if (files.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {files.map((f, i) => {
        const [ic, col, tint] = fileIcon(f.name, f.type);
        return (
          <li key={i} className="flex max-w-[240px] items-center gap-2 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-2 text-xs">
            <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-lg", tint, col)}><i className={`fa-solid ${ic}`} /></span>
            <span className="min-w-0"><span className="block truncate font-medium">{f.name}</span><span className="text-[10px] text-muted">{fmtSize(f.size)}</span></span>
            <button type="button" aria-label={`Remove ${f.name}`} onClick={() => remove(i)} className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] text-muted hover:bg-light hover:text-ink"><i className="fa-solid fa-xmark" /></button>
          </li>
        );
      })}
    </ul>
  );
}

/** Photos as thumbnails, everything else as download cards. `onDark` is for a blue chat bubble. */
export function AttachmentList({ items, onDark }: { items: Shown[]; onDark?: boolean }) {
  const [broken, setBroken] = useState<Set<number>>(new Set());
  if (items.length === 0) return null;
  const photos = items.map((a, i) => ({ a, i })).filter(({ a, i }) => isImage(a.mime, a.name) && a.url && !broken.has(i));
  const rest = items.map((a, i) => ({ a, i })).filter(({ i }) => !photos.some((p) => p.i === i));
  return (
    <div className="space-y-2">
      {photos.length > 0 && (
        <div className={cx("grid gap-1.5", photos.length === 1 ? "grid-cols-1" : "grid-cols-2")}>
          {photos.map(({ a, i }) => (
            <a key={i} href={a.url!} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.url!} alt={a.name} onError={() => setBroken((s) => new Set(s).add(i))} className={cx("w-full object-cover transition hover:scale-[1.03]", photos.length === 1 ? "max-h-72" : "h-32")} />
            </a>
          ))}
        </div>
      )}
      {rest.map(({ a, i }) => {
        const [ic, col, tint] = fileIcon(a.name, a.mime);
        return (
          <a key={i} href={a.url ?? undefined} download={a.name} target="_blank" rel="noreferrer" className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 transition", onDark ? "bg-white/15 text-white hover:bg-white/25" : "border border-line bg-white text-ink hover:bg-brand-soft/50")}>
            <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-lg text-base", tint, col)}><i className={`fa-solid ${ic}`} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{a.name}</span><span className={cx("text-[11px]", onDark ? "text-white/70" : "text-muted")}>{fmtSize(a.size)}</span></span>
            <i className={cx("fa-solid fa-download text-xs", onDark ? "text-white/80" : "text-ink/50")} />
          </a>
        );
      })}
    </div>
  );
}
