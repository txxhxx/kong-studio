// 마스코트 이미지 정리: 흰 배경 투명 처리 + 옅은 반투명 픽셀 제거 + 본체에서 떨어진 작은 파편 제거 (원본 파일은 그대로)
function stickerize(img, maxSide = 900) {
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s), n = w * h;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), p = d.data;

  // 1) 모서리가 불투명 흰색이면 가장자리부터 흰색 제거
  const white = (i) => p[i + 3] > 0 && p[i] > 238 && p[i + 1] > 238 && p[i + 2] > 238;
  if (white(0) && white((w - 1) * 4)) {
    const seen = new Uint8Array(n), st = [];
    for (let i = 0; i < w; i++) st.push(i, (h - 1) * w + i);
    for (let j = 0; j < h; j++) st.push(j * w, j * w + w - 1);
    while (st.length) {
      const k = st.pop(); if (seen[k]) continue; seen[k] = 1;
      if (!white(k * 4)) continue;
      p[k * 4 + 3] = 0;
      const cx = k % w, cy = (k / w) | 0;
      if (cx > 0) st.push(k - 1); if (cx < w - 1) st.push(k + 1);
      if (cy > 0) st.push(k - w); if (cy < h - 1) st.push(k + w);
    }
  }

  // 2) 옅은 반투명 픽셀(안개·번짐)은 제거
  const CUT = 150;
  for (let k = 0; k < n; k++) if (p[k * 4 + 3] < CUT) p[k * 4 + 3] = 0;

  // 3) 연결된 덩어리 라벨링 → 가장 큰 덩어리의 6%보다 작으면 파편으로 보고 제거
  const lab = new Int32Array(n), sizes = [0];
  let id = 0;
  for (let k = 0; k < n; k++) {
    if (lab[k] || !p[k * 4 + 3]) continue;
    id++; let cnt = 0; const st = [k]; lab[k] = id;
    while (st.length) {
      const q = st.pop(); cnt++;
      const cx = q % w, cy = (q / w) | 0;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const m = ny * w + nx; if (!lab[m] && p[m * 4 + 3]) { lab[m] = id; st.push(m); }
      }
    }
    sizes[id] = cnt;
  }
  const keep = Math.max(...sizes) * 0.06;
  for (let k = 0; k < n; k++) if (lab[k] && sizes[lab[k]] < keep) p[k * 4 + 3] = 0;

  x.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
}
