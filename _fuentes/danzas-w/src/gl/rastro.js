// El rastro del cursor en el hombre: donde el mouse pasa sobre él, la imagen se vuelve bloques de píxel,
// jalados en la dirección del gesto, con un brillo rojo que estalla en blanco en el centro. En menos de un segundo el
// rastro se apaga, del blanco al rojo oscuro, bloque a bloque. Solo en el hombre: una tarjeta delante de él sigue entera.
// En el táctil, solo mientras el dedo arrastra al hombre (en el hero).
//
// Tres pasadas, solo mientras hay rastro (con el cursor quieto, no cuesta nada) y recortadas en su área:
// 1. el campo del rastro, en baja resolución (dos destinos que se turnan): en cada cuadro se apaga un poco y recibe la
//    pincelada del tramo que recorrió el cursor, con la dirección del gesto;
// 2. el hombre visible en un destino propio: él con su color; las tarjetas y los anillos solo como recorte (lo que está
//    delante tapa al hombre);
// 3. un rectángulo de la pantalla completa encima del escenario, con los bloques donde el campo se enciende y el hombre aparece.
import * as THREE from 'three';

const TELA_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// 1. el campo: r = fuerza del rastro, gb = el gesto (px de pantalla por cuadro de 60 Hz, y hacia abajo)
const CAMPO_FS = /* glsl */ `
  uniform sampler2D uAntes;
  uniform vec2 uTela;
  uniform vec2 uA;
  uniform vec2 uB;
  uniform vec2 uGesto;
  uniform float uRaio;
  uniform float uForca;
  uniform float uApaga;
  varying vec2 vUv;
  float aoTrecho(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
    return length(pa - ba * h);
  }
  void main() {
    vec4 c = texture2D(uAntes, vUv) * uApaga;
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uTela;
    // pincel con pico en el centro (gaussiano), cortado en el radio: el centro del tramo es el más caliente
    float d = aoTrecho(p, uA, uB) / uRaio;
    float w = uForca * exp(-d * d * 3.2) * (1.0 - smoothstep(0.8, 1.0, d));
    c.r += w * (1.0 - c.r);
    c.gb = mix(c.gb, uGesto, w);
    gl_FragColor = c;
  }
`;

// 3. los bloques: la imagen del hombre muestreada en el centro de cada bloque (mosaico), jalada por el gesto, algunas filas
// saltando de lado; encima, el rojo de la marca y el centro blanco donde el rastro es fuerte
const TELA_FS = /* glsl */ `
  uniform sampler2D uCampo;
  uniform sampler2D uHomem;
  uniform vec2 uTela;
  uniform float uDpr;
  uniform float uBloco;
  uniform float uTempo;
  uniform float uFalha;
  varying vec2 vUv;
  float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 px = gl_FragCoord.xy / uDpr;
    vec2 bloco = floor(px / uBloco);
    vec2 uvBloco = (bloco + 0.5) * uBloco / uTela;
    vec4 campo = texture2D(uCampo, uvBloco);
    float T = campo.r;
    // cada bloque se apaga en un momento: el rastro desaparece en píxeles
    float limiar = 0.07 + acaso(bloco) * 0.22;
    if (T < limiar) discard;
    // una tarjeta (o anillo) delante del hombre tapa el rastro
    float aqui = texture2D(uHomem, uvBloco).a;
    if (aqui > 0.25 && aqui < 0.75) discard;
    // falla: algunas filas de bloques saltan de lado (hasta tres bloques)
    float fileira = acaso(vec2(bloco.y, floor(uTempo * 14.0)));
    float salto = uFalha * step(0.86, fileira) * (floor(acaso(vec2(fileira, bloco.y)) * 7.0) - 3.0) * uBloco
      * smoothstep(0.25, 0.7, T);
    // el gesto jala la imagen: la muestra viene de detrás del movimiento
    vec2 puxa = vec2(-campo.g, campo.b) * min(T, 1.0) + vec2(salto, 0.0);
    vec4 h = texture2D(uHomem, uvBloco + puxa / uTela);
    if (h.a < 0.75) discard;
    // el color del hombre tal como sale en la pantalla (el destino guarda la luz sin el tono de la pantalla)
    gl_FragColor = vec4(h.rgb, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec3 cor = gl_FragColor.rgb;
    float Tp = texture2D(uCampo, vUv).r;
    // 1. la imagen teñida de rojo (el blanco de la camiseta se vuelve rojo; el cuero oscuro, rojo oscuro): es lo que
    //    queda cuando el rastro se apaga, bloque a bloque
    cor = mix(cor, cor * vec3(1.0, 0.18, 0.14) + vec3(0.08, 0.0, 0.0), smoothstep(limiar, limiar + 0.12, T));
    // 2. el brillo, como luz encima (la imagen aparece debajo): el rojo de la marca, liso dentro de los bloques
    float brilho = smoothstep(0.16, 0.8, max(T * 0.85, Tp));
    cor = 1.0 - (1.0 - cor) * (1.0 - vec3(0.941, 0.094, 0.063) * brilho);
    // 3. el centro del tramo reciente estalla en blanco
    cor = mix(cor, vec3(1.0, 0.96, 0.95), smoothstep(0.6, 0.95, Tp));
    gl_FragColor = vec4(cor, 1.0);
  }
`;

// 2. el recorte: tarjetas y anillos tapan al hombre en el destino, marcados con alfa 0.5
const RECORTE_VS = /* glsl */ `
  void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const RECORTE_FS = /* glsl */ `
  void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.5); }
`;

const APAGA = 0.45; // s: el brillo dura ~0.3 s y los últimos bloques desaparecen en ~1 s
const MARGEM = 110; // px alrededor del tramo: el radio, el jalón y el salto de las filas

export function criaRastro({ palco, homem, celular, reduzido }) {
  const r = palco.renderer;
  // el campo y el destino del hombre son de media precisión (el campo se apaga despacio; con 8 bits se trabaría en el último escalón)
  if (!r.extensions.has('EXT_color_buffer_float') && !r.extensions.has('EXT_color_buffer_half_float')) return null;

  const opcoesCampo = {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    generateMipmaps: false,
  };
  let campoA = new THREE.WebGLRenderTarget(1, 1, opcoesCampo);
  let campoB = new THREE.WebGLRenderTarget(1, 1, opcoesCampo);
  const alvoHomem = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
    generateMipmaps: false,
  });

  const orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plano = new THREE.PlaneGeometry(2, 2);
  const quadro = (material) => {
    const cena = new THREE.Scene();
    const m = new THREE.Mesh(plano, material);
    m.frustumCulled = false;
    cena.add(m);
    return cena;
  };

  const uCampo = {
    uAntes: { value: null },
    uTela: { value: new THREE.Vector2() },
    uA: { value: new THREE.Vector2() },
    uB: { value: new THREE.Vector2() },
    uGesto: { value: new THREE.Vector2() },
    uRaio: { value: 30 },
    uForca: { value: 0 },
    uApaga: { value: 1 },
  };
  const cenaCampo = quadro(new THREE.ShaderMaterial({
    uniforms: uCampo,
    vertexShader: TELA_VS,
    fragmentShader: CAMPO_FS,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    toneMapped: false,
  }));

  const uTela = {
    uCampo: { value: null },
    uHomem: { value: alvoHomem.texture },
    uTela: { value: new THREE.Vector2() },
    uDpr: { value: 1 },
    uBloco: { value: celular ? 6 : 8 },
    uTempo: { value: 0 },
    uFalha: { value: reduzido ? 0 : 1 },
  };
  const cenaTela = quadro(new THREE.ShaderMaterial({
    uniforms: uTela,
    vertexShader: TELA_VS,
    fragmentShader: TELA_FS,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  }));

  const recorte = new THREE.ShaderMaterial({
    vertexShader: RECORTE_VS,
    fragmentShader: RECORTE_FS,
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    toneMapped: false,
  });
  const doHomem = new Set(homem.malhas);

  function dimensiona() {
    const w = palco.w, h = palco.h;
    campoA.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
    campoB.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
    alvoHomem.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    uCampo.uTela.value.set(w, h);
    uTela.uTela.value.set(w, h);
    uTela.uDpr.value = palco.dpr;
    energia = 0;
  }
  palco.aoRedimensionar.push(dimensiona);

  // dónde está el hombre en la pantalla (su caja proyectada), para pintar solo cuando el cursor pasa cerca
  const caixa3 = new THREE.Box3();
  const canto = new THREE.Vector3();
  const tela = { x0: 0, y0: 0, x1: 0, y1: 0 };
  function homemNaTela() {
    caixa3.setFromObject(homem.raiz);
    const { min, max } = caixa3;
    tela.x0 = tela.y0 = Infinity;
    tela.x1 = tela.y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      canto.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).project(palco.camera);
      const x = (canto.x * 0.5 + 0.5) * palco.w, y = (0.5 - canto.y * 0.5) * palco.h;
      tela.x0 = Math.min(tela.x0, x); tela.x1 = Math.max(tela.x1, x);
      tela.y0 = Math.min(tela.y0, y); tela.y1 = Math.max(tela.y1, y);
    }
    return tela;
  }

  let energia = 0; // el máximo posible del campo (se apaga junto con él): debajo del umbral menor, no aparece nada
  let ant = null;
  const area = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const vivo = () => energia > 0.06;

  function passaCampo() {
    uCampo.uAntes.value = campoA.texture;
    r.setRenderTarget(campoB);
    r.render(cenaCampo, orto);
    r.setRenderTarget(null);
    [campoA, campoB] = [campoB, campoA];
    uTela.uCampo.value = campoA.texture;
  }

  function atualiza(dt, t, { pode }) {
    uTela.uTempo.value = t;
    const p = palco.ponteiro;
    const vale = pode && p.dentro && (p.tipo === 'mouse' || p.tipo === 'pen' || homem.arrasto.ativo);
    let forca = 0;
    if (vale && ant) {
      // el tramo de este cuadro, medido como si fuera un cuadro de 60 Hz (el rastro es el mismo en 120 Hz)
      const k = 1 / 60 / Math.max(dt, 1 / 240);
      const dx = (p.x - ant.x) * k, dy = (p.y - ant.y) * k;
      const passo = Math.hypot(dx, dy);
      const h = homemNaTela();
      const raio = Math.min(44, Math.max(celular ? 26 : 22, (h.y1 - h.y0) * 0.05));
      const perto = Math.max(p.x, ant.x) > h.x0 - raio && Math.min(p.x, ant.x) < h.x1 + raio
        && Math.max(p.y, ant.y) > h.y0 - raio && Math.min(p.y, ant.y) < h.y1 + raio;
      if (passo > 0.5 && perto) {
        forca = Math.min(1, 0.6 + passo / 25);
        const teto = Math.min(1, 28 / passo);
        uCampo.uA.value.set(ant.x, ant.y);
        uCampo.uB.value.set(p.x, p.y);
        uCampo.uGesto.value.set(dx * teto, dy * teto);
        uCampo.uRaio.value = raio;
        area.x0 = Math.min(area.x0, p.x - MARGEM, ant.x - MARGEM);
        area.x1 = Math.max(area.x1, p.x + MARGEM, ant.x + MARGEM);
        area.y0 = Math.min(area.y0, p.y - MARGEM, ant.y - MARGEM);
        area.y1 = Math.max(area.y1, p.y + MARGEM, ant.y + MARGEM);
      }
    }
    ant = vale ? { x: p.x, y: p.y } : null;
    if (!forca && !vivo()) {
      energia = 0;
      area.x0 = area.y0 = Infinity;
      area.x1 = area.y1 = -Infinity;
      return;
    }
    const apaga = Math.exp(-dt / APAGA);
    energia = energia * apaga + forca * (1 - energia * apaga);
    uCampo.uForca.value = forca;
    uCampo.uApaga.value = apaga;
    passaCampo();
  }

  // el área del rastro en px del destino (origen abajo), recortada en la pantalla
  function recorteDaArea(escala, alturaTela) {
    const x0 = Math.max(0, Math.floor(area.x0 * escala));
    const x1 = Math.min(Math.ceil(palco.w * escala), Math.ceil(area.x1 * escala));
    const y0 = Math.max(0, Math.floor((palco.h - area.y1) * escala));
    const y1 = Math.min(Math.ceil(alturaTela * escala), Math.ceil((palco.h - area.y0) * escala));
    return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)];
  }

  const trocados = [];
  function desenha() {
    if (!vivo()) return;
    // 2. el hombre visible, solo en el área del rastro
    palco.cena.traverse((o) => {
      if (!o.isMesh || doHomem.has(o)) return;
      trocados.push(o, o.material, o.visible);
      // una tarjeta casi apagada (detrás de un texto del hero) no tapa nada
      const op = o.material.uniforms?.uOpacidade?.value;
      if (op !== undefined && op < 0.5) o.visible = false;
      o.material = recorte;
    });
    const [ax, ay, aw, ah] = recorteDaArea(alvoHomem.width / palco.w, palco.h);
    alvoHomem.scissor.set(ax, ay, aw, ah);
    alvoHomem.scissorTest = true;
    r.setRenderTarget(alvoHomem);
    r.render(palco.cena, palco.camera);
    r.setRenderTarget(null);
    for (let i = 0; i < trocados.length; i += 3) {
      trocados[i].material = trocados[i + 1];
      trocados[i].visible = trocados[i + 2];
    }
    trocados.length = 0;

    // 3. los bloques encima del escenario (el setScissor de la pantalla es en px de CSS)
    const [sx, sy, sw, sh] = recorteDaArea(1, palco.h);
    const autoClear = r.autoClear;
    r.autoClear = false;
    r.setScissor(sx, sy, sw, sh);
    r.setScissorTest(true);
    r.render(cenaTela, orto);
    r.setScissorTest(false);
    r.autoClear = autoClear;
  }

  // compila todo antes de la apertura (el hombre en el destino es otro programa: sin el tono de la pantalla)
  async function prepara() {
    const espera = [];
    palco.cena.traverse((o) => {
      if (!o.isMesh || doHomem.has(o)) return;
      trocados.push(o, o.material, o.visible);
      o.material = recorte;
    });
    r.setRenderTarget(alvoHomem);
    espera.push(r.compileAsync(palco.cena, palco.camera));
    for (let i = 0; i < trocados.length; i += 3) trocados[i].material = trocados[i + 1];
    trocados.length = 0;
    r.setRenderTarget(campoA);
    espera.push(r.compileAsync(cenaCampo, orto));
    r.setRenderTarget(null);
    espera.push(r.compileAsync(cenaTela, orto));
    await Promise.all(espera);
  }

  dimensiona();
  uTela.uCampo.value = campoA.texture;
  return { atualiza, desenha, prepara, get vivo() { return vivo(); } };
}
