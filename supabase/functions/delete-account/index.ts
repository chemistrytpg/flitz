import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const authorization = req.headers.get('Authorization');
  if (!authorization) return Response.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  let body: { confirm?: string };
  try { body = await req.json(); } catch { return Response.json({ error: 'Ungültige Anfrage.' }, { status: 400 }); }
  if (body.confirm !== 'DELETE') return Response.json({ error: 'Löschung nicht bestätigt.' }, { status: 400 });
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return Response.json({ error: 'Server-Konfiguration unvollständig.' }, { status: 500 });
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return Response.json({ error: 'Sitzung ungültig.' }, { status: 401 });
  const admin = createClient(url, service);
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return Response.json({ error: 'Konto konnte nicht gelöscht werden.' }, { status: 500 });
  return Response.json({ success: true });
});
