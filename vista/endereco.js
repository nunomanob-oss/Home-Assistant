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
