/* Modo de teste: ?teste=1. Mede tempo, passos, erros e onde a pessoa parou.
   Não guarda nome, telefone nem valor. O resultado fica no aparelho até a pessoa copiar. */
(function () {
  var K = "dds.teste", ligado = /[?&]teste=1/.test(location.search), s = null, ouvir = [];
  try { s = JSON.parse(sessionStorage.getItem(K)); } catch (e) {}
  if (ligado && !s) s = { inicio: 0, passos: [], erros: {}, marcos: {}, fim: "" };
  function salvar() { try { sessionStorage.setItem(K, JSON.stringify(s)); } catch (e) {} }
  function seg() { return Math.round((Date.now() - s.inicio) / 1000); }
  function tempo(n) { return n == null ? "não chegou" : Math.floor(n / 60) + " min " + n % 60 + " s"; }
  window.DS_TESTE = {
    ligado: function () { return !!s; }, comecou: function () { return !!(s && s.inicio); }, acabou: function () { return !!(s && s.fim); }, quando: function (f) { ouvir.push(f); },
    comecar: function () { s.inicio = Date.now(); salvar(); },
    evento: function (tipo, nome) {
      if (!s || !s.inicio || s.fim) return;
      if (tipo === "tela") { if (s.passos.length < 200) s.passos.push([seg(), nome]); }
      if (tipo === "erro") s.erros[nome] = (s.erros[nome] || 0) + 1;
      if (tipo === "marco" && s.marcos[nome] == null) { s.marcos[nome] = seg(); if (nome === "achou") { s.fim = "terminou"; } }
      salvar(); if (s.fim) ouvir.forEach(function (f) { f(); });
    },
    desistir: function () { s.fim = "parou"; salvar(); }, limpar: function () { s = null; try { sessionStorage.removeItem(K); } catch (e) {} },
    relatorio: function () {
      var u = s.passos[s.passos.length - 1], e = Object.keys(s.erros);
      return ["Teste do Dono do Serviço", "Resultado: " + (s.fim === "terminou" ? "terminou sozinho" : "parou antes do fim"), "Montou o orçamento: " + tempo(s.marcos.montou), "Mandou: " + tempo(s.marcos.mandou), "Achou de novo: " + tempo(s.marcos.achou), "Telas abertas: " + s.passos.length, "Última tela: " + (u ? u[1] : "nenhuma"), "Avisos de erro: " + (e.length ? e.map(function (k) { return k + " (" + s.erros[k] + ")"; }).join(", ") : "nenhum"), "Caminho: " + s.passos.map(function (p) { return p[1]; }).join(" > "), "Tela do aparelho: " + innerWidth + "x" + innerHeight].join("\n");
    }
  };
})();
