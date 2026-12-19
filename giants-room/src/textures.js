// Procedural textures painted on 2D canvases, uploaded as one TEXTURE_2D_ARRAY (layer index = material.tex).
const TEX = { WOOD_FLOOR: 0, WALLPAPER: 1, RUG: 2, BOOK: 3, FABRIC: 4, WOOD: 5, BRICK: 6, RULER: 7, BALL: 8 };

function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const TEX_PAINTERS = [
  (g, S) => { // floor planks
    const r = seeded(7), rows = 4, h = S / rows;
    for (let i = 0; i < rows; i++) {
      const t = 150 + r() * 40; g.fillStyle = `rgb(${t + 40},${t - 10},${t - 70})`; g.fillRect(0, i * h, S, h);
      for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${60 + r() * 40},30,10,${0.08 + r() * 0.12})`; g.lineWidth = 1; const y = i * h + r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (r() - 0.5) * 3); g.stroke(); }
      const x = r() * S; g.fillStyle = 'rgba(40,20,5,.55)'; g.fillRect(x, i * h, 2, h); g.fillRect(0, i * h, S, 2);
    }
  },
  (g, S) => { // wallpaper
    g.fillStyle = '#f2e3c6'; g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 64) { g.fillStyle = '#ecc9a8'; g.fillRect(x, 0, 32, S); }
    g.fillStyle = 'rgba(190,110,90,.5)';
    for (let x = 16; x < S; x += 64) for (let y = 12; y < S; y += 32) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  },
  (g, S) => { // rug
    g.fillStyle = '#b03a3a'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) {
      g.fillStyle = (x + y) / 32 % 2 ? '#f0d9a8' : '#2f7f86'; g.beginPath();
      g.moveTo(x + 16, y + 3); g.lineTo(x + 29, y + 16); g.lineTo(x + 16, y + 29); g.lineTo(x + 3, y + 16); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < S; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke(); }
  },
  (g, S) => { // book cover (tinted by material colour)
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#777'; g.lineWidth = 5; g.strokeRect(14, 14, S - 28, S - 28);
    g.fillStyle = '#fff6dc'; g.fillRect(52, 70, S - 104, 70); g.fillStyle = '#9a8f78'; for (let i = 0; i < 4; i++) g.fillRect(64, 82 + i * 15, S - 128 - (i % 2) * 30, 5);
    g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, 12, S);
  },
  (g, S) => { // quilted fabric
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < S; i += 2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.moveTo(0, i); g.lineTo(S, i); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.setLineDash([6, 4]); g.lineWidth = 2; g.strokeRect(2, 2, S - 4, S - 4); g.strokeRect(S / 2 - 1, S / 2 - 1, 2, 2);
  },
  (g, S) => { // furniture wood
    const r = seeded(3); g.fillStyle = '#d8a56b'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(${90 + r() * 40},50,20,${0.06 + r() * 0.14})`; const x = r() * S; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, S / 3, x - 8, S * 2 / 3, x + (r() - .5) * 6, S); g.stroke(); }
  },
  (g, S) => { // toy brick studs
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 64 + 32, cy = y * 64 + 32, gr = g.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 24);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#bcbcbc'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 22, 0, 7); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.stroke();
    }
  },
  (g, S) => { // ruler ticks (lines of constant v)
    g.fillStyle = '#ffd95a'; g.fillRect(0, 0, S, S); g.fillStyle = '#3a2d10';
    for (let y = 0; y < S; y += 8) g.fillRect(0, y, y % 64 === 0 ? 70 : (y % 32 === 0 ? 46 : 28), 2);
  },
  (g, S) => { // beach-ball stripes along u
    const c = ['#e53935', '#ffffff', '#1e88e5', '#ffffff', '#fdd835', '#ffffff'];
    c.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * S / 6, 0, S / 6 + 1, S); });
  },
];

function createTextureArray(gl) {
  const S = 256, N = TEX_PAINTERS.length, tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, S, S, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  TEX_PAINTERS.forEach((paint, i) => {
    g.setLineDash([]); g.lineWidth = 1; g.clearRect(0, 0, S, S); paint(g, S);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
  });
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return tex;
}
