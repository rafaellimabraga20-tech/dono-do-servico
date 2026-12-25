/* Catálogo de serviços por profissão. Só dados: nenhuma conta mora aqui.
   Profissão nova = um bloco novo. Preços em centavos, todos FICTÍCIOS. */
(function (raiz) {
  function i(nome, qtd, un, preco) { return { nome: nome, qtd: qtd, un: un, preco: preco }; }
  var catalogo = {
    eletrica: { nome: "Elétrica", comuns: ["Fio", "Disjuntor", "Tomada", "Interruptor", "Conduíte", "Caixinha", "Fita isolante"], servicos: [
      { id: "tomadas", nome: "Trocar tomadas", maoDeObra: 15000, itens: [i("Tomada", "4", "un", 1800)] },
      { id: "chuveiro", nome: "Instalar chuveiro", maoDeObra: 12000, itens: [i("Chuveiro", "1", "un", 9990), i("Conector", "3", "un", 450), i("Fita isolante", "1", "rolo", 790)] },
      { id: "luminarias", nome: "Instalar luminárias", maoDeObra: 24000, itens: [i("Luminária de teto", "3", "un", 6500), i("Fio", "12,5", "m", 320), i("Interruptor", "2", "un", 1490)] }] },
    hidraulica: { nome: "Hidráulica", comuns: ["Cano", "Joelho", "Registro", "Sifão", "Veda rosca", "Cola para cano"], servicos: [
      { id: "torneira", nome: "Trocar torneira", maoDeObra: 9000, itens: [i("Torneira", "1", "un", 8900), i("Fita veda rosca", "1", "rolo", 650)] },
      { id: "vazamento", nome: "Consertar vazamento", maoDeObra: 18000, itens: [i("Cano", "2", "m", 1450), i("Joelho", "4", "un", 390), i("Cola para cano", "1", "un", 1290)] }] },
    pintura: { nome: "Pintura", comuns: ["Tinta", "Massa corrida", "Lixa", "Rolo", "Fita crepe", "Lona"], servicos: [
      { id: "quarto", nome: "Pintar quarto", maoDeObra: 48000, itens: [i("Tinta", "1", "lata", 23900), i("Massa corrida", "1", "lata", 7900), i("Lixa", "5", "un", 280)] },
      { id: "portao", nome: "Pintar portão", maoDeObra: 26000, itens: [i("Esmalte", "2", "lata", 6900), i("Lixa", "4", "un", 280)] }] },
    clima: { nome: "Ar-condicionado", comuns: ["Tubo de cobre", "Suporte", "Cabo", "Dreno", "Isolamento"], servicos: [
      { id: "limpar-ar", nome: "Limpar ar-condicionado", maoDeObra: 18000, itens: [i("Produto de limpeza", "1", "un", 3500)] },
      { id: "instalar-ar", nome: "Instalar ar-condicionado", maoDeObra: 45000, itens: [i("Tubo de cobre", "3", "m", 5200), i("Suporte", "1", "un", 6900)] }] },
    limpeza: { nome: "Limpeza", comuns: ["Produto de limpeza", "Pano", "Saco de lixo", "Esponja"], servicos: [
      { id: "pos-obra", nome: "Limpeza pós-obra", maoDeObra: 38000, itens: [i("Produto de limpeza", "3", "un", 1890), i("Pano", "6", "un", 450)] }] },
    montagem: { nome: "Montagem de móveis", comuns: ["Parafuso", "Bucha", "Suporte", "Dobradiça"], servicos: [
      { id: "guarda-roupa", nome: "Montar guarda-roupa", maoDeObra: 22000, itens: [i("Bucha e parafuso", "12", "un", 120)] }] },
    outro: { nome: "Outra profissão", servicos: [] }
  };
  if (typeof module !== "undefined") module.exports = catalogo; else raiz.DS_CATALOGO = catalogo;
})(this);
