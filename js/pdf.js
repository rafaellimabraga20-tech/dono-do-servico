/* Faz o PDF da proposta no próprio aparelho, sem biblioteca e sem internet.
   medir(texto, tamanho, negrito) devolve a largura em pontos. */
(function (raiz) {
  var EXTRA = { "€": 128, "…": 133, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151 };
  function cod(t) { return Array.from(t.normalize("NFC")).map(function (c) { var n = c.codePointAt(0); n = n < 256 ? n : EXTRA[c] || 63; return n < 32 ? " " : n === 40 || n === 41 || n === 92 ? "\\" + String.fromCharCode(n) : String.fromCharCode(n); }).join(""); }
  function gerar(d, medir) {
    var W = 595, H = 842, M = 48, y, pags = [], s;
    function pagina() { s = []; pags.push(s); y = H - 60; }
    function cor(c) { return c.map(function (n) { return (n / 255).toFixed(3); }).join(" "); }
    var NAVY = [11, 31, 68], CINZA = [70, 86, 119], OURO = [255, 176, 0];
    function escrever(t, x, tam, neg, c, dir) { if (dir) x -= medir(t, tam, neg); s.push("BT /F" + (neg ? 2 : 1) + " " + tam + " Tf " + cor(c || NAVY) + " rg " + x.toFixed(2) + " " + y.toFixed(2) + " Td (" + cod(t) + ") Tj ET"); }
    function quebrar(t, tam, larg, neg) {
      var r = []; String(t).split("\n").forEach(function (p) { var l = ""; p.split(" ").forEach(function (w) { while (medir(w, tam, neg) > larg) { var k = w.length; while (k > 1 && medir(w.slice(0, k), tam, neg) > larg) k--; if (l) { r.push(l); l = ""; } r.push(w.slice(0, k)); w = w.slice(k); } var n = l ? l + " " + w : w; if (medir(n, tam, neg) > larg) { r.push(l); l = w; } else l = n; }); r.push(l); }); return r; }
    function cabe(h) { if (y - h < 70) pagina(); }
    function bloco(t, tam, neg, c) { quebrar(t, tam, W - 2 * M, neg).forEach(function (l) { cabe(tam * 1.4); escrever(l, M, tam, neg, c); y -= tam * 1.4; }); }
    function risco(g, c) { s.push(cor(c) + " RG " + g + " w " + M + " " + y.toFixed(2) + " m " + (W - M) + " " + y.toFixed(2) + " l S"); }
    pagina();
    if (d.empresa) bloco(d.empresa, 13, true, CINZA); if (d.contato) bloco(d.contato, 11, false, CINZA);
    y -= 12; bloco(d.titulo, 22, true); bloco(d.sub, 11.5, false, CINZA); y -= 8;
    d.linhas.forEach(function (l) { var q = quebrar(l[0], 12, W - 2 * M - 110, l[2]); cabe(q.length * 16 + (l[2] ? 52 : 14)); y -= 4; risco(.7, [195, 205, 221]); y -= 18; q.forEach(function (t, i) { escrever(t, M, 12, l[2]); if (!i && l[1]) escrever(l[1], W - M, 12, false, null, true); y -= 16; }); });
    cabe(60); y -= 2; risco(2.5, OURO); y -= 28; escrever(d.rotulo || "Total", M, 18, true); escrever(d.total, W - M, 20, true, null, true); y -= 34;
    (d.depois || []).forEach(function (l) { cabe(20); escrever(l[0], M, 12); escrever(l[1], W - M, 12, true, null, true); y -= 20; });
    if (d.recado) { y -= 6; bloco(d.recado, 12); } y -= 10; bloco(d.rodape || "Este orçamento não é nota fiscal.", 9.5, false, CINZA);
    var obj = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [" + pags.map(function (_, i) { return 5 + i * 2 + " 0 R"; }).join(" ") + "] /Count " + pags.length + " >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
    pags.forEach(function (p, i) { var c = p.join("\n"); obj.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + (6 + i * 2) + " 0 R >>", "<< /Length " + c.length + " >>\nstream\n" + c + "\nendstream"); });
    var out = "%PDF-1.4\n", pos = []; obj.forEach(function (o, i) { pos.push(out.length); out += i + 1 + " 0 obj\n" + o + "\nendobj\n"; });
    var x = out.length; out += "xref\n0 " + (obj.length + 1) + "\n0000000000 65535 f \n" + pos.map(function (p) { return String(p).padStart(10, "0") + " 00000 n \n"; }).join("") + "trailer\n<< /Size " + (obj.length + 1) + " /Root 1 0 R >>\nstartxref\n" + x + "\n%%EOF";
    var b = new Uint8Array(out.length); for (var i = 0; i < out.length; i++) b[i] = out.charCodeAt(i); return b;
  }
  var api = { gerar: gerar }; if (typeof module !== "undefined") module.exports = api; else raiz.DS_PDF = api;
})(this);
