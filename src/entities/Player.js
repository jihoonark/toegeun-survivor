import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { HERO } from '../art/hero.js';
import { addText } from '../systems/Text.js';
import { s2, RENDER } from '../systems/View.js';

// 장면 이벤트
//   'player-hit'  { player, damage, mental }   멘탈이 깎였을 때 (타격감·HUD에서 쓴다)
export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, HERO.texture, 'down-idle-0');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const { bodyWidth, bodyHeight, maxMental } = CONFIG.player;
    // 기준점을 발바닥에 두고, 충돌 판정은 발 부분만
    this.setOrigin(0.5, HERO.footY / HERO.size);
    this.body.setSize(bodyWidth, bodyHeight);
    this.body.setOffset((HERO.size - bodyWidth) / 2, HERO.footY - bodyHeight);
    this.setCollideWorldBounds(true);

    this.shadow = scene.add.image(x, y, HERO.shadow);
    this.facing = 'down';
    this.play('hero-idle-down');

    // 시즌 2 만화풍: 그림 한 장(visual)을 몸 위에 겹쳐 그리고 통통 튀기·기울기·숨쉬기로 움직인다
    // 물리 판정은 지금처럼 이 스프라이트(보이지 않게)가 맡는다. 그림에 그림자가 있어 도트 그림자는 숨긴다
    const art = s2(scene, 'hero-walk-down-3') ?? s2(scene, 'hero');
    if (art) {
      this.visual = scene.add.image(x, y, art).setOrigin(0.5, CONFIG.art.footOrigin).setScale(1 / RENDER);
      this.setVisible(false);
      this.shadow.setVisible(false);
      this.moving = false;
      this.walkTime = 0;
    }

    this.maxMental = maxMental;
    this.mental = maxMental;
    // 아이템(자양강장제 등)이 올리는 이동 속도 배율
    this.speedMultiplier = 1;
    this.invulnerableLeft = 0;
    this.flashLeft = 0;
    // 붙잡혀 못 움직이는 남은 시간(ms)과 머리 위 글자 (회의실 "회의 중", 회의 진행자 지목)
    this.frozenLeft = 0;
    this.tag = null;
  }

  get frozen() {
    return this.frozenLeft > 0;
  }

  // ms 동안 제자리. 머리 위에 label 글자 (이어서 붙잡히면 더 긴 쪽으로)
  freeze(ms, label) {
    this.frozenLeft = Math.max(this.frozenLeft, ms);
    this.setVelocity(0, 0);
    this.tag ??= addText(this.scene, this.x, this.y, '', { size: CONFIG.ui.smallFontSize, color: CONFIG.colors.accent, stroke: CONFIG.ui.bodyStroke })
      .setDepth(CONFIG.depth.flying);
    this.tag.setText(label).setVisible(true);
  }

  move(dir) {
    const speed = CONFIG.player.speed * this.speedMultiplier;
    this.setVelocity(dir.x * speed, dir.y * speed);

    const moving = dir.lengthSq() > 0;
    if (moving) {
      // 더 많이 움직이는 축으로 바라보는 방향을 정한다
      if (Math.abs(dir.x) > Math.abs(dir.y)) {
        this.facing = 'side';
        this.setFlipX(dir.x < 0);
      } else {
        this.facing = dir.y < 0 ? 'up' : 'down';
        this.setFlipX(false);
      }
    }
    this.play(`hero-${moving ? 'walk' : 'idle'}-${this.facing}`, true);
    this.moving = moving;
  }

  // 적에게 닿았을 때. 무적 시간 중이면 무시하고 false
  // 무적 시간과 깜빡임은 syncAfterPhysics 의 delta 로 줄어서 히트스톱 동안 함께 멈춘다
  // 연차 쿠폰(leaveCoupons, 엘리베이터 사내 편의점)이 있으면 멘탈이 바닥날 한 방을 막고 잠깐 무적
  hurt(damage) {
    // 점프 슬리퍼로 공중에 있으면 안 맞는다 (systems/Jump.js)
    if (this.invulnerableLeft > 0 || this.mental <= 0 || this.airborne) return false;
    if (this.mental - damage <= 0 && this.leaveCoupons > 0) {
      this.leaveCoupons--;
      this.invulnerableLeft = CONFIG.shop.leaveInvulnerable;
      this.scene.events.emit('leave-used', { player: this });
      return false;
    }

    this.mental = Math.max(0, this.mental - damage);
    this.invulnerableLeft = CONFIG.player.hurtCooldown;

    this.scene.events.emit('player-hit', { player: this, damage, mental: this.mental });
    return true;
  }

  // 멘탈 회복 (승진 카드 등)
  heal(amount) {
    this.mental = Math.min(this.maxMental, this.mental + amount);
    this.scene.events.emit('player-healed', { player: this, amount, mental: this.mental });
  }

  // 최대 멘탈을 올린다 (종합비타민). 늘어난 만큼 칸만 생기고, 회복은 따로 한다
  raiseMaxMental(amount) {
    this.maxMental += amount;
    this.scene.events.emit('player-healed', { player: this, amount: 0, mental: this.mental });
  }

  // 피격 깜빡임: 하얗게
  flash(ms) {
    this.flashLeft = ms;
    this.setTintFill(0xffffff);
    this.visual?.setTintFill(0xffffff);
  }

  // 시즌 2 그림: 걸을 때 통통 튀며 좌우로 살짝 기울고, 서 있으면 숨쉬듯 늘었다 줄었다
  syncVisual(delta) {
    const v = this.visual;
    const A = CONFIG.art;
    this.walkTime += delta / 1000;
    // grow: 퇴근 각성 중 커지는 배율 (systems/Awaken.js). 그림만 커지고 맞는 판정은 그대로
    const base = (1 / RENDER) * (this.grow ?? 1);
    let lift = 0;
    let angle = 0;
    let sy = 1;
    if (this.moving) {
      const phase = this.walkTime * A.walkSteps * Math.PI;
      lift = Math.abs(Math.sin(phase)) * A.walkBob;
      angle = Math.sin(phase) * A.walkTilt;
    } else {
      sy = 1 + Math.sin(this.walkTime * A.breatheSpeed * Math.PI) * A.breathe;
    }
    // 가는 방향의 걷기 그림 (멈춰 있으면 그 방향 그림 한 장)
    const frame = this.moving ? Math.floor(this.walkTime * A.walkFps) % 4 : 3;
    const key = s2(this.scene, `hero-walk-${this.facing}-${frame}`);
    if (key && v.texture.key !== key) v.setTexture(key);
    v.setPosition(this.x, this.y - lift - (this.jumpLift ?? 0))
      .setAngle(angle)
      .setScale(base * (this.flipX ? -1 : 1), base * sy)
      .setAlpha(this.alpha)
      .setDepth(this.y);
  }

  // 그림자와 앞뒤 정렬은 물리 이동이 끝난 뒤에 맞춘다
  syncAfterPhysics(delta = 0) {
    if (this.flashLeft > 0) {
      this.flashLeft -= delta;
      if (this.flashLeft <= 0) {
        this.clearTint();
        this.visual?.clearTint();
      }
    }
    if (this.invulnerableLeft > 0) {
      this.invulnerableLeft = Math.max(0, this.invulnerableLeft - delta);
      // 무적 시간 동안 hurtBlinkInterval 마다 흐려졌다 돌아온다
      const { hurtCooldown, hurtBlinkInterval, hurtBlinkAlpha } = CONFIG.player;
      const dim = this.invulnerableLeft > 0 && Math.floor((hurtCooldown - this.invulnerableLeft) / hurtBlinkInterval) % 2 === 0;
      this.setAlpha(dim ? hurtBlinkAlpha : 1);
    }
    if (this.frozenLeft > 0) {
      this.frozenLeft = Math.max(0, this.frozenLeft - delta);
      if (this.frozenLeft <= 0) this.tag.setVisible(false);
    }
    this.tag?.setPosition(this.x, this.y - CONFIG.player.tagOffsetY);
    this.shadow.setPosition(this.x, this.y).setDepth(this.y - 1);
    this.setDepth(this.y);
    if (this.visual) this.syncVisual(delta);
  }
}
