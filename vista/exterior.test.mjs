import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// A página abre também a partir do disco (file://), onde os módulos não funcionam:
// por isso o ficheiro é um script normal, carregado aqui num contexto isolado.
const contexto = vm.createContext({ URL });
vm.runInContext(readFileSync(new URL("./endereco.js", import.meta.url), "utf8"), contexto);
const { enderecoDoMapa, motivoDaRecusa } = contexto;

const BOM = "https://www.google.com/maps/embed?pb=!4v1!6m8!1m7";
const iframe = (src) => `<iframe src="${src}" width="600" height="450" style="border:0;" allowfullscreen=""></iframe>`;

test("aceita o código HTML copiado do Google Maps", () => {
  assert.equal(enderecoDoMapa(iframe(BOM)), BOM);
});

test("aceita só o endereço, com espaços à volta", () => {
  assert.equal(enderecoDoMapa(`  ${BOM}\n`), BOM);
});

test("descodifica &amp; no código HTML", () => {
  assert.equal(enderecoDoMapa(iframe(`${BOM}&amp;hl=pt`)), `${BOM}&hl=pt`);
});

for (const [nome, texto] of [
  ["vazio", ""],
  ["texto solto", "a minha casa"],
  ["link normal do Google Maps", "https://www.google.com/maps/place/Lisboa"],
  ["outro site", iframe("https://exemplo.pt/maps/embed?pb=x")],
  ["domínio parecido", "https://www.google.com.exemplo.pt/maps/embed?pb=x"],
  ["utilizador no endereço", "https://www.google.com@exemplo.pt/maps/embed?pb=x"],
  ["porta diferente", "https://www.google.com:8443/maps/embed?pb=x"],
  ["http", "http://www.google.com/maps/embed?pb=x"],
  ["javascript", iframe("javascript:alert(1)")],
  ["sem mapa", "https://www.google.com/maps/embed"],
]) {
  test(`recusa: ${nome}`, () => assert.equal(enderecoDoMapa(texto), null));
}

for (const link of [
  "https://www.google.com/maps/place/Torre+de+Bel%C3%A9m/@38.69,-9.21,17z",
  " https://www.google.pt/maps/@38.69,-9.21,3a,75y/data=x\n",
  "google.com/maps/place/Lisboa",
  "https://maps.google.com/?q=Lisboa",
  "https://maps.app.goo.gl/abc123",
]) {
  test(`explica o engano com um link normal: ${link.trim().slice(0, 40)}`, () => {
    assert.equal(enderecoDoMapa(link), null);
    assert.match(motivoDaRecusa(link), /link normal.*Partilhar.*Incorporar um mapa.*Copiar HTML/);
    assert.ok(!motivoDaRecusa(link).includes("Lisboa"), "não repete o link, que revela a morada");
  });
}

test("outros textos recebem a mensagem geral", () => {
  for (const texto of ["", "a minha casa", "https://exemplo.pt/maps/place/x", "https://google.com.exemplo.pt/maps"]) {
    assert.doesNotMatch(motivoDaRecusa(texto), /link normal/);
    assert.match(motivoDaRecusa(texto), /<iframe/);
  }
});
