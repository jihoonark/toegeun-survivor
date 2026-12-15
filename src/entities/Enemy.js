import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { HERO } from '../art/hero.js';
import { ENEMY_ART, enemyTexture, enemyArtFit } from '../art/enemies.js';
import { addText } from '../systems/Text.js';
import { collection } from '../systems/Collection.js';

// 풀에서 다시 꺼낼 때마다 새 번호를 준다. 같은 오브젝트라도 새로 나온 적은 다른 적으로 본다
let nextSpawnId = 1;

// 적 하나. 물리 판정은 바닥의 그림자가 맡고, 몸(visual)은 그 위에서 통통 뛴다
// 그래서 점프 높이와 찌그러짐이 충돌 판정에 영향을 주지 않는다
//
// 장면 이벤트
//   'enemy-killed'  { enemy, def, x, y }
export default class Enemy extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y) {
    super(scene, x, y, HERO.shadow);
    this.visual = scene.add.image(x, y, '__DEFAULT').setOrigin(0.5, ENEMY_ART.footY / ENEMY_ART.size);
    this.artScale = 1;
    this.visual.setActive(false).setVisible(false);
  }

  // boost: 시간대별 난이도 배율 { hp, speed } (Spawner 가 준다)
  spawn(def, x, y, boost = { hp: 1, speed: 1 }) {
    this.def = def;
    this.spawnId = nextSpawnId++;
    collection.see('enemies', def.id); // 사내 도감: 만난 몬스터
    // fixedHp: 시간대 체력 배율을 받지 않는다 (13층 최종 보스처럼 나오는 시각이 정해진 몬스터)
    this.hp = Math.max(1, Math.round(def.hp * (def.fixedHp ? 1 : boost.hp)));
    this.maxHp = this.hp;
    this.summon = null; // 단계마다 바뀌는 소환 (층 규칙 finalBoss). 없으면 def.summon
    this.skill = null; // 단계마다 바뀌는 기술 (층 규칙 finalBoss). 풀에서 다시 나온 몬스터가 물려받지 않게
    // 보스 단계 지키기 (층 규칙 finalBoss phaseGuard): hpFloor 아래로는 안 깎이고, guardLeft(ms) 동안은 피해를 안 받는다
    this.hpFloor = 0;
    this.guardLeft = 0;
    this.summonLeft = def.summon?.every ?? 0;
    this.age = 0;
    this.attackLeft = def.attack?.interval ?? 0;
    this.raging = false;
    this.speed = def.speed * boost.speed;
    this.baseScale = def.scale ?? 1;
    this.hopTime = Math.random() * (def.hop?.duration ?? 1);
    this.flashLeft = 0;
    this.knockLeft = 0;
    this.stunLeft = 0;
    // 엘리트 기술 준비 중(예고 표시)이면 그 정보. 그동안은 제자리 (systems/Elites.js)
    this.cast = null;
    this.skillLeft = 0;
    // 엘리트에게 던져져 날아가는 중이면 그 정보, lift: 공중에 뜬 높이(px)
    this.flight = null;
    this.lift = 0;
    // 전체 회신 폭탄에 맞았는지 (쪼개지지 않고 연출을 줄인다)
    this.bombed = false;
    // 출입 통제 회오리에 감겨 도는 중 (주인공에게 닿아도 안 깎는다)
    this.held = false;
    // 돌진 (data dash): null | 'charge'(솟는 예고) | 'run'. 첫 돌진은 조금씩 어긋나게
    this.dashState = null;
    this.dashLeft = def.dash ? def.dash.every * (0.5 + Math.random() * 0.5) : 0;
    this.dashTimer = 0;
    this.dashDir = null;

    this.enableBody(true, x, y, true, true);
    this.body.setSize(def.bodyWidth, def.bodyHeight);
    this.body.checkCollision.none = false;

    // 시즌 2 만화풍 그림이면 크기(artScale)와 발바닥 위치가 다르다 (art/enemies.js enemyArtFit)
    const key = enemyTexture(this.scene, def.art);
    const fit = enemyArtFit(key);
    this.artScale = fit.scale;
    this.visual.setTexture(key).setOrigin(0.5, fit.originY).setFlipX(false).clearTint().setScale(fit.scale).setActive(true).setVisible(true);
    // 시즌 2 상사(사람 캐릭터): 가는 방향 걷기 + 액션 자세 (data motion, config art)
    this.motion = def.motion && this.scene.textures.exists(`s2-enemy-${def.art}-walk-down-0`) ? def.motion : null;
    this.pose = null;
    this.poseLeft = 0;
    this.walkTime = Math.random();
    this.idleLeft = Phaser.Math.Between(...CONFIG.art.idleEvery);

    // 시청자 몬스터는 "○○님의 [이름]", 아니면 label 이 있을 때만 머리 위 글자
    const plate = def.credit ? `${def.credit.nickname}님의 ${def.name}` : def.label;
    if (plate) {
      this.nameplate = addText(this.scene, x, y, plate, {
        size: CONFIG.ui.smallFontSize,
        color: def.credit ? CONFIG.colors.accent : CONFIG.colors.text,
      });
      if (!def.credit && def.labelTime) {
        this.scene.tweens.add({ targets: this.nameplate, alpha: 0, delay: def.labelTime, duration: CONFIG.enemy.labelFade });
      }
    }
    this.syncAfterPhysics();
  }

  chase(target) {
    if (this.knockLeft > 0 || this.flight) return; // 밀려나거나 날아가는 동안은 쫓지 않는다
    if (this.dashState && this.stunLeft <= 0) {
      // 솟는 동안 제자리, 돌진하는 동안 정해 둔 방향으로 곧장
      if (this.dashState === 'charge') this.body.velocity.set(0, 0);
      else this.body.velocity.set(this.dashDir.x * this.def.dash.speed, this.dashDir.y * this.def.dash.speed);
      return;
    }
    if (this.stunLeft > 0 || this.cast || (this.poseLeft > 0 && this.poseStill)) {
      this.body.velocity.set(0, 0); // 스테이플러에 고정된 동안은 제자리
      return;
    }
    this.scene.physics.moveToObject(this, target, this.speed);
  }

  // 피격 깜빡임: 몸을 하얗게
  // color 가 있으면 그 색으로 (아메리카노는 커피색)
  flash(ms, color = 0xffffff) {
    this.flashLeft = ms;
    this.visual.setTintFill(color);
  }

  // 고정: ms 동안 움직이지 않고, 점프도 멈추고, 색이 바랜다 (이어서 맞으면 더 긴 쪽으로)
  // markTexture 가 있으면 고정된 동안 몸에 그 그림(스테이플러 철심)이 박혀 보인다
  stun(ms, markTexture) {
    ms *= this.def.stunScale ?? 1;
    if (ms <= 0) return;
    this.stunLeft = Math.max(this.stunLeft, ms);
    if (this.flashLeft <= 0) this.visual.setTint(CONFIG.enemy.stunTint);
    if (markTexture) {
      this.mark ??= this.scene.add.image(0, 0, markTexture);
      this.mark.setTexture(markTexture).setAngle(CONFIG.enemy.stunMark.angle).setVisible(true);
    }
  }

  // 넉백: (dx, dy) 방향으로 잠깐 밀려난다
  knockback(dx, dy, strength, ms) {
    strength *= this.def.knockbackScale ?? 1;
    const len = Math.hypot(dx, dy);
    if (len === 0 || strength <= 0) return;
    this.knockLeft = ms;
    this.body.velocity.set((dx / len) * strength, (dy / len) * strength);
  }

  // 시즌 2 상사: kind('shoot' | 'fire' | 'cast' | 'summon') 에 맞는 액션 자세를 잠깐
  // 잔소리(shoot)는 자주 쏘므로 걸으면서, 기술(fire)과 쉬는 액션은 멈춰서 (멈추는 시간이 쌓이면 난이도가 바뀐다)
  act(kind) {
    const pose = this.motion?.[kind];
    if (pose == null) return;
    this.pose = pose;
    this.poseLeft = CONFIG.art.poseTime;
    this.poseStill = kind !== 'shoot';
  }

  // 시즌 2 상사 그림 고르기: 기술 준비 중이면 cast 자세, 액션 중이면 그 자세, 아니면 가는 방향 걷기
  // 액션 자세 그림은 오른쪽을 보므로 상대(기술 자리·주인공) 쪽으로 뒤집는다
  pickMotionFrame(delta) {
    const A = CONFIG.art;
    const m = this.motion;
    this.walkTime += delta / 1000;
    if (this.poseLeft > 0) this.poseLeft -= delta;
    if (!this.cast && this.poseLeft <= 0 && m.idle?.length) {
      this.idleLeft -= delta;
      if (this.idleLeft <= 0) {
        this.pose = Phaser.Utils.Array.GetRandom(m.idle);
        this.poseLeft = A.idlePoseTime;
        this.poseStill = true;
        this.idleLeft = Phaser.Math.Between(...A.idleEvery);
      }
    }
    const player = this.scene.player;
    let key;
    let flip;
    if (this.cast && m.cast != null) {
      key = `s2-enemy-${this.def.art}-act-${m.cast}`;
      flip = this.cast.x < this.x;
    } else if (this.poseLeft > 0 && this.pose != null) {
      key = `s2-enemy-${this.def.art}-act-${this.pose}`;
      flip = player ? player.x < this.x : false;
    } else {
      const { x: vx, y: vy } = this.body.velocity;
      const moving = Math.abs(vx) + Math.abs(vy) > 1;
      const dir = Math.abs(vx) > Math.abs(vy) ? 'side' : vy < 0 ? 'up' : 'down';
      const frame = moving ? Math.floor(this.walkTime * A.bossWalkFps) % 4 : 3;
      key = `s2-enemy-${this.def.art}-walk-${dir}-${frame}`;
      flip = dir === 'side' && vx < 0;
    }
    if (this.visual.texture.key !== key && this.scene.textures.exists(key)) this.visual.setTexture(key);
    this.visual.setFlipX(flip);
  }

  // 돌진 (data dash): 시간을 세고 상태를 바꾼다. 돌려주는 값은 몸 찌그러짐 (음수면 위로 늘어난다)
  updateDash(delta) {
    const d = this.def.dash;
    if (!d || this.flight || this.stunLeft > 0) return 0;
    const player = this.scene.player;
    if (!this.dashState) {
      this.dashLeft -= delta;
      if (this.dashLeft > 0 || !player || Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y) > d.range) return 0;
      this.dashState = 'charge';
      this.dashTimer = d.telegraph;
      this.visual.setTint(CONFIG.enemy.dashTint);
      return 0;
    }
    this.dashTimer -= delta;
    if (this.dashState === 'charge') {
      if (this.dashTimer <= 0) {
        // 돌진 방향은 예고가 끝나는 순간의 주인공 쪽 (예고 동안 비켜서면 피할 수 있다)
        const a = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
        this.dashDir = { x: Math.cos(a), y: Math.sin(a) };
        this.dashState = 'run';
        this.dashTimer = d.time;
        this.restoreTint();
      }
      return -d.stretch * Math.min(1, 1 - this.dashTimer / d.telegraph);
    }
    if (this.dashTimer <= 0) {
      this.dashState = null;
      this.dashLeft = d.every;
    }
    return 0.15; // 돌진 중엔 살짝 납작하게
  }

  // 위에서 한 대 맞음. 0이 되면 처치
  takeDamage(amount) {
    if (!this.active) return;
    if (this.guardLeft > 0) return;
    this.hp = Math.max(this.hpFloor, this.hp - amount);
    if (this.hp <= 0) this.kill();
  }

  kill() {
    const { x, y } = this;
    this.remove();
    this.scene.events.emit('enemy-killed', { enemy: this, def: this.def, x, y });
  }

  remove() {
    this.disableBody(true, true);
    this.mark?.setVisible(false);
    this.visual.setActive(false).setVisible(false);
    if (this.nameplate) this.scene.tweens.killTweensOf(this.nameplate);
    this.nameplate?.destroy();
    this.nameplate = null;
  }

  // 하얀 깜빡임이 끝나면: 고정 중이면 바랜 색, 아니면 원래 색
  restoreTint() {
    if (this.stunLeft > 0) this.visual.setTint(CONFIG.enemy.stunTint);
    else if (this.raging) this.visual.setTint(CONFIG.enemy.rageTint);
    else this.visual.clearTint();
  }

  // 투사체가 노리는 곳: 바닥이 아니라 몸 한가운데
  getAimPoint() {
    return this.visual.getCenter();
  }

  // 물리 이동이 반영된 뒤 몸·이름표 위치와 점프 모양을 맞춘다
  // 히트스톱 중에는 delta 가 0으로 들어와 점프·깜빡임·넉백 시간이 함께 멈춘다
  syncAfterPhysics(delta = 0) {
    if (!this.active) return;
    if (this.flashLeft > 0) {
      this.flashLeft -= delta;
      if (this.flashLeft <= 0) this.restoreTint();
    }
    if (this.knockLeft > 0) this.knockLeft -= delta;
    if (this.stunLeft > 0) {
      this.stunLeft -= delta;
      if (this.stunLeft <= 0) {
        this.mark?.setVisible(false);
        if (this.flashLeft <= 0) this.restoreTint();
      }
    }
    const hop = this.def.hop;
    let lift = 0;
    let squash = 0;
    if (hop && this.stunLeft <= 0) {
      // 한 번 뛰는 시간 중 앞부분(hopAirRatio)은 공중, 나머지는 착지하며 찌그러진다
      this.hopTime = (this.hopTime + delta) % hop.duration;
      const t = this.hopTime / hop.duration;
      const airTime = CONFIG.enemy.hopAirRatio;
      if (t < airTime) lift = Math.sin((Math.PI * t) / airTime) * hop.height;
      else squash = Math.sin((Math.PI * (t - airTime)) / (1 - airTime)) * hop.squash;
    }

    lift += this.lift;
    squash += this.updateDash(delta);
    if (this.motion) this.pickMotionFrame(delta);
    const s = this.baseScale;
    const a = s * this.artScale;
    this.visual.setPosition(this.x, this.y - lift).setScale(a * (1 + squash), a * (1 - squash)).setDepth(this.y);
    this.setDepth(this.y - 1);
    if (this.mark?.visible) {
      const c = this.visual.getCenter();
      this.mark.setPosition(c.x + CONFIG.enemy.stunMark.offsetX * s, c.y).setDepth(this.y + 1);
    }
    this.nameplate?.setPosition(this.x, this.y - lift - CONFIG.enemy.nameplateOffsetY * s).setDepth(CONFIG.depth.flying);
  }
}
