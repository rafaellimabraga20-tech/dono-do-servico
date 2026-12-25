(function () {
  "use strict";
  var C = window.DS_CONTA, D = window.DS_DADOS, CAT = window.DS_CATALOGO, I = window.DS_ICONE, T = window.DS_TESTE, $ = function (i) { return document.getElementById(i); };
  var db = D.abrir(), rota = [], ultimoMandado = "", convite = null, diaVisto = D.dia(), mesVisto = D.dia().slice(0, 7);
  var ETAPA = { rascunho: "Ainda não mandou", enviado: "Esperando o cliente", recusado: "Cliente não quis", marcar: "Aceitou. Falta marcar o dia", marcado: "Dia marcado", receber: "Feito. Falta receber", concluido: "Feito e pago" };
  var UN = ["un", "m", "m²", "rolo", "caixa", "lata", "pacote", "barra", "kg", "par"];

  /* ---------- peças ---------- */
  function h(tag, at) {
    var e = document.createElement(tag); at = at || {};
    Object.keys(at).forEach(function (k) { var v = at[k]; if (v == null || v === false) return; if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else if (k === "valor") e.value = v; else e.setAttribute(k, v === true ? "" : v); });
    for (var i = 2; i < arguments.length; i++) por(e, arguments[i]); return e;
  }
  function por(e, f) { if (f == null || f === false) return; if (Array.isArray(f)) f.forEach(function (x) { por(e, x); }); else e.appendChild(typeof f === "object" ? f : document.createTextNode(f)); }
  function ic(n) { var t = document.createElement("template"); t.innerHTML = I.svg(n); return t.content.firstChild; }
  function bt(txt, icone, f, cl) { return typeof f === "string" ? h("a", { class: "bt " + (cl || ""), href: f }, icone && ic(icone), txt) : h("button", { type: "button", class: "bt " + (cl || ""), onclick: f }, icone && ic(icone), txt); }
  function link(txt, icone, f, cl) { return h("button", { type: "button", class: "txt " + (cl || ""), onclick: f }, icone && ic(icone), txt); }
  function bola(n) { return h("span", { class: "bola" }, ic(n)); }
  function guardar() { if (!D.guardar(db)) avisar("Este navegador não deixou guardar. Baixe uma cópia no Perfil."); }
  function ir(r) { if (location.hash === r) desenhar(); else location.hash = r; }
  function dataBr(d, longo) { if (!d) return ""; var p = d.split("-"), x = new Date(+p[0], p[1] - 1, +p[2]); if (d === D.dia()) return "Hoje"; if (d === D.dia(null, 1)) return "Amanhã"; if (d === D.dia(null, -1)) return "Ontem"; var s = x.toLocaleDateString("pt-BR", longo ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  function nomeCli(o) { var c = D.cliente(db, o.clienteId); return c ? c.nome : "Sem cliente"; }
  function total(o) { return C.totais(o).total; }
  function selo(o) { var e = D.etapa(o); return h("span", { class: "selo " + e }, ETAPA[e]); }
  var relogio;
  function avisar(t, desfazer) { clearTimeout(relogio); var a = $("aviso"); a.textContent = ""; a.appendChild(h("div", {}, h("span", {}, t), desfazer && h("button", { type: "button", onclick: function () { a.textContent = ""; desfazer(); } }, "Desfazer"))); relogio = setTimeout(function () { a.textContent = ""; }, desfazer ? 9000 : 4000); }
  function mudar(f, msg) { var antes = JSON.stringify(db); f(); guardar(); desenhar(true); if (msg) avisar(msg, function () { db = JSON.parse(antes); guardar(); desenhar(true); }); }
  function folha(titulo, corpo) {
    var volta = document.activeElement, d = h("dialog", { "aria-label": titulo }), fecha = function () { d.close(); };
    por(d, h("div", {}, h("div", { class: "cab" }, h("h2", { tabindex: "-1" }, titulo), h("button", { type: "button", class: "x", "aria-label": "Fechar", onclick: fecha }, ic("fechar"))), corpo(fecha)));
    d.addEventListener("click", function (e) { if (e.target === d) fecha(); }); d.addEventListener("close", function () { d.remove(); if (volta && volta.isConnected) volta.focus(); });
    document.body.appendChild(d); d.showModal(); return d;
  }
  function campo(rot, at, dica) { var i = h(at.linhas ? "textarea" : "input", Object.assign({ autocomplete: "off", rows: at.linhas }, at)); var l = h("label", {}, rot, dica && h("small", {}, " " + dica), i); l.campo = i; return l; }
  function erro(inp, msg) { var a = inp.closest("label") || inp.parentNode, p = a.querySelector(".erro") || a.appendChild(h("p", { class: "erro" })); p.id = p.id || "e" + D.id(); p.textContent = msg; inp.setAttribute("aria-invalid", "true"); inp.setAttribute("aria-describedby", p.id); T.evento("erro", msg); return inp; }
  function semErro(inp) { if (!inp.hasAttribute("aria-invalid")) return; inp.removeAttribute("aria-invalid"); inp.removeAttribute("aria-describedby"); var a = inp.closest("label") || inp.parentNode, p = a.querySelector(".erro"); if (p) p.remove(); }
  function soNumero(i) { var l = i.value.replace(/[^\d.,]/g, ""); if (l !== i.value) i.value = l; }
  function copiar(t, ok) {
    function velho() { var a = h("textarea", { style: "position:fixed;top:0;opacity:0", valor: t }), pai = document.querySelector("dialog[open]") || document.body, r = false; pai.appendChild(a); a.select(); try { r = document.execCommand("copy"); } catch (e) {} a.remove(); avisar(r ? ok : "Não deu para copiar. Segure o dedo no texto e copie."); }
    if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(t).then(function () { avisar(ok); }, velho); else velho();
  }
  function baixar(blob, nome) { var u = URL.createObjectURL(blob), a = h("a", { href: u, download: nome }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 20000); }

  /* ---------- papel do cliente ---------- */
  function tituloPapel(o) { return "Orçamento" + (o.servico.trim() ? ": " + o.servico.trim() : ""); }
  // Cada linha: texto, valor, se é título de grupo e se ocupa a largura toda. Os títulos só aparecem quando há material do cliente.
  function linhasPapel(o) {
    var t = C.totais(o), m = C.meus(o), d = C.dele(o), l = [], nome = function (i) { return C.qtd(C.lerQtd(i.qtd)) + " " + i.un + " · " + i.nome.trim(); };
    if (m.length && d.length) l.push(["Materiais fornecidos pelo profissional", "", true]);
    m.forEach(function (i) { l.push([nome(i), o.detalhar ? C.reais(C.subtotal(i)) : ""]); });
    if (m.length) l.push([o.detalhar || d.length ? "Soma do material" : "Material", C.reais(t.material)]);
    if (d.length) l.push(["Materiais por conta do cliente", "", true]);
    d.forEach(function (i) { l.push([nome(i), "", false, true]); });
    if (t.maoDeObra) l.push(["Mão de obra", C.reais(t.maoDeObra)]); return l;
  }
  function subPapel(o) { var n = D.cliente(db, o.clienteId), p = o.criado.split("-"); return (n ? "Para " + n.nome + ". " : "") + "Número " + o.num + ", " + p[2] + "/" + p[1] + "/" + p[0] + "."; }
  function depoisPapel(o) { var e = C.entrada(o); return e ? [["Entrada", C.reais(e)], ["No fim do serviço", C.reais(total(o) - e)]] : []; }
  function papel(o) { var e = db.perfil.empresa || db.perfil.nome; return h("div", { class: "papel" }, e && h("p", {}, h("b", {}, e)), db.perfil.fone && h("small", {}, db.perfil.fone), h("h3", {}, tituloPapel(o)), h("p", {}, subPapel(o)), h("table", {}, h("tbody", {}, linhasPapel(o).map(function (l) { return l[2] || l[3] ? h("tr", {}, h("th", { colspan: "2" }, l[2] ? h("b", {}, l[0]) : l[0])) : h("tr", {}, h("td", {}, l[0]), h("td", {}, l[1])); }), h("tr", { class: "ft" }, h("th", { scope: "row" }, "Total"), h("td", {}, C.reais(total(o)))), depoisPapel(o).map(function (l) { return h("tr", {}, h("td", {}, l[0]), h("td", {}, l[1])); }))), C.recado(o) && h("p", { class: "rec" }, C.recado(o)), h("small", {}, "Este orçamento não é nota fiscal.")); }
  function fazerPdf(o) {
    var x = document.createElement("canvas").getContext("2d"), b = window.DS_PDF.gerar({ empresa: db.perfil.empresa || db.perfil.nome, contato: db.perfil.fone, titulo: tituloPapel(o), sub: subPapel(o), linhas: linhasPapel(o), total: C.reais(total(o)), depois: depoisPapel(o), recado: C.recado(o) }, function (t, z, n) { x.font = (n ? "bold " : "") + z + "px Helvetica, Arial, sans-serif"; return x.measureText(t).width; });
    return new File([b], "orcamento-" + o.num + ".pdf", { type: "application/pdf" });
  }
  function mandou(o) { ultimoMandado = o.id; T.evento("marco", "mandou"); if (o.status === "rascunho") mudar(function () { o.status = "enviado"; o.enviado = D.dia(); }, "Marcado como enviado."); }
  function folhaMandar(o) {
    folha("Mandar para o cliente", function (fecha) {
      var c = D.cliente(db, o.clienteId), n = c && D.fone(c.fone), auto = C.textoWhats(D.visao(db, o)), m = campo("Mensagem", { linhas: 8, valor: o.msg || auto }, "Leia e mude o que quiser. Fica guardada."), velha = o.msg && o.msgDe !== auto && h("div", { class: "cartao", style: "margin-top:12px" }, h("p", {}, h("b", {}, "O orçamento mudou depois desta mensagem."), " Confira os valores."), link("Refazer com os valores de agora", "copiar", function () { m.campo.value = auto; o.msg = o.msgDe = ""; guardar(); url(); velha.remove(); })), z = h("a", { class: "bt", target: "_blank", rel: "noopener noreferrer" }, ic("whats"), "Abrir no WhatsApp"), arq = fazerPdf(o), pode = false;
      function url() { z.href = "https://wa.me/" + (n ? "55" + n : "") + "?text=" + encodeURIComponent(m.campo.value); } m.campo.addEventListener("input", function () { o.msg = m.campo.value === auto ? "" : m.campo.value; o.msgDe = o.msg ? auto : ""; guardar(); url(); }); url();
      z.addEventListener("click", function () { setTimeout(function () { fecha(); mandou(o); }, 300); });
      try { pode = !!navigator.canShare && navigator.canShare({ files: [arq] }); } catch (e) {}
      return [velha, m, h("p", { class: "dica" }, n ? "Vai abrir a conversa com " + c.nome + "." : "Você escolhe o contato no WhatsApp.", " Só vai quando você apertar enviar lá."), z,
        pode && bt("Mandar o PDF", "pdf", function () { navigator.share({ files: [arq], title: tituloPapel(o) }).then(function () { fecha(); mandou(o); }, function (e) { if (e.name !== "AbortError") avisar("Não deu para mandar. Baixe o PDF e mande pelo WhatsApp."); }); }, "dois"),
        h("div", { class: "par", style: "margin-top:10px" }, bt("Baixar PDF", "baixar", function () { baixar(arq, arq.name); avisar("PDF baixado: " + arq.name); }, "tres"), bt("Copiar texto", "copiar", function () { copiar(m.campo.value, "Mensagem copiada."); }, "tres"))];
    });
  }

  var telas = {};
  /* ---------- as dores: nota, cobrança, lembrete, sobra ---------- */
  function haDias(d) { if (!d) return ""; var p = d.split("-"), h0 = D.dia().split("-"), n = Math.round((Date.UTC(+h0[0], h0[1] - 1, +h0[2]) - Date.UTC(+p[0], p[1] - 1, +p[2])) / 864e5); return n < 1 ? "hoje" : n === 1 ? "ontem" : "há " + n + " dias"; }
  function sinal(v) { return (v < 0 ? "menos " : "") + C.reais(v); }
  function folhaTexto(titulo, o, texto, dica, feito, extra, destino) {
    folha(titulo, function (fecha) {
      var c = D.cliente(db, o.clienteId), n = c && D.fone(c.fone), quem = c && c.nome, ajuda = h("p", { class: "dica" }), m = campo("Mensagem", { linhas: 9, valor: texto() }, "Leia e mude o que quiser."), z = h("a", { class: "bt", target: "_blank", rel: "noopener noreferrer" }, ic("whats"), "Abrir no WhatsApp");
      function url() { if (destino) { n = destino().fone; quem = destino().nome; } ajuda.textContent = (dica ? dica + " " : "") + (n ? "Vai abrir a conversa com " + quem + "." : "Você escolhe o contato no WhatsApp.") + " Só vai quando você apertar enviar lá."; z.href = "https://wa.me/" + (n ? "55" + n : "") + "?text=" + encodeURIComponent(m.campo.value); } m.campo.addEventListener("input", url); url();
      z.addEventListener("click", function () { setTimeout(function () { fecha(); feito(); }, 300); });
      return [extra && extra(function (soUrl) { if (!soUrl) m.campo.value = texto(); url(); }), m, ajuda, z, bt("Copiar texto", "copiar", function () { copiar(m.campo.value, "Mensagem copiada."); }, "tres")];
    });
  }
  function folhaCobrar(o) {
    folhaTexto("Cobrar com educação", o, function () { return C.textoCobrar(D.visao(db, o), D.falta(o), db.perfil.pix); }, "Falta " + C.reais(D.falta(o)) + ".", function () { mudar(function () { o.lembrado = D.dia(); }, "Anotado: cobrou hoje."); }, function (refaz) { var p = campo("Sua chave Pix", { maxlength: 80, valor: db.perfil.pix }, "Se quiser colocar. Fica guardada."); p.campo.addEventListener("change", function () { db.perfil.pix = p.campo.value.trim(); guardar(); refaz(); }); return p; });
  }
  function folhaLembrar(o) { folhaTexto("Lembrar o cliente", o, function () { return C.textoLembrar(D.visao(db, o)); }, o.enviado ? "Você mandou o orçamento " + haDias(o.enviado) + "." : "", function () { mudar(function () { o.lembrado = D.dia(); }, "Anotado: lembrou hoje."); }); }
  function recibo(o) {
    var x = document.createElement("canvas").getContext("2d"), p = o.pagamentos, f = D.falta(o), b = window.DS_PDF.gerar({ empresa: db.perfil.empresa || db.perfil.nome, contato: db.perfil.fone, titulo: "Recibo" + (o.servico.trim() ? ": " + o.servico.trim() : ""), sub: "Recebi de " + (D.cliente(db, o.clienteId) ? nomeCli(o) : "____________________") + ", referente ao orçamento número " + o.num + ".", linhas: p.map(function (g) { return [g.data.split("-").reverse().join("/") + (g.como ? ", " + g.como : ""), C.reais(g.valor)]; }), rotulo: "Total recebido", total: C.reais(D.recebido(o)), depois: f ? [["Falta pagar", C.reais(f)]] : [["Situação", "Tudo pago"]], recado: "\n\nAssinatura: ______________________________", rodape: "Este recibo não é nota fiscal." }, function (t, z, n) { x.font = (n ? "bold " : "") + z + "px Helvetica, Arial, sans-serif"; return x.measureText(t).width; });
    return new File([b], "recibo-" + o.num + ".pdf", { type: "application/pdf" });
  }
  function folhaRecibo(o) {
    folha("Recibo", function (fecha) { var arq = recibo(o), pode = false; try { pode = !!navigator.canShare && navigator.canShare({ files: [arq] }); } catch (e) {}
      return [h("div", { class: "cartao", style: "margin-top:12px" }, h("p", {}, "Recebido de ", h("b", {}, nomeCli(o))), h("p", { class: "tit", style: "margin-top:6px" }, C.reais(D.recebido(o))), h("p", { class: "sub" }, D.falta(o) ? "O recibo mostra que ainda falta " + C.reais(D.falta(o)) + "." : "O recibo mostra que está tudo pago.")), pode && bt("Mandar o recibo", "pdf", function () { navigator.share({ files: [arq], title: "Recibo" }).then(fecha, function (e) { if (e.name !== "AbortError") avisar("Não deu para mandar. Baixe e mande pelo WhatsApp."); }); }), bt("Baixar recibo", "baixar", function () { baixar(arq, arq.name); avisar("Recibo baixado: " + arq.name); }, pode ? "tres" : ""), h("p", { class: "dica", style: "margin-top:12px" }, "Recibo prova o pagamento. Ele não substitui a nota fiscal.")]; });
  }
  function escolher(ops, atual, f, rot) { var g = h("div", { class: "escolhas", role: "group", "aria-label": rot }, ops.map(function (x) { return h("button", { type: "button", "aria-pressed": String(x[0] === atual), onclick: function () { [].forEach.call(g.children, function (b, i) { b.setAttribute("aria-pressed", String(ops[i][0] === x[0])); }); f(x[0]); } }, x[1]); })); return g; }
  function regraNota(para) {
    var r = db.perfil.regime;
    if (!r) return "Escolha acima como você trabalha para ver o que fazer.";
    if (r === "sem") return "Sem CNPJ, o caminho muda de cidade para cidade. Pergunte na prefeitura ou a um contador antes de prometer a nota.";
    if (r === "outra") return "Sua empresa segue a regra do tipo dela e da cidade. Confirme com o contador antes de fazer a primeira.";
    return para === "empresa" ? "MEI que atende empresa precisa fazer a nota." : "Para pessoa física, a regra do MEI é mais simples e muda em 2027. Se o cliente pedir, faça a nota. Na dúvida, fale com o contador.";
  }
  var EMISSOR = "https://www.nfse.gov.br/EmissorNacional/";
  function lojaNota() { return /iPhone|iPad/.test(navigator.userAgent) ? "https://apps.apple.com/br/app/nfse-mobile/id6444701747" : "https://play.google.com/store/apps/details?id=br.gov.nfsemobileemissor"; }
  function fora(txt, icone, url, cl) { return h("a", { class: "bt " + (cl || ""), target: "_blank", rel: "noopener noreferrer", href: url }, icone && ic(icone), txt); }
  function linkCliente(o) { return new URL("../cliente/", location.href.split("#")[0]).href.replace(/\?.*$/, "") + "#" + new URLSearchParams({ e: db.perfil.empresa || db.perfil.nome, w: D.fone(db.perfil.fone), n: o.num }); }
  function dadosNota(o) {
    var c = D.cliente(db, o.clienteId), x = c && D.doc(c.doc), t = C.totais(o);
    return [["Dia do serviço", (o.feito || o.data || D.dia()).split("-").reverse().join("/")], [x && x.tipo === "empresa" ? "CNPJ" : "CPF", x ? x.texto : ""], ["Nome do cliente", c ? c.nomeNota || c.nome : ""], ["Endereço", c ? c.endNota || c.endereco : ""], ["E-mail", c ? c.email : ""], ["O que foi feito", (o.servico.trim() || "Serviço") + ". Orçamento número " + o.num + "."], [t.material && t.maoDeObra ? "Total cobrado" : "Valor", C.reais(t.total).slice(3)], ["Só a mão de obra", t.material && t.maoDeObra ? C.reais(t.maoDeObra).slice(3) : ""]].filter(function (l) { return l[1]; });
  }
  function folhaPedir(o, volta) {
    folha("Pedir os dados ao cliente", function (fecha) {
      var p = db.perfil, n = campo("Seu nome ou da empresa", { maxlength: 60, valor: p.empresa || p.nome }), f = campo("Seu WhatsApp", { type: "tel", inputmode: "tel", maxlength: 20, valor: p.fone }, "A resposta do cliente chega nele."), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
      return [h("p", { style: "margin-top:10px" }, "O cliente abre o link, preenche CPF ou CNPJ, nome e endereço, e manda de volta para você."), n, f, local && h("p", { class: "cartao regra" }, "Este link só vai abrir no celular do cliente depois que o aplicativo estiver publicado na internet."),
        bt("Escrever a mensagem", "whats", function () {
          semErro(n.campo); semErro(f.campo); if (!n.campo.value.trim()) return erro(n.campo, "Escreva o seu nome.").focus(); if (!D.fone(f.campo.value)) return erro(f.campo, "Confira o telefone. Coloque o DDD e o número.").focus();
          if (p.empresa || !p.nome) p.empresa = n.campo.value.trim(); else p.nome = n.campo.value.trim(); p.fone = f.campo.value.trim(); guardar(); fecha();
          folhaTexto("Mandar o link", o, function () { return C.textoPedir(D.visao(db, o), linkCliente(o)); }, "", volta);
        })];
    });
  }
  function folhaColar(o, volta) {
    folha("Colar a resposta", function (fecha) {
      var t = campo("Resposta do cliente", { linhas: 7, maxlength: 3000, placeholder: "CPF: ...\nNome: ...\nEndereço: ..." }, "Copie no WhatsApp e cole aqui."); t.campo.addEventListener("input", function () { semErro(t.campo); });
      return [t, navigator.clipboard && navigator.clipboard.readText && bt("Colar o que copiei", "copiar", function () { navigator.clipboard.readText().then(function (v) { t.campo.value = v; semErro(t.campo); }, function () { t.campo.focus(); avisar("Segure o dedo no campo e toque em Colar."); }); }, "tres"), bt("Usar estes dados", "visto", function () {
        var r = D.lerDados(t.campo.value); if (!r) return erro(t.campo, "Não achei CPF, CNPJ nem nome. Copie a mensagem inteira.").focus(); if (!r.doc) return erro(t.campo, "O CPF ou CNPJ está faltando ou tem número errado.").focus();
        fecha(); mudar(function () { var c = D.cliente(db, o.clienteId); if (!c) { c = { id: D.id(), nome: (r.nome || "Cliente").slice(0, 60), fone: "", endereco: r.endereco, obs: "" }; db.clientes.push(c); o.clienteId = c.id; } c.doc = r.doc.texto; c.nomeNota = r.nome || c.nomeNota || ""; c.endNota = r.endereco || c.endNota || ""; c.email = r.email || c.email || ""; o.nota.para = r.doc.tipo; }, "Dados do cliente guardados."); volta();
      })];
    });
  }
  function folhaContador(o) {
    folhaTexto("Mandar para o contador", o, function () { return "Olá! Pode fazer esta nota de serviço?\n\n" + dadosNota(o).map(function (l) { return l[0] + ": " + (/valor|total|mão/i.test(l[0]) ? "R$ " : "") + l[1]; }).join("\n") + (db.perfil.empresa || db.perfil.nome ? "\n\n" + (db.perfil.empresa || db.perfil.nome) : ""); }, "A mensagem leva os dados do cliente. Mande só para quem faz as suas notas.", function () { avisar("Quando a nota sair, volte e toque em Já fiz a nota."); }, function (refaz) { var f = campo("WhatsApp do contador", { type: "tel", inputmode: "tel", maxlength: 20, valor: db.perfil.contador }, "Fica guardado."); f.campo.addEventListener("input", function () { db.perfil.contador = f.campo.value.trim(); guardar(); refaz(true); }); return f; }, function () { return { fone: D.fone(db.perfil.contador), nome: "o contador" }; });
  }
  telas.guia = function () {
    var g = db.perfil.guia, pronto = h("p", { class: "cartao regra", role: "status" }), P = [
      ["Crie o seu acesso", "No site do governo, toque em Fazer primeiro acesso e siga com o seu CNPJ. Também dá para entrar com a conta gov.br.", ["Abrir o site do governo", "ir", EMISSOR]],
      ["Preencha as Configurações", "Dentro do site, abra Configurações e coloque e-mail e telefone. Em “Valor aproximado dos tributos”, escolha “Não informar nenhum valor estimado” ou os percentuais que o contador passar. Com outra opção, o aplicativo do governo não emite."],
      ["Salve os serviços que você mais faz", "Toque em Serviços Favoritos e cadastre cada um. Pergunte ao contador qual código usar. O aplicativo só emite o que estiver salvo ali."],
      ["Baixe o NFS-e Mobile", "É o aplicativo oficial, para MEI. Entre com o acesso que você criou.", ["Baixar o NFS-e Mobile", "baixar", lojaNota()]]];
    return { titulo: "Preparar uma vez só", volta: "#/notas", corpo: [h("p", { class: "tit" }, "Faça isto uma vez. Depois cada nota fica curta."), h("p", { style: "margin:8px 0 18px" }, "Serve para quem é MEI. Se puder, faça os três primeiros passos num computador."), h("ol", { class: "lista" }, P.map(function (x, i) { var k = h("input", { type: "checkbox", checked: g.indexOf(i) >= 0, onchange: function () { db.perfil.guia = db.perfil.guia.filter(function (n) { return n !== i; }); if (k.checked) db.perfil.guia.push(i); guardar(); fim(); } }); return h("li", { class: "cartao guia" }, h("h2", {}, (i + 1) + ". " + x[0]), h("p", {}, x[1]), x[2] && fora(x[2][0], x[2][1], x[2][2], "tres"), h("label", { class: "chave" }, "Já fiz", k)); })), pronto, h("a", { class: "txt fim", target: "_blank", rel: "noopener noreferrer", href: "https://youtu.be/Z152-eXvOMA" }, "Ver o vídeo oficial")], depois: fim };
    function fim() { var n = db.perfil.guia.length; pronto.textContent = n > 3 ? "Tudo pronto. Agora é só emitir." : "Você fez " + n + " de 4."; }
  };
  function folhaNota(o) {
    folha("Nota fiscal", function (fecha) {
      var c = D.cliente(db, o.clienteId), t = C.totais(o), dc = c && D.doc(c.doc), para = o.nota.para || (dc ? dc.tipo : "pessoa"), regra = h("p", { class: "cartao regra", role: "status" }), passos = h("div", {}), num = campo("Número da nota", { maxlength: 30, valor: o.nota.num }, "Se quiser anotar.");
      function volta() { folhaNota(achar(o.id)); }
      function lin(r, v) { return h("div", { class: "copia" }, h("span", {}, h("small", {}, r), h("b", {}, v)), h("button", { type: "button", "aria-label": "Copiar " + r.toLowerCase(), onclick: function () { copiar(v, r + ": copiado."); } }, ic("copiar"))); }
      function pinta() {
        var r = db.perfil.regime, falta = !dc; regra.textContent = regraNota(para); passos.textContent = ""; if (!r || r === "sem") return;
        var d = campo(para === "empresa" ? "CNPJ do cliente" : "CPF do cliente", { maxlength: 20, valor: c ? c.doc : "", autocapitalize: "characters", disabled: !c }, c ? "Fica só neste aparelho." : "Primeiro peça os dados ou coloque o cliente no orçamento."), dados = h("div", { class: "cartao" });
        function l() { dados.textContent = ""; por(dados, dadosNota(o).map(function (x) { return lin(x[0], x[1]); })); }
        d.campo.addEventListener("input", function () { semErro(d.campo); }); d.campo.addEventListener("change", function () { var v = d.campo.value.trim(), x = D.doc(v); if (v && !x) return erro(d.campo, "Confira o número. Algum dígito não bate."); c.doc = d.campo.value = x ? x.texto : ""; guardar(); l(); }); l();
        var mei = r === "mei", feito = db.perfil.guia.length > 3;
        por(passos, [h("h2", {}, "1. Dados do cliente"), falta && h("p", {}, "Não tem o CPF ou CNPJ? O cliente preenche por um link."), bt(falta ? "Pedir os dados ao cliente" : "Pedir de novo", "whats", function () { fecha(); folhaPedir(o, volta); }, falta ? "" : "tres"), bt("Colar a resposta", "copiar", function () { fecha(); folhaColar(o, volta); }, "tres"), d,
          h("h2", {}, "2. Confira e copie"), dados, t.material > 0 && t.maoDeObra > 0 && h("p", { class: "dica" }, "Material na nota tem regra própria. Pergunte ao contador qual dos dois valores usar."),
          h("h2", {}, "3. Faça a nota"), mei ? [h("p", {}, feito ? "No NFS-e Mobile, toque em Emitir NFS-e, escolha o serviço salvo e coloque o valor." : "O aplicativo oficial do governo é o jeito mais curto. Antes da primeira nota, prepare o seu acesso."), !feito && bt("Preparar uma vez só", "visto", function () { fecha(); ir("#/guia"); }), fora("Abrir o NFS-e Mobile", "nota", lojaNota(), feito ? "" : "tres"), fora("Fazer pelo site", null, EMISSOR, "tres")] : fora("Abrir o site oficial", "nota", EMISSOR),
          bt("Mandar para o contador", "whats", function () { fecha(); folhaContador(o); }, "tres"), h("p", { class: "dica", style: "margin-top:10px" }, "Este aplicativo não emite a nota e nunca pede a sua senha do governo."),
          h("h2", {}, "4. Anote que fez"), num, bt("Já fiz a nota", "visto", function () { fecha(); mudar(function () { o.nota = { st: "feita", num: num.campo.value.trim(), para: para }; }, "Anotado: nota feita."); }, "dois")]);
      }
      pinta();
      return [h("p", { class: "rot" }, "Como você trabalha?"), escolher([["mei", "Sou MEI"], ["outra", "Outra empresa"], ["sem", "Sem CNPJ"]], db.perfil.regime, function (v) { db.perfil.regime = v; guardar(); pinta(); }, "Como você trabalha"), h("p", { class: "rot" }, "O cliente é"), escolher([["pessoa", "Pessoa"], ["empresa", "Empresa"]], para, function (v) { para = o.nota.para = v; guardar(); pinta(); }, "O cliente é"), regra, passos,
        bt(o.nota.st ? "Voltar para sem nota" : "Este não precisa de nota", null, function () { fecha(); mudar(function () { o.nota = { st: o.nota.st ? "" : "nao", num: "", para: para }; }, "Anotado."); }, "tres"),
        h("a", { class: "txt fim", target: "_blank", rel: "noopener noreferrer", href: "https://www.gov.br/memp/pt-br/assuntos/noticias/mei-podera-usar-declaracao-anual-no-lugar-da-nota-fiscal-para-pessoas-fisicas" }, "Ler a regra no site do governo")];
    });
  }
  function folhaGasto(o) {
    folha("Gasto neste serviço", function (fecha) {
      var n = campo("Com o quê?", { maxlength: 40, placeholder: "Ex.: ajudante" }), v = campo("Valor (R$)", { inputmode: "decimal", maxlength: 13, placeholder: "0,00" }); v.campo.addEventListener("input", function () { soNumero(v.campo); semErro(v.campo); }); n.campo.addEventListener("input", function () { semErro(n.campo); });
      return [n, h("div", { class: "escolhas" }, ["Ajudante", "Combustível", "Almoço", "Ferramenta"].map(function (x) { return h("button", { type: "button", onclick: function () { n.campo.value = x; semErro(n.campo); v.campo.focus(); } }, x); })), v, h("p", { class: "dica", style: "margin-top:8px" }, "O cliente nunca vê isto."), bt("Anotar gasto", "visto", function () { var q = C.lerReais(v.campo.value); if (!n.campo.value.trim()) return erro(n.campo, "Escreva com o que gastou.").focus(); if (!q) return erro(v.campo, "Coloque o valor.").focus(); fecha(); mudar(function () { o.gastos.push({ id: D.id(), nome: n.campo.value.trim(), valor: q }); }, "Gasto anotado."); })];
    });
  }
  function seloNota(o) { return h("span", { class: "selo " + (o.nota.st === "feita" ? "pronto" : o.nota.st ? "" : "receber") }, o.nota.st === "feita" ? "Nota feita" + (o.nota.num ? ": " + o.nota.num : "") : o.nota.st ? "Não precisa" : "Sem nota"); }
  function linhaBt(icone, t, s, f) { return h("button", { type: "button", class: "linha", onclick: f }, bola(icone), h("span", { class: "m" }, h("b", {}, t), h("span", { class: "sub" }, s)), ic("ir")); }

  /* ---------- telas ---------- */
  function resolver() {
    var d = D.dores(db), m = doMes(D.dia().slice(0, 7)), deve = d.cobrar.reduce(function (s, o) { return s + D.falta(o); }, 0);
    function a(r, icone, t, s, tem) { return h("a", { href: "#/" + r, class: tem ? "tem" : "" }, ic(icone), h("b", {}, t), h("span", {}, s)); }
    return [h("h2", {}, "O que você quer resolver?"), h("div", { class: "dores" },
      a("notas", "nota", "Nota fiscal", d.notas.length ? (d.notas.length === 1 ? "1 serviço sem nota" : d.notas.length + " serviços sem nota") : "Dados prontos para fazer", d.notas.length),
      a("cobrar", "financeiro", "Cobrar quem deve", deve ? C.reais(deve) + " já dá para cobrar" : "Ninguém devendo", deve),
      a("sobrou", "bolso", "Quanto sobrou?", m.l.length ? sinal(m.v) + " neste mês" : "O que fica com você", m.l.length),
      a("lembrar", "sino", "Cliente não respondeu", d.lembrar.length ? (d.lembrar.length === 1 ? "1 orçamento parado" : d.lembrar.length + " orçamentos parados") : "Nenhum orçamento parado", d.lembrar.length))];
  }
  function doMes(m) { var l = db.orcamentos.filter(function (o) { return o.status === "aceito" && o.feito.slice(0, 7) === m; }).sort(function (a, b) { return a.feito < b.feito ? 1 : -1; }); return { l: l, v: l.reduce(function (s, o) { return s + C.bolso(o).valor; }, 0) }; }
  telas.notas = function () {
    var l = D.dores(db).notas, f = recentes().filter(function (o) { return o.nota.st; });
    function li(o) { return h("button", { type: "button", class: "linha", onclick: function () { folhaNota(o); } }, h("span", { class: "m" }, h("b", {}, o.servico.trim() || "Serviço"), h("span", { class: "sub" }, nomeCli(o) + (o.feito ? ", feito " + haDias(o.feito) : "")), h("br"), seloNota(o)), h("span", { class: "v" }, C.reais(total(o))), ic("ir")); }
    return { titulo: "Nota fiscal", volta: "#/inicio", corpo: [h("p", { class: "tit" }, "O cliente pediu nota?"), h("p", { style: "margin:8px 0 18px" }, "Aqui os dados ficam prontos para copiar. A nota sai pelo aplicativo do governo, pelo site ou com o seu contador."), db.perfil.regime !== "outra" && db.perfil.guia.length < 4 && h("a", { class: "linha", style: "margin-bottom:14px", href: "#/guia" }, bola("visto"), h("span", { class: "m" }, h("b", {}, "Preparar uma vez só"), h("span", { class: "sub" }, db.perfil.guia.length ? "Você fez " + db.perfil.guia.length + " de 4" : "Para MEI: 4 passos e cada nota fica curta")), ic("ir")), l.length ? h("div", { class: "lista" }, l.map(li)) : nada("nota", "Nenhum serviço sem nota", "Quando você marcar um serviço como feito, ele aparece aqui."), f.length > 0 && [h("h2", {}, "Já resolvidas"), h("div", { class: "lista" }, f.map(li))]] };
  };
  telas.cobrar = function () {
    var l = D.dores(db).cobrar;
    return { titulo: "Cobrar quem deve", volta: "#/inicio", corpo: l.length ? [h("div", { class: "painel borda-luz" }, h("p", { class: "sub" }, "Serviço feito, falta receber"), h("p", { class: "g ouro" }, C.reais(l.reduce(function (s, o) { return s + D.falta(o); }, 0)))), l.map(function (o) { return h("div", { class: "cartao", style: "margin-top:12px" }, h("p", {}, h("b", {}, nomeCli(o))), h("p", { class: "sub" }, (o.servico.trim() || "Serviço") + ", feito " + haDias(o.feito) + (o.lembrado ? ". Cobrou " + haDias(o.lembrado) : "") + "."), h("p", { class: "tit", style: "margin:6px 0 12px" }, "Falta " + C.reais(D.falta(o))), h("div", { class: "par" }, bt("Cobrar", "whats", function () { folhaCobrar(o); }), bt("Já pagou", "visto", function () { folhaPagar(o); }, "tres"))); })] : nada("financeiro", "Ninguém devendo", "Quando um serviço ficar pronto e faltar pagamento, a cobrança aparece aqui com a mensagem escrita.") };
  };
  telas.lembrar = function () {
    var l = D.dores(db).lembrar;
    return { titulo: "Cliente não respondeu", volta: "#/inicio", corpo: l.length ? l.map(function (o) { return h("div", { class: "cartao" }, h("p", {}, h("b", {}, nomeCli(o))), h("p", { class: "sub" }, (o.servico.trim() || "Serviço") + ", " + C.reais(total(o)) + ". " + (o.enviado ? "Mandou " + haDias(o.enviado) + ". " : "") + (o.lembrado ? "Lembrou " + haDias(o.lembrado) + "." : "")), h("div", { class: "par", style: "margin-top:12px" }, bt("Lembrar", "whats", function () { folhaLembrar(o); }), bt("Ver", "orcamentos", "#/orcamento/" + o.id, "tres"))); }) : nada("sino", "Nenhum orçamento parado", "Orçamento que você mandou e o cliente ainda não respondeu aparece aqui.") };
  };
  telas.sobrou = function () {
    var p = mesVisto.split("-"), m = doMes(mesVisto), nome = new Date(+p[0], p[1] - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }), sem = m.l.filter(function (o) { return C.bolso(o).semCusto; }).length;
    function pula(n) { mesVisto = D.dia(new Date(+p[0], p[1] - 1 + n, 1)).slice(0, 7); desenhar(true); }
    return { titulo: "Quanto sobrou", volta: "#/inicio", corpo: [h("div", { class: "painel borda-luz" }, h("div", { style: "display:flex;justify-content:space-between;align-items:center" }, h("button", { type: "button", class: "x", "aria-label": "Mês anterior", onclick: function () { pula(-1); } }, ic("voltar")), h("b", {}, nome.charAt(0).toUpperCase() + nome.slice(1)), h("button", { type: "button", class: "x", "aria-label": "Próximo mês", onclick: function () { pula(1); } }, ic("ir"))), h("p", { class: "sub" }, "Dos serviços feitos, fica com você"), h("p", { class: "g ouro" }, sinal(m.v)), h("p", { class: "sub", style: "margin-top:8px" }, "Mão de obra, mais a sobra do material, menos os gastos. Antes de impostos.")),
      sem > 0 && h("p", { class: "cartao", style: "margin-top:12px" }, h("b", {}, "A conta pode melhorar."), " Em " + (sem === 1 ? "1 serviço" : sem + " serviços") + " falta anotar quanto você pagou no material."), m.l.length ? h("div", { class: "lista", style: "margin-top:12px" }, m.l.map(function (o) { var b = C.bolso(o); return h("a", { class: "linha", href: "#/orcamento/" + o.id }, h("span", { class: "m" }, h("b", {}, o.servico.trim() || "Serviço"), h("span", { class: "sub" }, "Cobrou " + C.reais(total(o)) + (b.gastos ? ", gastou " + C.reais(b.gastos) : ""))), h("span", { class: "v" }, sinal(b.valor)), ic("ir")); })) : nada("bolso", "Nenhum serviço feito neste mês", "Marque um serviço como feito para ver quanto ficou com você.")] };
  };
  function linhaOrc(o, extra) { return h("a", { class: "linha", href: "#/orcamento/" + o.id }, h("span", { class: "m" }, h("b", {}, o.servico.trim() || "Orçamento sem nome"), h("span", { class: "sub" }, nomeCli(o)), h("br"), extra || selo(o)), h("span", { class: "v" }, C.reais(total(o))), ic("ir")); }
  function nada(icone, t, p, b) { return h("div", { class: "vazio" }, ic(icone), h("h2", {}, t), h("p", { class: "sub" }, p), b); }
  function recentes() { return db.orcamentos.slice().sort(function (a, b) { return b.num - a.num; }); }
  function doDia(d) { return db.orcamentos.filter(function (o) { return o.status === "aceito" && o.data === d; }).map(function (o) { return { hora: o.hora, o: o }; }).concat(db.visitas.filter(function (v) { return v.data === d; }).map(function (v) { return { hora: v.hora, v: v }; })).sort(function (a, b) { return (a.hora || "99") < (b.hora || "99") ? -1 : 1; }); }
  function linhaDia(x) {
    if (x.o) return h("a", { class: "linha", href: "#/orcamento/" + x.o.id }, bola("servicos"), h("span", { class: "m" }, h("b", {}, (x.hora ? x.hora + " · " : "") + (x.o.servico || "Serviço")), h("span", { class: "sub" }, nomeCli(x.o)), x.o.feito && [h("br"), h("span", { class: "selo concluido" }, "Feito")]), ic("ir"));
    var c = D.cliente(db, x.v.clienteId); return h("button", { type: "button", class: "linha", onclick: function () { folhaVisita(x.v); } }, bola("lugar"), h("span", { class: "m" }, h("b", {}, (x.hora ? x.hora + " · " : "") + x.v.titulo), h("span", { class: "sub" }, "Visita" + (c ? ": " + c.nome : ""))), ic("ir"));
  }

  telas.inicio = function () {
    var hr = new Date().getHours(), oi = hr < 5 ? "Boa noite" : hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite", hoje = doDia(D.dia()), m = D.mes(db, D.dia().slice(0, 7)), pend = db.orcamentos.filter(function (o) { return ["enviado", "marcar", "receber", "rascunho"].indexOf(D.etapa(o)) >= 0; }).sort(function (a, b) { var k = { receber: 0, marcar: 1, enviado: 2, rascunho: 3 }; return k[D.etapa(a)] - k[D.etapa(b)] || b.num - a.num; });
    return { titulo: "Dono do Serviço", logo: true, corpo: [
      h("div", { class: "painel borda-luz" }, h("p", {}, oi + (db.perfil.nome ? ", " + db.perfil.nome : "") + "."), h("p", { class: "tit", style: "margin:4px 0 14px" }, hoje.length ? "Hoje você tem " + (hoje.length === 1 ? "1 compromisso" : hoje.length + " compromissos") + "." : "Vamos montar um orçamento?"), bt("Novo orçamento", "mais", novo),
        h("div", { class: "par", style: "margin-top:16px" }, h("div", {}, h("span", { class: "sub" }, "Recebido no mês"), h("br"), h("b", {}, C.reais(m.recebido))), h("div", {}, h("span", { class: "sub" }, "Falta receber"), h("br"), h("b", { class: "ouro" }, C.reais(m.falta))))),
      resolver(),
      hoje.length > 0 && [h("h2", {}, "Hoje"), h("div", { class: "lista" }, hoje.map(linhaDia))],
      pend.length > 0 && [h("h2", {}, "Esperando você"), h("div", { class: "lista" }, pend.slice(0, 4).map(function (o) { return linhaOrc(o); })), pend.length > 4 && h("a", { class: "txt fim", href: "#/orcamentos" }, "Ver todos os orçamentos")],
      h("h2", {}, "Ir para"), h("div", { class: "atalhos" }, h("button", { type: "button", onclick: function () { folhaVisita(); } }, ic("lugar"), "Marcar visita"), h("a", { href: "#/orcamentos" }, ic("orcamentos"), "Achar orçamento"), h("a", { href: "#/servicos" }, ic("servicos"), "Serviços"), h("a", { href: "#/clientes" }, ic("clientes"), "Clientes"))] };
  };
  function filtroLista(itens, casa, desenha, rot, semNada) {
    var alvo = h("div", { class: "lista", style: "margin-top:14px" }), b = campo(rot, { type: "search", enterkeyhint: "search" });
    function v() { var t = b.campo.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(), r = itens.filter(function (x) { return casa(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().indexOf(t) >= 0; }); alvo.textContent = ""; por(alvo, r.length ? r.map(function (x) { return desenha(x); }) : h("p", { class: "sub" }, semNada)); }
    b.campo.addEventListener("input", v); v(); return [itens.length > 3 && b, alvo];
  }
  telas.orcamentos = function () { var l = recentes(); return { titulo: "Orçamentos", corpo: [bt("Novo orçamento", "mais", novo), l.length ? filtroLista(l, function (o) { return o.servico + " " + nomeCli(o) + " " + o.num; }, function (o) { return linhaOrc(o); }, "Procurar por serviço ou cliente", "Nada com esse nome.") : nada("orcamentos", "Nenhum orçamento ainda", "O que você montar fica guardado aqui.")] }; };

  telas.servicos = function () {
    var l = db.orcamentos.filter(function (o) { return o.status === "aceito"; }), g = [["marcar", "Falta marcar o dia"], ["marcado", "Dia marcado"], ["receber", "Feito, falta receber"], ["concluido", "Feito e pago"]];
    return { titulo: "Serviços", corpo: l.length ? g.map(function (x) { var s = l.filter(function (o) { return D.etapa(o) === x[0]; }).sort(function (a, b) { return a.data < b.data ? -1 : 1; }); return s.length > 0 && [h("h2", {}, x[1]), h("div", { class: "lista" }, s.map(function (o) { return linhaOrc(o, h("span", { class: "selo " + x[0] }, x[0] === "receber" ? "Falta " + C.reais(D.falta(o)) : o.data ? dataBr(o.data) + (o.hora ? ", " + o.hora : "") : "Marcar o dia")); }))]; }) : nada("servicos", "Nenhum serviço ainda", "Quando o cliente aceitar um orçamento, ele vira serviço e aparece aqui.", bt("Ver orçamentos", "orcamentos", "#/orcamentos")) };
  };

  telas.clientes = function () { var l = db.clientes.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); }); return { titulo: "Clientes", menu: true, corpo: [bt("Novo cliente", "mais", function () { folhaCliente(); }), l.length ? filtroLista(l, function (c) { return c.nome + " " + c.fone; }, function (c) { var n = db.orcamentos.filter(function (o) { return o.clienteId === c.id; }).length; return h("a", { class: "linha", href: "#/cliente/" + c.id }, bola("perfil"), h("span", { class: "m" }, h("b", {}, c.nome), h("span", { class: "sub" }, n === 1 ? "1 orçamento" : n + " orçamentos")), ic("ir")); }, "Procurar cliente", "Nenhum cliente com esse nome.") : nada("clientes", "Nenhum cliente ainda", "O cliente que você colocar no orçamento entra aqui sozinho.")] }; };
  telas.cliente = function (id) {
    var c = D.cliente(db, id); if (!c) return null; var l = recentes().filter(function (o) { return o.clienteId === id; }), n = D.fone(c.fone), pago = l.reduce(function (s, o) { return s + D.recebido(o); }, 0), dev = l.reduce(function (s, o) { return s + (o.status === "aceito" ? D.falta(o) : 0); }, 0);
    return { titulo: c.nome, volta: "#/clientes", corpo: [h("div", { class: "cartao" }, h("dl", { class: "dl" }, h("div", {}, h("dt", {}, "Já pagou"), h("dd", {}, C.reais(pago))), h("div", {}, h("dt", {}, "Falta pagar"), h("dd", {}, C.reais(dev))), c.fone && h("div", {}, h("dt", {}, "Telefone"), h("dd", {}, c.fone)), c.endereco && h("div", {}, h("dt", {}, "Endereço"), h("dd", {}, c.endereco)), c.doc && h("div", {}, h("dt", {}, "CPF ou CNPJ"), h("dd", {}, c.doc))), c.obs && h("p", { style: "margin-top:10px" }, c.obs)),
      n && h("div", { class: "par" }, h("a", { class: "bt dois", href: "tel:+55" + n }, ic("telefone"), "Ligar"), h("a", { class: "bt dois", target: "_blank", rel: "noopener noreferrer", href: "https://wa.me/55" + n }, ic("whats"), "WhatsApp")),
      c.endereco && h("a", { class: "txt fim", target: "_blank", rel: "noopener noreferrer", href: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(c.endereco) }, ic("lugar"), "Abrir no mapa"),
      h("div", { style: "margin-top:12px" }, bt("Novo orçamento para este cliente", "mais", function () { novo(null, id); })), h("h2", {}, "O que já fez para este cliente"), l.length ? h("div", { class: "lista" }, l.map(function (o) { return linhaOrc(o); })) : h("p", { class: "sub" }, "Nada ainda."),
      link("Mudar os dados", "editar", function () { folhaCliente(c); }, "fim"), !l.length && link("Apagar cliente", "lixeira", function () { var antes = JSON.stringify(db); db.clientes = db.clientes.filter(function (x) { return x.id !== id; }); guardar(); ir("#/clientes"); setTimeout(function () { avisar("Cliente apagado.", function () { db = JSON.parse(antes); guardar(); desenhar(true); }); }, 60); }, "fim")] };
  };
  function folhaCliente(c, feito) {
    folha(c ? "Dados do cliente" : "Novo cliente", function (fecha) {
      var n = campo("Nome", { maxlength: 60, valor: c ? c.nome : "", autocapitalize: "words" }), f = campo("WhatsApp", { type: "tel", inputmode: "tel", maxlength: 20, valor: c ? c.fone : "" }, "Se tiver."), e = campo("Endereço", { maxlength: 160, valor: c ? c.endereco : "" }, "Se tiver."), b = campo("Anotação", { linhas: 2, maxlength: 400, valor: c ? c.obs : "" }, "Só você vê.");
      return [n, f, e, b, bt("Salvar cliente", "visto", function () { semErro(n.campo); semErro(f.campo); if (!n.campo.value.trim()) return erro(n.campo, "Escreva o nome do cliente.").focus(); if (f.campo.value.trim() && !D.fone(f.campo.value)) return erro(f.campo, "Confira o telefone. Coloque o DDD e o número.").focus(); var x = c || { id: D.id(), doc: "" }; x.nome = n.campo.value.trim(); x.fone = f.campo.value.trim(); x.endereco = e.campo.value.trim(); x.obs = b.campo.value.trim(); if (!c) db.clientes.push(x); guardar(); fecha(); if (feito) feito(x); else if (c) desenhar(true); else ir("#/cliente/" + x.id); avisar("Cliente salvo."); })];
    });
  }

  telas.agenda = function () {
    var dias = [], i; for (i = -3; i < 25; i++) dias.push(D.dia(null, i)); if (dias.indexOf(diaVisto) < 0) dias.push(diaVisto); dias.sort();
    var l = doDia(diaVisto), marcar = db.orcamentos.filter(function (o) { return D.etapa(o) === "marcar"; });
    return { titulo: "Agenda", corpo: [h("div", { class: "dias", role: "group", "aria-label": "Escolher o dia" }, dias.map(function (d) { var p = d.split("-"), x = new Date(+p[0], p[1] - 1, +p[2]); return h("button", { type: "button", class: doDia(d).length ? "tem" : "", "aria-pressed": String(d === diaVisto), "aria-label": dataBr(d, true) + (doDia(d).length ? ", com compromisso" : ""), onclick: function () { diaVisto = d; desenhar(true); var a = document.querySelector('.dias [aria-pressed="true"]'); if (a) a.focus(); } }, h("small", {}, d === D.dia() ? "hoje" : x.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")), h("b", {}, +p[2])); })),
      h("h2", { style: "margin-top:8px" }, dataBr(diaVisto, true)), l.length ? h("div", { class: "lista" }, l.map(linhaDia)) : h("p", { class: "sub" }, "Dia livre."), h("div", { style: "margin-top:16px" }, bt("Marcar visita", "mais", function () { folhaVisita(null, diaVisto); })),
      marcar.length > 0 && [h("h2", {}, "Falta marcar o dia"), h("div", { class: "lista" }, marcar.map(function (o) { return linhaOrc(o); }))]], depois: function () { var a = document.querySelector('.dias [aria-pressed="true"]'); if (a) a.parentNode.scrollLeft = a.offsetLeft - innerWidth / 2 + 31; } };
  };
  function folhaVisita(v, d) {
    folha(v ? "Visita" : "Marcar visita", function (fecha) {
      var t = campo("O que vai ver?", { maxlength: 80, valor: v ? v.titulo : "", placeholder: "Ex.: medir a parede" }), s = h("select", {}, h("option", { value: "" }, "Sem cliente"), db.clientes.map(function (c) { return h("option", { value: c.id }, c.nome); })), dt = campo("Dia", { type: "date", valor: v ? v.data : d || D.dia() }), hr = campo("Hora", { type: "time", valor: v ? v.hora : "" }); s.value = v ? v.clienteId : "";
      return [t, h("label", {}, "Cliente", s), h("div", { class: "par" }, dt, hr), bt("Salvar visita", "visto", function () { semErro(t.campo); semErro(dt.campo); if (!t.campo.value.trim()) return erro(t.campo, "Escreva o que você vai ver.").focus(); if (!dt.campo.value) return erro(dt.campo, "Escolha o dia.").focus(); var x = v || { id: D.id() }; x.titulo = t.campo.value.trim(); x.clienteId = s.value; x.data = dt.campo.value; x.hora = hr.campo.value; if (!v) db.visitas.push(x); guardar(); fecha(); diaVisto = x.data; ir("#/agenda"); avisar("Visita marcada: " + dataBr(x.data) + "."); }),
        v && bt("Montar o orçamento desta visita", "orcamentos", function () { fecha(); novo(null, v.clienteId); }, "dois"), v && link("Desmarcar", "lixeira", function () { fecha(); mudar(function () { db.visitas = db.visitas.filter(function (x) { return x.id !== v.id; }); }, "Visita desmarcada."); }, "fim")];
    });
  }

  telas.financeiro = function () {
    var m = D.mes(db, mesVisto), p = mesVisto.split("-"), nome = new Date(+p[0], p[1] - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    function pula(n) { var x = new Date(+p[0], p[1] - 1 + n, 1); mesVisto = D.dia(x).slice(0, 7); desenhar(true); }
    return { titulo: "Financeiro", corpo: [h("div", { class: "painel borda-luz" }, h("div", { style: "display:flex;justify-content:space-between;align-items:center" }, h("button", { type: "button", class: "x", "aria-label": "Mês anterior", onclick: function () { pula(-1); } }, ic("voltar")), h("b", {}, nome.charAt(0).toUpperCase() + nome.slice(1)), h("button", { type: "button", class: "x", "aria-label": "Próximo mês", onclick: function () { pula(1); } }, ic("ir"))), h("p", { class: "sub" }, "Você recebeu"), h("p", { class: "g" }, C.reais(m.recebido)), h("p", { style: "margin-top:12px" }, "Falta receber ao todo ", h("b", { class: "ouro" }, C.reais(m.falta)))),
      h("h2", {}, "Quem falta pagar"), m.devem.length ? h("div", { class: "lista" }, m.devem.map(function (o) { return linhaOrc(o, h("span", { class: "selo falta" }, "Falta " + C.reais(D.falta(o)))); })) : h("p", { class: "sub" }, "Ninguém devendo."),
      h("h2", {}, "O que entrou no mês"), m.pagos.length ? h("div", { class: "lista" }, m.pagos.map(function (x) { return h("a", { class: "linha", href: "#/orcamento/" + x.o.id }, h("span", { class: "m" }, h("b", {}, nomeCli(x.o)), h("span", { class: "sub" }, dataBr(x.p.data) + (x.p.como ? ", " + x.p.como : ""))), h("span", { class: "v" }, C.reais(x.p.valor))); })) : h("p", { class: "sub" }, "Nada anotado neste mês."), h("p", { class: "dica", style: "margin-top:20px" }, "Aqui entra só o que você anota. O aplicativo não mexe no seu banco.")] };
  };

  /* ---------- orçamento pronto ---------- */
  telas.orcamento = function (id) {
    var o = achar(id); if (!o) return null; var e = D.etapa(o), t = C.totais(o), n = { rascunho: 0, enviado: 1, recusado: 1, marcar: 2, marcado: 3, receber: 4, concluido: 5 }[e], acao;
    if (ultimoMandado === id && T.comecou() && voltouDeFora) T.evento("marco", "achou");
    if (e === "rascunho") acao = bt("Mandar para o cliente", "whats", function () { folhaMandar(o); });
    if (e === "enviado") acao = [h("p", { class: "tit", style: "margin-bottom:12px" }, "O cliente aceitou?"), h("div", { class: "par" }, bt("Aceitou", "visto", function () { mudar(function () { o.status = "aceito"; }, "Boa! Virou serviço."); }), bt("Não quis", "fechar", function () { mudar(function () { o.status = "recusado"; }, "Anotado."); }, "tres")), h("div", { style: "margin-top:10px" }, bt("Lembrar o cliente", "sino", function () { folhaLembrar(o); }, "tres"))];
    if (e === "recusado") acao = bt("Mudar e mandar de novo", "editar", function () { o.status = "rascunho"; guardar(); ir("#/editar/" + id + "/1"); });
    if (e === "marcar") acao = bt("Marcar o dia", "agenda", function () { folhaDia(o); });
    if (e === "marcado") acao = [h("p", { style: "margin-bottom:12px" }, h("b", {}, dataBr(o.data, true) + (o.hora ? ", " + o.hora : ""))), bt("Serviço feito", "visto", function () { mudar(function () { o.feito = D.dia(); }, "Serviço feito."); }), bt("Mudar o dia", "agenda", function () { folhaDia(o); }, "tres")];
    if (e === "receber") acao = [bt("Anotar pagamento", "financeiro", function () { folhaPagar(o); }), bt("Cobrar no WhatsApp", "whats", function () { folhaCobrar(o); }, "tres")];
    if (e === "concluido") acao = h("p", { class: "tit" }, "Tudo certo com este serviço.");
    var bs = C.bolso(o), acabou = convite === id; convite = null;
    return { titulo: o.servico.trim() || "Orçamento", volta: "#/orcamentos", corpo: [
      h("div", { class: "painel borda-luz" }, acabou && luz(), h("p", { class: "sub" }, (acabou ? "Orçamento pronto. " : "") + nomeCli(o)), h("p", { class: "g ouro" }, C.reais(t.total)), h("ol", { class: "caminho", "aria-label": "Andamento: " + ETAPA[e] }, ["Mandou", "Aceitou", "Marcou", "Fez", "Recebeu"].map(function (x, i) { return h("li", { class: i < n - (e === "recusado" ? 1 : 0) ? "ok" : i === n ? "agora" : "" }, x); }))),
      h("div", { style: "margin:16px 0 6px" }, h("p", { style: "margin-bottom:10px" }, selo(o)), acao),
      h("h2", {}, "Cada papel no seu lugar"), h("div", { class: "lista" },
        h("button", { type: "button", class: "linha", onclick: function () { folha("O que o cliente vê", function () { return [h("div", { style: "height:14px" }), papel(o), bt("Mandar ou baixar PDF", "pdf", function () { document.querySelector("dialog").close(); folhaMandar(o); })]; }); } }, bola("olho"), h("span", { class: "m" }, h("b", {}, "O que o cliente vê"), h("span", { class: "sub" }, "Proposta, PDF e WhatsApp")), ic("ir")),
        h("button", { type: "button", class: "linha", onclick: function () { folhaCompras(o); } }, bola("compras"), h("span", { class: "m" }, h("b", {}, "Lista de compras"), h("span", { class: "sub" }, "Sem preço e sem mão de obra")), ic("ir")),
        o.status === "aceito" && linhaBt("nota", "Nota fiscal", o.nota.st === "feita" ? "Nota feita" + (o.nota.num ? ": " + o.nota.num : "") : o.nota.st ? "Marcado: não precisa" : "Dados prontos para copiar", function () { folhaNota(o); }),
        o.pagamentos.length > 0 && linhaBt("visto", "Recibo", "Comprovante do que já recebeu", function () { folhaRecibo(o); })),
      h("div", { class: "cartao", style: "margin-top:12px" }, h("p", { class: "sub", style: "margin-bottom:8px" }, "Só você vê"), h("dl", { class: "dl" }, h("div", {}, h("dt", {}, "Material"), h("dd", {}, C.reais(t.material))), h("div", {}, h("dt", {}, "Sua mão de obra"), h("dd", {}, C.reais(t.maoDeObra))), C.sobra(o).tem && h("div", {}, h("dt", {}, "Sobra no material"), h("dd", {}, (C.sobra(o).valor < 0 ? "menos " : "") + C.reais(C.sobra(o).valor))), o.gastos.length > 0 && h("div", {}, h("dt", {}, "Gastos"), h("dd", {}, "menos " + C.reais(bs.gastos))), h("div", { class: "fica" }, h("dt", {}, "Fica com você"), h("dd", {}, sinal(bs.valor))), h("div", {}, h("dt", {}, "Já recebeu"), h("dd", {}, C.reais(D.recebido(o))))),
        bs.semCusto > 0 && h("p", { class: "dica", style: "margin-top:8px" }, "Material sem o preço que você pagou não entra como sobra."),
        o.gastos.map(function (g) { return h("div", { class: "gasto" }, h("span", {}, g.nome + ": " + C.reais(g.valor)), h("button", { type: "button", class: "tirar", "aria-label": "Tirar gasto " + g.nome, onclick: function () { mudar(function () { o.gastos = o.gastos.filter(function (x) { return x !== g; }); }, "Gasto tirado."); } }, ic("lixeira"))); }),
        link("Anotar gasto", "mais", function () { folhaGasto(o); }),
        o.pagamentos.map(function (p) { return h("div", { style: "display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--fio);margin-top:8px;padding-top:4px" }, h("span", {}, dataBr(p.data) + ": " + C.reais(p.valor) + (p.como ? ", " + p.como : "")), h("button", { type: "button", class: "tirar", "aria-label": "Tirar pagamento de " + C.reais(p.valor), onclick: function () { mudar(function () { o.pagamentos = o.pagamentos.filter(function (x) { return x !== p; }); }, "Pagamento tirado."); } }, ic("lixeira"))); }),
        o.status === "aceito" && e !== "receber" && e !== "concluido" && link("Anotar entrada", "financeiro", function () { folhaPagar(o); })),
      bt("Mudar valores", "editar", "#/editar/" + id + "/1", "tres"), bt("Fazer outro igual", "copiar", function () { var x = D.repetir(db, o); db.orcamentos.push(x); guardar(); ir("#/editar/" + x.id + "/1"); avisar("Cópia feita. O original continua guardado."); }, "tres"), e !== "rascunho" && bt("Mandar de novo", "whats", function () { folhaMandar(o); }, "tres"), D.cliente(db, o.clienteId) && bt("Ver cliente", "perfil", "#/cliente/" + o.clienteId, "tres"),
      link("Apagar orçamento", "lixeira", function () { var antes = JSON.stringify(db); db.orcamentos = db.orcamentos.filter(function (x) { return x.id !== id; }); guardar(); ir("#/orcamentos"); setTimeout(function () { avisar("Orçamento apagado.", function () { db = JSON.parse(antes); guardar(); desenhar(true); }); }, 60); }, "fim")] };
  };
  function luz() { var t = document.createElement("template"); t.innerHTML = '<svg class="feito-luz" viewBox="0 0 120 70" aria-hidden="true"><path class="b" pathLength="1" d="M8 58C20 40 34 34 48 48L58 58L110 10"/><path class="c" pathLength="1" d="M8 58C20 40 34 34 48 48L58 58L110 10"/></svg>'; return t.content.firstChild; }
  function achar(id) { return db.orcamentos.filter(function (o) { return o.id === id; })[0]; }
  function folhaDia(o) { folha("Que dia vai ser?", function (fecha) { var d = campo("Dia", { type: "date", valor: o.data || D.dia(null, 1) }), t = campo("Hora", { type: "time", valor: o.hora }), aviso = h("p", { class: "dica", style: "margin-top:10px" }); function v() { var l = doDia(d.campo.value).filter(function (x) { return x.o !== o; }); aviso.textContent = l.length ? "Nesse dia você já tem: " + l.map(function (x) { return (x.hora ? x.hora + " " : "") + (x.o ? x.o.servico : x.v.titulo); }).join(", ") + "." : ""; } d.campo.addEventListener("input", v); v(); return [h("div", { class: "par" }, d, t), aviso, bt("Marcar na agenda", "visto", function () { semErro(d.campo); if (!d.campo.value) return erro(d.campo, "Escolha o dia.").focus(); fecha(); mudar(function () { o.data = d.campo.value; o.hora = t.campo.value; }, "Marcado: " + dataBr(d.campo.value) + "."); })]; }); }
  function folhaPagar(o) {
    folha("Quanto você recebeu?", function (fecha) {
      var v = campo("Valor (R$)", { inputmode: "decimal", maxlength: 13, valor: C.campoReais(!o.feito && !o.pagamentos.length && C.entrada(o) || D.falta(o)) }), d = campo("Dia", { type: "date", valor: D.dia() }), como = "Pix", g = h("div", { class: "escolhas" }, ["Pix", "Dinheiro", "Cartão"].map(function (x) { return h("button", { type: "button", "aria-pressed": String(x === como), onclick: function () { como = x; g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.textContent === x)); }); } }, x); }));
      v.campo.addEventListener("input", function () { soNumero(v.campo); semErro(v.campo); });
      return [v, h("p", { class: "rot" }, "Como pagou"), g, d, bt("Anotar pagamento", "visto", function () { var n = C.lerReais(v.campo.value); if (!n) return erro(v.campo, "Coloque o valor recebido.").focus(); if (n > D.falta(o)) return erro(v.campo, "Falta só " + C.reais(D.falta(o)) + ". Confira o valor.").focus(); fecha(); mudar(function () { o.pagamentos.push({ id: D.id(), valor: n, data: d.campo.value || D.dia(), como: como }); }, "Anotado: " + C.reais(n) + "."); }), h("p", { class: "dica", style: "margin-top:10px" }, "É só a sua anotação. Confira no banco se o dinheiro caiu.")];
    });
  }
  function folhaCompras(o) {
    folha("Lista de compras", function () {
      var v = C.meus(o); if (!v.length) return h("p", { class: "sub", style: "padding:20px 0" }, C.dele(o).length ? "O material deste serviço é por conta do cliente." : "Este serviço não tem material.");
      return [h("p", { class: "dica", style: "margin:8px 0 12px" }, "Marque o que já comprou. A loja não vê preço nem mão de obra."), h("div", { class: "cartao" }, v.map(function (i) { return h("label", { class: "marca-item" }, h("input", { type: "checkbox", checked: o.comprados.indexOf(i.id) >= 0, onchange: function (e) { o.comprados = o.comprados.filter(function (x) { return x !== i.id; }); if (e.target.checked) o.comprados.push(i.id); guardar(); } }), h("b", {}, C.qtd(C.lerQtd(i.qtd)) + " " + i.un), h("span", {}, i.nome)); })), h("a", { class: "bt", target: "_blank", rel: "noopener noreferrer", href: "https://wa.me/?text=" + encodeURIComponent(C.textoCompras(o)) }, ic("whats"), "Mandar para a loja"), bt("Copiar lista", "copiar", function () { copiar(C.textoCompras(o), "Lista copiada, sem preço."); }, "tres")];
    });
  }

  /* ---------- montar ---------- */
  function novo(s, cli) { var o = D.novo(db, s && s.nome ? s : null); if (cli) o.clienteId = cli; db.orcamentos.push(o); guardar(); ir("#/editar/" + o.id + "/1"); return o; }
  telas.editar = function (id, passo) {
    var o = achar(id), n = Math.min(3, Math.max(1, +passo || 1)); if (!o) return null;
    var tot = h("b", {}, C.reais(total(o))), corpo, frente, rot = "Continuar";
    function mexeu() { tot.textContent = C.reais(total(o)); guardar(); }
    if (n === 1) {
      var tirados = {}, lista = h("div", {}), nome = campo("Nome do serviço", { maxlength: 80, valor: o.servico, placeholder: "Ex.: trocar tomadas" }), prof = CAT[db.perfil.profissao], sug = (prof ? prof.servicos.map(function (s) { return [db.perfil.profissao, s]; }) : ["eletrica", "hidraulica", "pintura", "clima"].map(function (k) { return [k, CAT[k].servicos[0]]; })).slice(0, 4), modelos = null;
      nome.campo.addEventListener("input", function () { o.servico = nome.campo.value; if (modelos) modelos.hidden = true; semErro(nome.campo); guardar(); });
      var item = function (i) {
        function c(k, rot2, at) { var l = campo(rot2, Object.assign({ valor: i[k], "data-c": k }, at)); l.campo.addEventListener("input", function () { if (k !== "nome") soNumero(l.campo); i[k] = l.campo.value; semErro(l.campo); sub(); }); return l; }
        var vs = h("b", {}), nm = c("nome", "Material", { maxlength: 60 }), pr = c("preco", "Preço de cada", { inputmode: "decimal", maxlength: 12, placeholder: "0,00" }), q = h("input", { inputmode: "decimal", maxlength: 8, "aria-label": "Quantidade", valor: i.qtd, "data-c": "qtd", autocomplete: "off" }), un = h("select", { "aria-label": "Unidade" }, (UN.indexOf(i.un) < 0 ? UN.concat(i.un) : UN).map(function (u) { return h("option", {}, u); })), cs = campo("Quanto você paga em cada", { inputmode: "decimal", maxlength: 12, valor: i.custo, placeholder: "0,00", "data-c": "custo" }, "Só você vê."), sb = h("p", { class: "dica", style: "margin-top:6px" }), mais = h("details", { open: !!C.lerReais(i.custo) }, h("summary", {}, "Anotar quanto paguei"), cs, sb), caixa, quem = h("select", { "data-c": "quem" }, h("option", { value: "" }, "Material por minha conta"), h("option", { value: "cliente" }, "Material por conta do cliente")), da = h("span", {}, "Dá ", vs), selo = h("span", { class: "dica" }, "Material por conta do cliente.");
        // Passou para o cliente: o preço sai da conta e do que fica guardado. Voltou atrás nesta visita: o preço digitado volta.
        function vq() { var d = C.doCliente(i); pr.hidden = mais.hidden = da.hidden = d; selo.hidden = !d; }
        quem.value = i.quem || ""; quem.onchange = function () { if (quem.value) { tirados[i.id] = [i.preco, i.custo]; i.preco = i.custo = ""; } else { var a = tirados[i.id] || ["", ""]; i.preco = a[0]; i.custo = a[1]; } i.quem = quem.value; pr.campo.value = i.preco; cs.campo.value = i.custo; semErro(pr.campo); vq(); sub(); };
        cs.campo.addEventListener("input", function () { soNumero(cs.campo); i.custo = cs.campo.value; sub(); }); cs.campo.addEventListener("blur", function () { i.custo = cs.campo.value = C.campoReais(C.lerReais(cs.campo.value)); guardar(); });
        un.value = i.un; un.onchange = function () { i.un = un.value; guardar(); };
        function sub() { var s = C.sobra({ itens: [i] }); vs.textContent = C.reais(C.subtotal(i)); sb.textContent = s.tem ? (s.valor < 0 ? "Você perde " + C.reais(-s.valor) + " neste material." : "Sobra " + C.reais(s.valor) + " neste material.") : ""; mexeu(); }
        function anda(d) { var x = Math.max(d < 0 ? 0 : 1000, (C.lerQtd(q.value) || 0) + d); if (x < 1) x = 1000; q.value = i.qtd = C.qtd(x); semErro(q); sub(); }
        q.addEventListener("input", function () { soNumero(q); i.qtd = q.value; semErro(q); sub(); }); pr.campo.addEventListener("blur", function () { i.preco = pr.campo.value = C.campoReais(C.lerReais(pr.campo.value)); guardar(); });
        caixa = h("div", { class: "cartao item", "data-id": i.id }, h("div", { class: "topo-i" }, nm, h("button", { type: "button", class: "tirar", "aria-label": "Tirar este material", onclick: function () { var k = o.itens.indexOf(i); o.itens.splice(k, 1); refaz(); mexeu(); $("mais-item").focus({ preventScroll: true }); avisar((i.nome.trim() || "Material") + " saiu da lista.", function () { o.itens.splice(k, 0, i); refaz(); mexeu(); }); } }, ic("lixeira"))), h("label", {}, "Quem fornece o material?", quem),
          h("div", { class: "duas" }, h("div", {}, h("span", { class: "rot" }, "Quantidade"), h("div", { class: "conta" }, h("button", { type: "button", "aria-label": "Diminuir", onclick: function () { anda(-1000); } }, ic("menos")), q, h("button", { type: "button", "aria-label": "Aumentar", onclick: function () { anda(1000); } }, ic("mais")))), pr), h("div", { class: "pe" }, un, da, selo), mais);
        vq(); sub(); return caixa;
      };
      var refaz = function () { lista.textContent = ""; o.itens.forEach(function (i) { lista.appendChild(item(i)); }); }, por1 = function (nm) { var i = { id: D.id(), nome: nm || "", qtd: "1", un: "un", preco: "", custo: "", quem: "" }; o.itens.push(i); if (modelos) modelos.hidden = true; lista.appendChild(item(i)); mexeu(); lista.lastChild.querySelector(nm ? '[data-c="preco"]' : "input").focus(); };
      corpo = [h("p", { class: "tit" }, "O que você vai fazer?"), nome, modelos = !o.itens.length && !o.servico.trim() && sug.length > 0 && h("div", {}, h("p", { class: "rot" }, "Ou comece por um modelo ", h("small", {}, "com preço fictício")), h("div", { class: "escolhas" }, sug.map(function (m1) { var s = m1[1]; return h("button", { type: "button", onclick: function () { var x = D.novo({ prox: 0 }, s); o.servico = x.servico; o.itens = x.itens; o.maoDeObra = x.maoDeObra; guardar(); desenhar(true); avisar("Modelo aberto. Troque pelos seus preços."); } }, ic(m1[0]), s.nome); }))), h("h2", {}, "Material"), lista, h("button", { type: "button", id: "mais-item", class: "bt tres", onclick: function () { por1(); } }, ic("mais"), o.itens.length ? "Outro material" : "Colocar material"), prof && prof.comuns && h("div", {}, h("p", { class: "rot" }, "Mais usados"), h("div", { class: "escolhas" }, prof.comuns.map(function (x) { return h("button", { type: "button", onclick: function () { por1(x); } }, ic("mais"), x); }))), h("p", { class: "dica", style: "margin-top:10px" }, "Só vai cobrar a mão de obra? Pode continuar sem material.")];
      refaz();
      frente = function () { semErro(nome.campo); lista.querySelectorAll("[aria-invalid]").forEach(semErro); o.itens = o.itens.filter(function (i) { return i.nome.trim() || C.doCliente(i) || C.lerReais(i.preco) != null; }); var p = null; if (!o.servico.trim()) p = erro(nome.campo, "Escreva o nome do serviço."); C.pendencias(o).forEach(function (f) { if (!f.id) return; var a = lista.querySelector('[data-id="' + f.id + '"] [data-c="' + f.campo + '"]'); if (a) { erro(a, f.msg); p = p || a; } }); if (p) { p.focus(); p.scrollIntoView({ block: "center" }); return; } guardar(); ir("#/editar/" + id + "/2"); };
    }
    if (n === 2) {
      var m = campo("Mão de obra (R$)", { inputmode: "decimal", maxlength: 13, valor: o.maoDeObra, placeholder: "0,00" }, "Quanto vale o seu trabalho?"), ob = campo("Recado para o cliente", { linhas: 3, maxlength: 400, valor: o.obs }, "Se quiser."), det = h("input", { type: "checkbox", checked: !o.detalhar, onchange: function () { o.detalhar = !det.checked; guardar(); } }), si = campo("Entrada (R$)", { inputmode: "decimal", maxlength: 13, valor: o.sinal, placeholder: "0,00" }, "Se pedir sinal."), fimS = h("p", { class: "dica", style: "margin-top:6px" }), sempre = h("input", { type: "checkbox", checked: !!db.perfil.recado && db.perfil.recado === o.obs, onchange: function () { db.perfil.recado = sempre.checked ? ob.campo.value : ""; guardar(); } });
      var rep = h("p", { class: "dica", style: "margin-top:6px" }, "Os materiais do cliente já saem na lista do orçamento. Por isso, a frase “" + C.RECADO + "” não se repete para ele."); rep.hidden = !C.repete(o);
      var vS = function () { var e = C.entrada(o); fimS.textContent = e ? "Fica " + C.reais(total(o) - e) + " para o fim do serviço." : ""; };
      si.campo.addEventListener("input", function () { soNumero(si.campo); o.sinal = si.campo.value; semErro(si.campo); vS(); guardar(); }); si.campo.addEventListener("blur", function () { o.sinal = si.campo.value = C.campoReais(C.lerReais(si.campo.value)); guardar(); }); vS(); m.campo.style.fontSize = "1.6em";
      m.campo.addEventListener("input", function () { soNumero(m.campo); o.maoDeObra = m.campo.value; semErro(m.campo); mexeu(); vS(); }); m.campo.addEventListener("blur", function () { o.maoDeObra = m.campo.value = C.campoReais(C.lerReais(m.campo.value)); guardar(); }); ob.campo.addEventListener("input", function () { o.obs = ob.campo.value; if (sempre.checked) db.perfil.recado = o.obs; rep.hidden = !C.repete(o); guardar(); });
      corpo = [h("p", { class: "tit" }, "Agora o seu trabalho."), m, h("div", { class: "cartao", style: "margin-top:16px" }, h("dl", { class: "dl" }, h("div", {}, h("dt", {}, "Material"), h("dd", {}, C.reais(C.totais(o).material)))), C.meus(o).length > 0 && h("label", { class: "chave" }, "Mostrar ao cliente só a soma do material", det)), si, fimS, ob, h("div", { class: "escolhas" }, ["Vale por 7 dias.", C.RECADO].map(function (t) { return h("button", { type: "button", onclick: function () { if (ob.campo.value.indexOf(t) < 0) { ob.campo.value = (ob.campo.value.trim() + "\n" + t).trim(); ob.campo.dispatchEvent(new Event("input")); } } }, ic("mais"), t); })), rep, h("label", { class: "chave" }, "Usar este recado nos próximos", sempre)];
      frente = function () { if (!total(o)) return erro(m.campo, "Coloque quanto vale o seu trabalho.").focus(); if ((C.lerReais(o.sinal) || 0) > total(o)) return erro(si.campo, "A entrada está maior que o total.").focus(); ir("#/editar/" + id + "/3"); };
    }
    if (n === 3) {
      rot = "Terminar orçamento"; var c = D.cliente(db, o.clienteId), nc, fc, ec, ach = h("div", { class: "lista", style: "margin-top:10px" });
      if (c) corpo = [h("p", { class: "tit", style: "margin-bottom:14px" }, "Para quem é?"), h("div", { class: "linha" }, bola("perfil"), h("span", { class: "m" }, h("b", {}, c.nome), h("span", { class: "sub" }, c.fone || c.endereco || "Sem telefone"))), link("Trocar cliente", "editar", function () { o.clienteId = ""; guardar(); desenhar(true); }, "fim")];
      else {
        nc = campo("Nome do cliente", { maxlength: 60, autocapitalize: "words" }); fc = campo("WhatsApp", { type: "tel", inputmode: "tel", maxlength: 20 }, "Se tiver."); ec = campo("Endereço do serviço", { maxlength: 160 }, "Se tiver.");
        var mostra = function () { var t = nc.campo.value.trim().toLowerCase(); ach.textContent = ""; db.clientes.filter(function (x) { return !t || x.nome.toLowerCase().indexOf(t) >= 0; }).slice(-3).forEach(function (x) { ach.appendChild(h("button", { type: "button", class: "linha", onclick: function () { o.clienteId = x.id; guardar(); desenhar(true); } }, bola("perfil"), h("span", { class: "m" }, h("b", {}, x.nome), h("span", { class: "sub" }, "Já é seu cliente")), ic("ir"))); }); }; nc.campo.addEventListener("input", function () { semErro(nc.campo); mostra(); }); mostra();
        corpo = [h("p", { class: "tit" }, "Para quem é?"), nc, ach, fc, ec, h("p", { class: "dica", style: "margin-top:12px" }, "Os dados do cliente ficam só neste aparelho."), link("Terminar sem colocar cliente", null, function () { fim(); }, "fim")];
      }
      frente = function () {
        if (!c) { semErro(nc.campo); semErro(fc.campo); if (!nc.campo.value.trim()) return erro(nc.campo, "Escreva o nome do cliente.").focus(); if (fc.campo.value.trim() && !D.fone(fc.campo.value)) return erro(fc.campo, "Confira o telefone. Coloque o DDD e o número.").focus(); var x = db.clientes.filter(function (y) { return D.igual(y.nome, nc.campo.value) && (!fc.campo.value.trim() || D.fone(y.fone) === D.fone(fc.campo.value)); })[0]; if (!x) { x = { id: D.id(), nome: nc.campo.value.trim(), fone: fc.campo.value.trim(), endereco: ec.campo.value.trim(), doc: "", obs: "" }; db.clientes.push(x); } else if (ec.campo.value.trim() && !x.endereco) x.endereco = ec.campo.value.trim(); o.clienteId = x.id; }
        fim();
      };
      var fim = function () {
        guardar(); convite = id; T.evento("marco", "montou"); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); ir("#/orcamento/" + id);
      };
    }
    return { titulo: o.num && o.status !== "rascunho" ? "Mudar orçamento" : "Novo orçamento", volta: n > 1 ? "#/editar/" + id + "/" + (n - 1) : "#/orcamentos", nome: "montar passo " + n, corpo: [h("p", { class: "passo-n" }, "Passo " + n + " de 3"), h("div", { class: "passos", "aria-hidden": "true" }, [1, 2, 3].map(function (i) { return h("i", { class: i <= n ? "ok" : "" }); })), corpo], soma: h("div", { class: "soma" }, h("div", {}, h("p", { class: "l", "aria-live": "polite" }, h("span", {}, "Total", h("small", { style: "display:block;font-weight:500;color:#C2CEE4" }, "Salvo neste aparelho")), tot), bt(rot, n === 3 ? "visto" : null, frente))) };
  };

  /* ---------- perfil e menu ---------- */
  telas.menu = function () { return { titulo: "Mais", corpo: h("div", { class: "menu-l" }, [["notas", "Nota fiscal", "Dados prontos para fazer no site oficial"], ["sobrou", "Quanto sobrou", "O que fica com você no mês"], ["servicos", "Serviços", "Do sim do cliente até receber"], ["clientes", "Clientes", "Contato e histórico"], ["perfil", "Perfil", "Seu nome, letra, cópia de segurança"], ["situacao", "O que já funciona", "E o que ainda vem"]].map(function (x) { return h("a", { class: "linha", href: "#/" + x[0] }, bola({ situacao: "visto", notas: "nota", sobrou: "bolso" }[x[0]] || x[0]), h("span", { class: "m" }, h("b", {}, x[1]), h("span", { class: "sub" }, x[2])), ic("ir")); })) }; };
  var instalar = null; addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); instalar = e; if (rota[0] === "perfil") desenhar(true); });
  telas.perfil = function () {
    var p = db.perfil; function c(k, r, at, d) { var l = campo(r, Object.assign({ valor: p[k] }, at), d); l.campo.addEventListener("input", function () { p[k] = l.campo.value; guardar(); }); return l; }
    function ch(k, r, f) { var i = h("input", { type: "checkbox", checked: k === "letra" ? p.letra : p.tema === "escuro", onchange: function () { f(i.checked); guardar(); aspecto(); } }); return h("label", { class: "chave" }, r, i); }
    var s = h("select", { onchange: function () { p.profissao = s.value; guardar(); } }, h("option", { value: "" }, "Escolher"), Object.keys(CAT).map(function (k) { return h("option", { value: k }, CAT[k].nome); })), arq = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: trazer }); s.value = p.profissao;
    var fora = matchMedia("(display-mode: standalone)").matches || navigator.standalone, ios = /iPhone|iPad/.test(navigator.userAgent);
    return { titulo: "Perfil", menu: true, corpo: [h("p", { class: "sub" }, "Aparece no topo do seu orçamento."), c("nome", "Seu nome", { maxlength: 60, autocapitalize: "words" }), c("empresa", "Nome da empresa", { maxlength: 60 }, "Se tiver."), c("fone", "Seu WhatsApp", { type: "tel", inputmode: "tel", maxlength: 20 }), h("label", {}, "O que você faz", s),
      h("h2", {}, "Tela"), h("div", { class: "cartao" }, ch("letra", "Letra maior", function (v) { p.letra = v; }), ch("tema", "Fundo escuro", function (v) { p.tema = v ? "escuro" : "claro"; })),
      !fora && [h("h2", {}, "Colocar na tela do celular"), instalar ? bt("Instalar aplicativo", "baixar", function () { instalar.prompt(); instalar = null; }) : h("p", {}, ios ? "No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início." : "No Chrome do celular, abra o menu de três pontos e toque em Instalar aplicativo ou Adicionar à tela inicial.")],
      h("h2", {}, "Seus dados"), h("p", { style: "margin-bottom:12px" }, "Tudo fica só neste aparelho. Se você trocar de celular ou limpar o navegador, perde. Baixe uma cópia de vez em quando."), bt("Baixar cópia de segurança", "baixar", function () { baixar(new Blob([JSON.stringify(db)], { type: "application/json" }), "dono-do-servico-" + D.dia() + ".json"); avisar("Cópia baixada."); }, "dois"), bt("Trazer uma cópia", "copiar", function () { arq.click(); }, "tres"), arq,
      link("Apagar tudo deste aparelho", "lixeira", function () { folha("Apagar tudo?", function (fecha) { return [h("p", { style: "margin-top:10px" }, "Orçamentos, clientes, agenda e pagamentos somem deste aparelho. Não dá para voltar atrás, a não ser que você tenha uma cópia."), bt("Não apagar", null, fecha), bt("Apagar tudo", "lixeira", function () { try { localStorage.removeItem(D.CHAVE); } catch (e) {} db = null; fecha(); ir("#/inicio"); }, "tres")]; }); }, "fim")] };
  };
  function trazer(e) { var f = e.target.files[0]; e.target.value = ""; if (!f) return; if (f.size > 5e6) return avisar("Arquivo grande demais para ser uma cópia do aplicativo."); f.text().then(function (t) { var x = null; try { x = D.limpar(JSON.parse(t)); } catch (er) {} if (!x) return avisar("Este arquivo não é uma cópia do Dono do Serviço."); folha("Trazer esta cópia?", function (fecha) { return [h("p", { style: "margin-top:10px" }, "Ela tem " + x.orcamentos.length + " orçamentos e " + x.clientes.length + " clientes. Vai ficar no lugar do que está aqui agora."), bt("Trazer cópia", "visto", function () { fecha(); mudar(function () { db = x; }, "Cópia trazida."); aspecto(); }), bt("Deixar como está", null, fecha, "tres")]; }); }); }
  telas.situacao = function () {
    function g(t, cl, r, l) { return h("div", { class: "cartao" }, h("h2", { style: "margin-top:0" }, t), h("ul", { class: "lista" }, l.map(function (x) { return h("li", {}, h("span", { class: "selo " + cl }, r), " ", x); }))); }
    return { titulo: "O que já funciona", menu: true, corpo: [g("Pode usar", "pronto", "Funciona", ["Orçamento com material, mão de obra e total", "PDF e mensagem para o WhatsApp", "Lista de compras separada", "Clientes e histórico", "Agenda de visitas e serviços", "Andamento do serviço", "Anotar pagamento, cobrar quem deve e dar recibo", "Link para o cliente mandar os dados da nota", "Nota pronta para o aplicativo do governo ou o contador", "Quanto sobrou de cada serviço", "Uso sem internet depois de aberto"]), g("É só para experimentar", "enviado", "Exemplo", ["Modelos de serviço com preço fictício", "Dados de exemplo da primeira tela"]), g("Ainda não existe", "", "Vem depois", ["Conta com senha e uso em dois aparelhos", "Emitir a nota sem sair do aplicativo", "Aviso de compromisso no celular", "Cobrar por Pix ou cartão pelo aplicativo", "Cliente aprovar pela internet", "Serviço adicional com novo aceite", "Equipe com vários funcionários"])] };
  };

  /* ---------- entrada ---------- */
  function boas() {
    document.body.classList.add("entrada"); por($("conteudo"), h("div", { class: "boas" }, h("img", { class: "logo", src: "../marca/logo-512.webp", alt: "", width: 132, height: 132 }), T.ligado() ? [h("h1", {}, "Vamos testar juntos."), h("p", {}, "Monte um orçamento de 4 tomadas a R$ 18 cada, com R$ 150 de mão de obra, para a cliente Marta. Mande no WhatsApp para você mesmo. Depois volte ao início e ache o orçamento de novo."), h("p", {}, "Estamos testando o aplicativo, não você. O tempo e os toques ficam anotados neste aparelho."), bt("Começar o teste", null, function () { T.comecar(); entra(D.vazio()); })]
      : [h("h1", {}, "Você cuida do serviço. A gente te ajuda a organizar o resto."), h("p", {}, "Orçamento, cliente, agenda e recebimento no seu celular. Sem cadastro."), bt("Começar", null, function () { entra(D.vazio()); }), bt("Ver com dados de exemplo", null, function () { entra(D.exemplo(CAT)); }, "tres"), h("small", {}, "Versão de teste. Seus dados ficam só neste aparelho.")]));
  }
  function entra(d) { db = d; guardar(); document.body.classList.remove("entrada"); aspecto(); if (!simulado()) desenhar(); }
  // Orçamento começado na página do site.
  function simulado() { var s; try { s = JSON.parse(localStorage.getItem("dds.simulado")); localStorage.removeItem("dds.simulado"); } catch (e) {} if (!s) return false; var x = D.limpar({ clientes: [], orcamentos: [s] }).orcamentos[0]; x.num = db.prox++; x.status = "rascunho"; x.pagamentos = []; db.orcamentos.push(x); guardar(); ir("#/editar/" + x.id + "/1"); return true; }

  function aspecto() { var r = document.documentElement; r.classList.toggle("letra", !!(db && db.perfil.letra)); r.classList.toggle("escuro", !!(db && db.perfil.tema === "escuro")); }
  function barra(atual) {
    var pai = { orcamento: "orcamentos", editar: "orcamentos", cliente: "clientes", situacao: "menu", notas: "inicio", cobrar: "inicio", sobrou: "inicio", lembrar: "inicio", guia: "inicio" }[atual] || atual, n = $("nav"); n.textContent = "";
    [["inicio", "Início"], ["orcamentos", "Orçamentos"], ["servicos", "Serviços", "so-largo"], ["clientes", "Clientes", "so-largo"], ["agenda", "Agenda"], ["financeiro", "Financeiro"], ["perfil", "Perfil", "so-largo"], ["menu", "Mais", "so-fino"]].forEach(function (x) { var a = pai === x[0] || (x[0] === "menu" && ["servicos", "clientes", "perfil"].indexOf(pai) >= 0); n.appendChild(h("a", { href: "#/" + x[0], class: x[2], "aria-current": a ? "page" : null }, ic(x[0]), x[1])); });
  }
  function faixa() {
    var f = $("faixa"); f.textContent = "";
    if (T.ligado() && T.comecou()) por(f, h("div", { class: "faixa" }, T.acabou() ? "Teste terminado." : "Teste: 4 tomadas a R$ 18, mão de obra R$ 150, para Marta. Mande e ache de novo.", h("button", { type: "button", onclick: function () { if (!T.acabou()) T.desistir(); resultado(); } }, T.acabou() ? "Ver resultado" : "Quero parar")));
    else if (db.exemplo) por(f, h("div", { class: "faixa" }, "Dados de exemplo, tudo fictício.", h("button", { type: "button", onclick: function () { folha("Começar com os seus dados?", function (fecha) { return [h("p", { style: "margin-top:10px" }, "Os exemplos saem e o aplicativo fica vazio, pronto para você."), bt("Começar com os meus", "visto", function () { fecha(); mudar(function () { db = D.vazio(); }, "Pronto. Agora é com você."); ir("#/inicio"); }), bt("Continuar vendo exemplos", null, fecha, "tres")]; }); } }, "Usar com os meus")));
  }
  function resultado() { faixa(); folha("Resultado do teste", function (fecha) { var r = campo("Mande este texto para quem pediu o teste", { linhas: 11, valor: T.relatorio(), readonly: true }), q = campo("O que foi difícil?", { linhas: 3, maxlength: 600 }, "Pode falar a verdade."); function tudo() { return r.campo.value + "\nO que foi difícil: " + (q.campo.value.trim() || "não respondeu"); } return [q, r, bt("Copiar resultado", "copiar", function () { copiar(tudo(), "Resultado copiado."); }), bt("Mandar no WhatsApp", "whats", function () { location.href = "https://wa.me/?text=" + encodeURIComponent(tudo()); }, "dois"), link("Sair do teste", null, function () { T.limpar(); fecha(); faixa(); }, "fim")]; }); }
  T.quando(function () { setTimeout(function () { faixa(); resultado(); }, 700); });

  var voltouDeFora = false, antes = "";
  function desenhar(mesma) {
    if (!db) { $("topo").textContent = $("nav").textContent = $("rodape").textContent = $("faixa").textContent = $("conteudo").textContent = ""; aspecto(); boas(); return; }
    rota = location.hash.replace(/^#\/?/, "").split("/"); if (rota[0] === "novo") { rota = []; history.replaceState(null, "", "#/orcamentos"); novo(); return; }
    if (rota[0] !== "editar") { var k = db.orcamentos.length; db.orcamentos = db.orcamentos.filter(function (o) { return !D.semNada(o); }); if (k !== db.orcamentos.length) guardar(); }
    if (ultimoMandado && rota[0] !== "orcamento") voltouDeFora = true;
    var t = telas[rota[0]] ? telas[rota[0]](rota[1], rota[2]) : null; if (!t) { rota = ["inicio"]; t = telas.inicio(); }
    var y = scrollY, c = $("conteudo"), top = $("topo"); c.textContent = ""; por(c, t.corpo); top.textContent = "";
    var volta = t.volta || (t.menu && innerWidth < 900 ? "#/menu" : ""); por(top, [volta && h("a", { class: "volta", href: volta, "aria-label": "Voltar" }, ic("voltar")), t.logo && h("img", { class: "logo", src: "../marca/logo-128.webp", alt: "", width: 42, height: 42 }), h("h1", { tabindex: "-1" }, t.titulo)]);
    $("rodape").textContent = ""; por($("rodape"), t.soma); document.body.classList.toggle("com-soma", !!t.soma); $("nav").hidden = !!t.soma && innerWidth < 900; barra(rota[0]); faixa(); document.title = t.titulo + (t.logo ? "" : " · Dono do Serviço");
    if (mesma) scrollTo(0, y); else { scrollTo(0, 0); $("aviso").textContent = ""; if (antes) top.querySelector("h1").focus({ preventScroll: true }); if (antes !== location.hash) T.evento("tela", t.nome || rota[0]); antes = location.hash || "#"; } if (t.depois) t.depois();
  }
  addEventListener("hashchange", function () { document.querySelectorAll("dialog").forEach(function (d) { d.close(); }); desenhar(); });
  addEventListener("storage", function (e) { if (e.key === D.CHAVE) { db = D.abrir(); aspecto(); if (rota[0] !== "editar") desenhar(true); } });
  $("pular").onclick = function (e) { e.preventDefault(); $("conteudo").focus(); };
  if (T.ligado() && !T.comecou()) { db = null; }
  aspecto(); if (!db || !simulado()) desenhar();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("../sw.js").catch(function () {});
})();
