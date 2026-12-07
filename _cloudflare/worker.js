// ADR-122: roda só quando nenhum arquivo do site bate com o caminho pedido (html_handling "none").
// ADR-133: o _headers não vale para respostas do Worker; o HSTS entra aqui.
const achou = (r) => r.status === 200 || r.status === 304;
const HSTS = "max-age=31536000";
const seguro = (r, status) => {
  const h = new Headers(r.headers);
  h.set("Strict-Transport-Security", HSTS);
  return new Response(r.body, {status: status ?? r.status, statusText: status ? "" : r.statusText, headers: h});
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const caminho = url.pathname;
    const arquivo = (p) => env.ASSETS.fetch(new Request(new URL(p, url), request));
    if (caminho.endsWith("/")) {
      const r = await arquivo(caminho + "index.html");
      if (achou(r)) return seguro(r);
    } else if (!caminho.slice(caminho.lastIndexOf("/") + 1).includes(".")) {
      const pasta = await arquivo(caminho + "/index.html");
      if (achou(pasta)) return seguro(Response.redirect(new URL(caminho + "/" + url.search, url).toString(), 301));
      const html = await arquivo(caminho + ".html");
      if (achou(html)) return seguro(html);
    }
    const nf = await arquivo("/404.html");
    return seguro(new Response(request.method === "HEAD" ? null : nf.body, {headers: nf.headers}), 404);
  },
};
