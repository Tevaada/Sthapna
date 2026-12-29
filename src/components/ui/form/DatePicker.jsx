"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { addCalendarDays, calendarDays, calendarLabel, monday, shiftMonth, weekdays } from "@/lib/calendarDates";
import { getLocalDateKey } from "@/features/tasks/utils/taskDeadline";
import { isValidTaskDate } from "@/features/tasks/utils/taskValidation";
import { cn } from "@/lib/utils";
import Button from "../Button";
import FormField from "./FormField";
import { formControlStyles, formErrorStyles } from "./formStyles";

export function DatePickerField({ id, label, error, ...props }) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <FormField id={inputId} label={label} error={error} required={props.required}>
      <DatePicker {...props} id={inputId} label={label} aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-error` : undefined} />
    </FormField>
  );
}

export default function DatePicker({ id, name, label, value, onChange, min, max, required, disabled, className, ...props }) {
  const [cursor, setCursor] = useState(null);
  const trigger = useRef(null);
  const grid = useRef(null);
  const jumpFocus = useRef(false);
  const panel = `${id}-date-picker`;
  const lower = isValidTaskDate(min) ? min : "0001-01-01";
  const upper = isValidTaskDate(max) ? max : "9999-12-31";
  const valid = (day) => isValidTaskDate(day) && day >= lower && day <= upper;

  useLayoutEffect(() => {
    if (!cursor || !jumpFocus.current) return;
    jumpFocus.current = false;
    grid.current?.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
  }, [cursor]);

  function open() {
    const date = isValidTaskDate(value) ? value : getLocalDateKey();
    jumpFocus.current = true;
    setCursor(date < lower ? lower : date > upper ? upper : date);
  }

  function close() {
    setCursor(null);
    trigger.current?.focus({ preventScroll: true });
  }

  function update(day) {
    onChange?.({ target: { name, value: day } });
    if (cursor) close();
  }

  function monthInRange(key) {
    return isValidTaskDate(key) && key.slice(0, 7) >= lower.slice(0, 7) &&
      key.slice(0, 7) <= upper.slice(0, 7);
  }

  function moveMonth(amount, keyboard = false) {
    const next = shiftMonth(cursor, amount);
    if (!monthInRange(next)) return;
    if (keyboard) jumpFocus.current = true;
    setCursor(next < lower ? lower : next);
  }

  function handleKeys(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (!event.target.hasAttribute("data-calendar-day")) return;
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      moveMonth((event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1), true);
      return;
    }
    const next = Object.hasOwn(steps, event.key) ? addCalendarDays(cursor, steps[event.key]) :
      event.key === "Home" ? monday(cursor) : event.key === "End" ? addCalendarDays(monday(cursor), 6) : null;
    if (next) {
      event.preventDefault();
      if (valid(next) && next !== cursor) {
        jumpFocus.current = true;
        setCursor(next);
      }
    }
  }

  return (
    <div className="min-w-0 space-y-2" onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setCursor(null);
    }}>
      <div className="flex min-w-0 items-center gap-1">
        <input {...props} id={id} name={name} type="date" value={value ?? ""} min={min} max={max} required={required} disabled={disabled} onChange={onChange}
          className={cn(formControlStyles, "min-h-10 min-w-0 flex-1 px-2 [&::-webkit-calendar-picker-indicator]:hidden", props["aria-invalid"] && formErrorStyles, className)} />
        <Button ref={trigger} type="button" variant="outline" size="sm" disabled={disabled || lower > upper} aria-label={`Choose ${label.toLowerCase()}`} aria-expanded={Boolean(cursor && !disabled)} aria-controls={cursor ? panel : undefined} onClick={cursor ? close : open}><CalendarDays size={16} /></Button>
        {!required && value && <Button type="button" variant="outline" size="sm" disabled={disabled} aria-label={`Clear ${label.toLowerCase()}`} onClick={() => { update(""); trigger.current?.focus({ preventScroll: true }); }}><X size={16} /></Button>}
      </div>
      {cursor && !disabled && (
        <div id={panel} className="min-w-0 rounded-md border border-border bg-surface p-2 shadow-sm" onKeyDown={handleKeys}>
          <div className="flex flex-wrap items-center gap-1">
            {[[-12, "Previous year", ChevronsLeft], [-1, "Previous month", ChevronLeft], [1, "Next month", ChevronRight], [12, "Next year", ChevronsRight]].map(([amount, title, Icon]) => (
              <button key={amount} type="button" aria-label={title} disabled={!monthInRange(shiftMonth(cursor, amount))} onClick={() => moveMonth(amount)}
                className="grid size-7 place-items-center rounded text-primary hover:bg-primary-soft disabled:opacity-40"><Icon size={15} /></button>
            ))}
            <span className="min-w-0 flex-1 text-right text-xs font-semibold" aria-live="polite">{calendarLabel(cursor, { month: "long", year: "numeric" })}</span>
          </div>
          <div className="grid grid-cols-7 text-center text-[0.65rem] text-muted">{weekdays.map((day) => <span key={day}>{day}</span>)}</div>
          <div ref={grid} className="grid grid-cols-7 gap-0.5" role="group" aria-label="Choose a day">
            {calendarDays(cursor, "month").map((day) => (
              <button key={day} type="button" data-calendar-day="" tabIndex={day === cursor ? 0 : -1} disabled={!valid(day)} aria-pressed={day === value}
                aria-label={calendarLabel(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} onClick={() => update(day)}
                className={`min-h-7 rounded text-xs hover:bg-primary-soft disabled:opacity-40 ${day === value ? "bg-primary text-white" : day.slice(0, 7) === cursor.slice(0, 7) ? "text-foreground" : "text-muted"}`}>
                {Number(day.slice(-2))}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
