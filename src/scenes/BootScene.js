import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { createOfficeTextures } from '../art/office.js';
import { createHeroTextures, createHeroAnimations } from '../art/hero.js';
import { createProjectileTextures } from '../art/projectiles.js';
import { createEnemyTextures } from '../art/enemies.js';
import { createEffectTextures } from '../art/effects.js';
import { createItemTextures } from '../art/items.js';
import { createNpcTextures } from '../art/npcs.js';
import { preloadSeason2 } from '../art/season2.js';

// 코드로 그린 도트 이미지(src/art)를 여기서 만들어 둔다
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  // 시즌 2 만화풍 그림 (없는 파일은 건너뛰고 도트로 그린다)
  preload() {
    this.load.on('loaderror', (file) => console.warn('시즌 2 그림을 못 불러옴:', file.key));
    preloadSeason2(this);
  }

  create() {
    createOfficeTextures(this);
    createHeroTextures(this);
    createHeroAnimations(this, CONFIG.player);
    createProjectileTextures(this);
    createEnemyTextures(this);
    createEffectTextures(this);
    createItemTextures(this);
    createNpcTextures(this);
    this.scene.start('Title');
  }
}
