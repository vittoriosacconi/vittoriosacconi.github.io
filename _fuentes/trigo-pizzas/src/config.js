// Todo lo que es de la marca y cambia de cliente a cliente: nombre, textos cortos, el menú de los paneles y las tarjetas
// del mural. El vite.config.js usa este archivo para armar el HTML de los paneles (src/marca/paineis.js) y el sitio usa el
// mismo archivo para cambiar la escena cuando alguien elige otro ítem.

// Lo que está aquí aparece en el sitio por las marcas %marca:campo% de los HTML de src/sections/ (el vite.config.js cambia
// cada una por el valor) y en la marca de agua de los paneles. Las frases que llevan el nombre ("Mi Capiá,", "Conoce a
// Capiá") quedan escritas a mano en las secciones.
export const MARCA = {
  nome: 'Trigo',
  // el nombre completo, la ciudad y el horario aparecen en la línea pequeña del pie; la @, en el título del mural
  razao: 'Trigo Pizzas de Autor',
  cidade: 'Córdoba 1394 (Ruta 9), Funes',
  horario: '19 a 23 hs',
  instagram: '@trigopizzasdeautor',
  // a dónde lleva el "Pedir": el menú de pedidos de Trigo Funes en fu.do
  pedido: 'https://menu.fu.do/trigofunes',
};

// Las piezas sueltas que flotan alrededor de la pizza: porciones de la misma pizza (recortadas de su foto, <id>-1, -2, -3)
// y algunos ingredientes sueltos. Los lugares 2 y 7 son los desenfocados.
const p = (id, extra = []) => {
  const c = [`${id}-1`, `${id}-2`, `${id}-3`];
  const e = extra.length ? extra : c;
  return [c[0], e[0], c[1], e[1 % e.length], c[2], e[2 % e.length], c[0]];
};

export const CARDAPIO = [
  {
    id: 'autor',
    titulo: 'Pizzas de autor',
    cor: 'cheddar',
    itens: [
      { id: 'saggio', nome: 'Saggio', linha: 'jamón y pesto', ingredientes: ['salsa de tomate', 'mozzarella', 'jamón cocido natural', 'tomates macerados', 'pesto', 'pimienta negra'], selos: ['$ 25.000', 'media $ 13.000'], pecas: p('saggio', ['tomate']) },
      { id: 'solea', nome: 'Soleá', linha: 'jamón crudo', ingredientes: ['salsa de tomate', 'mozzarella', 'jamón crudo', 'pimiento rojo', 'escamas de cebolla deshidratada'], selos: ['$ 25.000', 'media $ 13.000'], pecas: p('solea') },
      { id: 'francis', nome: 'Francis', linha: 'papas al romero', ingredientes: ['salsa de tomate', 'mozzarella', 'papas al romero', 'gratinado de parmesano', 'aceitunas verdes y negras', 'alcaparras'], selos: ['$ 23.000', 'media $ 12.500'], pecas: p('francis', ['alecrim']) },
      { id: 'carmy', nome: 'Carmy', linha: 'jamón y champiñones', ingredientes: ['salsa de tomate', 'mozzarella', 'jamón cocido', 'champiñones salteados', 'cherrys a la placa', 'parmesano', 'perejil'], selos: ['$ 24.500', 'media $ 13.000'], pecas: p('carmy', ['cogumelo', 'tomate']) },
      { id: 'amanita', nome: 'Amanita', linha: 'tres hongos', ingredientes: ['salsa de tomate', 'mozzarella', 'champiñones salteados', 'portobellos', 'crema de hongo de pino', 'verdeo'], selos: ['$ 26.000', 'media $ 13.500'], pecas: p('amanita', ['cogumelo']) },
      { id: 'deble', nome: 'De Ble', linha: 'peras y queso azul', ingredientes: ['salsa de tomate', 'mozzarella', 'zucchini', 'peras', 'queso azul', 'nueces', 'pimienta negra'], selos: ['$ 23.000', 'media $ 12.000'], pecas: p('deble', ['nozes']) },
      { id: 'mora', nome: 'Mora', linha: 'ricota y miel', ingredientes: ['salsa de tomate', 'mozzarella', 'ricota', 'cebolla morada', 'eneldo', 'hilos de miel'], selos: ['$ 21.000', 'media $ 11.000'], pecas: p('mora', ['cebola-roxa']) },
      { id: 'rojo', nome: 'Rojo Ahumado', linha: 'quesos ahumados', ingredientes: ['mozzarella ahumada', 'provolone ahumado', 'crema de pimientos'], selos: ['$ 25.500', 'media $ 12.500'], pecas: p('rojo') },
      { id: 'spiga', nome: 'San Spiga', linha: 'bocconcinos', ingredientes: ['salsa de tomate', 'mozzarella', 'bocconcinos', 'tomates cherrys', 'albahaca fresca', 'aceite de oliva con ajo'], selos: ['$ 24.000', 'media $ 12.500'], pecas: p('spiga', ['tomate']) },
    ],
  },
  {
    id: 'clasicas',
    titulo: 'Las clásicas',
    cor: 'tomate',
    itens: [
      { id: 'muzza', nome: 'Muzza', linha: 'la de siempre', ingredientes: ['salsa de tomate', 'mozzarella', 'orégano'], selos: ['$ 20.000', 'media $ 11.000'], pecas: p('muzza') },
      { id: 'napo', nome: 'Napo clásica', linha: 'tomate y ajo', ingredientes: ['salsa de tomate', 'mozzarella', 'rodajas de tomate', 'ajo', 'orégano', 'aceite de oliva'], selos: ['$ 21.000', 'media $ 11.000'], pecas: p('napo', ['tomate']) },
      { id: 'fugazzeta', nome: 'Fugazzeta', linha: 'doble mozzarella', ingredientes: ['salsa de tomate', 'doble mozzarella', 'cebollas salteadas en manteca', 'cebolla morada', 'orégano'], selos: ['$ 21.000', 'media $ 11.500'], pecas: p('fugazzeta', ['cebola-roxa']) },
      { id: 'pepperoni', nome: 'Pepperoni', linha: 'con rocoto suave', ingredientes: ['salsa de tomate', 'mozzarella', 'pepperoni', 'salsa de rocoto y pimiento rojo', 'ciboulette'], selos: ['$ 24.000', 'media $ 12.500'], pecas: p('pepperoni') },
      { id: 'quesos', nome: 'Cuatro Buenos Quesos', linha: 'raclette y gorgonzola', ingredientes: ['salsa de tomate', 'raclette', 'sardo', 'mozzarella', 'gorgonzola', 'ciboulette'], selos: ['$ 23.500', 'media $ 12.500'], pecas: p('quesos') },
      { id: 'panceta', nome: 'Panceta y Provolone', linha: 'toque de barbacoa', ingredientes: ['salsa de tomate', 'mozzarella', 'panceta ahumada', 'provolone ahumado', 'barbacoa'], selos: ['$ 23.500', 'media $ 12.500'], pecas: p('panceta', ['bacon']) },
    ],
  },
];

// Palabras de la franja que corre con el scroll (dos líneas).
export const FAIXA = [
  ['Masa madre', 'Pesto', 'Jamón crudo', 'Provolone', 'Portobellos', 'Peras', 'Miel'],
  ['Fermentación natural', 'Harinas orgánicas', 'Albahaca', 'Ricota', 'Eneldo', 'Rocoto', 'Bocconcinos'],
];

// Tarjetas del mural: archivos en public/img/mural/<n>.webp, armados en el cartoes.html que acompaña al proyecto (la guía
// dice dónde). La misma lista sirve al rastro del mouse y a la pila del celular.
export const MURAL = ['01', '02', '03', '04', '05', '06'];
export const cartao = (n) => `./img/mural/${n}.webp`;

export const produto = (id) => `./img/produtos/${id}.webp`;
export const miniatura = (id) => `./img/produtos/${id}-p.webp`;
export const peca = (nome) => `./img/pecas/${nome}.webp`;
