(function () {
  const blocksByVersion = [
    null,
    [[1, 26, 19]],
    [[1, 44, 34]],
    [[1, 70, 55]],
    [[1, 100, 80]],
    [[1, 134, 108]],
    [[2, 86, 68]],
    [[2, 98, 78]],
    [[2, 121, 97]],
    [[2, 146, 116]],
    [[2, 86, 68], [2, 87, 69]],
  ];
  const alignmentPositions = [
    [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  ];
  const gfExponent = new Uint8Array(512);
  const gfLogarithm = new Uint8Array(256);
  let value = 1;
  for (let i = 0; i < 255; i++) {
    gfExponent[i] = value;
    gfLogarithm[value] = i;
    value <<= 1;
    if (value & 0x100) value ^= 0x11d;
  }
  for (let i = 255; i < gfExponent.length; i++) gfExponent[i] = gfExponent[i - 255];

  function multiply(a, b) {
    return a && b ? gfExponent[gfLogarithm[a] + gfLogarithm[b]] : 0;
  }

  function errorCorrectionDivisor(degree) {
    let polynomial = [1];
    let root = 1;
    for (let i = 0; i < degree; i++) {
      const next = new Array(polynomial.length + 1).fill(0);
      polynomial.forEach((coefficient, index) => {
        next[index] ^= coefficient;
        next[index + 1] ^= multiply(coefficient, root);
      });
      polynomial = next;
      root = multiply(root, 2);
    }
    return polynomial.slice(1);
  }

  function errorCorrection(data, divisor) {
    const result = new Array(divisor.length).fill(0);
    data.forEach(byte => {
      const factor = byte ^ result.shift();
      result.push(0);
      divisor.forEach((coefficient, index) => {
        result[index] ^= multiply(coefficient, factor);
      });
    });
    return result;
  }

  function codewords(bytes, version) {
    const capacity = blocksByVersion[version].reduce((sum, [count, , dataLength]) => sum + count * dataLength, 0);
    const bits = [];
    const append = (value, length) => {
      for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    };
    append(4, 4);
    append(bytes.length, version < 10 ? 8 : 16);
    bytes.forEach(byte => append(byte, 8));
    for (let i = 0; i < Math.min(4, capacity * 8 - bits.length); i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      data.push(bits.slice(i, i + 8).reduce((byte, bit) => (byte << 1) | bit, 0));
    }
    for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

    const dataBlocks = [];
    const errorBlocks = [];
    blocksByVersion[version].forEach(([count, totalLength, dataLength]) => {
      const divisor = errorCorrectionDivisor(totalLength - dataLength);
      for (let i = 0; i < count; i++) {
        const block = data.splice(0, dataLength);
        dataBlocks.push(block);
        errorBlocks.push(errorCorrection(block, divisor));
      }
    });
    const result = [];
    for (let i = 0; i < Math.max(...dataBlocks.map(block => block.length)); i++) {
      dataBlocks.forEach(block => { if (i < block.length) result.push(block[i]); });
    }
    for (let i = 0; i < Math.max(...errorBlocks.map(block => block.length)); i++) {
      errorBlocks.forEach(block => { if (i < block.length) result.push(block[i]); });
    }
    return result;
  }

  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return (x * y) % 2 + (x * y) % 3 === 0;
      case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
      default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
    }
  }

  function formatBits(mask) {
    const data = (1 << 3) | mask;
    let remainder = data;
    for (let i = 0; i < 10; i++) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
    return ((data << 10) | remainder) ^ 0x5412;
  }

  function versionBits(version) {
    let remainder = version;
    for (let i = 0; i < 12; i++) remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
    return (version << 12) | remainder;
  }

  function makeMatrix(version, words, mask) {
    const size = version * 4 + 17;
    const matrix = Array.from({ length: size }, () => new Array(size).fill(null));
    const set = (x, y, dark) => { matrix[y][x] = dark; };
    const finder = (centerX, centerY) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = centerX + dx, y = centerY + dy;
          if (x >= 0 && y >= 0 && x < size && y < size) {
            const distance = Math.max(Math.abs(dx), Math.abs(dy));
            set(x, y, distance !== 2 && distance !== 4);
          }
        }
      }
    };
    finder(3, 3);
    finder(size - 4, 3);
    finder(3, size - 4);
    for (let i = 8; i < size - 8; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    const positions = alignmentPositions[version];
    positions.forEach(y => positions.forEach(x => {
      if ((x === 6 && y === 6) || (x === 6 && y === size - 7) || (x === size - 7 && y === 6)) return;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }));
    set(8, size - 8, true);

    if (version >= 7) {
      const bits = versionBits(version);
      for (let i = 0; i < 18; i++) {
        const dark = ((bits >>> i) & 1) !== 0;
        const a = size - 11 + i % 3;
        const b = Math.floor(i / 3);
        set(a, b, dark);
        set(b, a, dark);
      }
    }

    const format = formatBits(mask);
    for (let i = 0; i <= 5; i++) set(8, i, ((format >>> i) & 1) !== 0);
    set(8, 7, ((format >>> 6) & 1) !== 0);
    set(8, 8, ((format >>> 7) & 1) !== 0);
    set(7, 8, ((format >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) set(14 - i, 8, ((format >>> i) & 1) !== 0);
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, ((format >>> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, ((format >>> i) & 1) !== 0);

    let bitIndex = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right--;
      for (let offset = 0; offset < size; offset++) {
        const y = upward ? size - 1 - offset : offset;
        for (let column = 0; column < 2; column++) {
          const x = right - column;
          if (matrix[y][x] !== null) continue;
          const byte = words[Math.floor(bitIndex / 8)] || 0;
          let dark = ((byte >>> (7 - (bitIndex % 8))) & 1) !== 0;
          if (maskBit(mask, x, y)) dark = !dark;
          set(x, y, dark);
          bitIndex++;
        }
      }
      upward = !upward;
    }
    return matrix;
  }

  function penalty(matrix) {
    const size = matrix.length;
    let score = 0;
    const scan = line => {
      let runColor = line[0], runLength = 1;
      let bits = 0;
      for (let i = 0; i < line.length; i++) {
        bits = ((bits << 1) | Number(line[i])) & 0x7ff;
        if (i >= 10 && (bits === 0x5d0 || bits === 0x05d)) score += 40;
        if (i > 0) {
          if (line[i] === runColor) {
            runLength++;
            if (runLength === 5) score += 3;
            else if (runLength > 5) score++;
          } else {
            runColor = line[i];
            runLength = 1;
          }
        }
      }
    };
    for (let y = 0; y < size; y++) scan(matrix[y]);
    for (let x = 0; x < size; x++) scan(matrix.map(row => row[x]));
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const color = matrix[y][x];
        if (matrix[y][x + 1] === color && matrix[y + 1][x] === color && matrix[y + 1][x + 1] === color) score += 3;
      }
    }
    const darkModules = matrix.flat().filter(Boolean).length;
    score += Math.floor(Math.abs(darkModules * 100 / (size * size) - 50) / 5) * 10;
    return score;
  }

  function toSvg(text, label) {
    const bytes = Array.from(new TextEncoder().encode(text));
    const version = blocksByVersion.findIndex((blocks, index) => {
      if (index === 0) return false;
      const capacity = blocks.reduce((sum, [count, , dataLength]) => sum + count * dataLength, 0);
      return 4 + (index < 10 ? 8 : 16) + bytes.length * 8 <= capacity * 8;
    });
    if (version < 1) return null;
    const words = codewords(bytes, version);
    let bestMatrix = null, bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const matrix = makeMatrix(version, words, mask);
      const score = penalty(matrix);
      if (score < bestScore) {
        bestScore = score;
        bestMatrix = matrix;
      }
    }
    const quiet = 4;
    const size = bestMatrix.length + quiet * 2;
    const path = [];
    bestMatrix.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) path.push(`M${x + quiet} ${y + quiet}h1v1h-1z`);
    }));
    const accessibleLabel=String(label||'QR code').replace(/[&<>"']/g,character=>({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;',
    }[character]));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${accessibleLabel}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path.join('')}" fill="#111"/></svg>`;
  }

  window.LocalQrCode = { toSvg };
})();
