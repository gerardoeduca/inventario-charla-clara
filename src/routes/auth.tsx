import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUi } from "@/lib/auth-ui";
import { useServerFn } from "@tanstack/react-start";
import { createFirstOwner, needsOwnerSetup } from "@/lib/setup.functions";
import { Brand } from "@/components/radar/Brand";
import { PASSWORD_MIN } from "@/lib/users";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { perfil?: "vendedor" | "administrador" } => search["perfil"] === "vendedor" || search["perfil"] === "administrador" ? { perfil: search["perfil"] } : {},
  head: () => ({
    meta: [
      { title: "Iniciar sesión · ai Stock®" },
      { name: "description", content: "Acceso autorizado de vendedores y administradores a ai Stock." },
      { property: "og:title", content: "Iniciar sesión · ai Stock®" },
      { property: "og:description", content: "Acceso privado al catálogo multisucursal de ai Stock." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { perfil } = Route.useSearch();
  const { user, ready } = useAuthUi();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [setupMode, setSetupMode] = useState(false);
  const [canSetup, setCanSetup] = useState(false);
  const [setupPassword, setSetupPassword] = useState("");
  const checkSetup = useServerFn(needsOwnerSetup);
  const createOwner = useServerFn(createFirstOwner);

  useEffect(() => { void checkSetup().then(setCanSetup).catch(() => setCanSetup(false)); }, [checkSetup]);

  useEffect(() => {
    if (ready && user) void navigate({ to: "/dashboard", replace: true });
  }, [navigate, ready, user]);

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    if (setupMode) {
      const r = await createOwner({ data: { email, password, setupPassword } }).catch(() => ({ ok: false as const, error: "No se pudo crear la cuenta." }));
      if (!r.ok) { setError(r.error); setPending(false); return; }
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setError("No se pudo iniciar sesión. Comprueba el correo y la contraseña o solicita acceso al administrador.");
      setPending(false);
      return;
    }
    await navigate({ to: "/dashboard", replace: true });
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6">
      <div className="mb-6"><Brand /></div>
      <form onSubmit={signIn} className="space-y-4 rounded-lg border bg-card p-5">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">{perfil === "administrador" ? "Acceso de Administrador" : perfil === "vendedor" ? "Acceso de Vendedor" : "Acceso a ai Stock"}</h1>
          <p className="text-xs text-muted-foreground">Ingresa con tu cuenta autorizada. Los permisos corresponden al rol asignado por el administrador.</p>
        </div>
        <label className="block space-y-1 text-sm">
          <span>Correo</span>
          <Input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Contraseña</span>
          <Input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {setupMode && (
          <label className="block space-y-1 text-sm">
            <span>Clave de configuración inicial</span>
            <Input type="password" required value={setupPassword} onChange={(event) => setSetupPassword(event.target.value)} />
            <span className="text-xs text-muted-foreground">La contraseña de tu cuenta debe tener al menos {PASSWORD_MIN} caracteres.</span>
          </label>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending || !ready || Boolean(user)}>
          {pending ? "Procesando…" : setupMode ? "Crear administrador y entrar" : "Iniciar sesión"}
        </Button>
        {canSetup && (
          <Button variant="link" type="button" className="h-auto w-full whitespace-normal text-xs" onClick={() => { setSetupMode(!setupMode); setError(""); }}>
            {setupMode ? "Volver a iniciar sesión" : "Primer acceso: crear la cuenta de administrador"}
          </Button>
        )}
      </form>
      <Button asChild variant="link" className="mt-3"><Link to="/">Volver al inicio</Link></Button>
    </main>
  );
}
