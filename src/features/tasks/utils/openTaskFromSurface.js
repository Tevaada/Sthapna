// Keep the title button as the keyboard and focus-restoration target.
export function openTaskFromSurface(event) {
  const { target, currentTarget } = event;
  if (
    event.defaultPrevented ||
    !currentTarget.contains(target) ||
    target.closest("a, button, input, select, textarea, label, [role=menuitem], [contenteditable]") ||
    window.getSelection()?.toString()
  ) return;

  currentTarget.querySelector('button[data-task-focus^="details:"]')?.click();
}
