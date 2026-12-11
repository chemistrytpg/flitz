
# Flitz – Snap-Style Web-App

```bash
npm install
npm run dev
```

Flitz benötigt Supabase-Zugangsdaten und verwendet echte registrierte Konten, Freundschaften und Nachrichten. Es gibt keinen Demo-Modus und keine automatisch erzeugten Beispielkontakte oder Fake-Antworten.

## Supabase einrichten

1. Supabase-Projekt öffnen.
2. SQL Editor öffnen und `supabase/schema.sql` ausführen.
3. Authentication → Providers → Email konfigurieren.
4. Project Settings → API öffnen.
5. Project URL und anon public Key kopieren.
6. GitHub → Settings → Secrets and variables → Actions öffnen.
7. Repository-Secrets anlegen:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
8. Authentication → URL Configuration öffnen und die GitHub-Pages-Adresse als Site URL eintragen.

## Social-Funktionen

Nach dem bisherigen `supabase/schema.sql` zusätzlich diese Migration im Supabase SQL Editor ausführen:

`supabase/migrations/20261211_social_features.sql`

Sie ergänzt Freundschaftsanfragen, eingehende Anfragen, Vorschläge über gemeinsame Kontakte und das Entfernen von Freunden.

## Account-Löschung

Die Kontolöschung läuft über die Supabase Edge Function:

`supabase/functions/delete-account/index.ts`

Deployment:

```bash
supabase functions deploy delete-account
```

Den Service-Role-Key niemals im Frontend oder in einer Variable mit `VITE_`-Präfix hinterlegen.

## Passwort zurücksetzen

In Supabase unter Authentication → URL Configuration die lokale und veröffentlichte App-URL als Redirect erlauben. Die Password-Recovery-E-Mail muss aktiviert sein.
