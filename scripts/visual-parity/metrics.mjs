/** Count exact channel differences, treating out-of-bounds pixels as different. */
export function imageMetrics(left, right, pixelmatch, PNG) {
  const width = Math.max(left.width, right.width);
  const height = Math.max(left.height, right.height);
  const padded = (image) => {
    const dst = new Uint8Array(width * height * 4);
    for (let y = 0; y < image.height; y++) {
      dst.set(image.data.subarray(y * image.width * 4, (y + 1) * image.width * 4), y * width * 4);
    }
    return dst;
  };
  const a = padded(left), b = padded(right);
  const aaDiff = new PNG({ width, height });
  pixelmatch(a, b, aaDiff.data, width, height, { threshold: 0.1, includeAA: false, diffMask: true });
  let exact = 0, tolerant = 0;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  const strips = [];
  for (let start = 0; start < height; start += 100) {
    const end = Math.min(start + 100, height);
    let stripExact = 0, stripTolerant = 0;
    for (let y = start; y < end; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const outside = x >= left.width || x >= right.width || y >= left.height || y >= right.height;
      const isExact = outside || a[i] !== b[i] || a[i+1] !== b[i+1] || a[i+2] !== b[i+2] || a[i+3] !== b[i+3];
      const isTolerant = outside || aaDiff.data[i+3] !== 0;
      if (outside) { aaDiff.data[i] = 255; aaDiff.data[i+1] = 0; aaDiff.data[i+2] = 0; aaDiff.data[i+3] = 255; }
      if (isExact) { stripExact++; minX = Math.min(minX,x); minY = Math.min(minY,y); maxX = Math.max(maxX,x); maxY = Math.max(maxY,y); }
      if (isTolerant) stripTolerant++;
    }
    const size = width * (end - start);
    exact += stripExact; tolerant += stripTolerant;
    strips.push({ fromY: start, toYExclusive: end, exactPixels: stripExact, pixelmatchPixels: stripTolerant, exactPercent: 100 * stripExact / size, pixelmatchPercent: 100 * stripTolerant / size });
  }
  return {width, height, exactBounds: maxX < 0 ? null : {minX,minY,maxX,maxY}, exactPercent: 100*exact/(width*height), pixelmatchPercent: 100*tolerant/(width*height), strips, diff: aaDiff};
}

/** Match repeated content by semantic key; structural landmarks use DOM order. */
export function pairLandmarks(vite, next) {
  const result = {};
  for (const key of Object.keys(vite)) {
    const left = vite[key], right = next[key], paired = [];
    const semantic = ['cards','h1','h2','buttons'].includes(key);
    const unused = new Set(right.map((_, index) => index));
    for (const [index, item] of left.entries()) {
      const match = semantic
        ? [...unused].find(i => item.key && item.key === right[i].key)
        : (unused.has(index) ? index : undefined);
      if (match !== undefined) unused.delete(match);
      paired.push({index, vite:item, next:match === undefined ? null : right[match], status:match === undefined ? 'nedostaje Next' : 'upareno'});
    }
    for (const index of unused) paired.push({index, vite:null, next:right[index], status:'nedostaje Vite'});
    result[key] = paired.length ? paired : [{index:0,vite:null,next:null,status:'nedostaje oboje'}];
  }
  return result;
}
