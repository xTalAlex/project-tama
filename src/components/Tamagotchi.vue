<template>
  <Game :config="gameConfig">
    <Scene
      name="MainScene"
      @preload="preloadMainAssets"
      @create="createMainAnimations"
    >
      <template #default="{ preloaded }">
        <MainScene :preloaded="preloaded" />
      </template>
    </Scene>
  </Game>
</template>

<script setup>
import * as Phaser from "phaser";
import { Game, Scene } from "phavuer";
import MainScene from "../game/scenes/MainScene.vue";
import {
  preloadMainAssets,
  createMainAnimations,
} from "../game/scenes/mainSceneAssets";

const gameConfig = {
  width: 368,
  height: 368,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};
</script>
