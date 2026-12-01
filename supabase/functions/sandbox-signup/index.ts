// Registo de contas de sandbox do Investment Intelligence, a partir de um link de convite (?convite=CÓDIGO).
// Sem sessão (verify_jwt desligado): quem tem o link escreve o email; a função confirma o convite (tabela
// sandbox_invites, só lida com a chave de serviço), cria a conta já marcada com app_metadata.sandbox = true e manda o
// email para a pessoa definir a palavra-passe. Nenhuma palavra-passe passa por aqui. Emails da equipa são recusados.
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "", SVC = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const APP = "https://rodrinova.github.io/nova-compass/";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...cors, "Content-Type": "application/json" } });
// a chave nova (sb_secret_…) só vai no apikey; a antiga (JWT) também como Bearer
const svc: Record<string, string> = SVC.startsWith("eyJ") ? { apikey: SVC, Authorization: `Bearer ${SVC}` } : { apikey: SVC };
const rest = (path: string, init: RequestInit = {}) => fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { ...svc, "Content-Type": "application/json", ...(init.headers || {}) } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não suportado" }, 405);
  try {
    const b = await req.json().catch(() => ({}));
    const code = String(b.code || "").trim().slice(0, 100);
    const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
    if (!/^[a-f0-9]{20,64}$/.test(code)) return json({ error: "Este link de convite não é válido." }, 403);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Escreve um email válido." }, 400);
    const inv = (await (await rest(`sandbox_invites?code=eq.${code}&select=code,uses_left`)).json())?.[0];
    if (!inv || inv.uses_left <= 0) return json({ error: "Este link de convite já não é válido. Pede um novo à NOVA." }, 403);
    // a equipa entra com a conta normal (não pode ficar presa no sandbox)
    const team = await (await rest(`team_members?email=ilike.${encodeURIComponent(email)}&select=id`)).json();
    if (Array.isArray(team) && team.length) return json({ error: "Este email é da equipa da NOVA: entra com a tua conta habitual." }, 409);
    const cr = await fetch(`${SB_URL}/auth/v1/admin/users`, { method: "POST", headers: { ...svc, "Content-Type": "application/json" },
      body: JSON.stringify({ email, email_confirm: true, app_metadata: { sandbox: true } }) });
    if (!cr.ok) {
      const t = await cr.text();
      if (cr.status === 422 || /already|exists|registered/i.test(t)) return json({ error: "Este email já tem conta. Volta ao ecrã de entrada e usa «Esqueci-me da palavra-passe»." }, 409);
      return json({ error: "Não foi possível criar a conta. Tenta outra vez daqui a pouco." }, 500);
    }
    await rest(`sandbox_invites?code=eq.${code}`, { method: "PATCH", body: JSON.stringify({ uses_left: inv.uses_left - 1, last_used_at: new Date().toISOString() }) });
    // email para definir a palavra-passe (o mesmo do «Esqueci-me»; o link volta à app, que pede a palavra-passe nova)
    const rc = await fetch(`${SB_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(APP)}`, { method: "POST",
      headers: { apikey: ANON || SVC, "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    if (!rc.ok) return json({ ok: true, mail: false });
    return json({ ok: true, mail: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
