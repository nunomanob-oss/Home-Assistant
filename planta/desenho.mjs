// Desenha a planta de config/house.json em SVG isométrico, vista de sudeste.
import { arestas, profundidade, volumeParaPoligono } from "./geometria.mjs";

const ESCALA = 80; // píxeis por metro
const COS30 = Math.sqrt(3) / 2;
const MARGEM = 60;
const FUNDO = "#0b0f14";
const ACENTO = "#38d9f5";
const TEXTO = "#e6edf3";

// Cor do topo de cada material. As faces laterais são escurecidas a partir dela.
const CORES = {
  parede: "#8796a6",
  movel: "#4a5666",
  tecido: "#3d4c66",
  almofada: "#8b9bb3",
  manta: "#52688c",
  bancada: "#5d6875",
  louca: "#b4c0cc",
  pedra: "#59525a",
  ecra: "#10161e",
  porta: "#6d7f92",
};

export function projetar([x, y, z = 0]) {
  if (![x, y, z].every(Number.isFinite)) {
    throw new Error(`Medida inválida (${x}, ${y}, ${z}): tem de ser um número`);
  }
  return [(x - y) * COS30 * ESCALA, ((x + y) / 2 - z) * ESCALA];
}

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const atributos = (obj) =>
  Object.entries(obj)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ` ${k}="${escapar(v)}"`)
    .join("");

const pontos = (vertices) =>
  vertices.map((v) => projetar(v).map((n) => n.toFixed(1)).join(",")).join(" ");

const poligono = (vertices, attrs) => `<polygon points="${pontos(vertices)}"${atributos(attrs)}/>`;

function escurecer(hex, fator) {
  const canais = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * fator));
  return `#${canais.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/** Faces visíveis de um prisma: as laterais viradas para o observador e o topo. */
function prisma({ pegada, base = 0, altura, cor, opacidade }) {
  if (!Object.hasOwn(CORES, cor)) throw new Error(`Cor desconhecida: ${cor}`);
  const topo = base + altura;
  const faces = arestas(pegada)
    .filter(({ n }) => n[0] + n[1] > 1e-6)
    .map(({ a, b, n }) => {
      // As faces viradas a sul recebem mais luz do que as viradas a este.
      const tom = escurecer(CORES[cor], 0.42 + 0.22 * Math.max(0, n[1]));
      return poligono([[...a, base], [...b, base], [...b, topo], [...a, topo]], { fill: tom, stroke: tom });
    });
  faces.push(
    poligono(pegada.map((p) => [...p, topo]), { fill: CORES[cor], stroke: cor === "parede" ? CORES.parede : escurecer(CORES[cor], 1.15) }),
  );
  return opacidade ? `<g${atributos({ opacity: opacidade })}>${faces.join("")}</g>` : faces.join("");
}

const paraVolume = (v) => ({ ...v, pegada: volumeParaPoligono(v), cor: v.cor ?? "movel" });

/** Encontra a única parede retangular que contém o vão. */
function paredeDoVao(retangulos, vao) {
  const eixo = vao.de[0] === vao.ate[0] ? 1 : 0; // 1: parede norte-sul, 0: parede este-oeste
  const [ini, fim] = [vao.de[eixo], vao.ate[eixo]].sort((a, b) => a - b);
  const linha = vao.de[1 - eixo];
  const candidatas = retangulos.filter(
    ({ ret: r }) =>
      r[1 - eixo] <= linha && linha <= r[3 - eixo] && r[eixo] <= ini && fim <= r[eixo + 2],
  );
  if (candidatas.length !== 1) {
    throw new Error(`${vao.divisao.nome}: o vão ${vao.nome ?? "da janela"} não assenta numa só parede`);
  }
  return { parede: candidatas[0], eixo, ini, fim };
}

/** Separa as paredes em troços cheios e vãos (portas e janelas). */
export function cortarParedes(casa) {
  const retangulos = casa.paredes.filter((p) => p.ret).map(({ ret }) => ({ ret, cortes: [] }));
  const cheias = casa.paredes.filter((p) => !p.ret).map(volumeParaPoligono);
  const vaos = [];
  for (const divisao of casa.divisoes) {
    const deTipo = (lista, tipo) => (lista ?? []).map((v) => ({ ...v, tipo, divisao }));
    for (const vao of [...deTipo(divisao.portas, "porta"), ...deTipo(divisao.janelas, "janela")]) {
      const { parede, ...corte } = paredeDoVao(retangulos, vao);
      parede.cortes.push({ ...corte, vao });
    }
  }
  for (const { ret, cortes } of retangulos) {
    if (cortes.length === 0) {
      cheias.push(volumeParaPoligono({ ret }));
      continue;
    }
    const { eixo } = cortes[0];
    const troco = (a, b) => {
      const r = [...ret];
      r[eixo] = a;
      r[eixo + 2] = b;
      return volumeParaPoligono({ ret: r });
    };
    let posicao = ret[eixo];
    for (const { ini, fim, vao } of cortes.sort((a, b) => a.ini - b.ini)) {
      if (ini < posicao) throw new Error(`${vao.divisao.nome}: vãos sobrepostos na mesma parede`);
      if (ini > posicao) cheias.push(troco(posicao, ini));
      vaos.push({ ...vao, eixo, pegada: troco(ini, fim) });
      posicao = fim;
    }
    if (posicao < ret[eixo + 2]) cheias.push(troco(posicao, ret[eixo + 2]));
  }
  return { cheias, vaos };
}

/** Ordena itens com `pegada` convexa de trás para a frente (ordenação topológica). */
export function ordenar(itens) {
  const tapados = itens.map(() => []);
  const porPintar = itens.map(() => 0);
  itens.forEach((a, i) => {
    for (let j = i + 1; j < itens.length; j++) {
      let ordem;
      try {
        ordem = profundidade(a.pegada, itens[j].pegada);
      } catch (erro) {
        throw new Error(`${erro.message}: ${a.nome} e ${itens[j].nome}`);
      }
      if (ordem === 0) continue;
      const [tras, frente] = ordem < 0 ? [i, j] : [j, i];
      tapados[tras].push(frente);
      porPintar[frente]++;
    }
  });
  const prontos = itens.flatMap((_, i) => (porPintar[i] === 0 ? [i] : []));
  const saida = [];
  while (prontos.length) {
    const i = prontos.shift();
    saida.push(itens[i]);
    for (const j of tapados[i]) if (--porPintar[j] === 0) prontos.push(j);
  }
  if (saida.length !== itens.length) throw new Error("Não há ordem de pintura possível");
  return saida;
}

function itemJanela(vao, { alturaCorte, alturaPeitoril }) {
  const { eixo, pegada } = vao;
  const [[x0, y0], , [x1, y1]] = pegada;
  const meio = [(x0 + x1) / 2, (y0 + y1) / 2];
  const linha = eixo === 1 ? [[meio[0], y0], [meio[0], y1]] : [[x0, meio[1]], [x1, meio[1]]];
  const vidro = [
    ...linha.map((p) => [...p, alturaPeitoril]),
    ...[...linha].reverse().map((p) => [...p, alturaCorte]),
  ];
  return {
    nome: `janela de ${vao.divisao.nome}`,
    pegada,
    svg:
      `<g class="janela"${atributos({ "data-divisao": vao.divisao.id, "data-persiana": vao.persiana })}>` +
      prisma({ pegada, altura: alturaPeitoril, cor: "parede" }) +
      poligono(vidro, { fill: ACENTO, "fill-opacity": 0.28, stroke: ACENTO, "stroke-width": 1.5 }) +
      "</g>",
  };
}

function itemPorta(vao, { alturaCorte }) {
  const pegada = volumeParaPoligono(vao.folha);
  return {
    nome: `porta ${vao.nome}`,
    pegada,
    svg:
      `<g class="porta"${atributos({ "data-divisao": vao.divisao.id })}><title>${escapar(vao.nome)}</title>` +
      prisma({ pegada, altura: alturaCorte * 0.95, cor: "porta", opacidade: 0.75 }) +
      "</g>",
  };
}

function itemMovel(movel, divisao) {
  const volumes = movel.volumes.map(paraVolume);
  const niveis = [...new Set(volumes.map((v) => v.base ?? 0))].sort((a, b) => a - b);
  const ordenados = niveis.flatMap((base) => ordenar(volumes.filter((v) => (v.base ?? 0) === base)));
  return {
    nome: movel.nome,
    pegada: volumes[0].pegada,
    noChao: volumes.every((v) => v.altura === 0),
    svg:
      `<g class="movel"${atributos({ "data-divisao": divisao.id })}><title>${escapar(movel.nome)}</title>` +
      ordenados.map(prisma).join("") +
      "</g>",
  };
}

function etiqueta({ nome, etiqueta: posicao }) {
  const [x, y] = projetar(posicao).map((n) => n.toFixed(1));
  return `<text x="${x}" y="${y}">${escapar(nome)}</text>`;
}

function limites(casa, altura) {
  const cantos = casa.paredes
    .flatMap(volumeParaPoligono)
    .concat(casa.divisoes.flatMap((d) => (d.portas ?? []).flatMap((p) => volumeParaPoligono(p.folha))))
    .flatMap((p) => [projetar(p), projetar([...p, altura])]);
  const [xs, ys] = [0, 1].map((k) => cantos.map((c) => c[k]));
  const x = Math.floor(Math.min(...xs) - MARGEM);
  const y = Math.floor(Math.min(...ys) - MARGEM);
  return { x, y, l: Math.ceil(Math.max(...xs) + MARGEM - x), a: Math.ceil(Math.max(...ys) + MARGEM - y) };
}

function desenharChao(divisao) {
  return (
    `<g${atributos({ id: `divisao-${divisao.id}` })} class="divisao">` +
    poligono(divisao.poligono, { class: "chao", fill: "#223142" }) +
    poligono(divisao.poligono, { fill: "url(#planta-grelha)", "pointer-events": "none" }) +
    "</g>"
  );
}

function definicoes() {
  const eixos = [COS30, 0.5, -COS30, 0.5].map((n) => n.toFixed(4)).join(" ");
  const passo = ESCALA / 2; // grelha de meio metro
  return [
    "<defs>",
    `<pattern id="planta-grelha" width="${passo}" height="${passo}" patternUnits="userSpaceOnUse" patternTransform="matrix(${eixos} 0 0)"><path d="M${passo} 0H0V${passo}" fill="none" stroke="${ACENTO}" stroke-opacity="0.2"/></pattern>`,
    `<radialGradient id="planta-fundo"><stop offset="0" stop-color="#16202c"/><stop offset="1" stop-color="${FUNDO}"/></radialGradient>`,
    "</defs>",
  ];
}

/** Devolve o SVG completo. Cada divisão é um grupo com id "divisao-<id>". */
export function desenharPlanta(casa, { mobilia = true } = {}) {
  const { cheias, vaos } = cortarParedes(casa);
  const altura = casa.desenho.alturaCorte;
  const moveis = mobilia ? casa.divisoes.flatMap((d) => (d.mobilia ?? []).map((m) => itemMovel(m, d))) : [];
  const volumes = [
    ...cheias.map((pegada, i) => ({
      nome: `parede ${i}`,
      pegada,
      svg: `<g class="parede">${prisma({ pegada, altura, cor: "parede" })}</g>`,
    })),
    ...vaos.map((v) => (v.tipo === "porta" ? itemPorta(v, casa.desenho) : itemJanela(v, casa.desenho))),
    ...moveis.filter((m) => !m.noChao),
  ];
  const soleiras = vaos.filter((v) => v.tipo === "porta").map((v) => poligono(v.pegada, { fill: "#2c3d50" }));
  const { x, y, l, a } = limites(casa, altura);

  return `${[
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${l} ${a}" role="img" aria-label="Planta 3D da casa">`,
    ...definicoes(),
    `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="url(#planta-fundo)"/>`,
    '<g id="planta-chao">',
    ...casa.divisoes.map(desenharChao),
    ...soleiras,
    ...moveis.filter((m) => m.noChao).map((m) => m.svg),
    "</g>",
    '<g id="planta-volumes" stroke-linejoin="round">',
    ...ordenar(volumes).map((i) => i.svg),
    "</g>",
    `<g id="planta-etiquetas" fill="${TEXTO}" stroke="${FUNDO}" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-family="system-ui, sans-serif" font-size="19" font-weight="600" text-anchor="middle" pointer-events="none">`,
    ...casa.divisoes.map(etiqueta),
    "</g>",
    "</svg>",
  ].join("\n")}\n`;
}
