/* Ícones próprios. Traço arredondado como o visto da logo; a parte com class="a" acende em dourado. */
(function (r) {
  var p = {
    inicio: '<path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path class="a" d="M9 14l2.2 2.3L15.5 12"/>',
    orcamentos: '<path d="M6 3h9l4 4v14H6zM15 3v4h4"/><path class="a" d="M9 14l2.2 2.3L15.5 12"/>',
    servicos: '<path d="M14.5 6.5a4 4 0 0 1 5-3.6L17 5.5 18.5 7l2.6-2.5a4 4 0 0 1-5.4 5L7 18.3a2 2 0 0 1-3-3l8.8-8.7"/><path class="a" d="M15 17l2 2 4-4.5"/>',
    clientes: '<circle cx="10" cy="8" r="4"/><path d="M3 20c.5-4 3.3-6 7-6 1.5 0 2.8.3 3.9.9"/><path class="a" d="M15.5 18.5l2 2 4-4.5"/>',
    agenda: '<path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7"/><path class="a" d="M9 15l2.2 2 4-3.8"/>',
    financeiro: '<path d="M3 6.5h18v11H3z"/><circle class="a" cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
    perfil: '<circle cx="12" cy="8.5" r="4"/><path class="a" d="M4.5 20.5c.8-4 3.6-6 7.5-6s6.7 2 7.5 6"/>',
    menu: '<path d="M4 7h16M4 17h16"/><path class="a" d="M4 12h11"/>',
    mais: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', voltar: '<path d="M14.5 5L8 12l6.5 7"/>', ir: '<path d="M9.5 5l6.5 7-6.5 7"/>', visto: '<path class="a" d="M4.5 13l5 5.5L20 6"/>', fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
    lixeira: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13.5h10L18 7M10 11v5.5M14 11v5.5"/>',
    compras: '<path d="M5 8h14l-1 12.5H6z"/><path class="a" d="M8.5 11V7a3.5 3.5 0 0 1 7 0v4"/>',
    mao: '<path d="M4 13V9.5a8 8 0 0 1 16 0V13M2.5 16.5h19V13h-19z"/><path class="a" d="M9.5 9V3.5M14.5 9V3.5"/>',
    whats: '<path d="M4 20l1.2-4A8.3 8.3 0 1 1 8.3 19z"/><path class="a" d="M9 12.5l2.2 2.2 4-4.2"/>',
    pdf: '<path d="M6 3h9l4 4v6M6 3v18h5M15 3v4h4"/><path class="a" d="M17 15v6M14 18.5l3 3 3-3"/>',
    copiar: '<path d="M8 8h12v12H8z"/><path class="a" d="M16 8V4H4v12h4"/>', editar: '<path d="M4 20l1-4.5L16 4.5 19.5 8 8.5 19z"/><path class="a" d="M13.5 7l3.5 3.5"/>',
    telefone: '<path d="M6 3.5h3.5l1.5 5-2.2 1.5a12 12 0 0 0 5.2 5.2l1.5-2.2 5 1.5V18a2.5 2.5 0 0 1-2.7 2.5A16.5 16.5 0 0 1 3.5 6.2 2.5 2.5 0 0 1 6 3.5z"/>',
    lugar: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle class="a" cx="12" cy="9.5" r="2.3"/>', relogio: '<circle cx="12" cy="12" r="8.5"/><path class="a" d="M12 7.5V12l3 2"/>', olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle class="a" cx="12" cy="12" r="2.8"/>', baixar: '<path class="a" d="M12 4v11M7.5 11l4.5 4.5L16.5 11"/><path d="M4 16v4h16v-4"/>',
    eletrica: '<path d="M7 9h10v3.5a5 5 0 0 1-10 0zM12 17.5V21"/><path class="a" d="M9.5 9V4M14.5 9V4"/>',
    hidraulica: '<path d="M3 9h9a5 5 0 0 1 5 5h-4a1.5 1.5 0 0 0-1.5-1.5H3zM8 9V5M5 5h6"/><path class="a" d="M15 17.5s-1.8 1.8-1.8 2.7a1.8 1.8 0 0 0 3.6 0c0-.9-1.8-2.7-1.8-2.7z"/>',
    pintura: '<path d="M4 4h13v5H4zM17 6.5h3V12h-8v3"/><path class="a" d="M12 15v6"/>',
    clima: '<path d="M3 5h18v7H3zM6.5 9h11"/><path class="a" d="M7 15.5c0 2-1.5 2-1.5 4M12 15.5v4.5M17 15.5c0 2 1.5 2 1.5 4"/>',
    limpeza: '<path d="M8 10h7l1.5 11h-10zM9.5 10V6h4V10M13.5 6h3"/><path class="a" d="M19.5 3.5v0M20.5 7v0M19.5 10.5v0M10 15h4"/>',
    montagem: '<path d="M4 4h16v16H4zM12 4v16"/><path class="a" d="M9.5 11v2.5M14.5 11v2.5"/>',
    nota: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path class="a" d="M9 8h6M9 12h6"/>', bolso: '<path d="M3 7.5h16V20H3zM3 7.5L15 4v3.5"/><path class="a" d="M14 13.8h7"/>', sino: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path class="a" d="M10 21h4"/>',
    outro: '<path d="M3 9h18v11H3zM9 9V5h6v4"/><path class="a" d="M3 14h18M12 12.5v3"/>'
  };
  var api = { nomes: Object.keys(p), svg: function (n, c) { return '<svg class="ic' + (c ? " " + c : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (p[n] || p.outro) + "</svg>"; } };
  if (typeof module !== "undefined") module.exports = api; else r.DS_ICONE = api;
})(this);
