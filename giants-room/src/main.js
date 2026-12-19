(function () {
  const LOW = /[?&]low/.test(location.search);                    // index.html?low  ->  lighter rendering for weak GPUs
  const canvas = $('gl');
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) { $('err').style.display = 'flex'; return; }

  const prog = createProgram(gl, VERT_SRC, FRAG_SRC), dprog = createProgram(gl, DEPTH_VERT, DEPTH_FRAG);
  const U = getUniforms(gl, prog, ['uModel', 'uViewProj', 'uLightVP', 'uCamPos', 'uLightDir', 'uLightColor', 'uSkyAmbient', 'uGroundAmbient', 'uColor', 'uFogColor',
    'uPointPos', 'uPointColor', 'uSpecular', 'uShininess', 'uTex', 'uTexScale', 'uTexMode', 'uEmissive', 'uFogDensity', 'uTexArr', 'uShadow', 'uShadowSize']);
  const DU = getUniforms(gl, dprog, ['uModel', 'uLightVP']);
  const meshes = { cube: createCube(gl), sphere: createSphere(gl), cyl: createFrustum(gl, 20, 0.5, false), hex: createFrustum(gl, 6, 0.5, true), cone: createFrustum(gl, 20, 0, false) };
  const texArr = createTextureArray(gl), shadow = createShadowMap(gl, LOW ? 1024 : 2048);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

  const player = new Player([0, 0.5, 12]), camera = new Camera();
  Input.init(canvas); Game.init(player, camera);

  const SHADOW_BOUNDS = { c: [0, 0, -10], r: 36 };
  function lightMatrix(dir) {
    const eye = [0, 1, 2].map(i => SHADOW_BOUNDS.c[i] + dir[i] * 60), r = SHADOW_BOUNDS.r;
    return Mat4.multiply(Mat4.ortho(-r, r, -r, r, 1, 140), Mat4.lookAt(eye, SHADOW_BOUNDS.c, [0, 1, 0]));
  }

  function drawMesh(mesh, m, mat, depthOnly) {
    gl.uniformMatrix4fv(depthOnly ? DU.uModel : U.uModel, false, m);
    if (!depthOnly) {
      gl.uniform3fv(U.uColor, mat.color); gl.uniform1f(U.uSpecular, mat.spec); gl.uniform1f(U.uShininess, mat.shine); gl.uniform1f(U.uEmissive, mat.em);
      gl.uniform1f(U.uTex, mat.tex); gl.uniform1f(U.uTexScale, mat.scale); gl.uniform1f(U.uTexMode, mat.mode);
    }
    const mm = meshes[mesh]; gl.bindVertexArray(mm.vao); gl.drawElements(gl.TRIANGLES, mm.count, gl.UNSIGNED_SHORT, 0);
  }

  function resize() {
    const dpr = LOW ? 1 : Math.min(devicePixelRatio || 1, 1.75), w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  const STEP = 1 / 60;
  let last = performance.now(), acc = 0, fps = 0;
  const pMat = { color: [0.95, 0.88, 0.75], tex: -1, scale: 1, mode: 0, spec: 0.05, shine: 8, em: 0 };

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1); last = now; fps = lerp(fps, 1 / Math.max(dt, 1e-4), 0.05);
    resize(); Game.frameInput(dt);
    const L = Game.L, playing = Game.state === 'playing';

    if (playing) {
      const [mdx, mdy] = Input.takeMouse(); camera.rotate(-mdx * 0.0025, mdy * 0.0025);
      const turn = (Input.down('ArrowLeft') || Input.down('KeyQ') ? 1 : 0) - (Input.down('ArrowRight') || Input.down('KeyE') ? 1 : 0);
      camera.rotate(turn * 2.2 * dt, ((Input.down('ArrowDown') ? 1 : 0) - (Input.down('ArrowUp') ? 1 : 0)) * 1.5 * dt);
      if (Input.pressed.has('KeyR')) Game.die('Respawned.');
      acc += dt; while (acc >= STEP && Game.state === 'playing') { Game.step(STEP); acc -= STEP; }
    } else { acc = 0; Input.takeMouse(); Input.endStep(); }

    const aspect = canvas.width / canvas.height, alpha = acc / STEP, pp = player.renderPos(playing ? alpha : 1);
    if (Game.state === 'menu') {                                    // slow cinematic fly-around of the room
      const a = now / 9000, eye = [Math.cos(a) * 30, 15 + Math.sin(a * 1.7) * 3, -10 + Math.sin(a) * 26];
      camera.eye = eye; camera.view = Mat4.lookAt(eye, [0, 2, -10], [0, 1, 0]); camera.proj = Mat4.perspective(camera.baseFov, aspect, 0.1, 300);
    } else camera.update(dt, pp, L.solids, aspect, clamp(player.speedH / PLAYER.run, 0, 1));

    // collect everything to draw
    const dyn = allDynamic(L, Game.t), pparts = player.parts(playing ? alpha : 1), lt = L.light;
    const parts = Game.particles.map(q => ({ mesh: 'sphere', m: Mat4.TS(q.p[0], q.p[1], q.p[2], q.size * q.life * 2.6, q.size * q.life * 2.6, q.size * q.life * 2.6), mat: pMat }));
    const lightVP = lightMatrix(lt.dir);

    // ---- pass 1: shadow map ----
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo); gl.viewport(0, 0, shadow.size, shadow.size);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.5, 4);
    gl.useProgram(dprog); gl.uniformMatrix4fv(DU.uLightVP, false, lightVP);
    for (const o of L.statics) if (o.cast) drawMesh(o.mesh, o.m, o.mat, true);
    for (const o of dyn) drawMesh(o.mesh, o.m, o.mat, true);
    for (const o of pparts) drawMesh(o.mesh, o.m, o.mat, true);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);

    // ---- pass 2: scene ----
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(lt.fog[0] * 0.8, lt.fog[1] * 0.75, lt.fog[2] * 0.7, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texArr); gl.uniform1i(U.uTexArr, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadow.tex); gl.uniform1i(U.uShadow, 1); gl.uniform1f(U.uShadowSize, shadow.size);
    gl.uniformMatrix4fv(U.uViewProj, false, Mat4.multiply(camera.proj, camera.view)); gl.uniformMatrix4fv(U.uLightVP, false, lightVP);
    gl.uniform3fv(U.uCamPos, camera.eye); gl.uniform3fv(U.uLightDir, lt.dir); gl.uniform3fv(U.uLightColor, lt.color);
    gl.uniform3fv(U.uSkyAmbient, lt.sky); gl.uniform3fv(U.uGroundAmbient, lt.ground);
    gl.uniform3fv(U.uFogColor, lt.fog.map(v => Math.pow(v, 2.2) * 0.9)); gl.uniform1f(U.uFogDensity, lt.fogDensity);
    gl.uniform3fv(U.uPointPos, lt.lampPos); gl.uniform3fv(U.uPointColor, lt.lampColor);
    for (const o of L.statics) drawMesh(o.mesh, o.m, o.mat, false);
    for (const o of dyn) drawMesh(o.mesh, o.m, o.mat, false);
    for (const o of pparts) drawMesh(o.mesh, o.m, o.mat, false);
    for (const o of parts) drawMesh(o.mesh, o.m, o.mat, false);
    requestAnimationFrame(frame);
  }
  window.__dbg = { Game, player, camera, Mat4 };
  requestAnimationFrame(frame);
})();
