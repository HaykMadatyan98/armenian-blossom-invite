import { createFileRoute, Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Ադմին" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const [authState, setAuthState] = useState<"loading" | "unauth" | "auth-no-role" | "admin">("loading");
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      check(session?.user.id);
    });
    supabase.auth.getSession().then(({ data }) => check(data.session?.user.id));
    return () => sub.subscription.unsubscribe();
  }, []);

  const check = async (uid?: string) => {
    if (!uid) { setAuthState("unauth"); return; }
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", uid).eq("role", "admin").maybeSingle();
    setAuthState(data ? "admin" : "auth-no-role");
  };

  if (authState === "loading") {
    return <div className="min-h-screen flex items-center justify-center">Բեռնվում է...</div>;
  }

  if (authState !== "admin") {
    return <AuthScreen authState={authState} />;
  }

  const tabs = [
    { to: "/admin", label: "Կարգավորումներ" },
    { to: "/admin/events", label: "Իրադարձություններ" },
    { to: "/admin/rsvps", label: "Պատասխաններ" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
          <h1 className="font-display text-2xl text-rose-deep">Ադմին վահանակ</h1>
          <div className="flex gap-2 items-center flex-wrap">
            {tabs.map((t) => (
              <Link key={t.to} to={t.to} className={`px-3 py-1.5 rounded-md text-sm transition ${path === t.to ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                {t.label}
              </Link>
            ))}
            <Button variant="ghost" size="sm" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/admin" }); }}>Ելք</Button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  );
}

function AuthScreen({ authState }: { authState: "unauth" | "auth-no-role" }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: `${window.location.origin}/admin` },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Հաշիվ ստեղծվեց։ Հիմա մուտք գործեք։ Ադմին իրավունք պետք է ձեռքով տրվի։");
      setMode("login");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return toast.error(error.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-soft">
      <div className="w-full max-w-md bg-card rounded-3xl p-8 shadow-romantic border">
        <h1 className="font-display text-3xl text-rose-deep text-center mb-2">Ադմին մուտք</h1>
        {authState === "auth-no-role" ? (
          <div className="text-sm text-center text-muted-foreground mb-4">
            <p>Ձեր հաշիվը չունի ադմին իրավունք։</p>
            <p className="mt-2">Հարցրեք ադմինիստրատորին ավելացնել ձեր <code className="text-xs bg-muted px-1 rounded">user_id</code>-ը <code className="text-xs bg-muted px-1 rounded">user_roles</code> աղյուսակում որպես <code className="text-xs bg-muted px-1 rounded">admin</code>։</p>
            <Button variant="ghost" className="mt-4" onClick={() => supabase.auth.signOut()}>Ելք</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 mt-6">
            <div className="space-y-2">
              <Label htmlFor="email">Էլ. փոստ</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Գաղտնաբառ</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "..." : mode === "login" ? "Մուտք" : "Գրանցում"}
            </Button>
            <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="text-sm text-muted-foreground hover:text-foreground w-full text-center">
              {mode === "login" ? "Չունեմ հաշիվ — գրանցվել" : "Արդեն ունեմ հաշիվ — մուտք"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
