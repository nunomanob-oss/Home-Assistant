import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { area, contemPonto, separados, volumeParaPoligono } from "./geometria.mjs";

const casa = JSON.parse(readFileSync(new URL("../config/house.json", import.meta.url), "utf8"));

// Áreas indicadas pelo magicplan (m²).
const AREAS = {
  quarto1: 12.17,
  sala: 12.69,
  corredor: 3.03,
  quarto2: 5.66,
  quarto3: 5.81,
  wc: 4.19,
  cozinha: 9.97,
  lavandaria: 7.05,
};
const TOTAL = 60.53;

const comprimento = ({ de, ate }) => Math.hypot(ate[0] - de[0], ate[1] - de[1]);
const divisao = (id) => casa.divisoes.find((d) => d.id === id);
const perto = (a, b, tolerancia, texto) =>
  assert.ok(Math.abs(a - b) <= tolerancia, `${texto}: ${a.toFixed(3)} em vez de ${b}`);

test("area: retângulo, triângulo e sentido dos vértices", () => {
  assert.equal(area([[0, 0], [2, 0], [2, 3], [0, 3]]), 6);
  assert.equal(area([[0, 3], [2, 3], [2, 0], [0, 0]]), 6);
  assert.equal(area([[0, 0], [4, 0], [0, 3]]), 6);
});

test("as divisões são as oito do magicplan", () => {
  assert.deepEqual(casa.divisoes.map((d) => d.id).sort(), Object.keys(AREAS).sort());
});

for (const [id, esperada] of Object.entries(AREAS)) {
  test(`área de ${id} = ${esperada} m²`, () => {
    perto(area(divisao(id).poligono), esperada, 0.05, id);
  });
}

test(`área total = ${TOTAL} m²`, () => {
  const total = casa.divisoes.reduce((soma, d) => soma + area(d.poligono), 0);
  perto(total, TOTAL, 0.1, "total");
});

test("cotas da lavandaria (4.59, 0.63 e 2.15 m)", () => {
  const p = divisao("lavandaria").poligono;
  const lados = p.map((a, i) => comprimento({ de: a, ate: p[(i + 1) % p.length] }));
  for (const cota of [4.59, 0.63, 2.15]) {
    assert.ok(lados.some((l) => Math.abs(l - cota) <= 0.03), `falta um lado com ${cota} m`);
  }
});

test("larguras das janelas cotadas na planta", () => {
  const cotas = { quarto1: 1.26, sala: 1.5, wc: 0.6, cozinha: 1.5, lavandaria: 1.1 };
  for (const [id, largura] of Object.entries(cotas)) {
    perto(comprimento(divisao(id).janelas[0]), largura, 0.01, `janela de ${id}`);
  }
});

test("há nove portas, com as larguras da planta", () => {
  const portas = casa.divisoes.flatMap((d) => d.portas ?? []);
  assert.equal(portas.length, 9);
  const larguras = portas.map((p) => comprimento(p).toFixed(2)).sort();
  assert.deepEqual(larguras, ["0.71", "0.75", "0.80", "0.80", "0.80", "0.80", "0.80", "0.80", "0.85"]);
});

test("os dispositivos ficam dentro da sua divisão", () => {
  for (const d of casa.divisoes) {
    for (const { entidade, x, y } of d.dispositivos) {
      assert.ok(contemPonto(d.poligono, [x, y]), `${entidade} está fora de ${d.nome}`);
    }
  }
});

test("a mobília fica dentro da sua divisão (exceto a embutida)", () => {
  for (const d of casa.divisoes) {
    for (const movel of (d.mobilia ?? []).filter((m) => !m.embutida)) {
      const p = volumeParaPoligono(movel.volumes[0]);
      const c = [0, 1].map((k) => p.reduce((s, v) => s + v[k], 0) / p.length);
      for (const v of p) {
        // Encolhe 1 % para aceitar móveis encostados à parede.
        const dentro = v.map((n, k) => c[k] + (n - c[k]) * 0.99);
        assert.ok(contemPonto(d.poligono, dentro), `${movel.nome} sai de ${d.nome}`);
      }
    }
  }
});

test("as paredes não se sobrepõem", () => {
  const ps = casa.paredes.map(volumeParaPoligono);
  ps.forEach((a, i) =>
    ps.slice(i + 1).forEach((b, j) => {
      assert.ok(separados(a, b), `paredes ${i} e ${i + 1 + j} sobrepostas`);
    }),
  );
});
