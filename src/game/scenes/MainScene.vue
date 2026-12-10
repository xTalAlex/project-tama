<template>
  <Sprite
    v-if="preloaded"
    ref="player"
    texture="gomamon-walk"
    :x="START_X"
    :y="START_Y"
    :scale="2.2"
    :flip-x="flipX"
  />
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import type * as Phaser from "phaser";
import { onPreUpdate, refPhaserInstance, Sprite, useScene } from "phavuer";
import { useKeyboardInput } from "../composables/useKeyboardInput";
import { useVirtualJoystick } from "../composables/useVirtualJoystick";

defineProps<{ preloaded: boolean }>();

const WORLD_W = 2000;
const WORLD_H = 552;
const START_X = 184;
const START_Y = 300;
const SPEED = 220;

const scene = useScene();
const camera = scene.cameras.main;
const player = refPhaserInstance<Phaser.GameObjects.Sprite>(null);

const flipX = ref(false);
let x = START_X;
let y = START_Y;
let wasMoving = false;

const keyboard = useKeyboardInput(scene);
const touch = useVirtualJoystick(scene);

watch(
  player,
  (p) => {
    if (p) camera.startFollow(p, true, 0.1, 0.1);
  },
  { immediate: true },
);

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

onMounted(() => {
  camera.setBounds(0, 0, WORLD_W, WORLD_H);
});

onPreUpdate((_time, delta) => {
  const p = player.value;
  if (!p) return;

  const left = keyboard.state.left || touch.state.left;
  const right = keyboard.state.right || touch.state.right;
  const up = keyboard.state.up || touch.state.up;
  const down = keyboard.state.down || touch.state.down;

  const dx = (right ? 1 : 0) - (left ? 1 : 0);
  const dy = (down ? 1 : 0) - (up ? 1 : 0);
  const moving = dx !== 0 || dy !== 0;

  if (moving) {
    const len = Math.hypot(dx, dy);
    const step = (SPEED * delta) / 1000;

    x = clamp(x + (dx / len) * step, 20, WORLD_W - 20);
    y = clamp(y + (dy / len) * step, 20, WORLD_H - 20);
    p.setPosition(x, y);

    if (dx < 0) flipX.value = true;
    else if (dx > 0) flipX.value = false;

    const anim = dy < 0 ? "gomamon-walk-back" : "gomamon-walk-front";
    if (!wasMoving || p.anims.currentAnim?.key !== anim) p.play(anim);
    wasMoving = true;
  } else if (wasMoving) {
    p.stop();
    p.setFrame(0);
    wasMoving = false;
  }
});
</script>
