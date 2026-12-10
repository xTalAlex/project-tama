import { onMounted } from "vue";
import * as Phaser from "phaser";
import {
  createActionKeys,
  isAnyKeyDown,
  type Action,
  type ActionKeys,
} from "../actionKeys";
import { useKeyboardGuard } from "./useKeyboardGuard";

export interface DirectionalState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface KeyboardInput {
  readonly state: Readonly<DirectionalState>;
  /** Horizontal axis, -1..1. */
  readonly x: number;
  /** Vertical axis, -1..1. */
  readonly y: number;
  /**
   * True once per press. Uses Phaser JustDown, so the press is consumed:
   * call it from a single place per frame.
   */
  isJustPressed: (action: Action) => boolean;
}

export function useKeyboardInput(scene: Phaser.Scene): KeyboardInput {
  let keys: ActionKeys | null = null;
  const guard = useKeyboardGuard(scene);

  onMounted(() => {
    const keyboard = scene.input.keyboard;
    if (!keyboard) return;

    keys = createActionKeys(keyboard);
    guard.syncCapture();
  });

  function isActionHeld(action: Action): boolean {
    if (guard.isBlocked() || keys === null) return false;
    return isAnyKeyDown(keys[action]);
  }

  const state: Readonly<DirectionalState> = {
    get left() {
      return isActionHeld("left");
    },
    get right() {
      return isActionHeld("right");
    },
    get up() {
      return isActionHeld("up");
    },
    get down() {
      return isActionHeld("down");
    },
  };

  return {
    state,
    get x() {
      return (isActionHeld("right") ? 1 : 0) - (isActionHeld("left") ? 1 : 0);
    },
    get y() {
      return (isActionHeld("down") ? 1 : 0) - (isActionHeld("up") ? 1 : 0);
    },
    // Indicates the key was pressed during the current frame.
    isJustPressed(action) {
      if (keys === null) return false;

      // Drain every key even when blocked, otherwise a Ctrl/Alt+key press would fire as a ghost press after the modifier is released.
      let pressed = false;
      for (const key of keys[action]) {
        if (Phaser.Input.Keyboard.JustDown(key)) pressed = true;
      }

      return !guard.isBlocked() && pressed;
    },
  };
}
