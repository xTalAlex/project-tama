import type * as Phaser from "phaser";

export type Action = "up" | "down" | "left" | "right";

export type KeyName = keyof typeof Phaser.Input.Keyboard.KeyCodes;

/**
 * Central action -> keys map. Names are keys of
 * Phaser.Input.Keyboard.KeyCodes ("W", "UP", "SPACE", ...).
 * Add a new action here and create its keys with createActionKeys().
 */
export const BINDINGS: Record<Action, readonly KeyName[]> = {
  up: ["UP", "W"],
  down: ["DOWN", "S"],
  left: ["LEFT", "A"],
  right: ["RIGHT", "D"],
};

/**
 * Only keys that would otherwise scroll the page are captured.
 * Letters are left alone so typing in DOM inputs is never blocked.
 * Add "SPACE" here when an interact action is bound to it.
 */
const CAPTURED = new Set<KeyName>(["UP", "DOWN", "LEFT", "RIGHT"]);

export type ActionKeys = Record<Action, Phaser.Input.Keyboard.Key[]>;

export function createActionKeys(
  keyboard: Phaser.Input.Keyboard.KeyboardPlugin,
): ActionKeys {
  const keys = {} as ActionKeys;

  for (const action of Object.keys(BINDINGS) as Action[]) {
    keys[action] = BINDINGS[action].map((name) =>
      keyboard.addKey(name, CAPTURED.has(name), false),
    );
  }

  return keys;
}

/** True if any of the given Phaser Keys is currently held down. */
export function isAnyKeyDown(keys: Phaser.Input.Keyboard.Key[]): boolean {
  return keys.some((key) => key.isDown);
}
