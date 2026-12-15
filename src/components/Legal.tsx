import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

// Trage hier deine Angaben ein (Platzhalter in eckigen Klammern ersetzen).
export const LEGAL = {
  operator: '[Name des Betreibers]',
  address: '[Straße Nr., PLZ Ort, Land]',
  email: '[E-Mail-Adresse]',
  region: '[Standort/Region des Supabase-Projekts, z. B. Frankfurt]',
};

export type Doc = 'datenschutz' | 'bedingungen' | 'impressum';
const TABS: { id: Doc; label: string }[] = [
  { id: 'datenschutz', label: 'Datenschutz' },
  { id: 'bedingungen', label: 'Bedingungen' },
  { id: 'impressum', label: 'Impressum' },
];
const DOCS: Record<Doc, { h: string; p: string }[]> = {
  datenschutz: [
    { h: 'Verantwortlicher', p: `${LEGAL.operator}, ${LEGAL.address}, ${LEGAL.email}` },
    { h: 'Welche Daten wir verarbeiten', p: 'Konto: E-Mail-Adresse, Benutzername und Passwort (nur als Hash gespeichert). Inhalte: Nachrichten, Snaps (Bilder), Stories, Freundschaften, Anfragen und Blockierungen sowie dein Profilbild oder Charakter. Beiträge in „Entdecken“ (Bild, Likes) sind für alle angemeldeten Nutzer sichtbar. Meldungen: Grund, Beschreibung und eine Kopie des gemeldeten Inhalts. Technische Daten: IP-Adresse und Zeitstempel in den Server-Protokollen der eingesetzten Dienste.' },
    { h: 'Zwecke und Rechtsgrundlagen', p: 'Bereitstellung der App und deines Kontos (Art. 6 Abs. 1 lit. b DSGVO). Sicherheit, Missbrauchsabwehr und Moderation (Art. 6 Abs. 1 lit. f DSGVO).' },
    { h: 'Kamera', p: 'Die Kamera wird nur nach deiner Erlaubnis im Browser genutzt. Aufnahmen bleiben auf deinem Gerät, bis du sie sendest.' },
    { h: 'Dienstleister', p: `Hosting der Webseite: GitHub Pages (GitHub/Microsoft). Datenbank und Anmeldung: Supabase, Standort ${LEGAL.region}. Dabei kann eine Übermittlung in Drittländer stattfinden, in der Regel auf Basis von Standardvertragsklauseln.` },
    { h: 'Speicherdauer', p: 'Konto- und Inhaltsdaten bis zur Löschung deines Kontos. Stories sind 24 Stunden sichtbar. Meldungen werden gespeichert, bis sie bearbeitet sind und solange es zur Rechtsverfolgung nötig ist.' },
    { h: 'Lokaler Speicher', p: 'Die App nutzt den lokalen Speicher deines Browsers für Anmeldung und Einstellungen. Das ist technisch notwendig. Es gibt kein Tracking und keine Werbe-Cookies.' },
    { h: 'Deine Rechte', p: 'Du hast Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Dein Konto kannst du selbst unter Profil → „Konto löschen“ entfernen. Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren.' },
    { h: 'Mindestalter', p: 'Die Nutzung ist ab 16 Jahren vorgesehen.' },
  ],
  bedingungen: [
    { h: 'Konto', p: 'Du musst mindestens 16 Jahre alt sein, richtige Angaben machen und deine Zugangsdaten geheim halten.' },
    { h: 'Erlaubte Nutzung', p: 'Nicht erlaubt sind Belästigung, Mobbing und Drohungen, Hass und Hetze, rechtswidrige Inhalte, sexuelle Inhalte (insbesondere mit oder über Minderjährige), Gewaltdarstellungen, Spam und Betrug, das Vortäuschen einer fremden Identität sowie Aufnahmen von Personen ohne deren Zustimmung.' },
    { h: 'Deine Inhalte', p: 'Du bleibst Inhaber deiner Inhalte und bist für sie verantwortlich. Du erlaubst uns, sie zu speichern und an die von dir gewählten Empfänger zu übertragen. Beiträge in „Entdecken“ sind für alle angemeldeten Nutzer sichtbar, poste dort nur Inhalte, die du öffentlich zeigen möchtest.' },
    { h: 'Snaps und Screenshots', p: 'Snaps können nach dem Ansehen ausgeblendet werden. Wir können aber nicht verhindern, dass Empfänger Screenshots oder Fotos machen.' },
    { h: 'Melden und Moderation', p: 'Du kannst Nutzer und Nachrichten melden und Nutzer blockieren. Wir prüfen Meldungen und können Inhalte entfernen und Konten sperren. Bei Straftaten können Hinweise an Behörden weitergegeben werden.' },
    { h: 'Haftung', p: 'Die App wird ohne Gewähr bereitgestellt. Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit sowie bei Verletzung von Leben, Körper und Gesundheit. Im Übrigen haften wir nur bei Verletzung wesentlicher Vertragspflichten, begrenzt auf den vorhersehbaren Schaden.' },
    { h: 'Kündigung', p: 'Du kannst dein Konto jederzeit in der App löschen. Bei Verstößen können wir dein Konto sperren.' },
    { h: 'Kontakt', p: LEGAL.email },
  ],
  impressum: [
    { h: 'Angaben nach § 5 DDG', p: `${LEGAL.operator}\n${LEGAL.address}` },
    { h: 'Kontakt', p: LEGAL.email },
  ],
};

export function LegalModal({ initial = 'datenschutz', onClose }: { initial?: Doc; onClose: () => void }) {
  const [tab, setTab] = useState<Doc>(initial);
  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-center bg-black/55 md:items-center md:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-label="Rechtliches">
      <div className="theme-panel flex h-full w-full max-w-[460px] animate-slide-up flex-col overflow-hidden md:h-[min(780px,100%)] md:rounded-[30px]" onClick={e => e.stopPropagation()}>
        <header className="flex items-center gap-2 border-b border-[var(--line)] px-4 py-3">
          <h2 className="flex-1 text-lg font-extrabold">Rechtliches</h2>
          <button onClick={onClose} aria-label="Schließen" className="rounded-full p-1.5 hover:bg-black/5 dark:hover:bg-white/10"><X /></button>
        </header>
        <div className="flex gap-1 px-4 pt-3">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`flex-1 rounded-xl py-2 text-xs font-extrabold transition ${tab === t.id ? 'bg-violet-600 text-white' : 'bg-black/5 text-[var(--muted)] dark:bg-white/10'}`}>{t.label}</button>
          ))}
        </div>
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-600">Vorlage ohne Rechtsberatung. Bitte vor dem öffentlichen Betrieb rechtlich prüfen lassen und die Platzhalter in eckigen Klammern (in src/components/Legal.tsx) ersetzen.</p>
          {DOCS[tab].map(s => (
            <section key={s.h}>
              <h3 className="text-sm font-extrabold">{s.h}</h3>
              <p className="mt-1 whitespace-pre-line text-sm text-[var(--muted)]">{s.p}</p>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
