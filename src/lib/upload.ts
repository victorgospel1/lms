import type { Id } from "../../convex/_generated/dataModel";

export async function uploadFile(getUrl: () => Promise<string>, file: File): Promise<Id<"_storage">> {
  if (file.size > 15 * 1024 * 1024) throw new Error("Files must be 15 MB or smaller.");
  const url = await getUrl();
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
  if (!res.ok) throw new Error("Upload failed. Please try again.");
  const { storageId } = await res.json();
  return storageId as Id<"_storage">;
}
