/* Chave geral: pergunta se o teste está ativo. Desligado, toda página vai para encerrado.html.
   Sem internet, o último "ativo" vale por 24 horas. Os dados da pessoa não são apagados. */
(function () {
  "use strict";
  var K = "dds.chave", DIA = 864e5, base = document.currentScript.src.replace(/js\/chave\.js.*$/, ""), fim = /\/encerrado\.html$/.test(location.pathname), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), url = "https://raw.githubusercontent.com/rafaellimabraga20-tech/dono-do-servico/controle/estado.json", s, ocupado = false;
  function le() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function grava() { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) { /* sem armazenamento, vale a resposta da hora */ } }
  if (local) { try { url = localStorage.getItem("dds.chave.teste"); } catch (e) { url = ""; } if (!url) return; } // na prévia deste computador a chave não age
  s = le(); if (!s.q || s.q > Date.now() + DIA) { s = { a: s.a !== false, q: Date.now() }; grava(); }
  function aplica(semResposta) {
    var velho = semResposta && Date.now() - s.q > DIA, fechado = s.a === false || velho;
    if (fechado && !fim) { try { sessionStorage.setItem("dds.volta", location.href); } catch (e) { /* volta ao início */ } location.replace(base + "encerrado.html"); }
    if (!fim) return;
    if (!fechado && !semResposta) { var v = ""; try { v = sessionStorage.getItem("dds.volta") || ""; } catch (e) { /* idem */ } location.replace(v.indexOf(base) === 0 && v.indexOf("encerrado.html") < 0 ? v : base); return; }
    if (s.a !== false && document.getElementById("t")) { document.getElementById("t").textContent = "Conecte à internet"; document.getElementById("p").textContent = "Faz mais de um dia que este aparelho está sem conexão. Conecte e toque no botão."; }
  }
  function pergunta() {
    if (ocupado) return; ocupado = true; s = le().q ? le() : s;
    fetch(url + "?t=" + Math.floor(Date.now() / 6e4), { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (typeof j.ativo !== "boolean") throw 0; s = { a: j.ativo, q: Date.now() }; grava(); ocupado = false; aplica(false); }).catch(function () { ocupado = false; aplica(true); });
  }
  if (s.a === false && !fim) aplica(true);
  pergunta(); setInterval(pergunta, 6e4);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) pergunta(); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { s = le(); if (s.a === false) aplica(true); pergunta(); } });
  window.addEventListener("storage", function (e) { if (e.key === K) { s = le(); if (s.a === false) aplica(true); } });
  if (fim) document.addEventListener("DOMContentLoaded", function () { document.getElementById("b").addEventListener("click", pergunta); });
})();
