/**
 * 生成 8-bit 音效 WAV 文件 — 使用 jsfxr
 * 运行: node generate-sfx.mjs
 */
import { generateWav } from 'jsfxr';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(__dirname, 'public', 'audio', 'sfx');

// 确保输出目录存在
fs.mkdirSync(outputDir, { recursive: true });

// jsfxr 参数: [waveType, attackTime, sustainTime, sustainPunch, decayTime, startFrequency, minFrequency, slide, deltaSlide, vibratoDepth, vibratoSpeed, changeAmount, changeSpeed, squareDuty, repeatSpeed, phaserOffset, phaserSpeed, lpFilterCutoff, lpFilterCutoffDelta, lpFilterResonance, hpFilterCutoff, hpFilterCutoffDelta, masterVolume]

const sfxPresets = {
  // 射击 — 短促高频下降
  shoot: [2, 0.01, 0.05, 0.3, 0.08, 0.8, 0.2, -0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 0, 0.3],
  // 子弹击中 — 中频短促
  hit: [0, 0.01, 0.04, 0.4, 0.06, 0.4, 0.1, -0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2, 0, 0, 0.3],
  // 爆炸 — 低频噪音长尾
  explosion: [3, 0.01, 0.15, 0.5, 0.3, 0.3, 0.05, -0.15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0, 0, 0.4],
  // 拾取道具 — 上升音调
  pickup: [0, 0.01, 0.08, 0.3, 0.1, 0.5, 0.8, 0.3, 0, 0, 0, 0.02, 0.1, 0, 0, 0, 0, 0, 0.3, 0, 0, 0.3],
  // 升级 — 上升琶音感
  levelup: [0, 0.02, 0.12, 0.4, 0.15, 0.4, 0.9, 0.2, 0, 0, 0, 0.1, 0.15, 0, 0, 0, 0, 0, 0.3, 0, 0, 0.3],
  // 受击 — 下降噪音
  damage: [3, 0.01, 0.1, 0.6, 0.15, 0.5, 0.1, -0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2, 0, 0, 0.35],
  // 元素切换 — 清脆短音
  switch: [0, 0.005, 0.03, 0.2, 0.04, 0.6, 0.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 0, 0.2],
  // UI 点击
  click: [0, 0.005, 0.02, 0.3, 0.03, 0.7, 0.7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 0, 0.15],
  // 游戏结束 — 下降长音
  gameover: [0, 0.02, 0.3, 0.3, 0.4, 0.5, 0.1, -0.1, 0, 0, 0.02, -0.05, 0.1, 0, 0, 0, 0, 0, 0.2, 0, 0, 0.3],
  // Boss 出场 — 低频警报
  bossAlarm: [2, 0.05, 0.2, 0.5, 0.2, 0.2, 0.2, 0, 0, 0, 0, 0.1, 0.2, 0.3, 0, 0, 0, 0, 0.2, 0, 0, 0.35],
  // Boss 击败 — 胜利短曲
  bossDefeat: [0, 0.02, 0.15, 0.4, 0.2, 0.3, 0.9, 0.15, 0, 0, 0, 0.15, 0.15, 0, 0, 0, 0, 0, 0.3, 0, 0, 0.35],
  // 波次开始
  waveStart: [0, 0.02, 0.1, 0.3, 0.1, 0.4, 0.7, 0.1, 0, 0, 0, 0.05, 0.1, 0, 0, 0, 0, 0, 0.3, 0, 0, 0.25],
};

let count = 0;
for (const [name, params] of Object.entries(sfxPresets)) {
  try {
    const wavData = generateWav(params);
    const filePath = path.join(outputDir, `${name}.wav`);
    fs.writeFileSync(filePath, Buffer.from(wavData));
    const size = fs.statSync(filePath).size;
    console.log(`  ${name}.wav (${size} bytes)`);
    count++;
  } catch (e) {
    console.error(`  FAILED: ${name} — ${e.message}`);
  }
}

console.log(`\nGenerated ${count} SFX files in ${outputDir}`);
