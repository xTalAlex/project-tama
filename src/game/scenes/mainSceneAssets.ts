import type * as Phaser from "phaser";

export function preloadMainAssets(scene: Phaser.Scene) {
  scene.load.spritesheet("gomamon-walk", "/sprites/gomamon/walkR.png", {
    frameWidth: 28,
    frameHeight: 28,
  });
}

export function createMainAnimations(scene: Phaser.Scene) {
  if (!scene.anims.exists("gomamon-walk")) {
    scene.anims.create({
      key: "gomamon-walk-front",
      frames: scene.anims.generateFrameNumbers("gomamon-walk", {
        start: 0,
        end: 2,
      }),
      frameRate: 10,
      repeat: -1,
    });
    scene.anims.create({
      key: "gomamon-walk-back",
      frames: scene.anims.generateFrameNumbers("gomamon-walk", {
        start: 3,
        end: 5,
      }),
      frameRate: 10,
      repeat: -1,
    });
  }
}
