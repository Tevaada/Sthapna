"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function ContextNavigation({ label, items, active, onNavigate, compact = false }) {
  return (
    <nav aria-label={label} className={compact ? "flex flex-wrap gap-1" : "mt-4 space-y-1"}>
      {items.map(({ id, label: name, href, icon }) => (
        <Link key={id} href={href} onClick={onNavigate} aria-current={active === id ? "page" : undefined}
          className={`flex min-w-0 items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-primary-soft ${active === id ? "bg-primary-soft font-semibold text-primary" : "text-foreground"}`}>
          {icon}<span className="min-w-0 wrap-break-word">{name}</span>
        </Link>
      ))}
    </nav>
  );
}

export function QueryNavigation({ label, options, parameter, defaultValue = options[0][0], base, onNavigate, compact }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = params.get(parameter);
  const active = options.some(([id]) => id === requested) ? requested : defaultValue;
  return <ContextNavigation label={label} active={active} onNavigate={onNavigate} compact={compact}
    items={options.map(([id, name]) => {
      const next = new URLSearchParams(params);
      if (base && pathname !== base) next.delete("task");
      if (id === defaultValue) next.delete(parameter);
      else next.set(parameter, id);
      return { id, label: name, href: (base ?? pathname) + (next.size ? `?${next}` : "") };
    })} />;
}
