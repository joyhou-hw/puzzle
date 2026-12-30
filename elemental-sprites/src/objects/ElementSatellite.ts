import * as Phaser from 'phaser';
import type { ElementType } from '../types';
import { ELEMENT_SATELLITE_CONFIG } from '../config/visual-config';
import { ELEMENTS } from '../config/elements';

/**
 * 元素卫星 — 围绕精灵旋转的元素造型
 * 每种元素有独特形状 (锥体/水滴/螺旋/星星/晶体等)
 * 卫星旋转时掉落元素粒子拖尾
 */
export class ElementSatellite {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private graphics: Phaser.GameObjects.Graphics;
  private glow: Phaser.GameObjects.Graphics;
  private image: Phaser.GameObjects.Image | null = null;
  private element: ElementType;
  private config = ELEMENT_SATELLITE_CONFIG.fire;
  private orbitAngle = 0;
  private orbitRadius: number;
  private selfRotation = 0;
  private trailTimer = 0;
  private visible = false;
  private scale = 1;
  /** 当前是否使用贴图渲染模式 */
  private useTexture = false;

  // 随机运动特效参数
  private flipAngle = 0;           // 翻转角度
  private flipSpeed = 0;           // 翻转速度
  private flipTimer = 0;           // 翻转计时器
  private flipDuration = 0;       // 翻转持续时间
  private recoilOffsetX = 0;       // 后坐力 X 偏移
  private recoilOffsetY = 0;       // 后坐力 Y 偏移
  private recoilDecay = 0.85;      // 后坐力衰减系数
  private wobblePhase = 0;         // 抖动相位
  private wobbleSpeed = 0;         // 抖动速度
  private wobbleAmplitude = 0;     // 抖动振幅

  constructor(scene: Phaser.Scene, element: ElementType) {
    this.scene = scene;
    this.element = element;
    this.config = ELEMENT_SATELLITE_CONFIG[element];
    this.orbitRadius = this.config.orbitRadius;

    this.container = scene.add.container(0, 0);
    this.container.setDepth(9);

    // 发光底层 — 卫星下方的彩色光晕
    this.glow = scene.add.graphics();
    this.container.add(this.glow);

    this.graphics = scene.add.graphics();
    this.container.add(this.graphics);

    this.setupVisual();
    this.setVisible(false);

    // 初始化随机抖动参数
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.wobbleSpeed = 1.5 + Math.random() * 2.0;
    this.wobbleAmplitude = 0.5 + Math.random() * 1.5;
  }

  /**
   * 初始化 / 切换可视化表现
   * - 若 PreloadScene 已加载 `satellite_${element}` 贴图，则使用 Image 渲染
   * - 否则回退到 Graphics 绘制
   */
  private setupVisual(): void {
    const textureKey = `satellite_${this.element}`;
    const hasTexture = this.scene.textures.exists(textureKey);

    // 清理上一次的表现
    if (this.image) {
      this.container.remove(this.image, true);
      this.image = null;
    }
    this.graphics.clear();
    this.glow.clear();

    // 绘制发光底层 (两种模式共用)
    const s = this.config.size;
    const glowRadius = s * 2.5;
    this.glow.fillStyle(this.config.color, 0.15);
    this.glow.fillCircle(0, 0, glowRadius);
    this.glow.fillStyle(this.config.color, 0.25);
    this.glow.fillCircle(0, 0, glowRadius * 0.6);

    if (hasTexture) {
      // 贴图模式
      this.useTexture = true;
      this.graphics.setVisible(false);
      this.image = this.scene.add.image(0, 0, textureKey);
      // 贴图原始尺寸 64x64，显示尺寸 = config.size * 3 (放大显示)
      const targetSize = this.config.size * 3;
      const imageScale = targetSize / 64;
      this.image.setScale(imageScale);
      this.container.add(this.image);
    } else {
      // Graphics 回退模式
      this.useTexture = false;
      this.graphics.setVisible(true);
      this.drawSatellite();
    }
  }

  /** 绘制卫星 — 根据 shape 绘制不同形状 (贴图模式下为空操作) */
  private drawSatellite(): void {
    // 贴图模式下不做任何 Graphics 绘制
    if (this.useTexture) return;

    this.graphics.clear();
    const s = this.config.size;
    const color = this.config.color;
    const sc = this.config.secondaryColor;

    // 发光底
    this.graphics.fillStyle(color, 0.2);
    this.graphics.fillCircle(0, 0, s * 1.8);

    switch (this.config.shape) {
      case 'cone': // 火锥
        this.graphics.fillStyle(color, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -s);
        this.graphics.lineTo(s * 0.7, s * 0.5);
        this.graphics.lineTo(-s * 0.7, s * 0.5);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(sc, 0.8);
        this.graphics.fillCircle(0, 0, s * 0.3);
        break;

      case 'drop': // 水滴 — 用多段折线近似贝塞尔曲线
        this.graphics.fillStyle(color, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -s);
        // 右半边近似曲线
        for (let i = 1; i <= 8; i++) {
          const t = i / 8;
          const px = s * 0.7 * Math.sin(t * Math.PI);
          const py = -s + (s * 1.7) * t;
          this.graphics.lineTo(px, py);
        }
        // 左半边近似曲线
        for (let i = 7; i >= 1; i--) {
          const t = i / 8;
          const px = -s * 0.7 * Math.sin(t * Math.PI);
          const py = -s + (s * 1.7) * t;
          this.graphics.lineTo(px, py);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(0xffffff, 0.5);
        this.graphics.fillCircle(-s * 0.2, -s * 0.1, s * 0.2);
        break;

      case 'spiral': // 风螺旋
        this.graphics.lineStyle(2, color, 1);
        this.graphics.beginPath();
        for (let i = 0; i < 20; i++) {
          const t = i / 20;
          const r = s * (1 - t);
          const a = t * Math.PI * 3;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) this.graphics.moveTo(px, py);
          else this.graphics.lineTo(px, py);
        }
        this.graphics.strokePath();
        break;

      case 'star': // 雷星
        this.graphics.fillStyle(color, 1);
        this.graphics.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 === 0 ? s : s * 0.4;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) this.graphics.moveTo(px, py);
          else this.graphics.lineTo(px, py);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(0xffffff, 0.6);
        this.graphics.fillCircle(0, 0, s * 0.2);
        break;

      case 'crystal': // 冰晶体
        this.graphics.fillStyle(color, 0.9);
        this.graphics.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * s;
          const py = Math.sin(a) * s;
          if (i === 0) this.graphics.moveTo(px, py);
          else this.graphics.lineTo(px, py);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        // 内部纹路
        this.graphics.lineStyle(1, sc, 0.6);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI;
          this.graphics.beginPath();
          this.graphics.moveTo(Math.cos(a) * s, Math.sin(a) * s);
          this.graphics.lineTo(-Math.cos(a) * s, -Math.sin(a) * s);
          this.graphics.strokePath();
        }
        break;

      case 'sun': // 光太阳
        this.graphics.fillStyle(color, 1);
        this.graphics.fillCircle(0, 0, s * 0.6);
        // 光芒
        this.graphics.lineStyle(2, sc, 0.8);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.graphics.beginPath();
          this.graphics.moveTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7);
          this.graphics.lineTo(Math.cos(a) * s * 1.3, Math.sin(a) * s * 1.3);
          this.graphics.strokePath();
        }
        break;

      case 'crescent': // 暗月牙
        this.graphics.fillStyle(color, 1);
        this.graphics.fillCircle(0, 0, s);
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(s * 0.3, 0, s * 0.8);
        break;

      case 'mountain': // 土山形
        this.graphics.fillStyle(color, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(-s, s * 0.5);
        this.graphics.lineTo(-s * 0.3, -s * 0.8);
        this.graphics.lineTo(s * 0.3, -s * 0.3);
        this.graphics.lineTo(s, s * 0.5);
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(sc, 0.5);
        this.graphics.fillTriangle(-s * 0.3, -s * 0.8, 0, -s * 0.3, -s * 0.6, -s * 0.3);
        break;

      case 'gear': // 金齿轮
        this.graphics.fillStyle(color, 1);
        this.graphics.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const r = i % 2 === 0 ? s : s * 0.7;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) this.graphics.moveTo(px, py);
          else this.graphics.lineTo(px, py);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillCircle(0, 0, s * 0.3);
        break;

      case 'flower': // 生命花
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          this.graphics.fillStyle(color, 0.8);
          this.graphics.fillCircle(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5, s * 0.4);
        }
        this.graphics.fillStyle(sc, 1);
        this.graphics.fillCircle(0, 0, s * 0.3);
        break;

      case 'eye': // 混沌之眼
        this.graphics.fillStyle(color, 1);
        this.graphics.fillEllipse(0, 0, s * 1.6, s);
        this.graphics.fillStyle(0x000000, 0.8);
        this.graphics.fillCircle(0, 0, s * 0.4);
        this.graphics.fillStyle(sc, 1);
        this.graphics.fillCircle(0, 0, s * 0.2);
        break;

      case 'rune': // 凋零符文
        this.graphics.fillStyle(color, 1);
        this.graphics.fillRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4);
        this.graphics.fillStyle(0x000000, 0.4);
        this.graphics.fillRect(-s * 0.5, -s * 0.5, s, s);
        this.graphics.fillStyle(sc, 0.8);
        this.graphics.fillRect(-s * 0.2, -s * 0.6, s * 0.4, s * 1.2);
        break;

      case 'ghost': // 灵魂幽灵
        this.graphics.fillStyle(color, 0.8);
        this.graphics.fillCircle(0, -s * 0.2, s * 0.7);
        this.graphics.fillTriangle(-s * 0.6, -s * 0.1, -s * 0.6, s * 0.8, -s * 0.3, s * 0.3);
        this.graphics.fillTriangle(s * 0.6, -s * 0.1, s * 0.6, s * 0.8, s * 0.3, s * 0.3);
        this.graphics.fillStyle(0xffffff, 0.6);
        this.graphics.fillCircle(-s * 0.2, -s * 0.3, s * 0.12);
        this.graphics.fillCircle(s * 0.2, -s * 0.3, s * 0.12);
        break;

      case 'blade': // 血刃 — 用折线近似弯曲刀刃
        this.graphics.fillStyle(color, 1);
        this.graphics.beginPath();
        this.graphics.moveTo(0, -s);
        for (let i = 1; i <= 8; i++) {
          const t = i / 8;
          const px = s * 0.5 * Math.sin(t * Math.PI);
          const py = -s + (s * 2) * t;
          this.graphics.lineTo(px, py);
        }
        for (let i = 7; i >= 1; i--) {
          const t = i / 8;
          const px = -s * 0.3 * Math.sin(t * Math.PI);
          const py = -s + (s * 2) * t;
          this.graphics.lineTo(px, py);
        }
        this.graphics.closePath();
        this.graphics.fillPath();
        this.graphics.fillStyle(sc, 0.6);
        this.graphics.fillRect(-1, -s * 0.8, 2, s * 1.6);
        break;

      default:
        this.graphics.fillStyle(color, 1);
        this.graphics.fillCircle(0, 0, s);
    }
  }

  /** 设置元素 */
  setElement(element: ElementType): void {
    this.element = element;
    this.config = ELEMENT_SATELLITE_CONFIG[element];
    this.orbitRadius = this.config.orbitRadius;
    this.setupVisual();
  }

  /** 设置轨道初始角度 */
  setOrbitAngle(angle: number): void {
    this.orbitAngle = angle;
  }

  /** 设置轨道半径缩放 */
  setOrbitRadiusScale(scale: number): void {
    this.orbitRadius = this.config.orbitRadius * scale;
  }

  /** 显示卫星 (飞入动画) */
  show(): void {
    if (this.visible) return;
    this.visible = true;
    this.container.setVisible(true);
    this.container.setScale(0);
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1,
      scaleY: 1,
      duration: 400,
      ease: 'Back.easeOut',
    });
  }

  /** 隐藏卫星 (飞出动画) */
  hide(): void {
    if (!this.visible) return;
    this.visible = false;
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 0,
      scaleY: 0,
      duration: 300,
      ease: 'Quad.easeIn',
      onComplete: () => this.container.setVisible(false),
    });
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.container.setVisible(v);
  }

  isVisible(): boolean {
    return this.visible;
  }

  /** 获取当前轨道位置 (用于粒子拖尾) */
  getWorldPosition(): { x: number; y: number } {
    return { x: this.container.x, y: this.container.y };
  }

  /** 获取拖尾颜色 */
  getTrailColor(): number {
    return this.config.trailColor;
  }

  /** 获取拖尾频率 */
  getTrailFrequency(): number {
    return this.config.trailFrequency;
  }

  /** 获取轨道倾角 */
  getOrbitTilt(): number {
    return this.config.orbitTilt;
  }

  /** 获取元素类型 */
  getElement(): ElementType {
    return this.element;
  }

  /** 触发翻转特效 — 随机方向和速度 */
  triggerFlip(): void {
    if (!this.visible) return;
    this.flipSpeed = (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 12);
    this.flipDuration = 200 + Math.random() * 300;
    this.flipTimer = 0;
  }

  /** 触发后坐力 — 从指定方向反向偏移 */
  triggerRecoil(angle: number, force: number): void {
    if (!this.visible) return;
    this.recoilOffsetX = -Math.cos(angle) * force;
    this.recoilOffsetY = -Math.sin(angle) * force;
  }

  /** 随机触发一个运动特效 (供外部按概率调用) */
  triggerRandomEffect(fireAngle?: number): void {
    if (!this.visible) return;
    const roll = Math.random();
    if (roll < 0.35) {
      // 35% 翻转
      this.triggerFlip();
    } else if (roll < 0.65 && fireAngle !== undefined) {
      // 30% 后坐力
      this.triggerRecoil(fireAngle, 3 + Math.random() * 5);
    } else {
      // 35% 同时翻转+后坐力
      this.triggerFlip();
      if (fireAngle !== undefined) {
        this.triggerRecoil(fireAngle, 2 + Math.random() * 4);
      }
    }
  }

  /** 更新 — 轨道运行 + 自转 + 随机特效 */
  update(delta: number, centerX: number, centerY: number): void {
    if (!this.visible) return;

    const dt = delta / 1000;

    // 轨道角度
    this.orbitAngle += this.config.orbitSpeed * dt;

    // 倾斜椭圆轨道 (y轴压缩模拟3D倾斜)
    const tilt = this.config.orbitTilt;
    const orbitX = Math.cos(this.orbitAngle) * this.orbitRadius;
    const orbitY = Math.sin(this.orbitAngle) * this.orbitRadius * Math.cos(tilt);
    const depthOffset = Math.sin(this.orbitAngle) * Math.sin(tilt) * 10;

    // 抖动偏移 — 持续的微抖动
    this.wobblePhase += this.wobbleSpeed * dt;
    const wobbleX = Math.cos(this.wobblePhase) * this.wobbleAmplitude;
    const wobbleY = Math.sin(this.wobblePhase * 1.3) * this.wobbleAmplitude;

    // 后坐力衰减
    this.recoilOffsetX *= this.recoilDecay;
    this.recoilOffsetY *= this.recoilDecay;
    if (Math.abs(this.recoilOffsetX) < 0.1) this.recoilOffsetX = 0;
    if (Math.abs(this.recoilOffsetY) < 0.1) this.recoilOffsetY = 0;

    // 翻转角度更新
    let flipRotation = 0;
    if (this.flipDuration > 0) {
      this.flipTimer += delta;
      const progress = this.flipTimer / this.flipDuration;
      if (progress >= 1) {
        this.flipDuration = 0;
        this.flipSpeed = 0;
      } else {
        // 减速翻转
        const decay = 1 - progress;
        flipRotation = this.flipSpeed * decay * dt;
        this.flipAngle += flipRotation;
      }
    }

    // 最终位置 = 轨道 + 抖动 + 后坐力
    this.container.setPosition(
      centerX + orbitX + wobbleX + this.recoilOffsetX,
      centerY + orbitY + wobbleY + this.recoilOffsetY,
    );
    this.container.setDepth(9 + depthOffset);

    // Z排序: 前面大、后面小
    const depthFactor = 1 + Math.sin(this.orbitAngle) * Math.sin(tilt) * 0.2;
    if (this.useTexture && this.image) {
      const baseScale = (this.config.size * 3) / 64;
      this.image.setScale(baseScale * depthFactor);
      this.container.setScale(1);
    } else {
      this.container.setScale(depthFactor);
    }

    // 自转 + 翻转
    this.selfRotation += this.config.orbitSpeed * dt * 2;
    const totalRotation = this.selfRotation + this.flipAngle;
    if (this.useTexture && this.image) {
      this.image.setRotation(totalRotation);
    } else {
      this.graphics.setRotation(totalRotation);
    }

    // 拖尾计时
    this.trailTimer += delta;
  }

  /** 是否应该生成拖尾粒子 */
  shouldEmitTrail(): boolean {
    if (!this.visible) return false;
    if (this.trailTimer < this.config.trailFrequency) return false;
    this.trailTimer = 0;
    return true;
  }

  /** 销毁 */
  destroy(): void {
    if (this.image) {
      this.image.destroy();
      this.image = null;
    }
    this.graphics.destroy();
    this.glow.destroy();
    this.container.destroy();
  }
}

// ============================================================
// 卫星系统管理器 — 管理所有元素卫星的轨道运行
// ============================================================

/**
 * 卫星系统 — 管理最多3条轨道上的元素卫星
 */
export class SatelliteSystem {
  private scene: Phaser.Scene;
  private satellites: ElementSatellite[] = [];
  private activeElements: ElementType[] = [];
  private maxOrbits = 3;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** 设置当前激活的元素 (最多3个) */
  setActiveElements(elements: ElementType[]): void {
    // 取最多3个
    const newElements = elements.slice(0, this.maxOrbits);

    // 移除不再激活的卫星
    for (let i = this.satellites.length - 1; i >= 0; i--) {
      if (!newElements.includes(this.activeElements[i])) {
        this.satellites[i].hide();
        // 延迟销毁
        const sat = this.satellites[i];
        this.scene.time.delayedCall(400, () => sat.destroy());
        this.satellites.splice(i, 1);
        this.activeElements.splice(i, 1);
      }
    }

    // 添加新激活的卫星
    for (const el of newElements) {
      if (!this.activeElements.includes(el)) {
        const sat = new ElementSatellite(this.scene, el);
        // 设置初始轨道角度 (均匀分布)
        const orbitIndex = this.satellites.length;
        sat.setOrbitAngle((orbitIndex / this.maxOrbits) * Math.PI * 2);
        sat.show();
        this.satellites.push(sat);
        this.activeElements.push(el);
      } else {
        // 更已有卫星的元素
        const idx = this.activeElements.indexOf(el);
        if (idx >= 0 && this.satellites[idx].getElement() !== el) {
          this.satellites[idx].setElement(el);
        }
      }
    }
  }

  /** 获取当前激活的元素列表 */
  getActiveElements(): ElementType[] {
    return [...this.activeElements];
  }

  /** 获取所有可见卫星 (用于粒子拖尾) */
  getVisibleSatellites(): ElementSatellite[] {
    return this.satellites.filter((s) => s.isVisible());
  }

  /** 施法时触发所有卫星的随机运动特效 */
  triggerCastEffects(fireAngle: number): void {
    for (const sat of this.satellites) {
      if (sat.isVisible()) {
        sat.triggerRandomEffect(fireAngle);
      }
    }
  }

  /** 更新所有卫星 */
  update(delta: number, centerX: number, centerY: number): void {
    for (const sat of this.satellites) {
      sat.update(delta, centerX, centerY);
    }
  }

  /** 销毁 */
  destroy(): void {
    for (const sat of this.satellites) {
      sat.destroy();
    }
    this.satellites = [];
    this.activeElements = [];
  }
}
