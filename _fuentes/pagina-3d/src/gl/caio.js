// El personaje de pie en la piedra, respirando: el .glb de src/config.js (en la demo, Caio: un avatar de Microsoft
// Rocketbox, MIT) con los clips de respiración turnándose. Sirve cualquier modelo: se escala a la altura de la config,
// se pone con los pies en la piedra y centrado en ella. Luz propia: la brasa viene de abajo y de atrás, y una luz
// neutra débil de frente para que la cara no desaparezca.
import * as THREE from 'three';
import { criaMarca } from './marca3d.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { AVATAR } from '../config.js';

export function criaCaio({ cena, brasa, celular, topoPedra, camera }) {
  const grupo = new THREE.Group();
  grupo.position.y = topoPedra;
  // de frente a la cámara de la sala (que mira hacia -z)
  grupo.rotation.y = THREE.MathUtils.degToRad(AVATAR.giro || 0);
  cena.add(grupo);

  // luces del personaje (el resto de la escena es emisivo y no les hace caso)
  const deBaixo = new THREE.PointLight(brasa.clone(), 0, 6, 1.6);
  deBaixo.position.set(0, topoPedra + 0.15, 0.7);
  const recorte = new THREE.DirectionalLight(brasa.clone(), 0);
  recorte.position.set(-1.5, 3.2, -3.5);
  recorte.target = grupo;
  const recorte2 = new THREE.DirectionalLight(brasa.clone(), 0);
  recorte2.position.set(2.2, 2.0, -2.8);
  recorte2.target = grupo;
  const frente = new THREE.DirectionalLight(0xffe9dc, 0);
  frente.position.set(0.6, 2.6, 4);
  frente.target = grupo;
  const ceu = new THREE.HemisphereLight(0x6a5a52, brasa.clone().multiplyScalar(0.6), 0);
  cena.add(deBaixo, recorte, recorte2, frente, ceu);

  const estado = { mixer: null, pronto: false, acoes: [], vez: 0 };
  const arquivo = celular ? AVATAR.celular || AVATAR.arquivo : AVATAR.arquivo;

  // el logo en lugar de una persona (AVATAR.logo): parado en la piedra, de frente a la sala, balanceándose despacio
  let logo = null, tempo = 0;
  if (AVATAR.logo) {
    const { marca, alto } = criaMarca({ alto: AVATAR.logo.alto || 1.3, celular });
    logo = new THREE.Group();
    logo.position.y = (AVATAR.logo.base ?? 0.32) + alto / 2;
    logo.add(marca);
    grupo.add(logo);
    estado.pronto = true;
  }
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const promessa = AVATAR.logo || !arquivo ? Promise.resolve() : new Promise(resolve => {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(`./modelo/${arquivo}`, gltf => {
      const modelo = gltf.scene;
      modelo.traverse(o => {
        if (o.isMesh) {
          o.frustumCulled = false; // la piel mueve los vértices fuera de la caja original
          if (o.material) o.material.envMapIntensity = 0;
        }
      });
      encaixa(modelo, AVATAR.altura || 1.78);
      grupo.add(modelo);

      // los clips de la config que existen en el archivo; sin ninguno, todos los del archivo
      const nomeados = (AVATAR.clipes || []).map(n => THREE.AnimationClip.findByName(gltf.animations, n)).filter(Boolean);
      const clipes = nomeados.length ? nomeados : gltf.animations;
      if (clipes.length) {
        estado.mixer = new THREE.AnimationMixer(modelo);
        estado.acoes = clipes.map(c => estado.mixer.clipAction(c));
        estado.acoes[0].play();
      }
      estado.pronto = true;
      resolve();
    }, undefined, () => resolve());
  });

  // los clips se turnan: cada uno toca una vuelta entera y pasa al otro con una fusión de 1.2 s
  function passo(dt, luz) {
    deBaixo.intensity = 5.5 * luz;
    recorte.intensity = 2.6 * luz;
    recorte2.intensity = 1.6 * luz;
    frente.intensity = 0.45 + 1.0 * luz;
    ceu.intensity = 0.3 + 0.75 * luz;
    if (logo) {
      tempo += dt;
      // en pantallas verticales (celular) el logo, que es ancho, se achica para entrar entero
      const escala = innerWidth < innerHeight ? 0.76 : 1;
      // visto desde muy arriba (en el inicio) el logo no se ve: crece recién cuando la cámara baja hacia la sala
      let crece = 1;
      if (camera) {
        const dx = camera.position.x - grupo.position.x, dz = camera.position.z - grupo.position.z;
        const elev = THREE.MathUtils.radToDeg(Math.atan2(camera.position.y - grupo.position.y - 0.9, Math.hypot(dx, dz)));
        crece = THREE.MathUtils.smoothstep(72 - elev, 0, 26);
      }
      logo.visible = luz > 0.01 && crece > 0.001;
      logo.scale.setScalar(escala * Math.max(crece, 0.001));
      const flota = reduzido ? 0 : Math.sin(tempo * 0.9) * 0.035;
      logo.position.y = (AVATAR.logo.base ?? 0.32) + (AVATAR.logo.alto || 1.3) * escala / 2 + flota;
      if (!reduzido) logo.rotation.y = Math.sin(tempo * 0.45) * 0.42;
    }
    if (!estado.mixer) return;
    estado.mixer.update(dt);
    const atual = estado.acoes[estado.vez];
    if (estado.acoes.length > 1 && atual && atual.time > atual.getClip().duration - 1.3) {
      const prox = estado.acoes[(estado.vez + 1) % estado.acoes.length];
      prox.reset().play();
      atual.crossFadeTo(prox, 1.2, false);
      estado.vez = (estado.vez + 1) % estado.acoes.length;
    }
  }

  return { grupo, promessa, passo, estado };
}

// escala el modelo a la altura pedida, con la suela en y = 0 y el centro de los pies en el origen. Mide en la pose en
// que llega el archivo (la de reposo de la piel), que es la que el modelo tiene de pie.
function encaixa(modelo, altura) {
  modelo.updateMatrixWorld(true);
  const caixa = new THREE.Box3().setFromObject(modelo);
  const alto = caixa.max.y - caixa.min.y;
  if (!(alto > 0)) return;
  modelo.scale.multiplyScalar(altura / alto);
  modelo.updateMatrixWorld(true);
  caixa.setFromObject(modelo);
  const meio = caixa.getCenter(new THREE.Vector3());
  modelo.position.x -= meio.x;
  modelo.position.z -= meio.z;
  modelo.position.y -= caixa.min.y;
}
