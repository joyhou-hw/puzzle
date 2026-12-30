/**
 * 生成 8-bit 音效 WAV 文件 — 使用 jsfxr
 * 运行: node generate-sfx.cjs
 */
const { sfxr, Params, SoundEffect } = require('jsfxr');
const fs = require('fs');
const path = require('path');

const outputDir = path.join(__dirname, 'public', 'audio', 'sfx');
fs.mkdirSync(outputDir, { recursive: true });

// 使用预设算法生成参数，然后微调
const sfxConfigs = {
  shoot: { algo: 'laserShoot', opts: { sound_vol: 0.2, sample_rate: 22050 } },
  hit: { algo: 'hitHurt', opts: { sound_vol: 0.25, sample_rate: 22050 } },
  explosion: { algo: 'explosion', opts: { sound_vol: 0.35, sample_rate: 22050 } },
  pickup: { algo: 'pickupCoin', opts: { sound_vol: 0.25, sample_rate: 22050 } },
  levelup: { algo: 'powerUp', opts: { sound_vol: 0.3, sample_rate: 22050 } },
  damage: { algo: 'hitHurt', opts: { sound_vol: 0.35, sample_rate: 22050 } },
  switch: { algo: 'blipSelect', opts: { sound_vol: 0.15, sample_rate: 22050 } },
  click: { algo: 'blipSelect', opts: { sound_vol: 0.12, sample_rate: 22050 } },
  gameover: { algo: 'synth', opts: { sound_vol: 0.3, sample_rate: 22050 } },
  bossAlarm: { algo: 'synth', opts: { sound_vol: 0.3, sample_rate: 22050 } },
  bossDefeat: { algo: 'powerUp', opts: { sound_vol: 0.3, sample_rate: 22050 } },
  waveStart: { algo: 'blipSelect', opts: { sound_vol: 0.2, sample_rate: 22050 } },
};

let count = 0;
for (const [name, config] of Object.entries(sfxConfigs)) {
  try {
    // 用 generate 生成 Params 对象
    const params = sfxr.generate(config.algo, config.opts);
    // toWave 返回 RIFFWAVE 对象，其 .dataURI 包含 base64 WAV
    const wave = sfxr.toWave(params);
    const dataURI = wave.dataURI || wave.src;
    
    if (!dataURI) {
      // 尝试直接获取 buffer
      const rawBuffer = new SoundEffect(params).getRawBuffer();
      console.log(`  ${name}: got raw buffer of ${rawBuffer.buffer.length} samples`);
      // 手动构建 WAV
      const samples = rawBuffer.buffer;
      const sampleRate = 22050;
      const buffer = Buffer.alloc(44 + samples.length * 2);
      // WAV header
      buffer.write('RIFF', 0);
      buffer.writeUInt32LE(36 + samples.length * 2, 4);
      buffer.write('WAVE', 8);
      buffer.write('fmt ', 12);
      buffer.writeUInt32LE(16, 16);
      buffer.writeUInt16LE(1, 20); // PCM
      buffer.writeUInt16LE(1, 22); // mono
      buffer.writeUInt32LE(sampleRate, 24);
      buffer.writeUInt32LE(sampleRate * 2, 28);
      buffer.writeUInt16LE(2, 32);
      buffer.writeUInt16LE(16, 34); // 16-bit
      buffer.write('data', 36);
      buffer.writeUInt32LE(samples.length * 2, 40);
      for (let i = 0; i < samples.length; i++) {
        const val = samples[i] << 8; // 8-bit to 16-bit
        buffer.writeInt16LE(val, 44 + i * 2);
      }
      const filePath = path.join(outputDir, `${name}.wav`);
      fs.writeFileSync(filePath, buffer);
      console.log(`  ${name}.wav (${buffer.length} bytes) — manual WAV`);
    } else {
      // 从 DataURI 提取 base64 数据
      const base64 = dataURI.split(',')[1];
      const buffer = Buffer.from(base64, 'base64');
      const filePath = path.join(outputDir, `${name}.wav`);
      fs.writeFileSync(filePath, buffer);
      console.log(`  ${name}.wav (${buffer.length} bytes)`);
    }
    count++;
  } catch (e) {
    console.error(`  FAILED: ${name} — ${e.message}`);
  }
}

console.log(`\nGenerated ${count} SFX files in ${outputDir}`);
