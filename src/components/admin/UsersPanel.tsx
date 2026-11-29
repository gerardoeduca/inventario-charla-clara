import { useState, type FormEvent } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { createAppUser, deleteAppUser, listAppUsers, setAppUserPassword, setAppUserRole } from "@/lib/users.functions";
import { PASSWORD_MIN, roleLabel, type ManagedRole } from "@/lib/users";
import { fmtBogota } from "@/lib/inventory";

export const usersQuery = queryOptions({ queryKey: ["app-users"], queryFn: () => listAppUsers() });

type Result = { ok: true } | { ok: false; error: string };

function useAction<V>(fn: (v: { data: V }) => Promise<Result>, success: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: V) => fn({ data }),
    onSuccess: (r) => {
      if (r.ok) toast.success(success); else toast.error(r.error);
      void qc.invalidateQueries({ queryKey: ["app-users"] });
      void qc.invalidateQueries({ queryKey: ["inventory-workspace"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "No se pudo completar la acción."),
  });
}

export function UsersPanel() {
  const { data: users } = useSuspenseQuery(usersQuery);
  const create = useAction(useServerFn(createAppUser), "Usuario creado");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<ManagedRole>("vendor");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate({ email, password, role }, { onSuccess: (r) => { if (r.ok) { setEmail(""); setPassword(""); } } });
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="grid gap-3 rounded-xl border bg-card p-4 shadow-soft sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <label className="space-y-1 text-sm"><span className="font-medium">Correo</span>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vendedor@tienda.co" /></label>
        <label className="space-y-1 text-sm"><span className="font-medium">Contraseña inicial</span>
          <Input type="text" required minLength={PASSWORD_MIN} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={`Mínimo ${PASSWORD_MIN} caracteres`} /></label>
        <label className="space-y-1 text-sm"><span className="font-medium">Rol</span>
          <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={role} onChange={(e) => setRole(e.target.value as ManagedRole)}>
            <option value="vendor">Vendedor</option><option value="admin">Administrador</option>
          </select></label>
        <Button type="submit" disabled={create.isPending}>{create.isPending ? "Creando…" : "Crear usuario"}</Button>
        <p className="text-xs text-muted-foreground sm:col-span-4">No se envían correos. Entrega la contraseña al usuario en persona; podrá entrar de inmediato.</p>
      </form>

      <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr><th className="px-3 py-2">Usuario</th><th className="px-3 py-2">Rol</th><th className="hidden px-3 py-2 md:table-cell">Último ingreso</th><th className="px-3 py-2 text-right">Acciones</th></tr>
          </thead>
          <tbody>{users.map((u) => <UserRow key={u.id} user={u} />)}</tbody>
        </table>
      </div>
    </div>
  );
}

type AppUser = { id: string; email: string; role: ManagedRole | null; lastSignInAt: string | null; isSelf: boolean };

function UserRow({ user }: { user: AppUser }) {
  const setRole = useAction(useServerFn(setAppUserRole), "Rol actualizado");
  const setPass = useAction(useServerFn(setAppUserPassword), "Contraseña cambiada");
  const remove = useAction(useServerFn(deleteAppUser), "Usuario eliminado");
  const [newPass, setNewPass] = useState("");
  const busy = setRole.isPending || setPass.isPending || remove.isPending;

  return (
    <tr className="border-t align-top">
      <td className="px-3 py-2"><div className="font-medium">{user.email}</div>{user.isSelf && <div className="text-xs text-muted-foreground">Tu cuenta</div>}</td>
      <td className="px-3 py-2">
        {user.isSelf ? <Badge className="bg-admin text-admin-foreground">{roleLabel(user.role)}</Badge> : (
          <select aria-label={`Rol de ${user.email}`} disabled={busy} className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            value={user.role ?? "none"} onChange={(e) => setRole.mutate({ userId: user.id, role: e.target.value === "none" ? null : (e.target.value as ManagedRole) })}>
            <option value="vendor">Vendedor</option><option value="admin">Administrador</option><option value="none">Sin acceso</option>
          </select>
        )}
      </td>
      <td className="hidden px-3 py-2 font-mono text-xs text-muted-foreground md:table-cell">{user.lastSignInAt ? fmtBogota(new Date(user.lastSignInAt)) : "nunca"}</td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap justify-end gap-2">
          <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); setPass.mutate({ userId: user.id, password: newPass }, { onSuccess: (r) => { if (r.ok) setNewPass(""); } }); }}>
            <Input aria-label={`Nueva contraseña para ${user.email}`} className="h-8 w-40 text-xs" minLength={PASSWORD_MIN} required value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Nueva contraseña" />
            <Button size="sm" variant="secondary" type="submit" disabled={busy}>Cambiar</Button>
          </form>
          {!user.isSelf && (
            <AlertDialog>
              <AlertDialogTrigger asChild><Button size="sm" variant="destructive" disabled={busy}>Eliminar</Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader><AlertDialogTitle>¿Eliminar a {user.email}?</AlertDialogTitle>
                  <AlertDialogDescription>Perderá el acceso de inmediato. Sus consultas pasadas siguen en la auditoría.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => remove.mutate({ userId: user.id })}>Eliminar</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </td>
    </tr>
  );
}
