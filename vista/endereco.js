/**
 * Lê o que foi colado do Google Maps ("Incorporar um mapa") e devolve o endereço
 * do mapa, ou null se não for um endereço de incorporação do Google Maps.
 */
function enderecoDoMapa(colado) {
  const noIframe = /<iframe[^>]*\ssrc="([^"]+)"/i.exec(colado);
  const texto = (noIframe ? noIframe[1].replaceAll("&amp;", "&") : colado).trim();
  let url;
  try {
    url = new URL(texto);
  } catch {
    return null;
  }
  const doGoogle = url.origin === "https://www.google.com" && url.pathname === "/maps/embed";
  return doGoogle && !url.username && url.searchParams.get("pb") ? url.href : null;
}

/** Explica porque é que o texto colado foi recusado e o que fazer a seguir. */
function motivoDaRecusa(colado) {
  const linkNormal =
    /^(https?:\/\/)?((www\.)?google\.(com|pt)\/maps|maps\.google\.(com|pt)|maps\.app\.goo\.gl|goo\.gl\/maps)([/?#]|$)/i;
  if (linkNormal.test(colado.trim())) {
    return "Colaste o link normal do Google Maps, que não pode ser mostrado aqui. Nessa página do mapa, escolhe «Partilhar», depois «Incorporar um mapa» e «Copiar HTML». Cola aqui o que copiaste.";
  }
  return "Isto não é o código do Google Maps. O código certo começa por <iframe e copia-se em «Incorporar um mapa».";
}
