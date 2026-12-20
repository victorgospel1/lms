export const fmtSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);

/** [icon class, text colour, tint background] for a file, from its extension or MIME type. */
export function fileIcon(name: string, mime: string): [string, string, string] {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return ["fa-file-pdf", "text-red-500", "bg-red-50"];
  if (["doc", "docx", "odt", "rtf"].includes(ext)) return ["fa-file-word", "text-brand", "bg-sky"];
  if (["xls", "xlsx", "csv", "ods"].includes(ext)) return ["fa-file-excel", "text-green-600", "bg-green-50"];
  if (["ppt", "pptx", "odp"].includes(ext)) return ["fa-file-powerpoint", "text-orange-500", "bg-sand"];
  if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) return ["fa-file-image", "text-purple-500", "bg-purple-50"];
  if (mime.startsWith("video/")) return ["fa-file-video", "text-pink-500", "bg-pink-50"];
  if (mime.startsWith("audio/")) return ["fa-file-audio", "text-pink-500", "bg-pink-50"];
  if (["zip", "rar", "7z"].includes(ext)) return ["fa-file-zipper", "text-amber-600", "bg-mint"];
  return ["fa-file-lines", "text-ink/60", "bg-light"];
}

export const isImage = (mime: string, name: string) => mime.startsWith("image/") || /\.(png|jpe?g|gif|webp)$/i.test(name);
