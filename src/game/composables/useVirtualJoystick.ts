import { onBeforeUnmount, onMounted } from "vue";
import type * as Phaser from "phaser";

export interface VirtualJoystickOptions {
  /** Stick radius in game pixels. Defaults to 7% of the scene's shortest side. */
  maxRadius?: number;
  /** Radial dead zone in game pixels. Defaults to 25% of the radius. */
  deadZone?: number;
  color?: number;
  depth?: number;
  /** Ignore pointer downs that land on an interactive game object. */
  ignoreOver?: boolean;
}

export interface VirtualJoystickState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface VirtualJoystick {
  readonly state: Readonly<VirtualJoystickState>;
  /** Horizontal axis in -1..1, zero inside the dead zone. */
  readonly x: number;
  /** Vertical axis in -1..1, zero inside the dead zone. */
  readonly y: number;
}

/**
 * Dynamic-base virtual joystick: the stick appears where the finger lands.
 * Counterpart of useKeyboardInput: exposes the same directional shape without one-shot actions.
 */
export function useVirtualJoystick(
  scene: Phaser.Scene,
  options: VirtualJoystickOptions = {},
): VirtualJoystick {
  const maxRadius =
    options.maxRadius ?? Math.min(scene.scale.width, scene.scale.height) * 0.07;
  const deadZone = Math.min(
    options.deadZone ?? maxRadius * 0.25,
    maxRadius * 0.9,
  );
  const color = options.color ?? 0xffffff;
  const depth = options.depth ?? 1000;
  const ignoreOver = options.ignoreOver ?? true;
  const knobRadius = maxRadius * 0.4;

  const state: VirtualJoystickState = {
    left: false,
    right: false,
    up: false,
    down: false,
  };

  let graphics: Phaser.GameObjects.Graphics | null = null;
  let pointerId: number | null = null;
  let originX = 0;
  let originY = 0;
  let vecX = 0;
  let vecY = 0;

  function reset() {
    state.left = false;
    state.right = false;
    state.up = false;
    state.down = false;
    vecX = 0;
    vecY = 0;
  }

  function draw() {
    if (!graphics) return;

    graphics.clear();
    graphics.lineStyle(2, color, 0.1);
    graphics.strokeCircle(originX, originY, maxRadius);
    graphics.fillStyle(color, 0.1);
    graphics.fillCircle(originX, originY, maxRadius);
    graphics.fillStyle(color, 0.2);
    graphics.fillCircle(originX + vecX, originY + vecY, knobRadius);
  }

  function release() {
    pointerId = null;
    graphics?.setVisible(false);
    reset();
  }

  function onPointerDown(
    pointer: Phaser.Input.Pointer,
    currentlyOver: Phaser.GameObjects.GameObject[],
  ) {
    if (pointerId !== null) return;
    if (ignoreOver && currentlyOver.length > 0) return;
    if (!pointer.wasTouch && pointer.button !== 0) return;

    pointerId = pointer.id;
    originX = pointer.x;
    originY = pointer.y;

    graphics?.setVisible(true);
    draw();
  }

  function onPointerMove(pointer: Phaser.Input.Pointer) {
    if (pointer.id !== pointerId) return;

    const dx = pointer.x - originX;
    const dy = pointer.y - originY;
    const distance = Math.hypot(dx, dy);
    const inside = distance > deadZone;

    if (!inside) {
      vecX = 0;
      vecY = 0;
    } else {
      const clamped = Math.min(distance, maxRadius);
      const scaled =
        ((clamped - deadZone) / (maxRadius - deadZone)) * maxRadius;

      vecX = (dx / distance) * scaled;
      vecY = (dy / distance) * scaled;
    }

    state.left = inside && dx < 0;
    state.right = inside && dx > 0;
    state.up = inside && dy < 0;
    state.down = inside && dy > 0;

    draw();
  }

  function onPointerUp(pointer: Phaser.Input.Pointer) {
    if (pointer.id !== pointerId) return;
    release();
  }

  onMounted(() => {
    graphics = scene.add.graphics();
    graphics.setScrollFactor(0);
    graphics.setDepth(depth);
    graphics.setVisible(false);

    scene.input.on("pointerdown", onPointerDown);
    scene.input.on("pointermove", onPointerMove);
    scene.input.on("pointerup", onPointerUp);
    scene.input.on("pointerupoutside", onPointerUp);

    scene.game.events.on("blur", release);
    scene.events.on("pause", release);
    scene.events.on("sleep", release);
  });

  onBeforeUnmount(() => {
    scene.input.off("pointerdown", onPointerDown);
    scene.input.off("pointermove", onPointerMove);
    scene.input.off("pointerup", onPointerUp);
    scene.input.off("pointerupoutside", onPointerUp);

    scene.game.events.off("blur", release);
    scene.events.off("pause", release);
    scene.events.off("sleep", release);

    graphics?.destroy();
    graphics = null;
    release();
  });

  return {
    state,
    get x() {
      return vecX / maxRadius;
    },
    get y() {
      return vecY / maxRadius;
    },
  };
}
