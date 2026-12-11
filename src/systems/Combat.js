import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { WEAPONS, statsAt, maxLevelOf } from '../data/weapons.js';
import Projectile from '../entities/Projectile.js';
import { collection } from './Collection.js';

// 자동 공격: 무기마다 쿨다운이 차면 사거리 안의 가장 가까운 적에게 던진다
// 적 그룹에 들어가는 오브젝트는 active, x, y, takeDamage(amount, source)가 있어야 하고
// spawnId(등장할 때마다 새 번호)가 있으면 관통 무기가 같은 적을 두 번 맞히지 않는 데 쓴다
// getAimPoint()가 있으면 그곳을, 없으면 오브젝트 가운데를 노린다
// 명중은 물리 판정이 아니라 조준점과의 거리로 본다. 탑다운 3/4에서 몸은 바닥(물리 판정)보다 위에 그려지기 때문
// 반지름은 적 데이터의 hitRadius, 없으면 오브젝트 크기의 절반
//
// 장면 이벤트 (타격감·점수에서 쓴다)
//   'enemy-hit'     { enemy, damage, x, y, vx, vy, weapon }
//   'weapon-added'     { weapon }          무기를 얻었을 때 (credit 알림, 무기 칸에서 쓴다)
//   'weapon-upgraded'  { weapon, level }   무기 레벨이 올랐을 때
//   'weapon-evolved'   { from, weapon, evolution }  진화했을 때 (data/evolutions.js)
//
// 무기 칸 하나 = { def(무기 데이터), level, stats(그 레벨의 수치), cooldownLeft }
export default class Combat {
  constructor(scene, player, enemies) {
    this.scene = scene;
    this.player = player;
    this.enemies = enemies;
    this.weapons = [];

    this.projectiles = scene.physics.add.group({
      classType: Projectile,
      maxSize: CONFIG.combat.projectilePoolSize,
      runChildUpdate: false,
    });
  }

  // 시작 무기: 엘리베이터 '연봉 협상'에서 고른 무기 (없으면 weapons.js 에서 starter: true)
  // bonus: 가게에서 산 시작 무기 데미지 배율, flat: 한 방에 더하는 데미지(게임 안 단위) (이 무기에만)
  addStarterWeapons(starter, bonus = 1, flat = 0) {
    const list = starter ? [starter] : WEAPONS.filter((w) => w.starter);
    list.forEach((w) => this.addWeapon(w));
    const slot = starter && this.weapons.find((s) => s.def.id === starter.id);
    if (slot) {
      slot.bonus = bonus;
      slot.flat = flat;
    }
  }

  // 이미 가진 무기인지 (진화한 무기는 원래 무기로도 센다)
  owns(id) {
    return this.weapons.some((s) => s.def.id === id || s.def.evolvedFrom === id);
  }

  addWeapon(def) {
    if (this.weapons.length >= CONFIG.weapons.slots || this.owns(def.id)) return;
    this.weapons.push({ def, level: 1, stats: statsAt(def, 1), cooldownLeft: 0 });
    collection.see('weapons', def.id);
    this.scene.events.emit('weapon-added', { weapon: def });
  }

  // 진화: 그 칸의 무기를 진화 무기로 바꾼다 (시작 무기 데미지 보너스는 그대로)
  //   장면 이벤트 'weapon-evolved' { from, weapon, evolution }
  evolveWeapon(evolution) {
    const slot = this.weapons.find((s) => s.def.id === evolution.weapon);
    if (!slot) return;
    const from = slot.def;
    slot.def = evolution.evolved;
    slot.level = 1;
    slot.stats = statsAt(slot.def, 1);
    slot.cooldownLeft = 0;
    collection.see('evolutions', evolution.id);
    collection.see('weapons', slot.def.id);
    this.scene.events.emit('weapon-evolved', { from, weapon: slot.def, evolution });
  }

  upgradeWeapon(id) {
    const slot = this.weapons.find((s) => s.def.id === id);
    if (!slot || slot.level >= maxLevelOf(slot.def)) return;
    slot.level++;
    slot.stats = statsAt(slot.def, slot.level);
    this.scene.events.emit('weapon-upgraded', { weapon: slot.def, level: slot.level });
  }

  nearestEnemy(range) {
    let best = null;
    let bestDist = range * range;
    for (const enemy of this.enemies.getChildren()) {
      if (!enemy.active || enemy.flight) continue; // 엘리트가 던져 날아가는 중
      const d = Phaser.Math.Distance.Squared(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d <= bestDist) {
        best = enemy;
        bestDist = d;
      }
    }
    return best;
  }

  update(delta) {
    this.checkHits();
    const { attackSpeedMultiplier, damageMultiplier } = CONFIG.combat;
    for (const slot of this.weapons) {
      slot.cooldownLeft -= delta * attackSpeedMultiplier * (this.player.attackSpeed ?? 1);
      if (slot.cooldownLeft > 0) continue;

      const w = slot.stats;
      // 시작 무기 강화 배율·더하기(연봉 협상) + 퇴근 각성 중 더하기
      const flat = (slot.flat ?? 0) + (this.scene.awaken?.attackBonus ?? 0);
      const damage = w.damage * damageMultiplier * (slot.bonus ?? 1) + flat;
      // 시즌 2 동작 무기 (사원증 줄·레이저 안경). 점프 슬리퍼는 점프 버튼으로만 (systems/Jump.js)
      if (w.kind) {
        if (w.kind === 'stomp') {
          slot.cooldownLeft = 0;
          continue;
        }
        if (!this.moves?.trigger(w, damage)) {
          slot.cooldownLeft = 0;
          continue;
        }
        slot.cooldownLeft += w.cooldown;
        continue;
      }
      const target = this.nearestEnemy(w.range);
      if (!target) {
        // 적이 없으면 쿨다운이 찬 상태로 기다렸다가 나타나는 즉시 던진다
        slot.cooldownLeft = 0;
        continue;
      }
      this.fire(w, target, damage);
      slot.cooldownLeft += w.cooldown;
    }
  }

  fire(weapon, target, damage) {
    const first = this.projectiles.get();
    if (!first) return; // 풀이 가득 찼으면 이번 발사는 건너뛴다

    const x = this.player.x;
    const y = this.player.y - CONFIG.player.handHeight;
    const center = target.getAimPoint ? target.getAimPoint() : target.getCenter();
    const angle = Phaser.Math.Angle.Between(x, y, center.x, center.y);
    // 여러 개면 가운데가 적을 향하도록 spread 각도만큼 벌려 던진다
    for (let i = 0; i < weapon.count; i++) {
      const projectile = i === 0 ? first : this.projectiles.get();
      if (!projectile) return;
      const offset = Phaser.Math.DegToRad((i - (weapon.count - 1) / 2) * weapon.spread);
      projectile.fire(weapon, x, y, angle + offset, damage, this.player);
    }
  }

  checkHits() {
    const enemies = this.enemies.getChildren();
    for (const projectile of this.projectiles.getChildren()) {
      if (!projectile.active) continue;
      for (const enemy of enemies) {
        if (!enemy.active || enemy.flight) continue;
        const aim = enemy.getAimPoint ? enemy.getAimPoint() : enemy.getCenter();
        const reach = (enemy.def?.hitRadius ?? enemy.width / 2) + projectile.radius;
        if (Phaser.Math.Distance.Squared(projectile.x, projectile.y, aim.x, aim.y) > reach * reach) continue;
        this.onHit(projectile, enemy);
        if (!projectile.active) break;
      }
    }
  }

  // 투사체 없이 바로 맞히기 (휘두르기·빛줄기·충격파). (fromX, fromY) 에서 밀려나는 방향
  strike(enemy, damage, weapon, fromX, fromY) {
    if (!enemy.active || enemy.flight) return;
    const aim = enemy.getAimPoint ? enemy.getAimPoint() : enemy.getCenter();
    enemy.takeDamage(damage, weapon);
    this.scene.events.emit('enemy-hit', { enemy, damage, x: aim.x, y: aim.y, vx: aim.x - fromX, vy: aim.y - fromY, weapon });
  }

  // 무기 사거리 안(원)의 살아 있는 적 (흔들기·충격파 판정용)
  enemiesNear(x, y, radius) {
    return this.enemies.getChildren().filter((e) => {
      if (!e.active || e.flight) return false;
      const reach = radius + (e.def?.hitRadius ?? 8);
      return Phaser.Math.Distance.Squared(x, y, e.x, e.y) <= reach * reach;
    });
  }

  onHit(projectile, enemy) {
    if (!projectile.active || !enemy.active) return;
    // 관통이 끝나 투사체가 꺼지면 속도가 0이 되므로 먼저 읽어 둔다
    const { x, y } = projectile;
    const { x: vx, y: vy } = projectile.body.velocity;
    if (!projectile.hit(enemy)) return;

    enemy.takeDamage(projectile.damage, projectile);
    const w = projectile.weapon;
    if (w.stun && enemy.active) enemy.stun?.(w.stun, w.stunMark ? projectile.texture.key : null);
    this.scene.events.emit('enemy-hit', { enemy, damage: projectile.damage, x, y, vx, vy, weapon: w });
  }
}
