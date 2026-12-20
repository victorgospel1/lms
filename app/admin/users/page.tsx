"use client";
import { useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { genPassword, useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Avatar, Badge, Button, Card, Confirm, Empty, Field, IconButton, Input, Modal, Select, Spinner, Table, Tabs, Textarea } from "@/components/ui";
import { useToast } from "@/components/Toast";

type RoleTab = "student" | "teacher" | "parent" | "admin";
type U = NonNullable<ReturnType<typeof useQ<typeof api.users.list>>>[number];
type Creds = { name: string; username: string; password: string }[];

function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const toast = useToast();
  return <Button size="sm" variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(text); toast("Copied to clipboard."); } catch { toast("Could not copy. Select the text and copy it manually.", "err"); } }}><i className="fa-regular fa-copy" /> {label}</Button>;
}

function CredentialsModal({ creds, onClose }: { creds: Creds | null; onClose: () => void }) {
  const text = (creds ?? []).map((c) => `${c.name}\nUsername: ${c.username}\nPassword: ${c.password}`).join("\n\n");
  return (
    <Modal open={!!creds} onClose={onClose} title={creds && creds.length > 1 ? `${creds.length} accounts created` : "Account created"} wide={!!creds && creds.length > 1}
      footer={<><CopyBtn text={text} label="Copy details" /><Button variant="outline" onClick={() => window.print()}><i className="fa-solid fa-print" /> Print</Button><Button onClick={onClose}>Done</Button></>}>
      <p className="mb-4 rounded-xl bg-sand px-4 py-3 text-xs text-amber-900">Write these details down or share them now. For security the password cannot be shown again, but you can always reset it. Each person will be asked to choose their own password at first sign-in.</p>
      <div className="print-area grid gap-3 sm:grid-cols-2">
        {(creds ?? []).map((c) => (
          <div key={c.username} className="rounded-xl border border-line p-4 text-sm">
            <p className="font-medium">{c.name}</p>
            <p className="mt-2 text-muted">Username <span className="ml-2 font-mono text-ink">{c.username}</span></p>
            <p className="text-muted">Password <span className="ml-2 font-mono text-ink">{c.password}</span></p>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export default function UsersPage() {
  const all = useQ(api.users.list, {});
  const classes = useQ(api.academics.classOptions);
  const [tab, setTab] = useState<RoleTab>("student");
  const [q, setQ] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [edit, setEdit] = useState<U | "new" | null>(null);
  const [reset, setReset] = useState<U | null>(null);
  const [del, setDel] = useState<U | null>(null);
  const [bulk, setBulk] = useState(false);
  const [creds, setCreds] = useState<Creds | null>(null);
  const remove = useM(api.users.remove);
  const counts = useMemo(() => ({ student: 0, teacher: 0, parent: 0, admin: 0, ...Object.fromEntries(["student", "teacher", "parent", "admin"].map((r) => [r, (all ?? []).filter((u) => u.role === r).length])) }), [all]);
  const rows = (all ?? []).filter((u) => u.role === tab && (!q || (u.name + u.username).toLowerCase().includes(q.toLowerCase())) && (!classFilter || u.classId === classFilter));
  return (
    <Page title="Users" sub="Create accounts, set passwords, link parents to students and assign classes."
      actions={<>{tab === "student" && <Button variant="outline" onClick={() => setBulk(true)}><i className="fa-solid fa-file-import" /> Import students</Button>}<Button onClick={() => setEdit("new")}><i className="fa-solid fa-user-plus" /> Add {tab}</Button></>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={setTab} items={[{ id: "student", label: "Students", count: counts.student }, { id: "teacher", label: "Teachers", count: counts.teacher }, { id: "parent", label: "Parents", count: counts.parent }, { id: "admin", label: "Admins", count: counts.admin }]} />
        <div className="flex gap-2">
          {tab === "student" && <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="!w-40"><option value="">All classes</option>{(classes ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</Select>}
          <div className="relative"><i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-muted" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or username" className="!w-60 !pl-9" /></div>
        </div>
      </div>
      {!all ? <Spinner /> : (
        <Table head={["Name", "Username", tab === "student" ? "Class" : tab === "parent" ? "Children" : "Contact", "Status", ""]}
          empty={rows.length === 0 ? <Empty icon="fa-users" title={q || classFilter ? "No matches" : `No ${tab}s yet`} hint={q || classFilter ? "Try a different search." : `Add your first ${tab} to get started.`} action={!q && !classFilter ? <Button onClick={() => setEdit("new")}>Add {tab}</Button> : undefined} /> : null}>
          {rows.map((u) => (
            <tr key={u._id}>
              <td><div className="flex items-center gap-3"><Avatar name={u.name} size={34} /><div><p className="font-medium">{u.name}</p>{u.email && <p className="text-xs text-muted">{u.email}</p>}</div></div></td>
              <td className="font-mono text-xs">{u.username}</td>
              <td className="text-muted">{tab === "student" ? u.className ?? "—" : tab === "parent" ? (u.childNames.join(", ") || "None linked") : (u.phone || u.email || "—")}</td>
              <td><Badge tone={u.active ? "green" : "red"}>{u.active ? "Active" : "Disabled"}</Badge></td>
              <td><div className="flex justify-end gap-1.5">
                <IconButton icon="fa-key" label="Reset password" onClick={() => setReset(u)} />
                <IconButton icon="fa-pen" label="Edit" onClick={() => setEdit(u)} />
                <IconButton icon="fa-trash" label="Delete" className="hover:!bg-red-100 hover:text-red-600" onClick={() => setDel(u)} />
              </div></td>
            </tr>
          ))}
        </Table>
      )}
      {edit && <UserForm key={edit === "new" ? "new" + tab : edit._id} role={tab} user={edit === "new" ? null : edit} onClose={() => setEdit(null)} onCreated={(c) => setCreds([c])} />}
      {reset && <ResetModal user={reset} onClose={() => setReset(null)} onDone={(c) => setCreds([c])} />}
      {bulk && <BulkModal onClose={() => setBulk(false)} onDone={(c) => setCreds(c)} />}
      <CredentialsModal creds={creds} onClose={() => setCreds(null)} />
      <Confirm open={!!del} title={`Delete ${del?.name}?`} body={del?.role === "student" ? "This permanently removes the student with all their submissions and test attempts." : "This permanently removes the account. Disable it instead if you only want to stop it from signing in."} onClose={() => setDel(null)} onConfirm={async () => { if (del && (await remove.run({ id: del._id }, "User deleted."))) setDel(null); }} />
    </Page>
  );
}

function UserForm({ role, user, onClose, onCreated }: { role: RoleTab; user: U | null; onClose: () => void; onCreated: (c: Creds[number]) => void }) {
  const classes = useQ(api.academics.classOptions);
  const students = useQ(api.users.list, role === "parent" ? { role: "student" } : "skip");
  const create = useM(api.users.create);
  const update = useM(api.users.update);
  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState(user ? "" : genPassword());
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [classId, setClassId] = useState<string>(user?.classId ?? "");
  const [children, setChildren] = useState<string[]>(user?.childIds ?? []);
  const [active, setActive] = useState(user?.active ?? true);
  const [childQ, setChildQ] = useState("");
  const [busy, setBusy] = useState(false);
  const cand = (students ?? []).filter((s) => !childQ || s.name.toLowerCase().includes(childQ.toLowerCase()));
  return (
    <Modal open onClose={onClose} title={user ? `Edit ${user.name}` : `Add ${role}`} footer={
      <><Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={busy} onClick={async () => {
          setBusy(true);
          if (user) {
            const ok = await update.run({ id: user._id, name, email, phone, active, classId: classId ? (classId as Id<"classes">) : undefined, childIds: children as Id<"users">[] }, "Saved.");
            setBusy(false); if (ok) onClose();
          } else {
            const r = await create.run({ role, name, username: username || undefined, password, email, phone, classId: classId ? (classId as Id<"classes">) : undefined, childIds: children as Id<"users">[] });
            setBusy(false);
            if (r) { onCreated({ name, username: r.username, password }); onClose(); }
          }
        }}>{user ? "Save changes" : "Create account"}</Button></>
    }>
      <div className="space-y-4">
        <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
        {!user && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username" hint="Leave empty to generate one automatically"><Input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" placeholder="auto" /></Field>
            <Field label="Password" hint="Shown once after creating">
              <div className="flex gap-2"><Input value={password} onChange={(e) => setPassword(e.target.value)} className="font-mono" /><Button variant="outline" type="button" onClick={() => setPassword(genPassword())} title="Generate"><i className="fa-solid fa-wand-magic-sparkles" /></Button></div>
            </Field>
          </div>
        )}
        {role === "student" && (
          <Field label="Class"><Select value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Choose a class…</option>{(classes ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</Select></Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email (optional)"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Phone (optional)"><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        </div>
        {role === "parent" && (
          <Field label={`Children (${children.length} selected)`}>
            <Input value={childQ} onChange={(e) => setChildQ(e.target.value)} placeholder="Search students…" className="mb-2" />
            <div className="max-h-44 divide-y divide-line overflow-y-auto rounded-xl border border-line">
              {cand.length === 0 && <p className="p-3 text-xs text-muted">No students found.</p>}
              {cand.map((s) => (
                <label key={s._id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-page">
                  <input type="checkbox" className="accent-brand" checked={children.includes(s._id)} onChange={(e) => setChildren(e.target.checked ? [...children, s._id] : children.filter((x) => x !== s._id))} />
                  <span className="flex-1">{s.name}</span><span className="text-xs text-muted">{s.className}</span>
                </label>
              ))}
            </div>
          </Field>
        )}
        {user && <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="accent-brand" checked={active} onChange={(e) => setActive(e.target.checked)} />Account is active (untick to stop this person from signing in)</label>}
      </div>
    </Modal>
  );
}

function ResetModal({ user, onClose, onDone }: { user: U; onClose: () => void; onDone: (c: Creds[number]) => void }) {
  const reset = useM(api.users.resetPassword);
  const [pw, setPw] = useState(genPassword());
  const [busy, setBusy] = useState(false);
  return (
    <Modal open onClose={onClose} title={`Reset password for ${user.name}`} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={async () => { setBusy(true); const ok = await reset.run({ id: user._id, password: pw }); setBusy(false); if (ok) { onDone({ name: user.name, username: user.username, password: pw }); onClose(); } }}>Set password</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-muted">They will be signed out everywhere and asked to choose their own password the next time they sign in.</p>
        <Field label="New password"><div className="flex gap-2"><Input value={pw} onChange={(e) => setPw(e.target.value)} className="font-mono" /><Button variant="outline" type="button" onClick={() => setPw(genPassword())}><i className="fa-solid fa-wand-magic-sparkles" /></Button></div></Field>
      </div>
    </Modal>
  );
}

function BulkModal({ onClose, onDone }: { onClose: () => void; onDone: (c: Creds) => void }) {
  const classes = useQ(api.academics.classOptions);
  const bulk = useM(api.users.bulkCreateStudents);
  const [classId, setClassId] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Modal open onClose={onClose} title="Import students" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={async () => {
      if (!classId) return toast("Choose a class first.", "err");
      const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
        const [name, username, password] = l.split(/[,\t]/).map((x) => x.trim());
        return { name: name ?? "", username: username || undefined, password: password || genPassword() };
      });
      setBusy(true);
      const res = await bulk.run({ classId: classId as Id<"classes">, rows });
      setBusy(false);
      if (res) { onDone(res); onClose(); }
    }}>Create accounts</Button></>}>
      <div className="space-y-4">
        <Field label="Class for all of these students"><Select value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Choose a class…</option>{(classes ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</Select></Field>
        <Field label="One student per line" hint="Format: Full name, username (optional), password (optional). Missing usernames and passwords are generated.">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder={"Chika Okafor\nBayo Adeyemi, bayo.a\nTunde Bello, , tunde123"} className="font-mono text-xs" />
        </Field>
      </div>
    </Modal>
  );
}
