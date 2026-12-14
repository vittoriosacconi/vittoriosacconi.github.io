// El hombre: el modelo 3D (fonte/homem/modelo.mjs) fijo en el centro de la pantalla durante toda la página, cayendo de espaldas,
// despacio. Se balancea solo, sigue al mouse con un resorte (se pasa un poco y vuelve), se retrasa cuando la página
// se desplaza rápido y se gira hacia donde cada sección le pide (main.js). En la apertura, cae desde arriba y rebota un poco. En el hero,
// arrastrar gira su cuerpo en cualquier dirección, como una pelota en la mano (src/gl/orbita.js): el giro se queda donde la mano
// lo soltó, con un impulso corto.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';

// resorte subamortiguado, con pasos cortos (estable con dt grande)
class Mola {
  constructor(k, c, x = 0) { this.k = k; this.c = c; this.x = x; this.v = 0; }
  passo(alvo, dt) {
    const n = Math.max(1, Math.ceil(dt * 240));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (-this.k * (this.x - alvo) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

const limita = (v, a) => Math.max(-a, Math.min(a, v));
const IDENTIDADE = new THREE.Quaternion();
const eixo = new THREE.Vector3();
const dq = new THREE.Quaternion();
const inv = new THREE.Quaternion();
const vTela = new THREE.Vector3();

export async function carregaHomem(buffer, renderer) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer, '');
  const corpo = gltf.scene;
  const malhas = [];
  corpo.traverse((o) => {
    if (!o.isMesh) return;
    malhas.push(o);
    const m = o.material;
    if (m.map) {
      m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      m.map.colorSpace = THREE.SRGBColorSpace;
    }
    m.envMapIntensity = 1;
    // el cursor prueba al hombre en cada cuadro (una tarjeta detrás de él no abre): con el índice de rayos, la prueba cuesta una
    // fracción de milisegundo en vez de recorrer los 140 mil triángulos
    o.geometry.boundsTree = new MeshBVH(o.geometry);
    o.raycast = acceleratedRaycast;
  });
  return new Homem(corpo, malhas);
}

export class Homem {
  constructor(corpo, malhas) {
    this.corpo = corpo;
    this.malhas = malhas;
    this.giro = new THREE.Group();
    this.giro.rotation.order = 'YXZ';
    // el giro de la mano queda dentro del giro del resorte: el balanceo y la mirada que sigue al mouse continúan en la pantalla, sea cual
    // sea la posición en que la mano dejó el cuerpo
    this.mao = new THREE.Group();
    this.mao.add(corpo);
    this.giro.add(this.mao);
    this.raiz = new THREE.Group();
    this.raiz.add(this.giro);

    this.yaw = new Mola(40, 8);
    this.pitch = new Mola(40, 9);
    this.roll = new Mola(30, 8);
    this.lag = new Mola(30, 9);
    this.x = new Mola(26, 10.5);
    this.y = new Mola(26, 10.5);
    this.escala = new Mola(26, 10.5, 1);
    // caída de la apertura: empieza arriba de la pantalla y cae con un resorte flojo (rebota)
    this.queda = new Mola(46, 5.4, 0);
    this.alvo = { yaw: 0, x: 0, y: 0, escala: 1 };
    // se suma después del resorte: la escena fija que sale se lleva al hombre junto, pegado al cuadro (main.js)
    this.desvioY = 0;
    // el giro de la mano (arrastre en el hero), encima del resorte: sigue al dedo sin retraso. vel es la velocidad angular en
    // rad/s, en los ejes de la pantalla; volta = volviendo de frente (fuera del hero)
    this.arrasto = { vel: new THREE.Vector3(), ativo: false, volta: false };
    this.mxPreso = 0;
    this.myPreso = 0;
    this.iniciado = false;
  }

  // la silueta en la pantalla: ~n vértices del modelo, repartidos por todas las mallas, proyectados en px en cada llamada (Nosotros
  // aleja las letras de ellos). Devuelve también la caja y el eje del cuerpo en la pantalla
  silhueta(n = 240) {
    if (!this._amostra) {
      const total = this.malhas.reduce((t, m) => t + m.geometry.attributes.position.count, 0);
      this._amostra = [];
      for (const m of this.malhas) {
        const pos = m.geometry.attributes.position;
        const quantos = Math.max(1, Math.round((n * pos.count) / total));
        const passo = pos.count / quantos;
        for (let i = 0; i < quantos; i++) {
          const k = Math.floor(i * passo + passo * 0.5);
          this._amostra.push({ malha: m, v: new THREE.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)) });
        }
      }
      this._tela = this._amostra.map(() => ({ x: 0, y: 0 }));
    }
    return this._tela;
  }
  projetaSilhueta(palco) {
    const pontos = this.silhueta();
    this.raiz.updateMatrixWorld(true);
    const caixa = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, meio: 0 };
    this._amostra.forEach((a, i) => {
      vTela.copy(a.v).applyMatrix4(a.malha.matrixWorld).project(palco.camera);
      const p = pontos[i];
      p.x = (vTela.x * 0.5 + 0.5) * palco.w;
      p.y = (0.5 - vTela.y * 0.5) * palco.h;
      if (p.x < caixa.x0) caixa.x0 = p.x;
      if (p.x > caixa.x1) caixa.x1 = p.x;
      if (p.y < caixa.y0) caixa.y0 = p.y;
      if (p.y > caixa.y1) caixa.y1 = p.y;
    });
    // el eje del cuerpo: el centro del torso, no de la caja (los brazos abiertos no son simétricos)
    vTela.set(0, 0, 0).applyMatrix4(this.corpo.matrixWorld).project(palco.camera);
    caixa.meio = (vTela.x * 0.5 + 0.5) * palco.w;
    return { pontos, caixa };
  }

  // posición y tamaño sin animar (antes de la apertura y en el resize)
  assenta() {
    this.x.x = this.alvo.x;
    this.y.x = this.alvo.y;
    this.escala.x = this.alvo.escala;
    this.x.v = this.y.v = this.escala.v = 0;
  }

  cai(altura) {
    this.queda.x = altura;
    this.queda.v = 0;
  }

  // arrastre: la mano gira el cuerpo (rad) y deja un impulso, que se desvanece rápido después de soltar
  pega() {
    const a = this.arrasto;
    a.ativo = true;
    a.volta = false;
    a.vel.set(0, 0, 0);
  }
  // dx, dy: cuánto se movió la mano en la pantalla, ya en rad. Hacia la derecha, gira alrededor del eje vertical; hacia abajo, alrededor
  // del horizontal; en diagonal, alrededor del eje entre los dos (la cámara mira recto hacia -z)
  arrasta(dx, dy, dt) {
    const a = this.arrasto;
    this.gira(dy, dx);
    a.vel.lerp(eixo.set(dy, dx, 0).divideScalar(Math.max(dt, 1 / 120)), 0.5);
  }
  solta(parado) {
    this.arrasto.ativo = false;
    if (parado) this.arrasto.vel.set(0, 0, 0);
  }
  // suma al giro de la mano una rotación en los ejes de la pantalla (rad). El grupo de la mano está dentro del giro del resorte, así que el
  // eje pasa antes a su sistema de referencia
  gira(ex, ey) {
    const ang = Math.hypot(ex, ey);
    if (ang < 1e-6) return;
    eixo.set(ex / ang, ey / ang, 0).applyQuaternion(inv.copy(this.giro.quaternion).invert());
    this.mao.quaternion.premultiply(dq.setFromAxisAngle(eixo, ang)).normalize();
  }
  // fuera del hero, el giro de la mano se deshace: vuelve de frente por el camino más corto
  devolveGiro() {
    const a = this.arrasto;
    if (a.ativo || a.volta || this.mao.quaternion.equals(IDENTIDADE)) return;
    a.volta = true;
    a.vel.set(0, 0, 0);
  }

  atualiza(dt, t, { ponteiro, vel, reduzido }) {
    const mouse = ponteiro.dentro && ponteiro.tipo === 'mouse';
    const ar = this.arrasto;
    // mientras la mano gira el cuerpo, la mirada deja de seguir al mouse (si no, el cursor giraría dos veces)
    if (!ar.ativo) {
      this.mxPreso = mouse ? (ponteiro.x / innerWidth - 0.5) * 2 : 0;
      this.myPreso = mouse ? (ponteiro.y / innerHeight - 0.5) * 2 : 0;
    }
    const mx = this.mxPreso;
    const my = this.myPreso;
    const vivo = reduzido ? 0 : 1;
    // el scroll rápido empuja: inclina y retrasa un poco (vel en px/s)
    const v = limita(vel / 2400, 1) * vivo;
    if (!ar.ativo && ar.vel.lengthSq()) {
      this.gira(ar.vel.x * dt, ar.vel.y * dt);
      ar.vel.multiplyScalar(Math.exp(-dt * 3.4));
      if (ar.vel.length() < 0.02) ar.vel.set(0, 0, 0);
    }
    if (ar.volta) {
      const q = this.mao.quaternion;
      q.slerp(IDENTIDADE, reduzido ? 1 : 1 - Math.exp(-dt * 5));
      if (q.angleTo(IDENTIDADE) < 1e-3) {
        q.identity();
        ar.volta = false;
      }
    }

    const idleYaw = (Math.sin(t * 0.29) * 0.1 + Math.sin(t * 0.71 + 1.3) * 0.03) * vivo;
    const yaw = this.yaw.passo(this.alvo.yaw + idleYaw + mx * 0.34, dt);
    const pitch = this.pitch.passo((Math.sin(t * 0.47) * 0.02) * vivo + my * 0.07 - v * 0.1, dt);
    const roll = this.roll.passo(Math.sin(t * 0.62) * 0.026 * vivo - mx * 0.04, dt);
    const lag = this.lag.passo(v * 0.1, dt);
    const x = this.x.passo(this.alvo.x, dt);
    const y = this.y.passo(this.alvo.y, dt);
    const s = this.escala.passo(this.alvo.escala, dt);
    const queda = reduzido ? 0 : this.queda.passo(0, dt);
    const bob = Math.sin(t * 1.05) * 0.024 * vivo;

    this.giro.rotation.set(pitch, yaw, roll);
    this.raiz.position.set(x, y + this.desvioY + (queda + lag + bob) * s, 0);
    this.raiz.scale.setScalar(Math.max(s, 0.001));
  }
}
