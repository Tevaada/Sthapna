"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { EllipsisVertical } from "lucide-react";

import { cn } from "@/lib/utils";

const DropdownContext = createContext(null);

const dropdownAlignments = {
  left: "left-0",
  right: "right-0",
};

export default function Dropdown({
  children,
  label = "Open actions",
  trigger,
  align = "right",
  className = "",
  contentClassName = "",
}) {
  const [open, setOpen] = useState(false);

  const containerRef = useRef(null);

  const triggerRef = useRef(null);

  const menuRef = useRef(null);

  const menuId = useId();

  function closeMenu(restoreFocus = false) {
    setOpen(false);

    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }

  function getMenuItems() {
    return Array.from(
      menuRef.current?.querySelectorAll(
        '[role="menuitem"]:not(:disabled)'
      ) ?? []
    );
  }

  // Detect clicks outside the dropdown.

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );
    };
  }, [open]);

  // Focus the first available menu item.

  useEffect(() => {
    if (!open) return;

    const firstItem =
      menuRef.current?.querySelector(
        '[role="menuitem"]:not(:disabled)'
      );

    firstItem?.focus();
  }, [open]);

  // Handle keyboard navigation.

  function handleMenuKeyDown(event) {
    const items = getMenuItems();

    const currentIndex = items.indexOf(
      document.activeElement
    );

    if (event.key === "Escape") {
      event.preventDefault();

      closeMenu(true);

      return;
    }

    if (items.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();

      const nextIndex =
        (currentIndex + 1) % items.length;

      items[nextIndex]?.focus();
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      const previousIndex =
        currentIndex <= 0
          ? items.length - 1
          : currentIndex - 1;

      items[previousIndex]?.focus();
    }

    if (event.key === "Home") {
      event.preventDefault();

      items[0]?.focus();
    }

    if (event.key === "End") {
      event.preventDefault();

      items[items.length - 1]?.focus();
    }
  }

  return (
    <DropdownContext.Provider
      value={{ closeMenu }}
    >
      <div
        ref={containerRef}
        className={cn(
          "relative inline-block",
          className
        )}
        onBlur={(event) => {
          if (
            !event.currentTarget.contains(
              event.relatedTarget
            )
          ) {
            setOpen(false);
          }
        }}
      >

        {/* Dropdown Trigger */}

        <button
          ref={triggerRef}
          type="button"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() =>
            setOpen((previous) => !previous)
          }
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();

              setOpen(true);

              if (open) {
                getMenuItems()[0]?.focus();
              }
            }

            if (event.key === "Escape" && open) {
              event.preventDefault();

              closeMenu(true);
            }
          }}
          className={cn(
            "inline-flex items-center justify-center",
            "rounded-md p-2",
            "text-muted transition-colors",
            "hover:bg-neutral-soft",
            "hover:text-foreground",
            "focus-visible:ring-2",
            "focus-visible:ring-primary"
          )}
        >
          {trigger ?? (
            <EllipsisVertical
              size={20}
              aria-hidden="true"
            />
          )}
        </button>

        {/* Dropdown Content */}

        {open && (
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={handleMenuKeyDown}
            className={cn(
              "absolute top-full z-50 mt-2",
              "min-w-48 rounded-lg",
              "border border-border",
              "bg-surface p-1 shadow-lg",
              dropdownAlignments[align] ??
                dropdownAlignments.right,
              contentClassName
            )}
          >
            {children}
          </div>
        )}

      </div>
    </DropdownContext.Provider>
  );
}

export function DropdownItem({
  children,
  icon: Icon,
  onClick,
  disabled = false,
  variant = "default",
  className = "",
  current,
}) {
  const context = useContext(DropdownContext);

  if (!context) {
    throw new Error(
      "DropdownItem must be used inside Dropdown."
    );
  }

  const { closeMenu } = context;

  function handleClick(event) {
    closeMenu(true);

    onClick?.(event);
  }

  return (
    <button
      type="button"
      role="menuitem"
      aria-current={current || undefined}
      tabIndex={-1}
      disabled={disabled}
      onClick={handleClick}
      className={cn(
        "flex w-full items-center gap-3",
        "rounded-md px-3 py-2",
        "text-left text-sm",
        "transition-colors",
        "focus:bg-neutral-soft",
        "focus:outline-none",
        "disabled:cursor-not-allowed",
        "disabled:opacity-50",

        variant === "danger"
          ? "text-danger hover:bg-danger-soft focus:bg-danger-soft"
          : "text-foreground hover:bg-neutral-soft",

        className
      )}
    >
      {Icon && (
        <Icon
          size={16}
          className="shrink-0"
          aria-hidden="true"
        />
      )}

      <span className="flex-1">
        {children}
      </span>
    </button>
  );
}

export function DropdownSeparator() {
  return (
    <div
      role="separator"
      className="my-1 border-t border-border"
    />
  );
}
