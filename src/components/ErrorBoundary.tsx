import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; compact?: boolean }
interface State { err: Error | null }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { err: null };
  static getDerivedStateFromError(err: Error): State { return { err }; }
  componentDidCatch(err: Error, info: ErrorInfo) { console.error('Flitz-Fehler:', err, info.componentStack); }
  render() {
    const { err } = this.state;
    if (!err) return this.props.children;
    return (
      <div role="alert" className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 bg-white p-6 text-center text-neutral-900">
        <div className="text-4xl">😵</div>
        <p className="text-lg font-extrabold">Hier ist etwas schiefgelaufen</p>
        <p className="max-w-xs text-sm text-neutral-500">Der Rest der App funktioniert weiter. Schick diese Meldung weiter, wenn es öfter passiert:</p>
        <pre className="max-h-32 w-full max-w-xs overflow-auto rounded-xl bg-neutral-100 p-3 text-left text-[11px] text-red-600">{err.name}: {err.message}{'\n'}{(err.stack || '').split('\n').slice(1, 4).join('\n')}</pre>
        <div className="flex gap-2">
          <button onClick={() => this.setState({ err: null })} className="rounded-full bg-violet-600 px-4 py-2 text-sm font-bold text-white">Erneut versuchen</button>
          {!this.props.compact && <button onClick={() => window.location.reload()} className="rounded-full bg-neutral-200 px-4 py-2 text-sm font-bold text-neutral-800">Neu laden</button>}
        </div>
      </div>
    );
  }
}
