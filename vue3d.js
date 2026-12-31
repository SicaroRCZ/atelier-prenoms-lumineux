// Aperçu 3D. etat() rend les réglages en cours et { on, vue }.
export async function apercu(box, etat, raté) {
  let T, R; try { T = await import('./vendor/three.module.min.js'); } catch { raté('L\'aperçu 3D n\'a pas pu se charger. L\'export fonctionne quand même.'); return null; }
  try { R = new T.WebGLRenderer({ antialias: true }); } catch { raté('Cet appareil n\'affiche pas la 3D. L\'export fonctionne quand même.'); return null; }
  let { s, on, vue, bob } = etat();
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; box.prepend(R.domElement);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 10, 6000), hemi = new T.HemisphereLight(0xfff4ea, 0x8a6a58, 1), sun = new T.DirectionalLight(0xffe6cf, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6; sc.add(hemi, sun, sun.target);
  const deskM = new T.MeshStandardMaterial({ color: 0xc9a88f, roughness: .8 }), desk = new T.Mesh(new T.PlaneGeometry(6000, 6000), deskM); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; sc.add(desk);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#777'); gr.addColorStop(1, '#000'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
  const haloM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), halo = new T.Mesh(new T.PlaneGeometry(1, 1), haloM); halo.rotation.x = -Math.PI / 2; halo.position.y = .3; sc.add(halo);
  const bandeD = new Uint8Array(128 * 4).fill(255), bandeT = new T.DataTexture(bandeD, 128, 1); bandeT.colorSpace = T.SRGBColorSpace; bandeT.magFilter = bandeT.minFilter = T.LinearFilter; bandeT.needsUpdate = true; let bande = null; // couleurs venues de l'étape Code LED
  const bm = new T.MeshStandardMaterial({ roughness: .65 }), wm = new T.MeshStandardMaterial({ color: '#f6f4ee', roughness: .5 }), U = { t: { value: 0 }, mode: { value: 0 }, an: { value: 0 }, a: { value: new T.Color() }, b: { value: new T.Color() }, fil: { value: new T.Vector3(-1, 0, 0) }, tx: { value: bandeT }, x0: { value: 0 }, w: { value: 1 } }, lm = new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
    varying vec2 p; uniform float t,mode,an,x0,w; uniform vec3 a,b; uniform sampler2D tx; uniform vec3 fil;
    vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
    float rnd(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      float u=clamp((p.x-x0)/w,0.,1.),v=u,k=1.;
      if(an==2.)v=fract(u-t*.18);
      vec3 c=a; if(mode==1.)c=mix(a,b,an==2.?abs(v*2.-1.):v); if(mode==2.||(mode==0.&&an==2.))c=mix(vec3(1.),hue(v*(an==2.?1.:.85)),.85);
      if(an==1.)k=.35+.65*(.5+.5*sin(t*1.8));
      if(an==3.)k=.3+.7*step(.5,fract(u*w/36.-t*.9));
      if(an==4.){vec2 g=floor(p/9.);k=.45+.55*pow(.5+.5*sin(t*(1.5+3.*rnd(g))+6.28*rnd(g+7.)),2.);}
      if(an==5.){c=texture2D(tx,vec2(u,.5)).rgb;k=1.;}
      if(fil.x>=0.)c=fil*(.45+.75*c);
      gl_FragColor=vec4(c*k,1.);
      #include <colorspace_fragment>
    }` }), km = new T.MeshStandardMaterial({ color: '#c96f3b', roughness: .6 }), rouge = new T.MeshBasicMaterial({ color: '#ff3b2b' }), ruban = new T.MeshStandardMaterial({ color: '#e9edf5', roughness: .6 }), puce = new T.MeshStandardMaterial({ color: '#fff3c4', roughness: .4, emissive: '#5a4a18' }), carteM = new T.MeshStandardMaterial({ color: '#1f6b57', roughness: .5 }), metal = new T.MeshStandardMaterial({ color: '#c9ced8', roughness: .35, metalness: .4 }), puce2 = new T.MeshStandardMaterial({ color: '#14161c', roughness: .5 }), rubanM = new T.MeshStandardMaterial({ color: '#f3f1ea', roughness: .7 }), ledM = new T.MeshBasicMaterial({ color: '#ffffff' }), lueurM = new T.MeshBasicMaterial({ map: haloM.map, blending: T.AdditiveBlending, transparent: true, depthWrite: false }), grp = new T.Group(); let items = []; sc.add(grp);
  // façade en couleurs : la même lumière, vue à travers une bobine teintée
  const teintes = {}, teinte = c => { const t = teintes[c] ||= [new T.ShaderMaterial({ uniforms: { ...U, fil: { value: new T.Vector3() } }, vertexShader: lm.vertexShader, fragmentShader: lm.fragmentShader }), new T.MeshStandardMaterial({ roughness: .55 })], k = new T.Color((bob || [])[c - 1] || '#ffffff'); t[0].uniforms.fil.value.set(k.r, k.g, k.b); t[1].color.copy(k); return t; };
  const force = .42; // clarté du halo sur le sol
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const tint = () => { U.a.value.set(s.glowc); U.b.value.set(s.glow2); U.mode.value = { uni: 0, grad: 1, rgb: 2 }[s.light] || 0; U.an.value = bande ? 5 : still.matches ? 0 : { breathe: 1, flow: 2, chase: 3, twinkle: 4 }[s.anim] || 0; U.x0.value = d.bounds[0]; U.w.value = d.width; };
  const VW = { front: [-.42, .2, 0], open: [2.55, .32, 1], back: [2.75, .03, 0], split: [2.7, .5, 1], dessous: [-.35, -.85, 0], leds: [-1.02, .24, 2.2], couv: [-.3, .5, 0] }; const lampe = new T.DirectionalLight(0xffffff, 0); lampe.position.set(120, -300, 160); sc.add(lampe); let yaw = -.42, pit = .2, ex = 0, goal = null, d = null, queued = 0;
  let zoom = 1;
  const peintBande = () => { const l = bande(), n = l.length, m = [0, 0, 0]; for (let i = 0; i < 128; i++) { const q = i / 127 * (n - 1), j = Math.floor(q), f = q - j, a = l[j], b = l[Math.min(n - 1, j + 1)]; for (let c = 0; c < 3; c++) { const v = a[c] + (b[c] - a[c]) * f; bandeD[i * 4 + c] = v; m[c] += v / 128; } } bandeT.needsUpdate = true; haloM.color.setRGB(...m.map(v => v / 255), T.SRGBColorSpace).multiplyScalar(on ? force : 0); };
  const frame = () => {
    queued = 0; ({ s, on, vue, bob } = etat());
    if (goal) { const k = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : .16; yaw += (goal[0] - yaw) * k; pit += (goal[1] - pit) * k; ex += (goal[2] - ex) * k; if (Math.abs(goal[0] - yaw) + Math.abs(goal[1] - pit) + Math.abs(goal[2] - ex) < .003) goal = null; else ask(); }
    if (d) {
      const sp = vue === 'split' ? ex : 0; for (const m of items) { const { kind, i } = m.userData; m.visible = vue !== 'couv' || kind === 'lid'; m.position.x = sp * (i - (d.n - 1) / 2) * 45 + (kind === 'key' ? sp * 22 : 0); m.position.z = kind === 'lid' || kind === 'ruban' || kind === 'led' ? -ex * (s.depth * 1.2 + 25) : kind === 'key' ? -ex * (s.depth * .6) : 0; }
      const asp = cam.aspect; let w = (d.width + sp * (d.n - 1) * 45) * (Math.abs(Math.cos(yaw))) + (d.depth + ex * 80) * Math.abs(Math.sin(yaw)), h = d.height + d.depth * .6, f = Math.tan(cam.fov * Math.PI / 360);
      let dist = Math.max(w / (2 * f * asp), h / (2 * f * .62)) * 1.12 + d.depth + d.width * .25 * Math.abs(Math.sin(yaw)); dist *= zoom;
      const cy = d.height * .42, cz = -d.depth / 2 - ex * 30;
      lampe.intensity = pit < 0 ? 3.2 : 0;
      cam.position.set(Math.sin(yaw) * Math.cos(pit) * dist, cy + Math.sin(pit) * dist, cz + Math.cos(yaw) * Math.cos(pit) * dist); cam.lookAt(0, cy, cz);
    }
    if (d && on && bande) peintBande();
    if (d && on && U.an.value) { U.t.value = performance.now() / 1000 % 1000; if (!document.hidden) ask(); }
    R.render(sc, cam);
  }, ask = () => { if (!queued) queued = requestAnimationFrame(frame); };
  const V = {
    set(n) {
      ({ s, on, vue, bob } = etat());
      d = n; grp.visible = halo.visible = !!n;
      if (n) {
        for (const m of items) { grp.remove(m); m.geometry.dispose(); }
        items = n.parts.map(p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(p.nor, 3)); const m = new T.Mesh(g, p.kind === 'white' ? (on ? lm : wm) : p.kind === 'teinte' ? teinte(p.c)[on ? 0 : 1] : p.kind === 'key' ? km : p.kind === 'ruban' ? rubanM : p.kind === 'led' ? ledM : bm); m.castShadow = true; m.receiveShadow = p.kind !== 'white' && p.kind !== 'teinte'; m.userData = p; grp.add(m); return m; }); tint();
        for (const [l, y, z] of n.lueurs || []) { const g = new T.PlaneGeometry(l * 1.12, 46); g.translate(0, y, z); const m = new T.Mesh(g, lueurM); m.userData = { kind: 'led', i: 0 }; grp.add(m); items.push(m); } // lumière autour des bandes
        { // ruban et carte, posés sur le couvercle
          const fond = -(n.depth - 2.4), met = (g, x, y, z, m, i) => { g.translate(x, y, z); const q = new T.Mesh(g, m); q.userData = { kind: 'lid', i }; grp.add(q); items.push(q); };
          for (const b of n.bandes || []) { met(new T.BoxGeometry(b.x1 - b.x0, 10, .4), (b.x0 + b.x1) / 2, b.y, fond + .25, ruban, b.i); for (let k = 0; k < b.n; k++) met(new T.BoxGeometry(5, 5, 1.6), b.x0 + (k + .5) * (b.x1 - b.x0) / b.n, b.y, fond + 1.2, puce, b.i); }
          const c = n.carte; if (c) { const [e, f] = c.d, bo = (u, v, l, w, h, z, m) => met(new T.BoxGeometry(Math.abs(e) * l + Math.abs(f) * w, Math.abs(f) * l + Math.abs(e) * w, h), c.x + u * e - v * f, c.y + u * f + v * e, fond + z, m, c.i); if (c.clip) { bo(11.5, 0, 22.5, 18, 1.2, 3.3, carteM); bo(20.6, 0, 7.4, 9, 3.2, 5.5, metal); bo(9, 0, 5, 5, .9, 4.3, puce2); } else { bo(0, 0, s.visL + 5, s.visl + 5, 1.6, 6.9, carteM); bo(s.visL / 2 - .5, 0, 6, 8, 3, 9.2, metal); } }
        }
        if (n.btnXY) { // le bouton, en rouge pour le repérer
          const [x, y, i] = n.btnXY, dos = -n.depth - n.btnSort, tige = s.btnT - s.btnH, pose = (g, z) => { g.translate(x, y, z); const m = new T.Mesh(g, rouge); m.userData = { kind: 'lid', i }; grp.add(m); items.push(m); };
          pose(new T.CylinderGeometry(s.btnD / 2, s.btnD / 2, tige, 32).rotateX(Math.PI / 2), dos + tige / 2); pose(new T.BoxGeometry(s.btnC, s.btnC, s.btnH), dos + tige + s.btnH / 2);
        }
        grp.position.set(-(n.bounds[0] + n.bounds[2]) / 2, -n.bounds[1], 0); const r = Math.max(n.width, 120);
        halo.scale.set(n.width * 1.35, n.height * 2.6, 1); halo.position.z = n.height * .35;
        sun.position.set(-r * .8, r * 1.5, r * 1.1); const c = sun.shadow.camera; c.left = c.bottom = -r * 1.1; c.right = c.top = r * 1.1; c.near = 1; c.far = r * 5; c.updateProjectionMatrix();
      } ask();
    },
    paint() {
      ({ s, on, vue, bob } = etat());
      const wall = getComputedStyle(box).backgroundColor, dark = getComputedStyle(document.documentElement).colorScheme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches), c = new T.Color(wall); sc.background = c; { const sol = getComputedStyle(box).getPropertyValue('--sol').trim(); deskM.color.set(sol || (dark ? 0x9a7a66 : 0xd9b59b)); if (sol) hemi.groundColor.set(sol); } sc.fog = new T.Fog(c, 500, 2200);
      hemi.intensity = (on ? 1.5 : 2.2) * (dark ? .6 : 1); sun.intensity = (on ? 1.3 : 2.4) * (dark ? .6 : 1);
      ledM.color.set(on ? '#ffffff' : '#d9d3a8'); lueurM.color.set(on ? s.glowc : '#000000'); bm.color.set(s.bodyc); if (s.bodyc === '#1b1a1a') bm.color.set('#2c2a29'); for (const m of items) if (m.userData.kind === 'white') m.material = on ? lm : wm; else if (m.userData.kind === 'teinte') m.material = teinte(m.userData.c)[on ? 0 : 1]; if (d) tint(); const hc = new T.Color(s.light === 'rgb' ? '#e8dcff' : s.glowc); if (s.light === 'grad') hc.lerp(new T.Color(s.glow2), .5); haloM.color.copy(hc).multiplyScalar(on ? force : 0); ask();
    },
    photo() { // vignette pour « Mes créations »
      const y = yaw, p = pit, e = ex, z = zoom, g = goal; yaw = -.42; pit = .2; ex = 0; zoom = 1; goal = null; frame(); const c = document.createElement('canvas'); c.width = 280; c.height = 180; const q = R.domElement, k = Math.max(280 / q.width, 180 / q.height); c.getContext('2d').drawImage(q, (280 - q.width * k) / 2, (180 - q.height * k) / 2, q.width * k, q.height * k); yaw = y; pit = p; ex = e; zoom = z; goal = g; ask(); return c.toDataURL('image/jpeg', .72);
    },
    bande(f) { if (f === bande) return; bande = f; this.paint(); },
    go(v) { zoom = 1; goal = [...VW[v]]; const t = Math.PI * 2; yaw = ((yaw + Math.PI) % t + t) % t - Math.PI; if (goal[0] - yaw > Math.PI) yaw += t; ask(); }
  };
  // un doigt ou la souris tourne, deux doigts ou la molette zooment, double-clic remet d'aplomb
  const el = R.domElement, pts = new Map(); let ecart = 0; const borne = z => Math.min(1.8, Math.max(.35, z));
  el.onpointerdown = e => { pts.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); ecart = 0; }; el.onpointerup = el.onpointercancel = e => { pts.delete(e.pointerId); ecart = 0; };
  el.onpointermove = e => { const at = pts.get(e.pointerId); if (!at) return; goal = null; if (pts.size === 1) { yaw -= (e.clientX - at[0]) * .009; pit = Math.min(1.3, Math.max(pit < .02 ? -1.3 : .02, pit + (e.clientY - at[1]) * .007)); } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], d2 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) zoom = borne(zoom * ecart / d2); ecart = d2; } ask(); };
  el.addEventListener('wheel', e => { e.preventDefault(); zoom = borne(zoom * Math.exp(e.deltaY * .001)); ask(); }, { passive: false });
  el.ondblclick = () => V.go(vue);
  const ro = new ResizeObserver(() => { const w = box.clientWidth, h = box.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); ask(); }); ro.observe(box);
  const mo = new MutationObserver(() => V.paint()); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => V.paint());
  document.addEventListener('visibilitychange', () => ask());
  V.paint(); return V;
}