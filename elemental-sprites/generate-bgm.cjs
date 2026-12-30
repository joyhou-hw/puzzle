/**
 * 程序化生成 chiptune 风格 BGM
 * 使用方波合成 8-bit 风格旋律，生成短小循环的 WAV 文件
 */

const fs = require('fs');
const path = require('path');

// ============================================================
// WAV 文件写入工具
// ============================================================
function writeWav(filename, samples, sampleRate = 22050) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2; // 16-bit
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // fmt chunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);    // chunk size
  buffer.writeUInt16LE(1, 20);     // audio format = PCM
  buffer.writeUInt16LE(1, 22);     // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32);     // block align
  buffer.writeUInt16LE(16, 34);    // bits per sample

  // data chunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Write samples
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filename, buffer);
}

// ============================================================
// 波形生成器
// ============================================================

// 方波 (classic 8-bit sound)
function squareWave(phase) {
  return Math.sin(phase) > 0 ? 1 : -1;
}

// 三角波 (softer, used for bass)
function triangleWave(phase) {
  const t = (phase / (Math.PI * 2)) % 1;
  return t < 0.5 ? (4 * t - 1) : (3 - 4 * t);
}

// 锯齿波
function sawtoothWave(phase) {
  const t = (phase / (Math.PI * 2)) % 1;
  return 2 * t - 1;
}

// 正弦波
function sineWave(phase) {
  return Math.sin(phase);
}

// 带衰减的包络
function envelope(t, duration, attack = 0.01, release = 0.1) {
  if (t < attack) return t / attack;
  if (t > duration - release) return Math.max(0, (duration - t) / release);
  return 1;
}

// 频率转相位增量
function freqToPhase(freq, sampleRate) {
  return (freq * 2 * Math.PI) / sampleRate;
}

// ============================================================
// 音符定义
// ============================================================
const NOTES = {
  'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
  'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
  'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77,
  'C6': 1046.50, 'D6': 1174.66, 'E6': 1318.51,
  'R': 0, // rest
};

// ============================================================
// 旋律序列生成
// ============================================================

/**
 * 生成一段旋律
 * @param {Array} notes - [{note: 'C4', dur: 0.25}, ...]
 * @param {Function} waveFunc - 波形函数
 * @param {number} sampleRate
 * @param {number} volume - 0~1
 * @param {boolean} useEnvelope - 是否使用包络
 */
function generateMelody(notes, waveFunc, sampleRate, volume = 0.3, useEnvelope = true) {
  const samples = [];
  let currentTime = 0;

  for (const { note, dur } of notes) {
    const freq = NOTES[note] || 0;
    const numSamples = Math.floor(dur * sampleRate);

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;

      if (freq > 0) {
        const phase = freqToPhase(freq, sampleRate) * i;
        let wave = waveFunc(phase);

        // 添加轻微的颤音效果
        const vibrato = 1 + 0.005 * Math.sin(2 * Math.PI * 5 * t);
        wave *= vibrato;

        if (useEnvelope) {
          wave *= envelope(t, dur, 0.005, dur * 0.3);
        }

        sample = wave * volume;
      }

      samples.push(sample);
    }
    currentTime += dur;
  }

  return samples;
}

/**
 * 混合多个音轨
 */
function mixTracks(tracks) {
  const maxLen = Math.max(...tracks.map(t => t.length));
  const result = new Float32Array(maxLen);

  for (const track of tracks) {
    for (let i = 0; i < track.length; i++) {
      result[i] += track[i];
    }
  }

  // 归一化防止削波
  let maxVal = 0;
  for (let i = 0; i < result.length; i++) {
    maxVal = Math.max(maxVal, Math.abs(result[i]));
  }
  if (maxVal > 1) {
    for (let i = 0; i < result.length; i++) {
      result[i] /= maxVal;
    }
  }

  return Array.from(result);
}

// ============================================================
// BGM 1: 菜单音乐 - 轻快冒险主题
// ============================================================
function generateMenuBGM(sampleRate = 22050) {
  const beat = 0.2; // 每拍时间

  // 主旋律 (方波)
  const melody = generateMelody([
    { note: 'E4', dur: beat * 0.5 }, { note: 'G4', dur: beat * 0.5 },
    { note: 'C5', dur: beat }, { note: 'B4', dur: beat * 0.5 }, { note: 'C5', dur: beat * 0.5 },
    { note: 'G4', dur: beat * 2 },
    { note: 'A4', dur: beat * 0.5 }, { note: 'C5', dur: beat * 0.5 },
    { note: 'E5', dur: beat }, { note: 'D5', dur: beat * 0.5 }, { note: 'C5', dur: beat * 0.5 },
    { note: 'G4', dur: beat * 2 },
    { note: 'F4', dur: beat * 0.5 }, { note: 'A4', dur: beat * 0.5 },
    { note: 'C5', dur: beat }, { note: 'B4', dur: beat * 0.5 }, { note: 'A4', dur: beat * 0.5 },
    { note: 'G4', dur: beat }, { note: 'E4', dur: beat },
    { note: 'C4', dur: beat }, { note: 'G4', dur: beat },
    { note: 'E4', dur: beat * 2 },
  ], squareWave, sampleRate, 0.15);

  // 贝斯 (三角波)
  const bass = generateMelody([
    { note: 'C3', dur: beat * 2 },
    { note: 'C3', dur: beat * 2 },
    { note: 'G3', dur: beat * 2 },
    { note: 'G3', dur: beat * 2 },
    { note: 'F3', dur: beat * 2 },
    { note: 'F3', dur: beat * 2 },
    { note: 'C3', dur: beat * 2 },
    { note: 'G3', dur: beat * 2 },
  ], triangleWave, sampleRate, 0.25, false);

  // 简单鼓点 (噪声)
  const drums = [];
  const drumPattern = [1, 0, 0.5, 0, 1, 0, 0.5, 0]; // 8 steps per 2 beats
  const numLoops = 4; // 4 loops
  for (let loop = 0; loop < numLoops; loop++) {
    for (const hit of drumPattern) {
      const drumDur = beat * 0.25;
      const numSamples = Math.floor(drumDur * sampleRate);
      for (let i = 0; i < numSamples; i++) {
        const env = Math.exp(-i / (numSamples * 0.3));
        const noise = (Math.random() * 2 - 1) * hit * env * 0.1;
        drums.push(noise);
      }
    }
  }

  return mixTracks([melody, bass, drums]);
}

// ============================================================
// BGM 2: 战斗音乐 - 紧张快节奏
// ============================================================
function generateBattleBGM(sampleRate = 22050) {
  const beat = 0.15;

  // 主旋律 (方波, 更快)
  const melody = generateMelody([
    { note: 'A4', dur: beat * 0.5 }, { note: 'A4', dur: beat * 0.5 },
    { note: 'E5', dur: beat }, { note: 'D5', dur: beat },
    { note: 'C5', dur: beat * 0.5 }, { note: 'B4', dur: beat * 0.5 },
    { note: 'A4', dur: beat * 2 },
    { note: 'G4', dur: beat * 0.5 }, { note: 'G4', dur: beat * 0.5 },
    { note: 'D5', dur: beat }, { note: 'C5', dur: beat },
    { note: 'B4', dur: beat * 0.5 }, { note: 'A4', dur: beat * 0.5 },
    { note: 'G4', dur: beat * 2 },
    { note: 'F4', dur: beat }, { note: 'E4', dur: beat },
    { note: 'D4', dur: beat }, { note: 'E4', dur: beat },
    { note: 'F4', dur: beat * 0.5 }, { note: 'G4', dur: beat * 0.5 },
    { note: 'A4', dur: beat * 2 },
    { note: 'E4', dur: beat }, { note: 'A4', dur: beat },
    { note: 'E4', dur: beat }, { note: 'A4', dur: beat },
    { note: 'G4', dur: beat * 2 },
  ], squareWave, sampleRate, 0.13);

  // 贝斯
  const bass = generateMelody([
    { note: 'A3', dur: beat * 2 },
    { note: 'A3', dur: beat * 2 },
    { note: 'G3', dur: beat * 2 },
    { note: 'G3', dur: beat * 2 },
    { note: 'F3', dur: beat * 2 },
    { note: 'F3', dur: beat * 2 },
    { note: 'A3', dur: beat * 2 },
    { note: 'E3', dur: beat * 2 },
    { note: 'A3', dur: beat * 2 },
    { note: 'A3', dur: beat * 2 },
    { note: 'G3', dur: beat * 2 },
  ], triangleWave, sampleRate, 0.22, false);

  // 快速鼓点
  const drums = [];
  const drumPattern = [1, 0, 0.7, 0, 0.5, 0, 0.7, 0, 1, 0, 0.7, 0, 0.5, 0, 0.7, 0];
  const numLoops = 3;
  for (let loop = 0; loop < numLoops; loop++) {
    for (const hit of drumPattern) {
      const drumDur = beat * 0.2;
      const numSamples = Math.floor(drumDur * sampleRate);
      for (let i = 0; i < numSamples; i++) {
        const env = Math.exp(-i / (numSamples * 0.2));
        const noise = (Math.random() * 2 - 1) * hit * env * 0.08;
        drums.push(noise);
      }
    }
  }

  return mixTracks([melody, bass, drums]);
}

// ============================================================
// BGM 3: Boss 音乐 - 史诗紧张
// ============================================================
function generateBossBGM(sampleRate = 22050) {
  const beat = 0.18;

  // 主旋律 (锯齿波, 更有压迫感)
  const melody = generateMelody([
    { note: 'D4', dur: beat * 0.5 }, { note: 'D4', dur: beat * 0.5 },
    { note: 'D4', dur: beat * 0.5 }, { note: 'D4', dur: beat * 0.5 },
    { note: 'A4', dur: beat }, { note: 'G4', dur: beat },
    { note: 'F4', dur: beat * 2 },
    { note: 'E4', dur: beat * 0.5 }, { note: 'E4', dur: beat * 0.5 },
    { note: 'E4', dur: beat * 0.5 }, { note: 'E4', dur: beat * 0.5 },
    { note: 'B4', dur: beat }, { note: 'A4', dur: beat },
    { note: 'G4', dur: beat * 2 },
    { note: 'F4', dur: beat }, { note: 'G4', dur: beat },
    { note: 'A4', dur: beat }, { note: 'B4', dur: beat },
    { note: 'C5', dur: beat }, { note: 'D5', dur: beat },
    { note: 'E5', dur: beat * 2 },
    { note: 'D5', dur: beat }, { note: 'C5', dur: beat },
    { note: 'B4', dur: beat }, { note: 'A4', dur: beat },
    { note: 'G4', dur: beat * 2 },
    { note: 'D4', dur: beat * 2 },
  ], sawtoothWave, sampleRate, 0.12);

  // 低音贝斯 (更深沉)
  const bass = generateMelody([
    { note: 'D3', dur: beat * 4 },
    { note: 'D3', dur: beat * 4 },
    { note: 'E3', dur: beat * 4 },
    { note: 'E3', dur: beat * 4 },
    { note: 'F3', dur: beat * 2 },
    { note: 'G3', dur: beat * 2 },
    { note: 'A3', dur: beat * 4 },
    { note: 'D3', dur: beat * 4 },
  ], triangleWave, sampleRate, 0.3, false);

  // 密集鼓点
  const drums = [];
  const drumPattern = [1, 0.5, 0.8, 0.5, 1, 0.5, 0.8, 0.5];
  const numLoops = 4;
  for (let loop = 0; loop < numLoops; loop++) {
    for (const hit of drumPattern) {
      const drumDur = beat * 0.25;
      const numSamples = Math.floor(drumDur * sampleRate);
      for (let i = 0; i < numSamples; i++) {
        const env = Math.exp(-i / (numSamples * 0.15));
        const noise = (Math.random() * 2 - 1) * hit * env * 0.1;
        drums.push(noise);
      }
    }
  }

  return mixTracks([melody, bass, drums]);
}

// ============================================================
// 主程序
// ============================================================
const outputDir = path.join(__dirname, 'public', 'audio', 'bgm');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

console.log('Generating BGM files...\n');

// 1. 菜单 BGM
console.log('Generating menu BGM...');
const menuBGM = generateMenuBGM();
writeWav(path.join(outputDir, 'menu.wav'), menuBGM);
console.log(`  menu.wav: ${(fs.statSync(path.join(outputDir, 'menu.wav')).size / 1024).toFixed(1)} KB`);

// 2. 战斗 BGM
console.log('Generating battle BGM...');
const battleBGM = generateBattleBGM();
writeWav(path.join(outputDir, 'battle.wav'), battleBGM);
console.log(`  battle.wav: ${(fs.statSync(path.join(outputDir, 'battle.wav')).size / 1024).toFixed(1)} KB`);

// 3. Boss BGM
console.log('Generating boss BGM...');
const bossBGM = generateBossBGM();
writeWav(path.join(outputDir, 'boss.wav'), bossBGM);
console.log(`  boss.wav: ${(fs.statSync(path.join(outputDir, 'boss.wav')).size / 1024).toFixed(1)} KB`);

console.log('\nBGM generation complete!');
console.log('Files saved to: public/audio/bgm/');
