// Lo que se cambia sin tocar el resto del código. El texto, los proyectos y los colores están en sus lugares (la guía
// del proyecto, en "Personalizar", dice dónde); aquí va el personaje 3D de la sala.

export const AVATAR = {
  // el .glb en public/modelo/: la versión de la computadora y la del celular (texturas más chicas). Las dos pueden ser el
  // mismo archivo. null en `arquivo` quita el personaje de la escena: la sala queda con la piedra vacía.
  arquivo: null,
  celular: null,
  // la foto recortada de Vittorio (en lugar de un .glb): un plano que mira siempre a la cámara. `alto` es la altura de la
  // foto en metros y `base` cuánto queda por encima de la piedra (la foto termina en los muslos y se desvanece abajo)
  imagem: { arquivo: 'vittorio.webp', celular: 'vittorio-celular.webp', alto: 1.5, base: 0.0, tono: '#f2f5ff' },
  // altura en metros, de la suela a lo alto de la cabeza: cualquier modelo se escala a ella, con los pies en la piedra,
  // centrado en ella y de frente a la cámara de la sala
  altura: 1.78,
  // giro extra alrededor del eje vertical (grados), para un modelo que no llega mirando hacia +Z
  giro: 0,
  // los clips de respiración que se turnan (nombres de las animaciones dentro del .glb); si no existe ninguno, se turnan
  // todos los clips del archivo; sin ningún clip, el modelo queda quieto en la pose en que vino
  clipes: ['parado', 'olhando'],
};
