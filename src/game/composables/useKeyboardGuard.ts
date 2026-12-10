import { onBeforeUnmount, onMounted } from "vue";
import type * as Phaser from "phaser";

export interface KeyboardGuard {
  /** True while Ctrl, Meta or Alt is held. */
  isBlocked: () => boolean;
  /** Re-apply keyboard/capture state from the currently focused element. */
  syncCapture: () => void;
}

const MODIFIERS = new Set(["Control", "Meta", "Alt"]);

const FLAGS: ReadonlyArray<[string, (event: KeyboardEvent) => boolean]> = [
  ["Control", (event) => event.ctrlKey],
  ["Meta", (event) => event.metaKey],
  ["Alt", (event) => event.altKey],
];

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

/**
 * Keyboard policy shared by input layers: modifier tracking, DOM focus,
 * global capture and lifecycle cleanup.
 * Keeps the scene's keyboard usable while typing in HTML inputs.
 */
export function useKeyboardGuard(scene: Phaser.Scene): KeyboardGuard {
  let keyboard: Phaser.Input.Keyboard.KeyboardPlugin | null = null;
  const activeModifiers = new Set<string>();

  function isBlocked() {
    return activeModifiers.size > 0;
  }

  function clearModifiers() {
    activeModifiers.clear();
  }

  function syncModifiers(event: KeyboardEvent) {
    // Sync from flags in both directions: an OS may swallow a modifier keyup.
    for (const [name, isActive] of FLAGS) {
      if (isActive(event)) activeModifiers.add(name);
      else activeModifiers.delete(name);
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (MODIFIERS.has(event.key)) activeModifiers.add(event.key);
    else syncModifiers(event);
  }

  function onKeyUp(event: KeyboardEvent) {
    if (MODIFIERS.has(event.key)) activeModifiers.delete(event.key);
    else syncModifiers(event);
  }

  function syncCapture() {
    if (!keyboard) return;

    if (isEditable(document.activeElement)) {
      keyboard.enabled = false;
      keyboard.disableGlobalCapture();
      keyboard.resetKeys();
    } else {
      keyboard.enabled = true;
      keyboard.enableGlobalCapture();
    }

    clearModifiers();
  }

  function onFocusIn(event: FocusEvent) {
    if (!keyboard || !isEditable(event.target)) return;

    keyboard.enabled = false;
    keyboard.disableGlobalCapture();
    keyboard.resetKeys();
    clearModifiers();
  }

  function onFocusOut(event: FocusEvent) {
    if (!keyboard || !isEditable(event.target)) return;
    if (isEditable(event.relatedTarget)) return;

    keyboard.enabled = true;
    keyboard.enableGlobalCapture();
    keyboard.resetKeys();
    clearModifiers();
  }

  onMounted(() => {
    keyboard = scene.input.keyboard;

    if (keyboard) {
      keyboard.on("keydown", onKeyDown);
      keyboard.on("keyup", onKeyUp);
    }

    window.addEventListener("blur", clearModifiers);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    scene.events.on("pause", clearModifiers);
    scene.events.on("sleep", clearModifiers);

    syncCapture();
  });

  onBeforeUnmount(() => {
    if (keyboard) {
      keyboard.off("keydown", onKeyDown);
      keyboard.off("keyup", onKeyUp);
      keyboard.enabled = true;

      // Do not re-enable global capture on unmount: it would keep
      // preventDefault active for page inputs after the scene closes.
      if (keyboard.manager) keyboard.disableGlobalCapture();

      keyboard.resetKeys();
    }

    keyboard = null;
    activeModifiers.clear();

    window.removeEventListener("blur", clearModifiers);
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("focusout", onFocusOut);
    scene.events.off("pause", clearModifiers);
    scene.events.off("sleep", clearModifiers);
  });

  return { isBlocked, syncCapture };
}
