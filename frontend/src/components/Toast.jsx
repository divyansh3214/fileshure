import { CheckCircle2 } from 'lucide-react';

export default function Toast({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl dark:border-slate-200/20 dark:bg-white dark:text-slate-900"
    >
      <CheckCircle2 className="h-4 w-4 text-emerald-400 dark:text-emerald-600" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
