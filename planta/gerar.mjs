// Uso: node planta/gerar.mjs  (lê config/house.json e escreve docs/planta-3d.svg)
import { readFileSync, writeFileSync } from "node:fs";
import { desenharPlanta } from "./desenho.mjs";

const casa = JSON.parse(readFileSync(new URL("../config/house.json", import.meta.url), "utf8"));
const destino = new URL("../docs/planta-3d.svg", import.meta.url);
writeFileSync(destino, desenharPlanta(casa));
console.log("Planta escrita em docs/planta-3d.svg");
