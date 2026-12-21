// El escenario: renderizador, escena, cámara y el bucle. Conecta el pozo, el fondo y Caio; recibe el progreso del
// descenso (0 = home, 1 = sala), el mouse y la luz de la apertura, y devuelve la tarjeta bajo el cursor.
import * as THREE from 'three';
import { criaPoco, cantosDoCard } from './poco.js';
import { criaFundo } from './chao.js';
import { criaCaio } from './caio.js';
import { poseDaCamera, aplica, enquadra } from './camera.js';

export function criaPalco(canvas, { celular, reduzido = false }) {
  const css = getComputedStyle(document.documentElement);
  const cor = nome => new THREE.Color(css.getPropertyValue(nome).trim());
  const brasa = cor('--brasa');
  const grafite = cor('--grafite');
  const escuro = cor('--fundo');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !celular, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, celular ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(grafite);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(80, 1, 0.05, 80);

  const poco = criaPoco({ brasa, celular });
  cena.add(poco.grupo);
  const fundo = criaFundo({ renderer, brasa, grafite, escuro, celular });
  cena.add(fundo.grupo);
  const caio = criaCaio({ cena, brasa, celular, topoPedra: fundo.topoPedra, camera });

  // estado que viene de afuera
  const estado = {
    p: 0,            // progreso del descenso (ya suavizado por quien llama)
    luz: 0,          // apertura: 0 = grafito, 1 = brasa encendida
    mouse: new THREE.Vector2(9, 9),   // en coordenadas de la pantalla (-1..1); 9 = fuera
    mouseSuave: new THREE.Vector2(),
    aponta: true,    // el cursor está sobre la escena (y no sobre un botón)
    giro: 0,         // giro del pozo alrededor del eje
    vel: 0,          // velocidad del giro, con resorte (sin tirón al entrar y salir de una tarjeta)
    parado: false,   // con el case o un panel abierto el escenario se congela
    focado: null,
  };

  const ray = new THREE.Raycaster();
  // el canvas tiene 100lvh: la barra de Safari apareciendo y desapareciendo no cambia su tamaño (ni realoca el WebGL).
  // La sonda mide el 100svh, la altura visible con la barra, donde encaja el anillo del home.
  const sonda = document.createElement('div');
  sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.append(sonda);
  const tela = { w: 0, h: 0, hv: 0, anel: 1, desvio: 0 };
  function mede() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === tela.w && h === tela.h)) return;
    tela.w = w;
    tela.h = h;
    tela.hv = Math.min(h, sonda.offsetHeight || h);
    Object.assign(tela, enquadra(tela));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  mede();
  window.addEventListener('resize', mede);

  let antes = performance.now();
  let tempo = 0;
  const fundoCor = new THREE.Color();
  let luzAntes = -1;

  // px de la ventana → -1..1 del canvas (empieza arriba de la ventana y puede pasar del pie, con 100lvh)
  const ndc = (x, y) => ({ x: (x / tela.w) * 2 - 1, y: 1 - (y / tela.h) * 2 });

  function cardEm(x, y) {
    ray.setFromCamera({ x, y }, camera);
    const hit = ray.intersectObjects(poco.cards, false)[0];
    return hit ? hit.object : null;
  }

  // resolución que se ajusta: si el promedio de los cuadros pasa de 24 ms (debajo de ~40 cuadros/s) durante dos segundos
  // seguidos (GPU débil), la densidad de pixels baja un escalón, hasta 1. Solo baja; pestaña oculta o pausa no cuentan.
  const lenta = { soma: 0, n: 0 };
  function ajustaResolucao(bruto) {
    if (document.hidden || bruto > 0.25) { lenta.soma = lenta.n = 0; return; }
    lenta.soma += bruto;
    lenta.n++;
    if (lenta.soma < 2) return;
    const media = lenta.soma / lenta.n;
    lenta.soma = lenta.n = 0;
    const pr = renderer.getPixelRatio();
    if (media > 0.024 && pr > 1) {
      renderer.setPixelRatio(Math.max(1, pr - 0.25));
      renderer.setSize(tela.w, tela.h, false);
    }
  }

  function quadro() {
    const agora = performance.now();
    const bruto = (agora - antes) / 1000;
    const dt = Math.min(bruto, 1 / 20);
    antes = agora;
    if (estado.parado) return;
    ajustaResolucao(bruto);
    tempo += dt;
    const { p, luz } = estado;

    // el pozo gira todo el tiempo alrededor de Caio: despacio en el home (~2.9°/s) y un poco más en la sala (~4.6°/s),
    // donde las tarjetas pasan cerca de la cámara; con una tarjeta en foco, casi se detiene (se puede hacer clic). Cada
    // fila en un sentido: la de arriba y la de abajo hacia un lado, la del medio hacia el otro
    const velocidade = reduzido ? 0 : THREE.MathUtils.lerp(0.05, 0.08, Math.min(1, p * 1.4)) * (estado.focado ? 0.15 : 1);
    estado.vel += (velocidade - estado.vel) * (1 - Math.exp(-dt * 3));
    estado.giro += estado.vel * dt;
    poco.fileiras.forEach((f, i) => { f.rotation.y = estado.giro * (i % 2 ? -1 : 1); });

    // mouse con resorte (paralaje de la sala)
    const fora = estado.mouse.x > 5 || reduzido;
    const k = 1 - Math.exp(-dt * 2.6);
    estado.mouseSuave.x += ((fora ? 0 : estado.mouse.x) - estado.mouseSuave.x) * k;
    estado.mouseSuave.y += ((fora ? 0 : estado.mouse.y) - estado.mouseSuave.y) * k;

    aplica(camera, poseDaCamera(p, tela, estado.mouseSuave), tela);
    camera.updateMatrixWorld();

    // tarjeta bajo el cursor
    const achou = estado.mouse.x < 5 && estado.aponta ? cardEm(estado.mouse.x, estado.mouse.y) : null;
    estado.focado = achou;

    const kFoco = 1 - Math.exp(-dt * 9);
    const kTem = 1 - Math.exp(-dt * 3.2);
    for (const card of poco.cards) {
      const ud = card.userData;
      ud.alvoFoco = card === achou ? 1 : 0;
      ud.foco += (ud.alvoFoco - ud.foco) * kFoco;
      ud.tem += (ud.temAlvo - ud.tem) * kTem;
      const u = card.material.uniforms;
      u.uLuz.value = luz;
      u.uFoco.value = ud.foco;
      u.uTem.value = ud.tem;
      const h = ud.halo.material.uniforms;
      h.uLuz.value = luz;
      h.uFoco.value = ud.foco;
    }
    fundo.uniforms.uLuz.value = luz;
    fundo.uniforms.uTempo.value = tempo;
    caio.passo(dt, luz);
    if (luz !== luzAntes) { renderer.setClearColor(fundoCor.copy(grafite).lerp(escuro, luz)); luzAntes = luz; }
    renderer.render(cena, camera);
  }

  // proyección de las esquinas de la tarjeta en la pantalla (px), para que la imagen del case nazca encima de ella; null si
  // alguna esquina está detrás de la cámara
  const naCamera = new THREE.Vector3();
  function cantosNaTela(card) {
    const pts = cantosDoCard(card);
    if (pts.some(v => naCamera.copy(v).applyMatrix4(camera.matrixWorldInverse).z > -camera.near)) return null;
    return pts.map(v => {
      v.project(camera);
      return { x: (v.x + 1) / 2 * tela.w, y: (1 - v.y) / 2 * tela.h };
    });
  }

  // un cuadro de la escena, chico y desenfocado, para el fondo del case. El desenfoque se hace una vez, en JS (el filtro
  // del canvas no existe en Safari); estirado por el CSS, el cuadro chico se vuelve un borrón liso.
  // un cuadro nuevo aun con el escenario congelado (el case cambió lo que está en la escena)
  function redesenha() {
    const estava = estado.parado;
    estado.parado = false;
    quadro();
    estado.parado = estava;
  }

  function retrato(escala = 0.06) {
    redesenha();
    const c = document.createElement('canvas');
    c.width = Math.max(24, Math.round(tela.w * escala));
    c.height = Math.max(24, Math.round(tela.h * escala));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(renderer.domElement, 0, 0, c.width, c.height);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < 3; i++) borra(img, 2);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  return { renderer, cena, camera, estado, poco, caio, quadro, redesenha, ndc, cardEm, cantosNaTela, retrato, mede, tela };
}

// desenfoque de caja separable (horizontal y vertical), con el borde repetido
function borra({ data, width: w, height: h }, r) {
  const tmp = new Float32Array(data.length);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += data[(y * w + Math.min(w - 1, Math.max(0, x + k))) * 4 + c];
        tmp[(y * w + x) * 4 + c] = s / n;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += tmp[(Math.min(h - 1, Math.max(0, y + k)) * w + x) * 4 + c];
        data[(y * w + x) * 4 + c] = s / n;
      }
    }
  }
}
