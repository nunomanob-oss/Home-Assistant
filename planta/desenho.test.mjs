import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { profundidade } from "./geometria.mjs";
import { cortarParedes, desenharPlanta, ordenar, projetar } from "./desenho.mjs";

const ler = (caminho) => readFileSync(new URL(caminho, import.meta.url), "utf8");
const casa = JSON.parse(ler("../config/house.json"));
const copia = () => structuredClone(casa);
const contar = (texto, regex) => [...texto.matchAll(regex)].length;

test("projeção isométrica: os três eixos têm a mesma escala", () => {
  const [ox, oy] = projetar([0, 0, 0]);
  const escala = (p) => {
    const [x, y] = projetar(p);
    return Math.hypot(x - ox, y - oy);
  };
  assert.ok(Math.abs(escala([1, 0, 0]) - escala([0, 0, 1])) < 1e-9);
  assert.ok(Math.abs(escala([0, 1, 0]) - escala([0, 0, 1])) < 1e-9);
});

test("profundidade: o que está a sudeste fica à frente", () => {
  const quadrado = (x, y) => [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  assert.equal(profundidade(quadrado(0, 0), quadrado(1, 0)), -1);
  assert.equal(profundidade(quadrado(0, 1), quadrado(0, 0)), 1);
  // Lado a lado no ecrã: nenhum tapa o outro, qualquer que seja a ordem.
  assert.equal(profundidade(quadrado(0, 2), quadrado(1, 0)), 0);
  assert.equal(profundidade(quadrado(1, 0), quadrado(0, 2)), 0);
  assert.throws(() => profundidade(quadrado(0, 0), quadrado(0.5, 0.5)), /sobrepostos/);
});

test("ordenar: pinta de trás para a frente, seja qual for a ordem de entrada", () => {
  const caixa = (nome, x, y) => ({ nome, pegada: [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]] });
  const itens = [caixa("c", 2, 2), caixa("a", 0, 0), caixa("b", 1, 1)];
  assert.deepEqual(ordenar(itens).map((i) => i.nome), ["a", "b", "c"]);
});

test("cada porta e janela abre exatamente um vão nas paredes", () => {
  const { vaos } = cortarParedes(casa);
  const esperados = casa.divisoes.flatMap((d) => [...d.portas, ...d.janelas]).length;
  assert.equal(vaos.length, esperados);
});

test("um vão fora das paredes dá erro claro", () => {
  const c = copia();
  c.divisoes[0].janelas[0] = { de: [1, 1], ate: [1, 2] };
  assert.throws(() => cortarParedes(c), /Quarto 1.*parede/);
});

test("vãos sobrepostos na mesma parede dão erro claro", () => {
  const c = copia();
  c.divisoes[0].janelas.push({ de: [0, 1], ate: [0, 2.5] });
  assert.throws(() => cortarParedes(c), /sobrepostos/);
});

test("o SVG tem uma zona por divisão, todas as portas, janelas e móveis", () => {
  const svg = desenharPlanta(casa);
  for (const d of casa.divisoes) {
    assert.equal(contar(svg, new RegExp(`id="divisao-${d.id}"`, "g")), 1);
    assert.ok(svg.includes(`>${d.nome}</text>`));
  }
  const total = (campo) => casa.divisoes.flatMap((d) => d[campo]).length;
  assert.equal(contar(svg, /class="porta"/g), total("portas"));
  assert.equal(contar(svg, /class="janela"/g), total("janelas"));
  assert.equal(contar(svg, /class="movel"/g), total("mobilia"));
  assert.equal(contar(svg, /data-persiana="cover\./g), 5);
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
});

test("a mobília pode ficar de fora", () => {
  assert.equal(contar(desenharPlanta(casa, { mobilia: false }), /class="movel"/g), 0);
});

test("os textos da configuração são escapados", () => {
  const c = copia();
  c.divisoes[0].nome = `<script>alert("x")</script>`;
  c.divisoes[0].id = `q" onload="x`;
  c.divisoes[0].mobilia[0].volumes[0].opacidade = `1"><script>x</script>`;
  const svg = desenharPlanta(c);
  assert.ok(!svg.includes("<script"));
  assert.ok(!svg.includes(`" onload="`));
});

test("medidas e cores inválidas são recusadas", () => {
  const medida = copia();
  medida.divisoes[0].poligono[0] = ["0", 0];
  assert.throws(() => desenharPlanta(medida), /número/);
  const semAltura = copia();
  delete semAltura.desenho.alturaCorte;
  assert.throws(() => desenharPlanta(semAltura), /número/);
  const cor = copia();
  cor.divisoes[0].mobilia[0].volumes[0].cor = "xpto";
  assert.throws(() => desenharPlanta(cor), /xpto/);
});

test("docs/planta-3d.svg está atualizado com config/house.json", () => {
  assert.equal(ler("../docs/planta-3d.svg"), desenharPlanta(casa));
});
