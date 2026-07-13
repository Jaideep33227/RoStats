"use client";
import * as React from "react";

type Toast = { id: string; title: string; description?: string; variant?: "default" | "destructive" };

let toastCount = 0;
const listeners = new Set<(toasts: Toast[]) => void>();
const toasts: Toast[] = [];

function notify() {
  listeners.forEach((l) => l([...toasts]));
}

export function useToast() {
  const [local, setLocal] = React.useState<Toast[]>([]);
  React.useEffect(() => {
    const handler = (t: Toast[]) => setLocal(t);
    listeners.add(handler);
    setLocal([...toasts]);
    return () => { listeners.delete(handler); };
  }, []);

  function toast(opts: { title: string; description?: string; variant?: "default" | "destructive" }) {
    const t: Toast = { id: String(++toastCount), ...opts };
    toasts.push(t);
    notify();
    setTimeout(() => {
      const idx = toasts.findIndex((x) => x.id === t.id);
      if (idx >= 0) toasts.splice(idx, 1);
      notify();
    }, 4000);
  }

  return { toast };
}

export function Toaster() {
  const [local, setLocal] = React.useState<Toast[]>([]);
  React.useEffect(() => {
    const handler = (t: Toast[]) => setLocal(t);
    listeners.add(handler);
    return () => { listeners.delete(handler); };
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {local.map((t) => (
        <div
          key={t.id}
          className={`rounded-lg border px-4 py-3 shadow-lg text-sm animate-in slide-in-from-right-5 ${
            t.variant === "destructive" ? "border-red-500/50 bg-red-950/90 text-red-200" : "border-border bg-card text-foreground"
          }`}
        >
          <div className="font-medium">{t.title}</div>
          {t.description && <div className="text-xs text-muted-foreground mt-0.5">{t.description}</div>}
        </div>
      ))}
    </div>
  );
}