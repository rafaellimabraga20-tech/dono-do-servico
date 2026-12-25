/* Dados do aplicativo: guardar, achar, somar. Não sabe nada de tela.
   Tudo fica no aparelho da pessoa (localStorage). Nada vai para a internet. */
(function (raiz) {
  var C = raiz.DS_CONTA || (typeof require !== "undefined" && require("./orcamento.js")), CHAVE = "dds.v1";
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function dois(n) { return String(n).padStart(2, "0"); }
  function dia(d, mais) { d = d ? new Date(d) : new Date(); if (mais) d.setDate(d.getDate() + mais); return d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate()); }
  function vazio() { return { versao: 1, exemplo: false, prox: 1, perfil: { nome: "", empresa: "", fone: "", profissao: "", letra: false, recado: "", tema: "claro" }, clientes: [], orcamentos: [], visitas: [] }; }
  function txt(v, n) { return String(v == null ? "" : v).slice(0, n || 200); }
  function data(v) { return /^\d{4}-\d\d-\d\d$/.test(v) ? v : ""; }
  // Aceita só o formato conhecido. Serve para abrir o que foi guardado e para trazer cópia de segurança.
  function limpar(x) {
    if (!x || typeof x !== "object" || !Array.isArray(x.orcamentos) || !Array.isArray(x.clientes)) return null;
    var v = vazio(), p = x.perfil || {}; v.exemplo = !!x.exemplo;
    v.perfil = { nome: txt(p.nome, 60), empresa: txt(p.empresa, 60), fone: txt(p.fone, 20), profissao: txt(p.profissao, 20), letra: !!p.letra, recado: txt(p.recado, 400), tema: p.tema === "escuro" ? "escuro" : "claro" };
    v.clientes = x.clientes.filter(Boolean).map(function (c) { return { id: txt(c.id, 40) || id(), nome: txt(c.nome, 60), fone: txt(c.fone, 20), endereco: txt(c.endereco, 160), obs: txt(c.obs, 400) }; });
    var st = ["rascunho", "enviado", "aceito", "recusado"];
    v.orcamentos = x.orcamentos.filter(Boolean).map(function (o) {
      return { id: txt(o.id, 40) || id(), num: Number(o.num) || 0, servico: txt(o.servico, 80), maoDeObra: txt(o.maoDeObra, 13), clienteId: txt(o.clienteId, 40), obs: txt(o.obs, 400), sinal: txt(o.sinal, 13), msg: txt(o.msg, 3000), msgDe: txt(o.msgDe, 3000), detalhar: o.detalhar !== false, status: st.indexOf(o.status) < 0 ? "rascunho" : o.status,
        criado: data(o.criado) || dia(), data: data(o.data), hora: /^\d\d:\d\d$/.test(o.hora) ? o.hora : "", feito: data(o.feito), comprados: (Array.isArray(o.comprados) ? o.comprados : []).map(String),
        itens: (Array.isArray(o.itens) ? o.itens : []).map(function (i) { return { id: txt(i.id, 40) || id(), nome: txt(i.nome, 60), qtd: txt(i.qtd, 8), un: txt(i.un, 10) || "un", preco: txt(i.preco, 12), custo: txt(i.custo, 12) }; }),
        pagamentos: (Array.isArray(o.pagamentos) ? o.pagamentos : []).map(function (g) { return { id: txt(g.id, 40) || id(), valor: Math.max(0, Math.round(Number(g.valor)) || 0), data: data(g.data) || dia(), como: txt(g.como, 20) }; }) };
    });
    v.visitas = (Array.isArray(x.visitas) ? x.visitas : []).filter(function (a) { return a && data(a.data); }).map(function (a) { return { id: txt(a.id, 40) || id(), titulo: txt(a.titulo, 80), clienteId: txt(a.clienteId, 40), data: a.data, hora: /^\d\d:\d\d$/.test(a.hora) ? a.hora : "" }; });
    v.prox = Math.max(Number(x.prox) || 1, v.orcamentos.reduce(function (m, o) { return Math.max(m, o.num + 1); }, 1));
    return v;
  }
  function abrir() { try { return limpar(JSON.parse(localStorage.getItem(CHAVE))); } catch (e) { return null; } }
  function guardar(d) { try { localStorage.setItem(CHAVE, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function novo(d, s) {
    return { id: id(), num: d.prox++, servico: s ? s.nome : "", maoDeObra: s ? C.campoReais(s.maoDeObra) : "", clienteId: "", obs: d.perfil ? d.perfil.recado : "", sinal: "", msg: "", msgDe: "", detalhar: true, status: "rascunho", criado: dia(), data: "", hora: "", feito: "", comprados: [], pagamentos: [],
      itens: s ? s.itens.map(function (i) { return { id: id(), nome: i.nome, qtd: i.qtd, un: i.un, preco: C.campoReais(i.preco), custo: "" }; }) : [] };
  }
  function repetir(d, o) { var n = JSON.parse(JSON.stringify(o)); n.id = id(); n.num = d.prox++; n.status = "rascunho"; n.criado = dia(); n.data = n.hora = n.feito = ""; n.pagamentos = []; n.comprados = []; n.msg = n.msgDe = ""; n.itens.forEach(function (i) { i.id = id(); }); return n; }
  function semNada(o) { return !o.servico.trim() && !C.validos(o).length && !C.lerReais(o.maoDeObra); }
  function recebido(o) { return o.pagamentos.reduce(function (s, p) { return s + p.valor; }, 0); }
  function falta(o) { return Math.max(0, C.totais(o).total - recebido(o)); }
  function etapa(o) {
    if (o.status !== "aceito") return o.status;
    if (!o.feito) return o.data ? "marcado" : "marcar";
    return falta(o) > 0 ? "receber" : "concluido";
  }
  function cliente(d, i) { return d.clientes.filter(function (c) { return c.id === i; })[0] || null; }
  function igual(a, b) { function n(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(); } return n(a) === n(b); }
  // Junta o orçamento guardado com cliente e empresa, no formato que a conta já usava.
  function visao(d, o) { var c = cliente(d, o.clienteId); return Object.assign({}, o, { cliente: c ? c.nome : "", empresa: d.perfil.empresa || d.perfil.nome }); }
  function fone(t) { var n = String(t || "").replace(/\D/g, ""); if (n.length > 11 && n.slice(0, 2) === "55") n = n.slice(2); return n.length === 10 || n.length === 11 ? n : ""; }
  function mes(d, m) {
    var r = { recebido: 0, falta: 0, pagos: [], devem: [] };
    d.orcamentos.forEach(function (o) { o.pagamentos.forEach(function (p) { if (p.data.slice(0, 7) === m) { r.recebido += p.valor; r.pagos.push({ o: o, p: p }); } }); if (o.status === "aceito" && falta(o)) { r.falta += falta(o); r.devem.push(o); } });
    r.pagos.sort(function (a, b) { return a.p.data < b.p.data ? 1 : -1; }); return r;
  }
  function exemplo(cat) {
    var d = vazio(); d.exemplo = true; d.perfil.nome = "Carlos"; d.perfil.empresa = "Carlos Serviços"; d.perfil.profissao = "eletrica";
    d.clientes = [["Marta Exemplo", "Rua das Flores, 120"], ["Seu Antônio Exemplo", "Av. Central, 45"], ["Padaria Exemplo", "Praça da Matriz, 8"]].map(function (c) { return { id: id(), nome: c[0], fone: "", endereco: c[1], obs: "" }; });
    function s(p, k) { return cat[p].servicos.filter(function (x) { return x.id === k; })[0]; }
    function o(sv, cl, mais) { var n = Object.assign(novo(d, sv), { clienteId: d.clientes[cl].id }, mais); d.orcamentos.push(n); return n; }
    var a = o(s("eletrica", "chuveiro"), 1, { status: "aceito", criado: dia(null, -9), data: dia(null, -4), hora: "09:00", feito: dia(null, -4) }); a.pagamentos = [{ id: id(), valor: C.totais(a).total, data: dia(null, -3), como: "Pix" }];
    var b = o(s("eletrica", "luminarias"), 2, { status: "aceito", criado: dia(null, -6), data: dia(null, -1), hora: "14:00", feito: dia(null, -1) }); b.pagamentos = [{ id: id(), valor: 20000, data: dia(null, -1), como: "Dinheiro" }];
    o(s("eletrica", "tomadas"), 0, { status: "aceito", criado: dia(null, -2), data: dia(), hora: "15:30" });
    o(s("eletrica", "chuveiro"), 0, { status: "enviado", criado: dia(null, -1) });
    d.visitas = [{ id: id(), titulo: "Ver o quadro de luz", clienteId: d.clientes[1].id, data: dia(null, 1), hora: "08:00" }];
    return d;
  }
  var api = { CHAVE: CHAVE, id: id, dia: dia, vazio: vazio, limpar: limpar, abrir: abrir, guardar: guardar, novo: novo, repetir: repetir, semNada: semNada, recebido: recebido, falta: falta, etapa: etapa, cliente: cliente, igual: igual, visao: visao, fone: fone, mes: mes, exemplo: exemplo };
  if (typeof module !== "undefined") module.exports = api; else raiz.DS_DADOS = api;
})(typeof window !== "undefined" ? window : this);
