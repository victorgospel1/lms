"use client";
import { useMemo, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { fmtDate, useM, useQ } from "@/lib/hooks";
import { uploadFile } from "@/lib/upload";
import { Avatar, Button, Confirm, Field, Input, Modal, Spinner, cx } from "./ui";
import { Page } from "./Shell";
import { useToast } from "./Toast";

const when = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return fmtDate(t);
};
const size = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function fileIcon(name: string, mime: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return ["fa-file-pdf", "text-red-500", "bg-red-50"];
  if (["doc", "docx", "odt", "rtf"].includes(ext)) return ["fa-file-word", "text-brand", "bg-sky"];
  if (["xls", "xlsx", "csv", "ods"].includes(ext)) return ["fa-file-excel", "text-green-600", "bg-green-50"];
  if (["ppt", "pptx", "odp"].includes(ext)) return ["fa-file-powerpoint", "text-orange-500", "bg-sand"];
  if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) return ["fa-file-image", "text-purple-500", "bg-purple-50"];
  if (mime.startsWith("video/")) return ["fa-file-video", "text-pink-500", "bg-pink-50"];
  if (["zip", "rar", "7z"].includes(ext)) return ["fa-file-zipper", "text-amber-600", "bg-mint"];
  return ["fa-file-lines", "text-ink/60", "bg-light"];
}

function FolderArt() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/folder.png" alt="" draggable={false} className="mx-auto h-[170px] w-auto select-none object-contain drop-shadow-[0_18px_18px_rgba(27,37,64,0.12)] transition-transform duration-300 group-hover:-translate-y-2 group-hover:scale-[1.05]" />;
}

export function DocumentsView() {
  const toast = useToast();
  const [folderId, setFolderId] = useState<Id<"folders"> | undefined>(undefined);
  const data = useQ(api.documents.list, { folderId });
  const gen = useM(api.files.generateUploadUrl);
  const addDoc = useM(api.documents.addDocument);
  const mkFolder = useM(api.documents.createFolder);
  const rmFolder = useM(api.documents.deleteFolder);
  const rmDoc = useM(api.documents.deleteDocument);
  const [q, setQ] = useState("");
  const [newFolder, setNewFolder] = useState(false);
  const [name, setName] = useState("");
  const [upload, setUpload] = useState(false);
  const [picked, setPicked] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [delFolder, setDelFolder] = useState<{ _id: Id<"folders">; name: string } | null>(null);
  const [delDoc, setDelDoc] = useState<{ _id: Id<"documents">; name: string } | null>(null);

  const needle = q.trim().toLowerCase();
  const folders = useMemo(() => (data?.folders ?? []).filter((f) => f.name.toLowerCase().includes(needle)), [data, needle]);
  const files = useMemo(() => (data?.files ?? []).filter((f) => f.name.toLowerCase().includes(needle)), [data, needle]);
  const open = (id?: Id<"folders">) => { setFolderId(id); setQ(""); };

  const actions = data?.canManage ? (
    <>
      <Button variant="outline" onClick={() => { setName(""); setNewFolder(true); }}><i className="fa-solid fa-folder-plus" /> New folder</Button>
      <Button onClick={() => { setPicked([]); setUpload(true); }}><i className="fa-solid fa-cloud-arrow-up" /> Upload</Button>
    </>
  ) : undefined;

  return (
    <Page title="Documents" sub="Shared files, notes and resources from your school." actions={actions}>
      {!data ? <Spinner /> : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
              <button onClick={() => open(undefined)} className={cx("rounded-full px-2.5 py-1 transition hover:bg-black/5", !data.current && "font-medium text-ink")}>All documents</button>
              {data.path.map((p, i) => (
                <span key={p._id} className="flex items-center gap-1.5"><i className="fa-solid fa-chevron-right text-[9px]" /><button onClick={() => open(p._id)} className={cx("rounded-full px-2.5 py-1 transition hover:bg-black/5", i === data.path.length - 1 && "font-medium text-ink")}>{p.name}</button></span>
              ))}
            </nav>
            <div className="relative w-full sm:w-72">
              <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-muted" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search folders and files" className="!rounded-full !pl-9" />
            </div>
          </div>

          <div className="anim-up mb-8 inline-flex divide-x divide-line">
            {[["Folders", String(data.folders.length)], ["Files", String(data.files.length)], ["Storage", size(data.files.reduce((a, f) => a + f.size, 0))]].map(([l, v]) => (
              <div key={l} className="px-6 first:pl-0 sm:px-8"><p className="font-display text-3xl font-light tracking-tight">{v}</p><p className="mt-0.5 text-xs text-muted">{l}</p></div>
            ))}
          </div>

          <h2 className="font-display text-2xl font-normal tracking-tight">Folders</h2>
          {folders.length === 0 && !data.canManage ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line px-5 py-8 text-center text-sm text-muted">{needle ? "No folders match your search." : "No folders here yet."}</p>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
              {folders.map((f) => (
                <div key={f._id} className="anim-up group relative">
                  <button onClick={() => open(f._id)} className="block w-full text-center">
                    <FolderArt />
                    <p className="font-display mt-3 text-[18px] font-medium leading-tight">{f.name}</p>
                    <p className="mt-1 text-xs text-muted">{plural(f.fileCount, "file")} · {plural(f.subCount, "subfolder")}</p>
                    <span className="mt-2 inline-block rounded-full bg-mint px-3 py-0.5 text-[10px] font-medium text-ink/70">Updated {when(f.updatedAt)}</span>
                  </button>
                  {f.canDelete && (
                    <button aria-label={`Delete ${f.name}`} onClick={() => setDelFolder({ _id: f._id, name: f.name })} className="absolute right-1 top-0 grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-xs text-ink/60 opacity-0 shadow-sm transition hover:text-red-600 focus:opacity-100 group-hover:opacity-100"><i className="fa-solid fa-trash" /></button>
                  )}
                </div>
              ))}
              {data.canManage && !needle && (
                <button onClick={() => { setName(""); setNewFolder(true); }} className="anim-up group flex min-h-[250px] flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line text-muted transition hover:border-brand hover:text-brand">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-lg text-brand transition group-hover:scale-110 group-hover:bg-brand group-hover:text-white"><i className="fa-solid fa-plus" /></span>
                  <span className="text-sm font-medium">New folder</span>
                </button>
              )}
            </div>
          )}

          <div className="mb-4 mt-14 flex items-end justify-between">
            <h2 className="font-display text-2xl font-normal tracking-tight">Files</h2>
            <p className="text-xs text-muted">{plural(files.length, "file")}</p>
          </div>
          {files.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line px-6 py-10 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/folder.png" alt="" draggable={false} className="mx-auto h-24 w-auto opacity-90" />
              <p className="mt-3 text-sm font-medium">{needle ? "No files match your search" : "No files here yet"}</p>
              {!needle && data.canManage && <p className="mt-1 text-xs text-muted">Use Upload to add notes, worksheets or any other document.</p>}
            </div>
          ) : (
            <div className="rows-in overflow-hidden rounded-3xl border border-line bg-white">
              <div className="hidden grid-cols-[1.6fr_1fr_110px_80px_84px] gap-4 border-b border-line bg-light/60 px-5 py-3 text-xs text-muted md:grid"><span>Name</span><span>Added by</span><span>Date</span><span>Size</span><span /></div>
              {files.map((f) => {
                const [ic, col, tint] = fileIcon(f.name, f.mime);
                const ext = (f.name.split(".").pop() ?? "").toUpperCase().slice(0, 4);
                return (
                  <div key={f._id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line/70 px-5 py-3.5 transition last:border-0 hover:bg-brand-soft/50 md:grid-cols-[1.6fr_1fr_110px_80px_84px]">
                    <a href={f.url ?? undefined} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-3.5">
                      <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg", tint, col)}><i className={`fa-solid ${ic}`} /></span>
                      <span className="min-w-0"><span className="block truncate text-sm font-medium hover:underline">{f.name}</span><span className="block text-[11px] text-muted">{ext} · {size(f.size)}</span></span>
                    </a>
                    <span className="hidden items-center gap-2 text-[13px] md:flex"><Avatar name={f.addedByName} size={26} /><span className="truncate">{f.addedByName}</span></span>
                    <span className="hidden text-[13px] text-muted md:block">{fmtDate(f.createdAt)}</span>
                    <span className="hidden text-[13px] text-muted md:block">{size(f.size)}</span>
                    <span className="flex justify-end gap-1">
                      <a href={f.url ?? undefined} download={f.name} target="_blank" rel="noreferrer" aria-label={`Download ${f.name}`} className="grid h-9 w-9 place-items-center rounded-full text-xs text-ink/70 transition hover:bg-brand hover:text-white"><i className="fa-solid fa-download" /></a>
                      {f.canDelete && <button aria-label={`Delete ${f.name}`} onClick={() => setDelDoc({ _id: f._id, name: f.name })} className="grid h-9 w-9 place-items-center rounded-full text-xs text-ink/70 transition hover:bg-red-50 hover:text-red-600"><i className="fa-solid fa-trash" /></button>}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal open={newFolder} onClose={() => setNewFolder(false)} title="New folder" footer={<>
        <Button variant="outline" onClick={() => setNewFolder(false)}>Cancel</Button>
        <Button loading={busy} disabled={!name.trim()} onClick={async () => {
          setBusy(true);
          const ok = await mkFolder.run({ name, parentId: folderId }, "Folder created.");
          setBusy(false);
          if (ok) setNewFolder(false);
        }}>Create folder</Button>
      </>}>
        <div className="space-y-4">
          <Field label="Folder name"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Term 1 notes" /></Field>
        </div>
      </Modal>

      <Modal open={upload} onClose={() => setUpload(false)} title={`Upload to ${data?.current?.name ?? "All documents"}`} footer={<>
        <Button variant="outline" onClick={() => setUpload(false)}>Cancel</Button>
        <Button loading={busy} disabled={picked.length === 0} onClick={async () => {
          setBusy(true);
          let done = 0;
          try {
            for (const f of picked) {
              const id = await uploadFile(() => gen({}), f);
              await addDoc({ folderId, name: f.name, storageId: id, size: f.size, mime: f.type || "application/octet-stream" });
              done++;
            }
            toast(done === 1 ? "File uploaded." : `${done} files uploaded.`);
            setUpload(false);
          } catch (e) {
            toast(e instanceof Error && e.message ? e.message : "Upload failed. Please try again.", "err");
          }
          setBusy(false);
        }}>Upload{picked.length > 1 ? ` ${picked.length} files` : ""}</Button>
      </>}>
        <Field label="Choose files" hint="PDF, Word, Excel, images and more, up to 15 MB each">
          <Input type="file" multiple onChange={(e) => setPicked(Array.from(e.target.files ?? []))} />
        </Field>
        {picked.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-sm">
            {picked.map((f, i) => { const [ic, col, tint] = fileIcon(f.name, f.type); return <li key={i} className="flex items-center gap-2.5 rounded-xl bg-light px-3 py-2"><span className={cx("grid h-8 w-8 place-items-center rounded-lg", tint, col)}><i className={`fa-solid ${ic}`} /></span><span className="min-w-0 flex-1 truncate">{f.name}</span><span className="text-xs text-muted">{size(f.size)}</span></li>; })}
          </ul>
        )}
      </Modal>

      <Confirm open={!!delFolder} title="Delete folder?" body={`"${delFolder?.name}" and everything inside it (files and subfolders) will be permanently deleted.`} onClose={() => setDelFolder(null)} onConfirm={async () => { if (delFolder) { await rmFolder.run({ folderId: delFolder._id }, "Folder deleted."); setDelFolder(null); } }} />
      <Confirm open={!!delDoc} title="Delete file?" body={`"${delDoc?.name}" will be permanently deleted.`} onClose={() => setDelDoc(null)} onConfirm={async () => { if (delDoc) { await rmDoc.run({ documentId: delDoc._id }, "File deleted."); setDelDoc(null); } }} />
    </Page>
  );
}
