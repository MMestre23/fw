import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/clients")({ component: AdminClients });

const roleClass = (r: string) =>
  r === "admin"   ? "bg-blue-100 text-blue-700" :
  r === "client"  ? "bg-green-100 text-green-700" :
                    "bg-yellow-100 text-yellow-700";

function AdminClients() {
  const qc = useQueryClient();

  const { data: rows = [] } = useQuery({
    queryKey: ["admin-clients"],
    queryFn: async () =>
      (await supabase
        .from("user_roles")
        .select("id, role, created_at, profile:profiles(id, full_name, email, phone, company, created_at)")
        .order("created_at", { ascending: false })
      ).data ?? [],
  });

  const setRole = async (roleRowId: string, role: string) => {
    const { error } = await supabase.from("user_roles").update({ role: role as any }).eq("id", roleRowId);
    if (error) return toast.error(error.message);
    toast.success("Role updated");
    qc.invalidateQueries({ queryKey: ["admin-clients"] });
  };

  const renderTable = (list: any[]) => (
    <div className="mt-4 rounded-2xl bg-card border border-border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="p-3">Name</th>
            <th className="p-3">Email</th>
            <th className="p-3">Company</th>
            <th className="p-3">Phone</th>
            <th className="p-3">Role</th>
            <th className="p-3">Joined</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {list.map((r: any) => {
            const p = (r.profile as any) ?? {};
            return (
              <tr key={r.id} className="border-t border-border">
                <td className="p-3 font-medium">{p.full_name ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{p.email ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{p.company ?? "—"}</td>
                <td className="p-3 text-muted-foreground">{p.phone ?? "—"}</td>
                <td className="p-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${roleClass(r.role)}`}>{r.role}</span>
                </td>
                <td className="p-3 text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="p-3 text-right space-x-1">
                  {r.role === "pending" && (
                    <Button size="sm" variant="outline" onClick={() => setRole(r.id, "client")}>Approve</Button>
                  )}
                  {r.role === "client" && (
                    <Button size="sm" variant="outline" onClick={() => setRole(r.id, "admin")}>Make admin</Button>
                  )}
                  {r.role === "admin" && (
                    <Button size="sm" variant="outline" onClick={() => setRole(r.id, "client")}>Demote</Button>
                  )}
                </td>
              </tr>
            );
          })}
          {list.length === 0 && (
            <tr><td colSpan={7} className="p-10 text-center text-muted-foreground">No users in this group.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const pending = rows.filter((r: any) => r.role === "pending");
  const clients = rows.filter((r: any) => r.role === "client");
  const admins  = rows.filter((r: any) => r.role === "admin");

  return (
    <div>
      <h1 className="text-3xl font-display font-bold">Clients</h1>
      <p className="text-sm text-muted-foreground mt-1">Manage user accounts and access roles.</p>
      <Tabs defaultValue="all" className="mt-6">
        <TabsList>
          <TabsTrigger value="all">All ({rows.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
          <TabsTrigger value="clients">Clients ({clients.length})</TabsTrigger>
          <TabsTrigger value="admins">Admins ({admins.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="all">{renderTable(rows)}</TabsContent>
        <TabsContent value="pending">{renderTable(pending)}</TabsContent>
        <TabsContent value="clients">{renderTable(clients)}</TabsContent>
        <TabsContent value="admins">{renderTable(admins)}</TabsContent>
      </Tabs>
    </div>
  );
}
