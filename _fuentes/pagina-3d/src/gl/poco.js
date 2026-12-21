// El pozo: un cilindro de tarjetas de proyectos en 3 filas. Visto desde arriba, las filas se vuelven anillos
// concéntricos; desde adentro, una pared curva. Cada tarjeta es una franja curva con la portada del proyecto, esquinas
// redondeadas y un borde que se enciende en el hover. Detrás de cada una, un brillo del color de la brasa (sumado), que
// se filtra por las rendijas.
import * as THREE from 'three';
import { PROJETOS, COLUNAS, FILEIRAS } from '../projetos.js';
import { coresDaBrasa } from './cores.js';

export const RAIO = 4.6;            // radio del pozo (m)
const PASSO = (Math.PI * 2) / COLUNAS;
const OCUPA = 0.93;                 // cuánto del paso ocupa la tarjeta (el resto es rendija)
export const LARG = RAIO * PASSO * OCUPA;  // ancho de la tarjeta en el arco (m)
export const ALT = LARG / 1.74;     // alto (la proporción de las capturas)
const VAO = 0.11;                   // espacio entre filas
export const BASE = 0.5;            // pie de la fila de abajo
export const TOPO = BASE + FILEIRAS * ALT + (FILEIRAS - 1) * VAO;

const VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vMundo;
  void main() {
    vUv = uv;
    vec4 m = modelMatrix * vec4(position, 1.0);
    vMundo = m.xyz;
    gl_Position = projectionMatrix * viewMatrix * m;
  }
`;

const FRAG_CARD = /* glsl */ `
  uniform sampler2D uMapa;
  uniform float uTem;      // la textura ya llegó
  uniform float uLuz;      // la luz de la sala (apertura)
  uniform float uFoco;     // hover
  uniform float uSome;     // la tarjeta que se volvió el case desaparece mientras la imagen vuela
  uniform float uAspecto;
  uniform vec3 uBrasa;
  uniform vec3 uTela;     // el tono que la luz de la sala da a las pantallas (gl/cores.js)
  varying vec2 vUv;
  varying vec3 vMundo;
  void main() {
    vec2 q = (vUv - 0.5) * vec2(uAspecto, 1.0);
    float r = 0.06;
    vec2 b = vec2(uAspecto, 1.0) * 0.5 - r;
    float d = length(max(abs(q) - b, 0.0)) - r;
    float aa = fwidth(d) * 1.2;
    float dentro = 1.0 - smoothstep(-aa, aa, d);
    if (dentro < 0.01) discard;
    vec3 tela = mix(vec3(0.09, 0.07, 0.065), texture2D(uMapa, vUv).rgb, uTem);
    // la pantalla se enciende con la sala y un poco más en el hover
    float brilho = mix(0.34, 0.94, uLuz) * (1.0 + 0.18 * uFoco);
    vec3 cor = tela * brilho;
    // la luz de la sala calienta un poco las pantallas (desaparece en el hover, cuando la tarjeta se enciende)
    cor *= mix(vec3(1.0), uTela, 0.6 * uLuz * (1.0 - uFoco));
    // hilo de luz en el borde: encendido por la brasa, más fuerte en el hover
    float fio = smoothstep(-0.028, -0.004, d) * (1.0 - smoothstep(-0.004, 0.0, d) * 0.4);
    cor += mix(uBrasa, vec3(1.0, 0.93, 0.86), 0.45 + 0.4 * uFoco) * fio * (0.22 + 0.78 * uFoco) * uLuz;
    // las filas de abajo quedan un poco más oscuras cerca del suelo (la luz viene de arriba y de la brasa)
    cor *= mix(0.82, 1.0, smoothstep(0.4, 3.2, vMundo.y));
    gl_FragColor = vec4(cor, dentro * (1.0 - uSome));
    #include <colorspace_fragment>
  }
`;

const FRAG_HALO = /* glsl */ `
  uniform float uLuz;
  uniform float uFoco;
  uniform float uAspecto;
  uniform vec3 uBrasa;
  varying vec2 vUv;
  void main() {
    // brillo suave alrededor de un rectángulo redondeado un poco menor que el halo
    vec2 q = (vUv - 0.5) * vec2(uAspecto, 1.0);
    vec2 b = vec2(uAspecto, 1.0) * 0.5 - vec2(0.2);
    float d = length(max(abs(q) - b, 0.0)) - 0.05;
    float g = exp(-max(d, 0.0) * 11.0) * smoothstep(0.2, 0.0, max(d, 0.0));
    float a = g * uLuz * (0.22 + 0.55 * uFoco);
    // sumado encima de la pared de luz: tirado hacia el rojo, para que la suma no amarillee
    gl_FragColor = vec4(uBrasa * vec3(1.0, 0.7, 0.55) * a, 1.0);
    #include <colorspace_fragment>
  }
`;

// franja curva de una tarjeta: ángulo central a, de y0 a y0 + ALT, vuelta hacia adentro del pozo
function faixa(largAng, alt, segs = 18, raio = RAIO) {
  const g = new THREE.BufferGeometry();
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const a = (s - 0.5) * largAng;
    for (let j = 0; j <= 1; j++) {
      pos.push(Math.sin(a) * raio, j * alt, Math.cos(a) * raio);
      uv.push(1 - s, j);
    }
  }
  for (let i = 0; i < segs; i++) {
    const k = i * 2;
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export function criaPoco({ brasa, celular }) {
  const grupo = new THREE.Group();
  const cards = [];
  // una rueda por fila: el escenario gira cada una en un sentido
  const fileiras = Array.from({ length: FILEIRAS }, () => new THREE.Group());
  grupo.add(...fileiras);
  const geoCard = faixa(PASSO * OCUPA, ALT);
  // el halo queda un palmo por fuera y es más ancho que la tarjeta
  const folga = 0.42;
  const geoHalo = faixa(PASSO * OCUPA + (folga * 2) / RAIO, ALT + folga * 2, 18, RAIO + 0.08);
  const aspecto = LARG / ALT;
  const aspectoHalo = (LARG + folga * 2) / (ALT + folga * 2);
  const loader = new THREE.TextureLoader();
  const tela = coresDaBrasa(brasa).tela;

  // el pozo tiene siempre COLUNAS × FILEIRAS tarjetas; con menos proyectos que eso, se repiten en el orden de la lista,
  // cada fila empezando más adelante que la de arriba, para que el mismo proyecto no caiga encima de sí mismo (toda
  // tarjeta abre el case de su proyecto)
  const vagas = COLUNAS * FILEIRAS;
  const n = PROJETOS.length;
  const desloca = n >= vagas ? COLUNAS : Math.max(1, Math.floor(n / FILEIRAS));
  for (let i = 0; i < vagas; i++) {
    const fileira = Math.floor(i / COLUNAS);          // 0 = la de arriba
    const coluna = i % COLUNAS;
    const indice = (coluna + fileira * desloca) % n;
    const p = PROJETOS[indice];
    const y0 = TOPO - (fileira + 1) * ALT - fileira * VAO;
    // fila del medio desfasada medio paso, como ladrillo
    const ang = coluna * PASSO + (fileira % 2) * PASSO * 0.5;

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG_CARD, transparent: true, side: THREE.DoubleSide,
      uniforms: {
        uMapa: { value: null }, uTem: { value: 0 }, uLuz: { value: 0 }, uFoco: { value: 0 }, uSome: { value: 0 },
        uAspecto: { value: aspecto }, uBrasa: { value: brasa }, uTela: { value: tela },
      },
    });
    const card = new THREE.Mesh(geoCard, mat);
    card.position.y = y0;
    card.rotation.y = ang;
    card.userData = { projeto: p, indice, foco: 0, alvoFoco: 0, tem: 0, temAlvo: 0 };

    const matHalo = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG_HALO, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uLuz: { value: 0 }, uFoco: { value: 0 }, uAspecto: { value: aspectoHalo }, uBrasa: { value: brasa } },
    });
    const halo = new THREE.Mesh(geoHalo, matHalo);
    halo.position.y = y0 - folga;
    halo.rotation.y = ang;
    halo.renderOrder = -1;
    card.userData.halo = halo;

    fileiras[fileira].add(halo, card);
    cards.push(card);
  }

  // texturas: la de 512 en el celular; una por proyecto (las tarjetas repetidas comparten la misma) y una promesa por
  // textura, para que la apertura espere todas
  const porProjeto = new Map();
  for (const card of cards) {
    const id = card.userData.projeto.id;
    if (!porProjeto.has(id)) porProjeto.set(id, []);
    porProjeto.get(id).push(card);
  }
  const promessas = [...porProjeto].map(([id, lista]) => new Promise(resolve => {
    loader.load(`./projetos/${id}/${celular ? 'card-p' : 'card'}.webp`, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      for (const card of lista) {
        card.material.uniforms.uMapa.value = tex;
        card.userData.temAlvo = 1; // el escenario hace que la imagen aparezca de a poco
      }
      resolve();
    }, undefined, () => resolve());
  }));

  return { grupo, fileiras, cards, promessas };
}

// las cuatro esquinas de la tarjeta en el mundo (para que la imagen del case nazca exactamente encima de ella)
export function cantosDoCard(card) {
  const a = PASSO * OCUPA * 0.5;
  const pts = [
    [-a, ALT], [a, ALT], [a, 0], [-a, 0], // de arriba a la izquierda, en el sentido del reloj (visto desde adentro)
  ].map(([ang, y]) => new THREE.Vector3(Math.sin(-ang) * RAIO, y, Math.cos(-ang) * RAIO));
  card.updateWorldMatrix(true, false);
  return pts.map(v => v.applyMatrix4(card.matrixWorld));
}
