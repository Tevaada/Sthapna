"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";

export default function ToggleMenu() {
  const [isOpen, setIsOpen] = useState(false);

  function toggleMenu() {
    setIsOpen(previousState => !previousState);
  }

  return (
    <div className="mt-8 w-64">

      <Button
        label={isOpen ? "Hide Menu" : "Show Menu"}
        onClick={toggleMenu}
      />

      {isOpen && (
        <div className="mt-4 rounded-lg bg-white p-4 text-slate-800 shadow">
          <ul className="flex flex-col gap-4">
            <li>Dashboard</li>
            <li>Projects</li>
            <li>Tasks</li>
            <li>Channels</li>
            <li>Settings</li>
          </ul>
        </div>
      )}

    </div>
  );
}