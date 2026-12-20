"use client";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { useQ } from "@/lib/hooks";
import { ChatsView } from "./chat";
import { MessagesView } from "./shared";
import { cx } from "./ui";

/** Messages page: a switch between mail-style messages and live chats. */
export function MessagesHub() {
  const [mode, setMode] = useState<"mail" | "chats">("mail");
  const mail = useQ(api.messages.unreadCount) ?? 0;
  const chats = useQ(api.chat.unreadCount) ?? 0;
  const switcher = (
    <div className="mt-4 grid grid-cols-2 rounded-full bg-light p-1 text-sm">
      {([["mail", "Mail", "fa-envelope", mail], ["chats", "Chats", "fa-comments", chats]] as const).map(([k, l, ic, n]) => (
        <button key={k} onClick={() => setMode(k)} className={cx("flex items-center justify-center gap-2 rounded-full py-2 transition", mode === k ? "bg-ink font-medium text-white shadow-sm" : "text-muted hover:text-ink")}>
          <i className={`fa-solid ${ic} text-xs`} />{l}{n > 0 && <span className={cx("grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-medium", mode === k ? "bg-accent text-ink" : "bg-brand text-white")}>{n}</span>}
        </button>
      ))}
    </div>
  );
  return mode === "mail" ? <MessagesView switcher={switcher} /> : <ChatsView switcher={switcher} />;
}
