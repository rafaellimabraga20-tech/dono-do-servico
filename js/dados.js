/* Dados do aplicativo: guardar, achar, somar. Não sabe nada de tela.
   Tudo fica no aparelho da pessoa (localStorage). Nada vai para a internet. */
(function (raiz) {
  var C = raiz.DS_CONTA || (typeof require !== "undefined" && require("./orcamento.js")), CHAVE = "dds.v1";
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function dois(n) { return String(n).padStart(2, "0"); }
  function dia(d, mais) { d = d ? new Date(d) : new Date(); if (mais) d.setDate(d.getDate() + mais); return d.getFullYear() + "-" + dois(d.getMonth() + 1) + "-" + dois(d.getDate()); }
  function vazio() { return { versao: 1, exemplo: false, prox: 1, perfil: { nome: "", empresa: "", fone: "", profissao: "", letra: false, recado: "", tema: "claro", pix: "", regime: "", codigo: "", contador: "", guia: [] }, clientes: [], orcamentos: [], visitas: [] }; }
  function txt(v, n) { return String(v == null ? "" : v).slice(0, n || 200); }
  function data(v) { return /^\d{4}-\d\d-\d\d$/.test(v) ? v : ""; }
  function nota(n) { n = n || {}; return { st: ["feita", "nao"].indexOf(n.st) < 0 ? "" : n.st, num: txt(n.num, 30), para: ["pessoa", "empresa"].indexOf(n.para) < 0 ? "" : n.para }; }
  // Confere CPF e CNPJ pelos dígitos, inclusive o CNPJ novo, que pode ter letras.
  function doc(t) {
    var v = String(t || "").toUpperCase().replace(/[^0-9A-Z]/g, ""), cpf = /^\d{11}$/.test(v); if (!cpf && !/^[0-9A-Z]{12}\d\d$/.test(v) || /^(.)\1+$/.test(v)) return null;
    for (var n = v.length - 2; n < v.length; n++) { var s = 0, p = 2; for (var i = n - 1; i >= 0; i--) { s += (v.charCodeAt(i) - 48) * p; p = !cpf && p === 9 ? 2 : p + 1; } var r = s % 11; if ((r < 2 ? 0 : 11 - r) !== +v[n]) return null; }
    return { tipo: cpf ? "pessoa" : "empresa", texto: cpf ? v.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4") : v.replace(/(..)(...)(...)(....)(..)/, "$1.$2.$3/$4-$5") };
  }
  // Aceita só o formato conhecido. Serve para abrir o que foi guardado e para trazer cópia de segurança.
  function limpar(x) {
    if (!x || typeof x !== "object" || !Array.isArray(x.orcamentos) || !Array.isArray(x.clientes)) return null;
    var v = vazio(), p = x.perfil || {}; v.exemplo = !!x.exemplo;
    v.perfil = { nome: txt(p.nome, 60), empresa: txt(p.empresa, 60), fone: txt(p.fone, 20), profissao: txt(p.profissao, 20), letra: !!p.letra, recado: txt(p.recado, 400), tema: p.tema === "escuro" ? "escuro" : "claro", pix: txt(p.pix, 80), regime: ["mei", "outra", "sem"].indexOf(p.regime) < 0 ? "" : p.regime, codigo: txt(p.codigo, 40), contador: txt(p.contador, 20), guia: (Array.isArray(p.guia) ? p.guia : []).filter(function (n) { return n >= 0 && n < 4; }).map(Number) };
    v.clientes = x.clientes.filter(Boolean).map(function (c) { return { id: txt(c.id, 40) || id(), nome: txt(c.nome, 60), fone: txt(c.fone, 20), endereco: txt(c.endereco, 160), doc: txt(c.doc, 20), nomeNota: txt(c.nomeNota, 100), endNota: txt(c.endNota, 160), email: txt(c.email, 80), obs: txt(c.obs, 400) }; });
    var st = ["rascunho", "enviado", "aceito", "recusado"];
    v.orcamentos = x.orcamentos.filter(Boolean).map(function (o) {
      return { id: txt(o.id, 40) || id(), num: Number(o.num) || 0, servico: txt(o.servico, 80), maoDeObra: txt(o.maoDeObra, 13), clienteId: txt(o.clienteId, 40), obs: txt(o.obs, 400), sinal: txt(o.sinal, 13), msg: txt(o.msg, 3000), msgDe: txt(o.msgDe, 3000), detalhar: o.detalhar !== false, status: st.indexOf(o.status) < 0 ? "rascunho" : o.status,
        criado: data(o.criado) || dia(), data: data(o.data), hora: /^\d\d:\d\d$/.test(o.hora) ? o.hora : "", feito: data(o.feito), enviado: data(o.enviado), lembrado: data(o.lembrado), nota: nota(o.nota), gastos: (Array.isArray(o.gastos) ? o.gastos : []).filter(Boolean).map(function (g) { return { id: txt(g.id, 40) || id(), nome: txt(g.nome, 40), valor: Math.max(0, Math.round(Number(g.valor)) || 0) }; }), comprados: (Array.isArray(o.comprados) ? o.comprados : []).map(String),
        itens: (Array.isArray(o.itens) ? o.itens : []).map(function (i) { return { id: txt(i.id, 40) || id(), nome: txt(i.nome, 60), qtd: txt(i.qtd, 8), un: txt(i.un, 10) || "un", preco: txt(i.preco, 12), custo: txt(i.custo, 12), quem: i.quem === "cliente" ? "cliente" : "" }; }),
        pagamentos: (Array.isArray(o.pagamentos) ? o.pagamentos : []).map(function (g) { return { id: txt(g.id, 40) || id(), valor: Math.max(0, Math.round(Number(g.valor)) || 0), data: data(g.data) || dia(), como: txt(g.como, 20) }; }) };
    });
    v.visitas = (Array.isArray(x.visitas) ? x.visitas : []).filter(function (a) { return a && data(a.data); }).map(function (a) { return { id: txt(a.id, 40) || id(), titulo: txt(a.titulo, 80), clienteId: txt(a.clienteId, 40), data: a.data, hora: /^\d\d:\d\d$/.test(a.hora) ? a.hora : "" }; });
    v.prox = Math.max(Number(x.prox) || 1, v.orcamentos.reduce(function (m, o) { return Math.max(m, o.num + 1); }, 1));
    return v;
  }
  function abrir() { try { return limpar(JSON.parse(localStorage.getItem(CHAVE))); } catch (e) { return null; } }
  function guardar(d) { try { localStorage.setItem(CHAVE, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function novo(d, s) {
    return { id: id(), num: d.prox++, servico: s ? s.nome : "", maoDeObra: s ? C.campoReais(s.maoDeObra) : "", clienteId: "", obs: d.perfil ? d.perfil.recado : "", sinal: "", msg: "", msgDe: "", detalhar: true, status: "rascunho", criado: dia(), data: "", hora: "", feito: "", enviado: "", lembrado: "", nota: nota(), gastos: [], comprados: [], pagamentos: [],
      itens: s ? s.itens.map(function (i) { return { id: id(), nome: i.nome, qtd: i.qtd, un: i.un, preco: C.campoReais(i.preco), custo: "", quem: "" }; }) : [] };
  }
  function repetir(d, o) { var n = JSON.parse(JSON.stringify(o)); n.id = id(); n.num = d.prox++; n.status = "rascunho"; n.criado = dia(); n.data = n.hora = n.feito = n.enviado = n.lembrado = ""; n.nota = nota(); n.gastos = []; n.pagamentos = []; n.comprados = []; n.msg = n.msgDe = ""; n.itens.forEach(function (i) { i.id = id(); }); return n; }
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
  // A resposta do cliente vai e volta como mensagem comum: dá para ler, conferir e colar.
  function textoDados(x) { function l(s) { return String(s || "").replace(/\s+/g, " ").trim(); } return ["Dados para a nota fiscal", (x.tipo === "empresa" ? "CNPJ: " : "CPF: ") + x.doc, "Nome: " + l(x.nome), "Endereço: " + l(x.endereco)].concat(l(x.email) ? "E-mail: " + l(x.email) : [], x.num ? "Orçamento número " + x.num : []).join("\n"); }
  function lerDados(t) {
    t = String(t || "").slice(0, 3000); var r = { doc: null, nome: "", endereco: "", email: "" };
    function pega(re) { var m = t.match(re); return m ? m[1].replace(/[*_]/g, "").trim() : ""; }
    (t.toUpperCase().match(/[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\/?[0-9A-Z]{4}-?\d{2}|\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g) || []).some(function (d) { return (r.doc = doc(d)); });
    r.nome = txt(pega(/(?:^|\n)[*\s]*(?:nome(?: completo| da empresa)?|raz[aã]o social)[*\s]*:[ \t]*(.+)/i), 100); r.endereco = txt(pega(/(?:^|\n)[*\s]*endere[cç]o[*\s]*:[ \t]*(.+)/i), 160); r.email = txt(pega(/([^\s:<>*]+@[^\s<>*]+\.[a-z]{2,})/i), 80);
    return r.doc || r.nome ? r : null;
  }
  // As quatro dores do início, já contadas.
  function dores(d) {
    function so(f) { return d.orcamentos.filter(f).sort(function (a, b) { return b.num - a.num; }); }
    return { notas: so(function (o) { return o.status === "aceito" && o.feito && !o.nota.st; }), cobrar: so(function (o) { return etapa(o) === "receber"; }), lembrar: so(function (o) { return o.status === "enviado"; }) };
  }
  function exemplo(cat) {
    var d = vazio(); d.exemplo = true; d.perfil.nome = "Carlos"; d.perfil.empresa = "Carlos Serviços"; d.perfil.profissao = "eletrica";
    d.clientes = [["Marta Exemplo", "Rua das Flores, 120"], ["Seu Antônio Exemplo", "Av. Central, 45"], ["Padaria Exemplo", "Praça da Matriz, 8"]].map(function (c) { return { id: id(), nome: c[0], fone: "", endereco: c[1], doc: "", nomeNota: "", endNota: "", email: "", obs: "" }; });
    function s(p, k) { return cat[p].servicos.filter(function (x) { return x.id === k; })[0]; }
    function o(sv, cl, mais) { var n = Object.assign(novo(d, sv), { clienteId: d.clientes[cl].id }, mais); d.orcamentos.push(n); return n; }
    var a = o(s("eletrica", "chuveiro"), 1, { status: "aceito", criado: dia(null, -9), data: dia(null, -4), hora: "09:00", feito: dia(null, -4) }); a.pagamentos = [{ id: id(), valor: C.totais(a).total, data: dia(null, -3), como: "Pix" }];
    var b = o(s("eletrica", "luminarias"), 2, { status: "aceito", criado: dia(null, -6), data: dia(null, -1), hora: "14:00", feito: dia(null, -1) }); b.pagamentos = [{ id: id(), valor: 20000, data: dia(null, -1), como: "Dinheiro" }]; b.gastos = [{ id: id(), nome: "Combustível", valor: 3000 }]; d.perfil.regime = "mei";
    o(s("eletrica", "tomadas"), 0, { status: "aceito", criado: dia(null, -2), data: dia(), hora: "15:30" });
    o(s("eletrica", "chuveiro"), 0, { status: "enviado", criado: dia(null, -4), enviado: dia(null, -4) });
    d.visitas = [{ id: id(), titulo: "Ver o quadro de luz", clienteId: d.clientes[1].id, data: dia(null, 1), hora: "08:00" }];
    return d;
  }
  var api = { CHAVE: CHAVE, id: id, dia: dia, vazio: vazio, limpar: limpar, abrir: abrir, guardar: guardar, novo: novo, repetir: repetir, semNada: semNada, recebido: recebido, falta: falta, etapa: etapa, cliente: cliente, igual: igual, visao: visao, fone: fone, mes: mes, doc: doc, textoDados: textoDados, lerDados: lerDados, dores: dores, exemplo: exemplo };
  if (typeof module !== "undefined") module.exports = api; else raiz.DS_DADOS = api;
})(typeof window !== "undefined" ? window : this);
