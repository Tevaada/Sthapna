"use client";

import {
  useSyncExternalStore,
} from "react";

import {
  getLocalDateKey,
} from "../utils/taskDeadline";

// ==========================================
// DATE SUBSCRIPTION
// ==========================================

function subscribe(callback) {
  // Check whether the calendar date has changed.

  const intervalId = window.setInterval(
    callback,
    1000 * 30
  );

  function handleVisibilityChange() {
    if (
      document.visibilityState === "visible"
    ) {
      callback();
    }
  }

  window.addEventListener(
    "focus",
    callback
  );

  document.addEventListener(
    "visibilitychange",
    handleVisibilityChange
  );

  return () => {
    window.clearInterval(intervalId);

    window.removeEventListener(
      "focus",
      callback
    );

    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );
  };
}

// ==========================================
// DATE SNAPSHOTS
// ==========================================

function getSnapshot() {
  return getLocalDateKey();
}

function getServerSnapshot() {
  return null;
}

// ==========================================
// CUSTOM HOOK
// ==========================================

export default function useTaskDeadlineDate() {
  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
}