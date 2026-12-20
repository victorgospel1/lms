"use client";
import { Page } from "@/components/Shell";
import { CbtForm, emptyCbt } from "@/components/CbtForm";
import { useState } from "react";

export default function NewCbt() {
  const [initial] = useState(emptyCbt);
  return <Page title="New CBT / exam" sub="Build the questions, set the schedule and publish."><CbtForm initial={initial} locked={false} /></Page>;
}
