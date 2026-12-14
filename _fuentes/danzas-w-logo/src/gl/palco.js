// El escenario: un canvas WebGL transparente fijo a la pantalla, entre el fondo (src/fundo.js) y el texto de las secciones. Una sola escena,
// con el hombre en el centro, las tarjetas del hero y los anillos de la inscripción. La cámara queda quieta; lo que se mueve con el scroll son
// los grupos de cada sección (fijos a su cuadro). Luz: el ambiente de un estudio (RoomEnvironment) y una luz de
// contorno desde arriba a la izquierda.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// el hombre mide 2 de alto; en escala 1 ocupa esta fracción de la altura de la pantalla
export const FRACAO = 0.74;

export class Palco {
  constructor(canvas, { celular = false } = {}) {
    this.canvas = canvas;
    this.celular = celular;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x000000, 0);

    this.cena = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.ambiente = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.cena.environment = this.ambiente;
    this.cena.environmentIntensity = 0.82;
    const chave = new THREE.DirectionalLight(0xffffff, 1.5);
    chave.position.set(-2.6, 3.4, 4.2);
    const recorte = new THREE.DirectionalLight(0xfff4ee, 0.9);
    recorte.position.set(3.2, 1.6, -3.4);
    this.cena.add(chave, recorte);

    this.camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
    this.ponteiro = { x: -1, y: -1, dentro: false, tipo: 'mouse', ndc: new THREE.Vector2(-9, -9) };
    this.mundo = { altura: 1, largura: 1, pxParaMundo: 1, distancia: 8 };

    this.redimensiona();
    const toque = matchMedia('(hover: none)').matches;
    addEventListener('resize', () => {
      // en el táctil, la barra del navegador que desaparece y vuelve no rehace el escenario
      if (toque && innerWidth === this.w && Math.abs(innerHeight - this.h) < 120) return;
      this.redimensiona();
    });
    addEventListener('pointermove', (e) => this.mexe(e), { passive: true });
    addEventListener('pointerdown', (e) => this.mexe(e), { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      this.ponteiro.dentro = false;
      this.ponteiro.ndc.set(-9, -9);
    });
    this.aoRedimensionar = [];
  }

  mexe(e) {
    const p = this.ponteiro;
    p.x = e.clientX;
    p.y = e.clientY;
    p.tipo = e.pointerType;
    p.dentro = true;
    p.ndc.set((e.clientX / this.w) * 2 - 1, 1 - (e.clientY / this.h) * 2);
  }

  redimensiona() {
    const w = innerWidth, h = innerHeight;
    this.w = w;
    this.h = h;
    // celular: 1.5 basta y la GPU del teléfono lo agradece
    this.dpr = Math.min(devicePixelRatio || 1, this.celular ? 1.5 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const altura = 2 / FRACAO;
    const dist = altura / (2 * tan);
    cam.position.set(0, 0, dist);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    this.mundo = { altura, largura: altura * cam.aspect, pxParaMundo: altura / h, distancia: dist };
    for (const fn of this.aoRedimensionar ?? []) fn(this);
  }

  // y de la pantalla (px) a y del mundo en el plano z = 0
  mundoY(px) { return (this.h / 2 - px) * this.mundo.pxParaMundo; }

  // de un punto del mundo a px de la pantalla
  naTela(v3) {
    const p = v3.clone().project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.w, y: (0.5 - p.y * 0.5) * this.h, z: p.z };
  }

  desenha() {
    this.renderer.render(this.cena, this.camera);
  }

  limpa() {
    this.renderer.setRenderTarget(null);
    this.renderer.clear(true, true, false);
  }
}
