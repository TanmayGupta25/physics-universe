/**
 * Pure In-Place Cooley-Tukey Radix-2 1D Complex Fast Fourier Transform.
 * Operates on separate Float64Array real and imaginary buffers of length N = 2^p.
 */

export function isPowerOfTwo(n: number): boolean {
  return Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;
}

/**
 * In-place radix-2 Cooley-Tukey FFT.
 * When `inverse` is true, computes the unscaled inverse sum followed by 1/N scaling.
 */
export function fft1d(
  re: Float64Array,
  im: Float64Array,
  inverse: boolean = false
): void {
  const n = re.length;
  if (im.length !== n || !isPowerOfTwo(n)) {
    throw new Error(`FFT requires equal-length power-of-two arrays (got ${n}).`);
  }

  // Bit-reversal permutation
  let j = 0;
  for (let i = 1; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;

      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  // Iterative butterfly stages
  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angleStep = (sign * 2 * Math.PI) / len;
    const wStepRe = Math.cos(angleStep);
    const wStepIm = Math.sin(angleStep);

    for (let start = 0; start < n; start += len) {
      let wRe = 1;
      let wIm = 0;

      for (let k = 0; k < half; k++) {
        const idxEven = start + k;
        const idxOdd = idxEven + half;

        const oddRe = re[idxOdd];
        const oddIm = im[idxOdd];
        const tRe = wRe * oddRe - wIm * oddIm;
        const tIm = wRe * oddIm + wIm * oddRe;

        re[idxOdd] = re[idxEven] - tRe;
        im[idxOdd] = im[idxEven] - tIm;
        re[idxEven] += tRe;
        im[idxEven] += tIm;

        const nextWRe = wRe * wStepRe - wIm * wStepIm;
        wIm = wRe * wStepIm + wIm * wStepRe;
        wRe = nextWRe;
      }
    }
  }

  if (inverse) {
    const invN = 1 / n;
    for (let i = 0; i < n; i++) {
      re[i] *= invN;
      im[i] *= invN;
    }
  }
}
