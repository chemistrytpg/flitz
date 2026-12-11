# Flitz – Snap-Style Web-App

```bash
npm install
npm run dev      # http://localhost:5173
```
Ohne Supabase-Zugangsdaten läuft die App im **Demo-Modus** (Mock-Daten, localStorage).

## Echte Accounts & Moderation (Supabase)
1. Projekt auf https://supabase.com anlegen.
2. SQL Editor → Inhalt von `supabase/schema.sql` einfügen → Run.
3. Authentication → Providers → Email: für Tests „Confirm email“ ausschalten (oder E-Mails bestätigen).
4. Project Settings → API: `Project URL` und `anon public` Key kopieren.
5. Lokal: `.env.example` nach `.env` kopieren und Werte eintragen.
6. GitHub: Repo → Settings → Secrets and variables → Actions → Secrets `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` anlegen.
7. Authentication → URL Configuration: Site URL auf `https://DEIN-NAME.github.io/flitz/` setzen.
8. Nach der ersten Registrierung dich zum Admin machen (SQL Editor):
   `update public.profiles set role = 'admin' where username = 'dein_benutzername';`
