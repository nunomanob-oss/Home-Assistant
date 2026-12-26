const CHAVE = "casa.exterior";
const el = (id) => document.getElementById(id);

// O armazenamento pode estar bloqueado (navegação privada): a vista funciona até fechar a página.
function ler() {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

function guardar(endereco) {
  try {
    localStorage.setItem(CHAVE, endereco);
  } catch {
    // Sem armazenamento, pede-se outra vez na próxima abertura.
  }
}

let atual = enderecoDoMapa(ler() ?? "");
let aConfigurar = !atual;
let dentro = false;

function mostrarMapa() {
  if (el("mapa").firstElementChild?.src === atual) return;
  const mapa = document.createElement("iframe");
  mapa.title = "Vista exterior da casa no Google Maps";
  mapa.src = atual;
  mapa.allowFullscreen = true;
  mapa.referrerPolicy = "strict-origin-when-cross-origin";
  mapa.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups");
  el("mapa").replaceChildren(mapa);
}

function atualizar() {
  if (!aConfigurar) mostrarMapa();
  el("mapa").hidden = aConfigurar;
  el("configurar").hidden = !aConfigurar;
  el("exterior").hidden = dentro;
  el("interior").hidden = !dentro;
  el("mudar").hidden = dentro || !atual;
  el("mudar").textContent = aConfigurar ? "Cancelar" : "Mudar imagem";
  el("alternar").textContent = dentro ? "Ver por fora" : "Entrar em casa";
}

el("configurar").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const endereco = enderecoDoMapa(el("codigo").value);
  if (!endereco) {
    el("erro").textContent = "Isto não é o código de incorporação do Google Maps. Copia o HTML em «Incorporar um mapa».";
    return;
  }
  el("erro").textContent = "";
  el("codigo").value = "";
  atual = endereco;
  aConfigurar = false;
  guardar(endereco);
  atualizar();
});

el("mudar").addEventListener("click", () => {
  aConfigurar = !aConfigurar;
  el("erro").textContent = "";
  atualizar();
});

el("alternar").addEventListener("click", () => {
  dentro = !dentro;
  atualizar();
});

atualizar();
