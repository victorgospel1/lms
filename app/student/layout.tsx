"use client";
import { Shell } from "@/components/Shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell role="student">{children}</Shell>;
}
