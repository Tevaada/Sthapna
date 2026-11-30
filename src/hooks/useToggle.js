"use client";

import { useState } from "react";

export default function useToggle(initialValue = false) {
  const [isOpen, setIsOpen] = useState(initialValue);

  function toggle() {
    setIsOpen(previousValue => !previousValue);
  }

  function open() {
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  return {
    isOpen,
    toggle,
    open,
    close
  };
}