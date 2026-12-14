// Clases (el hero): las tarjetas (fotos y carteles) girando alrededor del hombre, curvas, en alturas y radios distintos,
// siempre giradas hacia la cámara por la mitad del ángulo de la órbita (nunca de espaldas). El anillo deriva solo y el scroll,
// mientras el hero está fijo, suma impulso. Arrastrar en el hero gira al hombre, no al anillo (src/gl/homem.js). El cursor sobre
// una tarjeta muestra la píldora; el clic (o el toque sin arrastrar) abre el panel. El grupo se mueve con el cuadro del hero:
// cuando la página se suelta, el anillo sube junto.
// La tarjeta que pasa detrás de un texto del hero (título, filtros, festivales) se apaga casi toda y vuelve después.
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// frente: la foto. Reverso: la misma foto lavada, como papel a contraluz. Borde con 1 px de suavizado.
const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform float uOpacidade;
  uniform float uRealce;
  uniform vec2 uTam; // ancho y alto de la tarjeta (mundo)
  uniform float uRaio; // radio de la esquina (mundo); 0 = esquina recta
  varying vec2 vUv;
  void main() {
    vec3 cor = texture2D(map, vUv).rgb;
    if (!gl_FrontFacing) {
      float g = dot(cor, vec3(0.299, 0.587, 0.114));
      cor = mix(vec3(g), vec3(0.94), 0.72);
    }
    cor = mix(cor, cor * 1.05 + 0.012, uRealce);
    // el borde: distancia a un rectángulo de esquinas redondas, suavizada en un píxel
    vec2 q = abs((vUv - 0.5) * uTam) - (uTam * 0.5 - uRaio);
    float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRaio;
    float a = clamp(-dist / max(fwidth(dist), 1e-6) + 0.25, 0.0, 1.0) * uOpacidade;
    if (a < 0.003) discard;
    gl_FragColor = linearToOutputTexel(vec4(cor, 1.0));
    gl_FragColor = vec4(gl_FragColor.rgb * a, a);
  }
`;

// un rectángulo curvo, trozo de un cilindro de radio R (el centro de la tarjeta en z = 0, los lados retroceden). UV con la
// imagen sin voltear (v = 0 arriba), como sale del ImageBitmap
function geometriaCurva(largura, altura, R, segmentos = 20) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segmentos; i++) {
    const u = i / segmentos;
    const a = (u - 0.5) * (largura / R);
    const x = R * Math.sin(a), z = R * Math.cos(a) - R;
    pos.push(x, -altura / 2, z, x, altura / 2, z);
    uv.push(u, 1, u, 0);
  }
  for (let i = 0; i < segmentos; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

const acaso = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const ROTULOS = { aulas: 'Ver clase', espetaculos: 'Ver show', eventos: 'Ver curso', bastidores: 'Ver más' };

export function criaOrbita({ palco, homem, cartoes, quadro, celular, reduzido, pilula, aoAbrir }) {
  const grupo = new THREE.Group();
  palco.cena.add(grupo);
  const N = cartoes.length;
  const aniso = Math.min(8, palco.renderer.capabilities.getMaxAnisotropy());

  const lista = cartoes.map((c, i) => {
    const textura = c.bitmap ? new THREE.Texture(c.bitmap) : new THREE.CanvasTexture(c.canvas);
    textura.flipY = false;
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.generateMipmaps = true;
    textura.minFilter = THREE.LinearMipmapLinearFilter;
    textura.anisotropy = aniso;
    textura.needsUpdate = true;
    const fonte = c.bitmap ?? c.canvas;
    const asp = fonte.width / fonte.height;
    // anillo: ángulos repartidos por igual (con un poco de azar), alturas en zigzag, radios alternados. En el
    // celular la órbita es una elipse profunda: poco ancho (la pantalla es estrecha), mucha profundidad
    const ordem = (i * 0.61803398875) % 1;
    const theta = (i / N) * Math.PI * 2 + (acaso(i) - 0.5) * 0.35;
    const R = celular ? 1 + acaso(i + 9) * 0.25 : 1.3 + (i % 2) * 0.34 + acaso(i + 9) * 0.26;
    const Rx = celular ? 0.5 + acaso(i + 13) * 0.12 : R;
    const y = celular ? (ordem * 2 - 1) * 1.12 : (ordem * 2 - 1) * 1.02;
    const area = (celular ? 0.1 : 0.25) * (0.75 + acaso(i + 3) * 0.45);
    const largura = Math.sqrt(area * asp), altura = Math.sqrt(area / asp);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: textura }, uOpacidade: { value: 1 }, uRealce: { value: 0 },
        uTam: { value: new THREE.Vector2(largura, altura) },
        uRaio: { value: Math.min(largura, altura) * 0.07 }, // esquinas redondas
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      premultipliedAlpha: true,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    const malha = new THREE.Mesh(geometriaCurva(largura, altura, R), material);
    malha.rotation.order = 'YXZ';
    malha.userData.indice = i;
    grupo.add(malha);
    return {
      dado: c.dado, textura, malha, material, theta, R, Rx, y,
      fase: acaso(i + 5) * Math.PI * 2,
      inclX: (acaso(i + 7) - 0.5) * 0.3,
      inclZ: (acaso(i + 11) - 0.5) * 0.16,
      escala: 1, alvo: 1, realce: 0,
      meiaL: largura / 2, meiaA: altura / 2, vela: 1,
    };
  });

  // el giro: deriva, impulso del scroll y el foco del teclado, que trae una tarjeta al frente
  const giro = { phi: 0, vel: 0, deriva: reduzido ? 0 : 0.1, alvo: null };
  const arrasto = { ativo: false, x: 0, y: 0, ultimoX: 0, ultimoY: 0, ultimoT: 0, moveu: false, id: null };
  const raio = new THREE.Raycaster();
  raio.firstHitOnly = true; // el hombre (índice de rayos) solo devuelve el primer impacto
  let sobre = null;
  let foco = null;
  let visivel = true;
  let pausa = false;
  const alvos = [...lista.map((c) => c.malha), ...homem.malhas];

  function pega(ndc) {
    raio.setFromCamera(ndc, palco.camera);
    const hits = raio.intersectObjects(alvos.filter((m) => m.visible), false);
    if (!hits.length) return null;
    const i = hits[0].object.userData.indice;
    // apagada detrás de un texto no cuenta: ahí vale el texto
    return i === undefined || lista[i].vela < 0.5 ? null : lista[i];
  }

  // cuánto de la tarjeta está detrás de un texto (0 a 1): las cuatro esquinas proyectadas en la pantalla contra los rectángulos
  const canto = new THREE.Vector3();
  function sobreTexto(c, zonas) {
    if (!zonas.length) return 0;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      c.malha.localToWorld(canto.set(sx * c.meiaL, sy * c.meiaA, 0)).project(palco.camera);
      const px = (canto.x * 0.5 + 0.5) * palco.w, py = (0.5 - canto.y * 0.5) * palco.h;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    const area = Math.max(1, (x1 - x0) * (y1 - y0));
    let maior = 0;
    for (const z of zonas) {
      const w = Math.min(x1, z.x1) - Math.max(x0, z.x0), h = Math.min(y1, z.y1) - Math.max(y0, z.y0);
      if (w > 0 && h > 0) maior = Math.max(maior, (w * h) / area);
    }
    return maior;
  }

  const interativo = (e) => e.target.closest('a, button, [role="button"], input, label');
  quadro.addEventListener('pointerdown', (e) => {
    if (pausa || interativo(e) || e.button > 0) return;
    arrasto.ativo = true;
    arrasto.id = e.pointerId;
    arrasto.x = arrasto.ultimoX = e.clientX;
    arrasto.y = arrasto.ultimoY = e.clientY;
    arrasto.ultimoT = performance.now();
    arrasto.moveu = false;
    homem.pega();
  });
  addEventListener('pointermove', (e) => {
    if (!arrasto.ativo || e.pointerId !== arrasto.id) return;
    const dx = e.clientX - arrasto.ultimoX;
    const dy = e.clientY - arrasto.ultimoY;
    if (Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) > 6) arrasto.moveu = true;
    const agora = performance.now();
    const dtm = Math.max((agora - arrasto.ultimoT) / 1000, 1 / 120);
    // gira hacia cualquier lado, en la dirección en que se mueve la mano: media vuelta cada ~350 px en la computadora, ~200 px en el
    // celular. En el táctil, el cuadro deja el scroll vertical a la página (touch-action: pan-y): el gesto que empieza
    // de lado es del hombre y, de ahí en adelante, gira en cualquier dirección
    const k = celular ? 0.016 : 0.009;
    homem.arrasta(dx * k, dy * k, dtm);
    arrasto.ultimoX = e.clientX;
    arrasto.ultimoY = e.clientY;
    arrasto.ultimoT = agora;
  }, { passive: true });
  const solta = (e) => {
    if (!arrasto.ativo || e.pointerId !== arrasto.id) return;
    arrasto.ativo = false;
    // quieta antes de soltar (o con movimiento reducido): sin impulso
    homem.solta(reduzido || performance.now() - arrasto.ultimoT > 90);
    if (arrasto.moveu || pausa || !visivel) return;
    // clic o toque sin arrastrar: la tarjeta que está ahí
    palco.mexe(e);
    const c = pega(palco.ponteiro.ndc);
    if (c && c.alvo > 0.5) aoAbrir(c.dado, quadro);
  };
  addEventListener('pointerup', solta);
  addEventListener('pointercancel', (e) => {
    if (e.pointerId !== arrasto.id || !arrasto.ativo) return;
    arrasto.ativo = false;
    homem.solta(true);
  });

  return {
    grupo,
    lista,
    // el scroll empuja el anillo (dy en px, mientras el hero está en la pantalla)
    empurra(dy) {
      if (reduzido || !dy) return;
      giro.vel = THREE.MathUtils.clamp(giro.vel + dy * 0.004, -2.4, 2.4);
      giro.alvo = null;
    },
    atualiza(dt, t, { ancoraY, mostra, zonas = [] }) {
      visivel = mostra;
      grupo.visible = mostra;
      grupo.position.y = ancoraY;
      if (giro.alvo !== null) {
        const diff = giro.alvo - giro.phi;
        giro.phi += diff * (1 - Math.exp(-dt * 5));
        giro.vel = 0;
      } else {
        giro.phi += (giro.deriva + giro.vel) * dt;
        giro.vel *= Math.exp(-dt * 2.2);
      }
      if (!mostra) {
        sobre = null;
        quadro.style.cursor = '';
        return;
      }
      // cursor sobre una tarjeta (solo mouse; en el táctil la tarjeta abre directo)
      const p = palco.ponteiro;
      const novo = !pausa && !arrasto.ativo && p.dentro && p.tipo === 'mouse' ? pega(p.ndc) : null;
      sobre = novo && novo.alvo > 0.5 ? novo : null;
      quadro.style.cursor = arrasto.ativo && arrasto.moveu ? 'grabbing' : sobre ? 'pointer' : 'grab';

      for (const c of lista) {
        const ang = c.theta + giro.phi;
        const bob = reduzido ? 0 : Math.sin(t * 0.8 + c.fase) * 0.04;
        c.malha.position.set(Math.sin(ang) * c.Rx, c.y + bob, Math.cos(ang) * c.R);
        const a = Math.atan2(Math.sin(ang), Math.cos(ang));
        c.malha.rotation.set(c.inclX + (reduzido ? 0 : Math.sin(t * 0.5 + c.fase) * 0.04), a * 0.5, c.inclZ);
        const ligado = c === sobre || c === foco ? 1 : 0;
        c.realce += (ligado - c.realce) * (1 - Math.exp(-dt * 10));
        c.escala += (c.alvo - c.escala) * (1 - Math.exp(-dt * 7));
        c.malha.scale.setScalar(Math.max(c.escala * (1 + c.realce * 0.07), 0.0001));
        c.malha.visible = c.escala > 0.01;
        c.malha.updateMatrixWorld();
        const f = sobreTexto(c, zonas);
        const vela = 1 - 0.92 * Math.min(1, Math.max(0, (f - 0.04) / 0.14));
        c.vela += (vela - c.vela) * (1 - Math.exp(-dt * 9));
        c.material.uniforms.uRealce.value = c.realce;
        c.material.uniforms.uOpacidade.value = Math.min(1, c.escala * 1.4) * c.vela;
      }

      if (pausa) return;
      if (sobre) pilula.mostra(ROTULOS[sobre.dado.categoria] ?? 'Ver', p.x, p.y);
      else if (foco) {
        const s = palco.naTela(foco.malha.getWorldPosition(new THREE.Vector3()));
        pilula.mostra(ROTULOS[foco.dado.categoria] ?? 'Ver', s.x, s.y);
      } else pilula.esconde();
    },
    pausa(sim) { pausa = sim; if (sim) pilula.esconde(); },
    filtra(categoria) {
      for (const c of lista) c.alvo = categoria === 'todas' || c.dado.categoria === categoria ? 1 : 0;
      if (foco && foco.alvo < 0.5) foco = null;
    },
    // foco del teclado: el anillo gira hasta que la tarjeta queda de frente
    foca(i) {
      foco = i === null ? null : lista[i];
      if (!foco) { giro.alvo = null; pilula.esconde(); return; }
      const alvo = -foco.theta;
      const volta = Math.PI * 2;
      giro.alvo = alvo + Math.round((giro.phi - alvo) / volta) * volta;
    },
    get sobre() { return sobre; },
  };
}
