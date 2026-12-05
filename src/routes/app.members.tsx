import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, UserPlus, Crown, Shield, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { PageHeader, StatusBadge } from "@/components/tenant/StatusBadge";
import { canManage, ROLES, useTenant, type Role } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/members")({
  head: () => ({ meta: [{ title: "Members — TenantOS" }, { name: "description", content: "Invite and manage organization members." }, { property: "og:title", content: "Members — TenantOS" }, { property: "og:description", content: "Invite and manage organization members." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Members,
});

const icon = { "Super Admin": Crown, "Organization Admin": Shield, Employee: User } as const;

function Members() {
  const { employees, role, addEmployee, updateEmployee } = useTenant();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("Employee");
  const active = employees.filter((e) => e.status !== "Invited");
  const pending = employees.filter((e) => e.status === "Invited");
  if (!canManage(role)) return <p className="text-muted-foreground">Only admins can manage members.</p>;

  return (
    <div>
      <PageHeader title={`${active.length} Members`} sub="Manage who belongs to Fellow Technology.">
        <Button onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" />Invite member</Button>
      </PageHeader>
      <Tabs defaultValue="members">
        <TabsList><TabsTrigger value="members">Members</TabsTrigger><TabsTrigger value="invites">Invites ({pending.length})</TabsTrigger></TabsList>
        <TabsContent value="members" className="mt-4">
          <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">{["Name", "Email", "Role", "Status"].map((h) => <th key={h} className="px-5 py-4 font-medium">{h}</th>)}</tr></thead>
              <tbody>{active.map((m) => (
                <tr key={m.id} className="border-b last:border-0">
                  <td className="px-5 py-3 font-medium">{m.firstName} {m.lastName}</td>
                  <td className="px-5 py-3 text-muted-foreground">{m.email}</td>
                  <td className="px-5 py-3">
                    <Select value={m.role} onValueChange={(v) => { updateEmployee(m.id, { role: v as Role }); toast.success("Role updated"); }}>
                      <SelectTrigger aria-label={`Role for ${m.firstName}`} className="h-8 w-auto gap-1 border-0 px-0 text-primary shadow-none">{m.role}</SelectTrigger>
                      <SelectContent>{ROLES.filter((r) => r.name !== "Super Admin").map((r) => <SelectItem key={r.name} value={r.name}>{r.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </td>
                  <td className="px-5 py-3"><StatusBadge status={m.status} /></td>
                </tr>))}</tbody>
            </table>
          </div>
        </TabsContent>
        <TabsContent value="invites" className="mt-4">
          {pending.length === 0 ? (
            <div className="rounded-xl border bg-card p-12 text-center"><UserPlus className="mx-auto h-10 w-10 text-primary" /><p className="mt-3 text-lg font-medium text-primary">Invite team</p><p className="text-sm text-muted-foreground">There are no pending invitations.</p></div>
          ) : (
            <div className="space-y-2">{pending.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border bg-card p-4"><div><p className="font-medium">{p.email}</p><p className="text-xs text-muted-foreground">{p.role}</p></div>
                <Button variant="outline" size="sm" onClick={() => { updateEmployee(p.id, { status: "Active" }); toast.success("Marked as accepted"); }}>Mark accepted</Button></div>
            ))}</div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Invite organization members</DialogTitle></DialogHeader>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            const name = email.split("@")[0] ?? "member";
            addEmployee({ firstName: name.charAt(0).toUpperCase() + name.slice(1), lastName: "", email, phone: "", department: "Operations", title: "", role: inviteRole, status: "Invited" });
            toast.success(`Invite sent to ${email}`); setEmail(""); setOpen(false);
          }}>
            <div className="space-y-1.5"><Label htmlFor="ie">Invite by email</Label><Input id="ie" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" /></div>
            <div className="space-y-1.5"><Label>Access level</Label>
              <div className="space-y-1 rounded-xl border p-1">
                {ROLES.filter((r) => r.name !== "Super Admin").map((r) => { const I = icon[r.name]; return (
                  <button type="button" key={r.name} onClick={() => setInviteRole(r.name)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ${inviteRole === r.name ? "bg-primary/10" : "hover:bg-muted"}`}>
                    <I className="h-4 w-4 text-primary" /><div className="flex-1"><p className="text-sm font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.desc}</p></div>{inviteRole === r.name && <Check className="h-4 w-4 text-primary" />}
                  </button>); })}
              </div>
            </div>
            <Textarea placeholder="Optional message" />
            <Button type="submit" className="w-full"><UserPlus className="h-4 w-4" />Send invite</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
