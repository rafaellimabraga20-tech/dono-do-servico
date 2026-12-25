/* Conta do orçamento. Não sabe o que é elétrica, nem o que é tela.
   Dinheiro sempre em centavos inteiros; quantidade em milésimos inteiros. */
(function (raiz) {
  var MAX = 99999999; // R$ 999.999,99

  // Aceita 18 | 18,5 | 18.50 | 1.234,56 | R$ 18,00. Vazio devolve null.
  function lerNumero(texto, casas) {
    var t = String(texto == null ? "" : texto).replace(/[^\d.,]/g, "");
    if (!/\d/.test(t)) return null;
    var v = t.lastIndexOf(","), p = t.lastIndexOf("."), sep = -1;
    if (v > -1) sep = v;
    else if (p > -1 && !(t.length - p === 4 && t.indexOf(".") > 0) && t.indexOf(".") === p) sep = p;
    var int = (sep > -1 ? t.slice(0, sep) : t).replace(/\D/g, "") || "0";
    var dec = sep > -1 ? t.slice(sep + 1).replace(/\D/g, "") : "";
    dec = (dec + "0000000").slice(0, casas + 1);
    var n = Number(int) * Math.pow(10, casas) + Number(dec.slice(0, casas)) + (Number(dec[casas]) >= 5 ? 1 : 0);
    return Math.min(n, MAX);
  }
  function lerReais(t) { return lerNumero(t, 2); }
  function lerQtd(t) { return lerNumero(t, 3); }

  function reais(c) {
    var s = String(Math.abs(Math.round(c || 0))).padStart(3, "0");
    return "R$ " + s.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + s.slice(-2);
  }
  function campoReais(c) { return c == null ? "" : reais(c).slice(3); }
  function qtd(m) {
    if (m == null) return "";
    var s = String(m).padStart(4, "0"), d = s.slice(-3).replace(/0+$/, "");
    return s.slice(0, -3) + (d ? "," + d : "");
  }

  // Quem fornece cada material: "cliente" ou vazio (o profissional, como sempre foi).
  // O que é do cliente aparece na proposta, mas nunca entra em conta nenhuma.
  function doCliente(i) { return i.quem === "cliente"; }
  function meus(o) { return validos(o).filter(function (i) { return !doCliente(i); }); }
  function dele(o) { return validos(o).filter(doCliente); }
  function subtotal(item) {
    if (doCliente(item)) return 0;
    var q = lerQtd(item.qtd), p = lerReais(item.preco);
    return q == null || p == null ? 0 : Math.round(q * p / 1000);
  }
  // Quanto sobra no material: preço cobrado menos o que o dono pagou. Só itens com custo anotado entram.
  function sobra(o) {
    return o.itens.reduce(function (s, i) { var c = lerReais(i.custo); return doCliente(i) || c == null || lerReais(i.preco) == null ? s : { tem: true, valor: s.valor + subtotal(i) - Math.round((lerQtd(i.qtd) || 0) * c / 1000) }; }, { tem: false, valor: 0 });
  }
  // O que fica com o dono: mão de obra, mais a sobra do material, menos os gastos do serviço.
  // Material sem custo anotado conta como se tivesse custado o preço cobrado, para nunca prometer lucro a mais.
  function bolso(o) {
    var g = (o.gastos || []).reduce(function (s, x) { return s + x.valor; }, 0);
    return { gastos: g, semCusto: meus(o).filter(function (i) { return lerReais(i.custo) == null; }).length, valor: totais(o).maoDeObra + sobra(o).valor - g };
  }
  function ola(o) { return "Oi" + (o.cliente.trim() ? ", " + o.cliente.trim() : "") + "! Tudo bem?"; }
  function doServico(o) { return o.servico.trim() ? " de " + o.servico.trim().toLowerCase() : ""; }
  function textoLembrar(o) { return ola(o) + "\n\nConseguiu ver o orçamento" + doServico(o) + "? Ficou em " + reais(totais(o).total) + ".\n\nSe tiver dúvida ou quiser mudar alguma coisa, me fale por aqui." + (o.empresa.trim() ? "\n\n" + o.empresa.trim() : ""); }
  function textoPedir(o, link) { return ola(o) + "\n\nPara eu fazer a nota do serviço" + doServico(o) + ", preencha os seus dados neste link. É rápido:\n" + link + "\n\nNo fim, toque em Mandar pelo WhatsApp." + (o.empresa.trim() ? "\n\n" + o.empresa.trim() : ""); }
  function textoCobrar(o, falta, pix) { var t = totais(o).total; return ola(o) + "\n\nPassando para combinar o pagamento do serviço" + doServico(o) + ". Falta " + reais(falta) + (falta < t ? " do total de " + reais(t) : "") + "." + (String(pix || "").trim() ? "\n\nMinha chave Pix: " + pix.trim() : "") + "\n\nSe já pagou, me avise para eu anotar. Obrigado!" + (o.empresa.trim() ? "\n\n" + o.empresa.trim() : ""); }
  function entrada(o) { return Math.min(lerReais(o.sinal) || 0, totais(o).total); }
  // Escolher "por conta do cliente" já é preencher: sem o nome, o aplicativo avisa em vez de sumir com o item.
  function vazio(item) { return !doCliente(item) && !String(item.nome || "").trim() && lerReais(item.preco) == null; }
  function totais(o) {
    var mat = o.itens.reduce(function (s, i) { return s + subtotal(i); }, 0);
    var mao = lerReais(o.maoDeObra) || 0;
    return { material: mat, maoDeObra: mao, total: mat + mao };
  }
  // O que falta para virar proposta. Linha toda vazia é ignorada.
  function pendencias(o) {
    var f = [];
    o.itens.forEach(function (i) {
      if (vazio(i)) return;
      if (!String(i.nome || "").trim()) f.push({ id: i.id, campo: "nome", msg: "Escreva o nome do material." });
      if (!lerQtd(i.qtd)) f.push({ id: i.id, campo: "qtd", msg: "Coloque a quantidade." });
      if (!doCliente(i) && lerReais(i.preco) == null) f.push({ id: i.id, campo: "preco", msg: "Coloque o preço." });
    });
    if (!f.length && totais(o).total === 0) f.push({ campo: "maoDeObra", msg: "Coloque um material com preço ou a mão de obra." });
    return f;
  }
  function validos(o) { return o.itens.filter(function (i) { return !vazio(i); }); }

  function textoCompras(o) {
    var l = meus(o).filter(function (i) { return String(i.nome || "").trim(); }).map(function (i) {
      return "- " + (qtd(lerQtd(i.qtd)) || "?") + " " + i.un + " · " + i.nome.trim();
    });
    return l.length ? "Lista de material\n" + l.join("\n") : "";
  }
  // Com material do cliente na lista, o recado pronto e genérico não se repete na proposta: quem lê poderia achar que tudo é com ele.
  var RECADO = "Material por conta do cliente.";
  function repete(o) { return dele(o).length > 0 && o.obs.indexOf(RECADO) >= 0; }
  function recado(o) { return (dele(o).length ? o.obs.split("\n").filter(function (x) { return x.trim() !== RECADO; }).join("\n") : o.obs).trim(); }
  function textoWhats(o) {
    var t = totais(o), l = [], m = meus(o), d = dele(o), linha = function (i) { return "- " + qtd(lerQtd(i.qtd)) + " " + i.un + " · " + i.nome.trim(); };
    l.push("Olá" + (o.cliente.trim() ? ", " + o.cliente.trim() : "") + "! Segue o orçamento" + (o.servico.trim() ? " de " + o.servico.trim().toLowerCase() : "") + ".");
    l.push("");
    if (o.detalhar && m.length && d.length) l.push("*Materiais fornecidos pelo profissional*");
    if (o.detalhar) m.forEach(function (i) { l.push(linha(i) + ": " + reais(subtotal(i))); });
    if (t.material) l.push((o.detalhar ? "Soma do material: " : d.length ? "Materiais fornecidos pelo profissional: " : "Material: ") + reais(t.material));
    if (d.length) { if (m.length) l.push(""); l.push("*Materiais por conta do cliente*"); d.forEach(function (i) { l.push(linha(i)); }); l.push(""); }
    if (t.maoDeObra) l.push("Mão de obra: " + reais(t.maoDeObra));
    l.push("*Total: " + reais(t.total) + "*");
    var e = entrada(o); if (e) l.push("Entrada: " + reais(e), "No fim do serviço: " + reais(t.total - e));
    if (recado(o)) l.push("", recado(o));
    if (o.empresa.trim()) l.push("", o.empresa.trim());
    return l.join("\n");
  }
  var api = { lerReais: lerReais, lerQtd: lerQtd, reais: reais, campoReais: campoReais, qtd: qtd, subtotal: subtotal, totais: totais, sobra: sobra, bolso: bolso, textoLembrar: textoLembrar, textoPedir: textoPedir, textoCobrar: textoCobrar, entrada: entrada, pendencias: pendencias, validos: validos, doCliente: doCliente, meus: meus, dele: dele, RECADO: RECADO, repete: repete, recado: recado, textoCompras: textoCompras, textoWhats: textoWhats };
  if (typeof module !== "undefined") module.exports = api; else raiz.DS_CONTA = api;
})(this);
