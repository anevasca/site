// A Nevasca — código da capa e das matérias (antes ficava dentro do index.html).
// Fica num arquivo só para cada página de matéria ficar mais leve.
(function(){
  var BASE = "https://anevasca.com.br";
  var esc = function(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); };
  var fontes = function(lista){
    if(!lista || !lista.length) return "";
    return '<div class="fontes">Fontes: ' + lista.map(function(f){
      return '<a href="'+esc(f.url)+'" target="_blank" rel="noopener">'+esc(f.nome)+'</a>';
    }).join(", ") + '</div>';
  };
  var bloco = function(p){ p = String(p||"");
    if(p.indexOf("### ")===0) return '<h4 class="subsecao">'+esc(p.slice(4))+'</h4>';
    if(p.indexOf("## ")===0) return '<h3 class="subsecao">'+esc(p.slice(3))+'</h3>';
    if(p.indexOf("- ")===0) return '<ul class="lista-venc">'+p.split("\n").map(function(l){ if(l.indexOf("- ")===0) l=l.slice(2); var n=/^\*\*(.+)\*\*$/.exec(l); return '<li>'+(n?'<strong>'+esc(n[1])+'</strong>':esc(l))+'</li>'; }).join("")+'</ul>';
    return null; };
  var ps = function(l){ return (l||[]).map(function(p){ var bl = bloco(p); if(bl!==null) return bl; var q = /^(Junior Neves|Reverendo Jeferson):\s/.exec(p||""); return "<p>"+(q ? "<strong>"+esc(q[1])+":</strong> "+esc(p.slice(q[0].length)) : esc(p))+"</p>"; }).join(""); };
  var hoje = null;
  var SECOES = {
    ultimas:{nome:"Últimas notícias", sub:"As notícias publicadas depois da edição da manhã"},
    politica:{nome:"Política", sub:"Brasília: Congresso, STF, partidos e Planalto"},
    economia:{nome:"Economia", sub:"Juros, contas públicas e o seu bolso"},
    mundo:{nome:"Mundo", sub:"O que mexe com o Ocidente"},
    cultura:{nome:"Cultura & Games", sub:"Games, filmes, séries, música e livros"},
    tecnologia:{nome:"Tecnologia", sub:"Big techs, inteligência artificial, gadgets e internet"},
    negocios:{nome:"Negócios", sub:"Empresas, startups, mercado e empreendedorismo"},
    marketing:{nome:"Marketing & Publicidade", sub:"Campanhas, agências, marcas e comunicação"},
    moda:{nome:"Moda", sub:"Passarelas, marcas, tendências e indústria"},
    filosofia:{nome:"Teologia & Filosofia", sub:"Fé e ideias, toda sexta-feira"},
    opiniao:{nome:"Opinião", sub:"A posição editorial de A Nevasca"},
    contexto:{nome:"Contexto", sub:"Para entender o dia e as notas breves"}
  };
  var NOVAS = ["tecnologia","negocios","marketing","moda","filosofia"];
  var cache = {};

  function comente(id){
    var url = BASE + "/m/" + id + ".html";
    return '<div class="comente"><p>O que você achou? A conversa sobre as matérias acontece no X.</p><a href="https://twitter.com/intent/tweet?text='+encodeURIComponent("@anevasca_br ")+'&url='+encodeURIComponent(url)+'" target="_blank" rel="noopener">Comente no X</a></div>';
  }
  function share(id, titulo){
    var url = BASE + "/m/" + id + ".html";
    var txt = titulo + " — A Nevasca";
    return '<div class="share" data-url="'+esc(url)+'" data-id="'+esc(id)+'" data-titulo="'+esc(txt)+'"><span>Compartilhar:</span>'+
      '<a href="https://wa.me/?text='+encodeURIComponent(txt+"\n"+url)+'" target="_blank" rel="noopener">WhatsApp</a>'+
      '<a href="https://twitter.com/intent/tweet?text='+encodeURIComponent(txt)+'&url='+encodeURIComponent(url)+'&via=anevasca_br" target="_blank" rel="noopener">X</a>'+
      '<a href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)+'" target="_blank" rel="noopener">Facebook</a>'+
      '<button type="button" class="ig">Instagram</button>'+
      '<button type="button" class="copiar">Copiar link</button>'+
      '<button type="button" class="nativo">Compartilhar…</button>'+
      '<em class="share-aviso" hidden></em>'+
      '<input class="link-manual" readonly value="'+esc(url)+'" hidden></div>';
  }

  // ---------- GRÁFICOS (desenhados com os números da própria matéria) ----------
  function fmt(v, g){
    var casas = (g && typeof g.casas === "number") ? g.casas : (Math.abs(v) < 10 && v % 1 ? 2 : (v % 1 ? 1 : 0));
    return (g && g.prefixo || "") + Number(v).toLocaleString("pt-BR", {minimumFractionDigits:casas, maximumFractionDigits:casas}) + (g && g.sufixo || "");
  }
  function grafico(g, compacto){
    if(!g || !g.dados || !g.dados.length) return "";
    var d = g.dados.filter(function(x){ return x && typeof x.valor === "number" && isFinite(x.valor); });
    if(!d.length) return "";
    var svg = "", W = compacto ? 330 : 600;
    if(g.tipo === "linha" && d.length > 1){
      var H = 250, pl = 16, pr = 16, pt = 30, pb = 34;
      var vals = d.map(function(x){ return x.valor; }), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      if(mn === mx){ mn -= 1; mx += 1; }
      var folga = (mx - mn) * 0.15; mn -= folga; mx += folga;
      var X = function(i){ return pl + i * (W - pl - pr) / (d.length - 1); };
      var Y = function(v){ return pt + (mx - v) * (H - pt - pb) / (mx - mn); };
      var pts = d.map(function(x, i){ return X(i).toFixed(1) + "," + Y(x.valor).toFixed(1); }).join(" ");
      svg += '<line x1="'+pl+'" y1="'+(H-pb)+'" x2="'+(W-pr)+'" y2="'+(H-pb)+'" class="g-eixo"/>';
      svg += '<polygon points="'+X(0).toFixed(1)+','+(H-pb)+' '+pts+' '+X(d.length-1).toFixed(1)+','+(H-pb)+'" class="g-area"/>';
      svg += '<polyline points="'+pts+'" class="g-linha" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
      var passo = Math.ceil(d.length / (compacto ? 4 : 7));
      d.forEach(function(x, i){
        var ult = i === d.length - 1, mostra = ult || i === 0 || d.length <= 8;
        svg += '<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(x.valor).toFixed(1)+'" r="'+(ult?5:3.5)+'" class="'+(ult?"g-dest":"g-barra")+'"/>';
        if(mostra) svg += '<text x="'+X(i).toFixed(1)+'" y="'+(Y(x.valor)-10).toFixed(1)+'" font-size="'+(ult?14:12)+'" font-weight="'+(ult?800:600)+'" class="'+(ult?"g-dest":"g-txt")+'" text-anchor="'+(i===0?"start":(ult?"end":"middle"))+'">'+esc(fmt(x.valor, g))+'</text>';
        if(i % passo === 0 || ult) svg += '<text x="'+X(i).toFixed(1)+'" y="'+(H-12)+'" font-size="12" class="g-rot" text-anchor="'+(i===0?"start":(ult?"end":"middle"))+'">'+esc(x.rotulo)+'</text>';
      });
      svg = '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(g.titulo||"Gráfico")+'">'+svg+'</svg>';
    } else {
      var lab = compacto ? 105 : 190, linha = 34, H2 = d.length * linha + 6;
      var max = Math.max.apply(null, d.map(function(x){ return Math.abs(x.valor); })) || 1;
      var area = W - lab - (compacto ? 70 : 80);
      d.forEach(function(x, i){
        var y = i * linha + 4, w = Math.max(2, Math.abs(x.valor) / max * area);
        var cor = x.destaque ? "g-dest" : "g-barra";
        svg += '<text x="'+(lab-10)+'" y="'+(y+19)+'" font-size="13" class="g-txt" text-anchor="end">'+esc(x.rotulo)+'</text>';
        svg += '<rect x="'+lab+'" y="'+(y+4)+'" width="'+w.toFixed(1)+'" height="22" class="'+cor+'" rx="2"/>';
        svg += '<text x="'+(lab+w+8).toFixed(1)+'" y="'+(y+20)+'" font-size="13" font-weight="700" class="'+cor+'">'+esc(fmt(x.valor, g))+'</text>';
      });
      svg = '<svg viewBox="0 0 '+W+' '+H2+'" role="img" aria-label="'+esc(g.titulo||"Gráfico")+'">'+svg+'</svg>';
    }
    var f = g.fonte ? 'Fonte: ' + (g.fonte.url ? '<a href="'+esc(g.fonte.url)+'" target="_blank" rel="noopener">'+esc(g.fonte.nome)+'</a>' : esc(g.fonte.nome)) : "";
    return '<figure class="grafico">'+(g.titulo?'<p class="g-tit">'+esc(g.titulo)+'</p>':'')+(g.subtitulo?'<p class="g-sub">'+esc(g.subtitulo)+'</p>':'')+svg+
      ((f||g.nota)?'<p class="g-fonte">'+f+(g.nota?(f?' · ':'')+esc(g.nota):'')+'</p>':'')+'</figure>';
  }

  // ---------- AO LONGO DO DIA ----------
  var cacheUlt = {};
  function getUltimas(data){
    if(cacheUlt[data]) return Promise.resolve(cacheUlt[data]);
    return fetch("ultimas/" + data + ".json", {cache:"no-store"}).then(function(r){ return r.ok ? r.json() : []; })
      .catch(function(){ return []; }).then(function(l){ l = Array.isArray(l) ? l : []; cacheUlt[data] = l; return l; });
  }
  function ultimasArtigos(ed, lista){
    return lista.map(function(u, i){
      return {id:"ed-"+ed.data+"-ultima-"+(i+1), secao:u.secao, titulo:u.titulo, fina:u.linhaFina, img:u.imagem, graf:u.grafico,
        texto:(u.texto&&u.texto.length?u.texto:[u.resumo]), resumo:u.resumo, fontes:u.fontes, pqi:u.porQueImporta, aba:"ultimas", hora:u.hora, urgente:!!u.urgente};
    }).reverse();
  }
  function ultimasListaHTML(L){
    return '<ul class="ultimas-lista">' + L.map(function(u){
      var ft = u.img && u.img.arquivo ? '<a class="ult-foto" href="#'+u.id+'"><img src="'+esc(u.img.arquivo)+'" alt="'+esc(u.img.legenda||"")+'" loading="lazy"></a>' : '';
      return '<li'+(ft?' class="com-foto"':'')+'><span class="hora">'+esc(u.hora||"")+'</span><div><h4>'+(u.urgente?'<span class="selo-urg">Urgente</span>':'')+'<a href="#'+u.id+'">'+esc(u.titulo)+'</a></h4><p>'+esc(u.resumo||u.fina||"")+'</p></div>'+ft+'</li>';
    }).join("") + '</ul>';
  }

  function SEL(x){ return (x && x.exclusivo) ? '<span class="selo-urg selo-exc" style="display:inline-block;background:var(--azul,#1d3a6e);color:#fff;font-family:var(--sans,sans-serif);font-size:10.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;padding:2px 6px;margin-right:6px;vertical-align:1px">Apuração própria</span>' : ''; }
  function artigos(ed){
    var pre = "ed-" + ed.data + "-", L = [], m = ed.manchete, e = ed.editorial;
    L.push({id:pre+"manchete", chave:"manchete", secao:m.secao, titulo:m.titulo, fina:m.linhaFina, resumo:m.resumo, img:m.imagem, video:m.video, graf:m.grafico, texto:m.texto, fontes:m.fontes, pqi:m.porQueImporta, exclusivo:m.exclusivo, aba:(/^(games|cinema|séries|series|música|musica|livros|cultura|tv|streaming)$/i.test(String(m.secao||"").trim()) ? "cultura" : "politica")});
    (ed.politica||[]).forEach(function(a,i){ L.push({id:pre+"politica-"+(i+1), secao:a.secao, titulo:a.titulo, fina:a.linhaFina, resumo:a.resumo, img:a.imagem, video:a.video, graf:a.grafico, texto:(a.texto&&a.texto.length?a.texto:[a.resumo]), fontes:a.fontes, pqi:a.porQueImporta, exclusivo:a.exclusivo, aba:"politica"}); });
    (ed.destaques||[]).forEach(function(a,i){ L.push({id:pre+"destaque-"+(i+1), secao:a.secao, titulo:a.titulo, fina:a.linhaFina, resumo:a.resumo, img:a.imagem, video:a.video, graf:a.grafico, texto:(a.texto&&a.texto.length?a.texto:[a.resumo]), fontes:a.fontes, pqi:a.porQueImporta, exclusivo:a.exclusivo, aba:"economia"}); });
    (ed.mundo||[]).forEach(function(a,i){ L.push({id:pre+"mundo-"+(i+1), secao:a.secao, titulo:a.titulo, fina:a.linhaFina, resumo:a.resumo, img:a.imagem, video:a.video, graf:a.grafico, texto:(a.texto&&a.texto.length?a.texto:[a.resumo]), fontes:a.fontes, pqi:a.porQueImporta, exclusivo:a.exclusivo, aba:"mundo"}); });
    (ed.cultura||[]).forEach(function(a,i){ L.push({id:pre+"cultura-"+(i+1), secao:a.secao, titulo:a.titulo, fina:a.linhaFina, resumo:a.resumo, img:a.imagem, video:a.video, graf:a.grafico, texto:(a.texto&&a.texto.length?a.texto:[a.resumo]), fontes:a.fontes, pqi:a.porQueImporta, exclusivo:a.exclusivo, aba:"cultura"}); });
    NOVAS.forEach(function(k){ (ed[k]||[]).forEach(function(a,i){ L.push({id:pre+k+"-"+(i+1), secao:a.secao, titulo:a.titulo, fina:a.linhaFina, resumo:a.resumo, img:a.imagem, video:a.video, graf:a.grafico, texto:(a.texto&&a.texto.length?a.texto:[a.resumo]), fontes:a.fontes, pqi:a.porQueImporta, exclusivo:a.exclusivo, aba:k}); }); });
    L.push({id:pre+"editorial", chave:"editorial", secao:"Editorial", titulo:e.titulo, texto:e.texto, resumo:e.resumo, fontes:e.fontes, aba:"opiniao", editorial:true});
    return L;
  }
  function linkSecao(ed, aba){ return (ed.data === hoje) ? "#"+aba : "#ed-"+ed.data+"-sec-"+aba; }
  function linkCapa(ed){ return (ed.data === hoje) ? "#hoje" : "#ed-"+ed.data; }

  function setMeta(titulo, descricao){
    document.title = titulo;
    var d = document.querySelector('meta[name="description"]');
    if(d) d.setAttribute("content", descricao);
    var ogt = document.querySelector('meta[property="og:title"]');
    if(ogt) ogt.setAttribute("content", titulo);
    var ogd = document.querySelector('meta[property="og:description"]');
    if(ogd) ogd.setAttribute("content", descricao);
  }

  function topo(ed){
    document.title = "A Nevasca — " + ed.dataExtenso;
    document.getElementById("topo-data").innerHTML = "<strong>" + esc(ed.dataExtenso) + "</strong>";
    document.getElementById("topo-atual").textContent = ""; // o site não mostra mais data/hora de atualização (decisão do editor)
    document.getElementById("ed-num").textContent = "Edição nº " + ed.numero;
  }
  function nav(ed, ativa){
    var itens = [["capa","Capa",ed?linkCapa(ed):"#hoje"]];
    Object.keys(SECOES).forEach(function(k){ if((k==="cultura" || NOVAS.indexOf(k)>=0) && !(ed && ed[k] && ed[k].length)) return; itens.push([k, SECOES[k].nome, ed?linkSecao(ed,k):"#"+k]); });
    itens.push(["colunistas","Colunistas","/colunistas/"],["especial","Especial","#especial"]);
    itens.push(["arquivo","Arquivo","#arquivo"],["criterios","Critérios","#criterios"],["como-fazemos","Como fazemos","#como-fazemos"]);
    document.getElementById("menu").innerHTML = itens.map(function(i){
      return '<a href="'+i[2]+'" class="'+(i[0]==="opiniao"?"opiniao ":"")+(i[0]===ativa?"ativa":"")+'">'+i[1]+'</a>';
    }).join("");
    menuAjusta();
  }
  // Carrossel das abas: setas, passar o mouse na borda, arrastar/deslizar e rolagem até a aba ativa
  var menuRaf = 0, menuArrasto = null, menuMoveu = false;
  function menuAjusta(){
    var m = document.getElementById("menu"); if(!m) return;
    var cabe = m.scrollWidth <= m.clientWidth + 1;
    m.classList.toggle("cabe", cabe);
    var e = document.getElementById("menu-esq"), d = document.getElementById("menu-dir");
    e.classList.toggle("vis", !cabe && m.scrollLeft > 4);
    d.classList.toggle("vis", !cabe && m.scrollLeft < m.scrollWidth - m.clientWidth - 4);
    var at = m.querySelector("a.ativa");
    if(at && !cabe){
      var alvo = at.offsetLeft - (m.clientWidth - at.offsetWidth) / 2;
      m.scrollLeft = Math.max(0, alvo);
    }
  }
  function menuAnda(dir){ var m = document.getElementById("menu"); m.scrollBy({left: dir * m.clientWidth * 0.6, behavior: "smooth"}); }
  function menuPassa(dir, liga){
    var m = document.getElementById("menu");
    cancelAnimationFrame(menuRaf);
    if(!liga) return;
    (function passo(){ m.style.scrollBehavior = "auto"; m.scrollLeft += dir * 3; menuRaf = requestAnimationFrame(passo); })();
  }
  (function(){
    var m = document.getElementById("menu"), e = document.getElementById("menu-esq"), d = document.getElementById("menu-dir");
    if(!m) return;
    e.addEventListener("click", function(){ menuAnda(-1); });
    d.addEventListener("click", function(){ menuAnda(1); });
    [[e,-1],[d,1]].forEach(function(p){
      p[0].addEventListener("mouseenter", function(){ if(window.matchMedia("(hover:hover)").matches && !window.matchMedia("(prefers-reduced-motion:reduce)").matches) menuPassa(p[1], true); });
      p[0].addEventListener("mouseleave", function(){ menuPassa(p[1], false); m.style.scrollBehavior = "smooth"; });
    });
    m.addEventListener("scroll", function(){ menuAjusta2(); }, {passive:true});
    function menuAjusta2(){
      var cabe = m.scrollWidth <= m.clientWidth + 1;
      e.classList.toggle("vis", !cabe && m.scrollLeft > 4);
      d.classList.toggle("vis", !cabe && m.scrollLeft < m.scrollWidth - m.clientWidth - 4);
    }
    m.addEventListener("mousedown", function(ev){ menuArrasto = {x: ev.clientX, s: m.scrollLeft}; menuMoveu = false; });
    window.addEventListener("mousemove", function(ev){
      if(!menuArrasto) return;
      var dx = ev.clientX - menuArrasto.x;
      if(Math.abs(dx) > 4){ menuMoveu = true; m.classList.add("arrastando"); }
      if(menuMoveu) m.scrollLeft = menuArrasto.s - dx;
    });
    window.addEventListener("mouseup", function(){ menuArrasto = null; m.classList.remove("arrastando"); });
    m.addEventListener("click", function(ev){ if(menuMoveu){ ev.preventDefault(); ev.stopPropagation(); menuMoveu = false; } }, true);
    window.addEventListener("resize", menuAjusta);
  })();
  function aviso(ed){
    return (hoje && ed.data !== hoje) ? '<div class="aviso-edicao">Você está lendo a edição de <strong>'+esc(ed.dataExtenso)+'</strong>. <a href="#hoje">Ir para a edição de hoje →</a></div>' : "";
  }
  function indicadores(ed){
    if(!ed.indicadores || !ed.indicadores.length) return "";
    return '<section class="indicadores" style="--n:'+Math.min(ed.indicadores.length,4)+'" aria-label="Indicadores">' + ed.indicadores.map(function(i){
      return '<div class="ind"><div class="r">'+esc(i.rotulo)+'</div><div class="v">'+esc(i.valor)+'</div><div class="n">'+esc(i.nota)+'</div></div>';
    }).join("") + '</section>';
  }
  function cartao(a, grande){
    var tem = a.img && a.img.arquivo;
    return '<article class="cartao'+(grande?" grande":"")+(tem?" com-foto":"")+'">'+(tem?chamadaFoto(a.img, a.id):'')+'<p class="kicker'+(a.editorial?"":" azul")+'">'+SEL(a)+esc(a.secao)+'</p><h2><a href="#'+a.id+'">'+esc(a.titulo)+'</a></h2>'+
      (a.fina?'<p class="fina-c">'+esc(a.fina)+'</p>':'')+'<p>'+esc(grande? a.texto[0] : a.texto[0])+'</p>'+
      '<a class="leia" href="#'+a.id+'">Ler matéria completa →</a>'+fontes(a.fontes)+share(a.id, a.titulo)+'</article>';
  }
  function contextoBox(ed, bloco, rotulo){
    var h = '<div class="box"><p class="kicker">'+esc(rotulo)+'</p><h4>'+esc(bloco.titulo)+'</h4><ol>';
    h += bloco.itens.map(function(item){ return '<li>'+esc(item)+'</li>'; }).join("") + '</ol>';
    if(bloco.materia) h += '<p><a class="leia" href="#ed-'+esc(ed.data)+'-'+esc(bloco.materia)+'">Ler a reportagem →</a></p>';
    return h + fontes(bloco.fontes) + '</div>';
  }
  function contextoHTML(ed){
    var pe = ed.paraEntender, h = '<section class="secao duas">';
    if(pe) h += contextoBox(ed,pe,"Para entender");
    if(pe && pe.relacionado) h += '<div class="contexto-lateral">';
    if(ed.breves && ed.breves.length) h += '<div class="breves"><p class="kicker">Breves</p><ul>' + ed.breves.map(function(b){
      return '<li>'+esc(b.texto)+(b.fonte?' <span class="fontes" style="display:inline"><a href="'+esc(b.fonte.url)+'" target="_blank" rel="noopener">'+esc(b.fonte.nome)+'</a></span>':'')+'</li>'; }).join("") + '</ul></div>';
    if(pe && pe.relacionado) h += contextoBox(ed,pe.relacionado,"Economia") + '</div>';
    return h + '</section>';
  }

  // Mensagem do editor em destaque na capa (campo opcional "mensagem" da edição)
  function mensagemEditor(m, data){
    var url = "m/ed-" + data + "-especial.html", t = m.texto || [];
    return '<article class="chamada-especial mensagem-editor" style="background:rgba(119,48,45,.06);padding:1rem 1.2rem;border-block:2px solid #77302d;margin:1.25rem 0">'+
      (m.imagem&&m.imagem.arquivo?'<a href="'+url+'"><img class="thumb" src="'+esc(m.imagem.arquivo)+'" alt="'+esc(m.imagem.legenda||m.titulo)+'" loading="lazy" style="width:100%;display:block;margin-bottom:.8rem"></a>':'')+'<p class="kicker">'+esc(m.kicker||"Especial")+'</p><h2><a href="'+url+'">'+esc(m.titulo)+'</a></h2>'+
      (m.linhaFina?'<p class="fina"><em>'+esc(m.linhaFina)+'</em></p>':'')+
      t.slice(0,(m.imagem&&m.imagem.arquivo)?1:2).map(function(p){ return '<p>'+esc(p)+'</p>'; }).join("")+
      '<p class="leia"><a href="'+url+'">Leia a mensagem completa →</a></p></article>';
  }
  // ---------- CAPA ----------
  function capa(ed){
    topo(ed); nav(ed, "capa");
    setMeta("A Nevasca — " + ed.dataExtenso, ed.manchete && ed.manchete.titulo ? ed.manchete.titulo : "As notícias do dia com fontes, e opinião reformada e conservadora.");
    var A = artigos(ed), byId = {}; A.forEach(function(a){ byId[a.id] = a; });
    var pre = "ed-"+ed.data+"-", m = ed.manchete, e = ed.editorial;
    var novo = ed.data >= "2026-12-02", nPar = ed.data === "2026-11-26" ? 5 : (novo ? 2 : 3);
    var h = aviso(ed) + '<div id="urgente"></div>' + indicadores(ed);
    if(ed.data === "2026-11-26") h += '<aside class="chamada-especial"><p class="kicker">Especial · Por Junior Neves</p><h2><a href="especial-acao-de-gracas.html">Dia de Ação de Graças: onde vive, o que come e por que agradece</a></h2><p>Das mesas dos Estados Unidos a uma igreja em Tupã, uma reportagem sobre as origens da celebração e suas raízes na fé cristã.</p></aside>';
    var lay2 = ed.data >= "2026-12-12";
    var destInner = (ed.destaques||[]).map(function(x, i){
      var id = pre + "destaque-" + (i+1);
      return '<article class="destaque">'+(x.imagem&&x.imagem.arquivo?'<a href="#'+id+'"><img class="thumb" src="'+esc(x.imagem.arquivo)+'" alt="'+esc(x.imagem.legenda)+'" loading="lazy"></a>':'')+'<p class="kicker azul">'+SEL(x)+esc(x.secao)+'</p><h2><a href="#'+id+'">'+esc(x.titulo)+'</a></h2><p>'+esc(x.resumo)+'</p>'+grafico(x.grafico, true)+fontes(x.fontes)+'</article>';
    }).join("") + (novo && ed.mundo && ed.mundo.length ? (function(x){
      var id = pre + "mundo-1";
      return '<article class="destaque">'+(x.imagem&&x.imagem.arquivo?'<a href="#'+id+'"><img class="thumb" src="'+esc(x.imagem.arquivo)+'" alt="'+esc(x.imagem.legenda)+'" loading="lazy"></a>':'')+'<p class="kicker azul">Mundo</p><h2><a href="#'+id+'">'+esc(x.titulo)+'</a></h2><p>'+esc(x.resumo)+'</p></article>';
    })(ed.mundo[0]) : '') + '<a class="mais-secao" href="'+linkSecao(ed,"economia")+'">Mais em Economia →</a>';
    var colDest = '<div class="col">' + destInner + '</div>';
    var ARTS = [], nEsq = 2, nCen = 2;
    if(lay2){
      ARTS = (ed.destaques||[]).map(function(x, i){
        var id = pre + "destaque-" + (i+1);
        return '<article class="destaque">'+(x.imagem&&x.imagem.arquivo?'<a href="#'+id+'"><img class="thumb" src="'+esc(x.imagem.arquivo)+'" alt="'+esc(x.imagem.legenda)+'" loading="lazy"></a>':'')+'<p class="kicker azul">'+SEL(x)+esc(x.secao)+'</p><h2><a href="#'+id+'">'+esc(x.titulo)+'</a></h2><p>'+esc(x.resumo)+'</p>'+grafico(x.grafico, true)+fontes(x.fontes)+'</article>';
      });
      if(ed.mundo && ed.mundo.length){ var xm = ed.mundo[0], idm = pre + "mundo-1";
        ARTS.push('<article class="destaque">'+(xm.imagem&&xm.imagem.arquivo?'<a href="#'+idm+'"><img class="thumb" src="'+esc(xm.imagem.arquivo)+'" alt="'+esc(xm.imagem.legenda)+'" loading="lazy"></a>':'')+'<p class="kicker azul">Mundo</p><h2><a href="#'+idm+'">'+esc(xm.titulo)+'</a></h2><p>'+esc(xm.resumo)+'</p></article>'); }
      // capaOrdem (opcional): ordem dos destaques da capa definida na edição, com ids como "mundo-1"
      if(ed.capaOrdem && ed.capaOrdem.length) ARTS = ed.capaOrdem.map(function(c){ return byId[pre+c]; }).filter(Boolean).map(function(x){
        return '<article class="destaque">'+(x.img&&x.img.arquivo?'<a href="#'+x.id+'"><img class="thumb" src="'+esc(x.img.arquivo)+'" alt="'+esc(x.img.legenda)+'" loading="lazy"></a>':'')+'<p class="kicker azul">'+SEL(x)+esc(x.secao)+'</p><h2><a href="#'+x.id+'">'+esc(x.titulo)+'</a></h2><p>'+esc(x.resumo)+'</p>'+grafico(x.graf, true)+fontes(x.fontes)+'</article>'; });
      // distribuição: 2 sob o editorial, 2 sob a manchete, o resto sob os colunistas
      // com a mensagem especial do editor sob a manchete, o centro fica mais alto: 3 itens vão para a coluna do editorial
      if(ed.mensagem && ed.mensagem.titulo){ nEsq = 3; nCen = 1; }
      // capaEsquerda (opcional): quantas chamadas vão para a coluna do editorial, para equilibrar a capa
      if(typeof ed.capaEsquerda === "number" && ed.capaEsquerda >= 0) nEsq = ed.capaEsquerda;
      destInner = ARTS.slice(0,nEsq).join("") + '<a class="mais-secao" href="'+linkSecao(ed,"economia")+'">Mais em Economia →</a>';
    }
    var resumoEd = e.texto[0];
    var colEd = '<div class="col"><aside class="editorial"><div class="selo"><span>Editorial</span><em>Opinião do jornal</em></div><h2><a href="#'+pre+'editorial">'+esc(e.titulo)+'</a></h2><p>'+esc(resumoEd)+'</p>'+
         '<a class="leia" href="#'+pre+'editorial">Ler o editorial completo →</a></aside>'+(lay2?'<div class="abaixo-editorial">'+destInner+'</div>':'<div id="destaque-coluna"></div>')+'</div>';
    var naCapa = function(c){ return !!(ed.capaOrdem && ed.capaOrdem.indexOf(c) >= 0); };
    h += '<section class="capa">' + (lay2 ? colEd : colDest);
    h += '<div class="col centro"><article class="manchete"><p class="kicker">'+SEL(m)+esc(m.secao)+'</p><h1><a href="#'+pre+'manchete">'+esc(m.titulo)+'</a></h1><p class="fina">'+esc(m.linhaFina)+'</p><p class="assinatura">Da redação · '+esc(ed.dataExtenso)+'</p>'+(m.imagem&&m.imagem.arquivo?'<figure class="foto"><a href="#'+pre+'manchete"><img src="'+esc(m.imagem.arquivo)+'" alt="'+esc(m.imagem.legenda||m.titulo)+'"></a><figcaption>'+esc(m.imagem.legenda||"")+creditoFoto(m.imagem)+'</figcaption></figure>':'')+'<div class="texto">'+
         ps(m.texto.slice(0,nPar)) + '</div>' + grafico(m.grafico) + (m.texto.length>nPar?'<p class="leia"><a href="#'+pre+'manchete">Leia a matéria completa →</a></p>':'') + fontes(m.fontes) + share(pre+"manchete", m.titulo) + '</article>' + (ed.mensagem && ed.mensagem.titulo ? mensagemEditor(ed.mensagem, ed.data) : '') + (lay2 && ARTS.length>nEsq && nCen ? (nCen===1?'<style>.sob-manchete.um{display:block}.sob-manchete.um svg{max-width:420px;display:block;margin:0 auto}</style>':'')+'<div class="sob-manchete'+(nCen===1?' um':'')+'">'+ARTS.slice(nEsq,nEsq+nCen).join("")+'</div>' : '') + '</div>';
    h += (lay2 ? '<div class="col"><div id="colunas-capa"></div>'+(ARTS.length>nEsq+nCen?'<div class="sob-colunas">'+ARTS.slice(nEsq+nCen).join("")+'</div>':'')+'</div>' : colEd);
    h += '</section>';
    h += '<div id="podcast-capa"></div>';
    h += '<div id="ultimas-capa"></div>';
    if(ed.politica && ed.politica.length){
      h += '<section class="secao"><h3><a href="'+linkSecao(ed,"politica")+'">Brasília →</a> <small>Congresso, STF e partidos</small></h3><div class="grade4 n'+Math.min(ed.politica.filter(function(a,i){ return !naCapa("politica-"+(i+1)); }).length,4)+'">' + ed.politica.map(function(a, i){
        var id = pre + "politica-" + (i+1);
        if(naCapa("politica-"+(i+1))) return "";
        return '<article'+((!a.imagem||!a.imagem.arquivo)?' class="sem-foto"':'')+'>'+chamadaFoto(a.imagem,id)+'<p class="kicker">'+SEL(a)+esc(a.secao)+'</p><h4><a href="#'+id+'">'+esc(a.titulo)+'</a></h4><p>'+esc(a.resumo)+'</p></article>';
      }).join("") + '</div></section>';
    }
    h += '<div class="wrap"><div class="anuncio" id="anuncio-1"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-2999691612248366" data-ad-slot="" data-ad-format="auto" data-full-width-responsive="true"></ins></div></div>';
    var mundoOff = novo && !ed.capaOrdem ? 1 : 0, mundoRest = (ed.mundo || []).slice(mundoOff);
    if(mundoRest.length){
      h += '<section class="secao"><h3><a href="'+linkSecao(ed,"mundo")+'">Mundo →</a> <small>O que mexe com o Ocidente</small></h3><div class="grade4 n'+Math.min(mundoRest.filter(function(a,i){ return !naCapa("mundo-"+(i+1+mundoOff)); }).length,4)+'">' + mundoRest.map(function(a, i){
        var id = pre + "mundo-" + (i+1+mundoOff);
        if(naCapa("mundo-"+(i+1+mundoOff))) return "";
        return '<article'+((!a.imagem||!a.imagem.arquivo)?' class="sem-foto"':'')+'>'+chamadaFoto(a.imagem,id)+'<p class="kicker azul">'+SEL(a)+esc(a.secao)+'</p><h4><a href="#'+id+'">'+esc(a.titulo)+'</a></h4><p>'+esc(a.resumo)+'</p></article>';
      }).join("") + '</div></section>';
      h += '<div class="wrap"><div class="anuncio" id="anuncio-2"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-2999691612248366" data-ad-slot="" data-ad-format="auto" data-full-width-responsive="true"></ins></div></div>';
    }
    if(ed.cultura && ed.cultura.length){
      h += '<section class="secao"><h3><a href="'+linkSecao(ed,"cultura")+'">Cultura &amp; Games →</a> <small>Games, filmes, séries, música e livros</small></h3><div class="grade4 n'+Math.min(ed.cultura.length,4)+'">' + ed.cultura.map(function(a, i){
        var id = pre + "cultura-" + (i+1);
        return '<article>'+(a.imagem&&a.imagem.arquivo?'<a href="#'+id+'"><img class="thumb" src="'+esc(a.imagem.arquivo)+'" alt="" loading="lazy"></a>':'')+'<p class="kicker azul">'+SEL(a)+esc(a.secao)+'</p><h4><a href="#'+id+'">'+esc(a.titulo)+'</a></h4><p>'+esc(a.resumo)+'</p></article>';
      }).join("") + '</div></section>';
    }
    NOVAS.forEach(function(k){
      if(!(ed[k] && ed[k].length)) return;
      h += '<section class="secao"><h3><a href="'+linkSecao(ed,k)+'">'+esc(SECOES[k].nome).replace("&amp;amp;","&amp;")+' →</a> <small>'+esc(SECOES[k].sub)+'</small></h3><div class="grade4 n'+Math.min(ed[k].length,4)+'">' + ed[k].map(function(a, i){
        var id = pre + k + "-" + (i+1);
        return '<article>'+(a.imagem&&a.imagem.arquivo?'<a href="#'+id+'"><img class="thumb" src="'+esc(a.imagem.arquivo)+'" alt="" loading="lazy"></a>':'')+'<p class="kicker azul">'+SEL(a)+esc(a.secao)+'</p><h4><a href="#'+id+'">'+esc(a.titulo)+'</a></h4><p>'+esc(a.resumo)+'</p></article>';
      }).join("") + '</div></section>';
    });
    h += contextoHTML(ed);
    if(ed.data !== "2026-11-26" && ed.data <= "2026-11-28" && ed.pdf !== false) h += '<div class="baixar-pdf"><a href="pdf/'+ed.data+'.pdf" download>⬇ Baixar a edição impressa (PDF com 8 páginas para imprimir, dobrar e grampear)</a></div>';
    h += '<div class="wrap"><div class="anuncio" id="anuncio-3"><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-2999691612248366" data-ad-slot="" data-ad-format="auto" data-full-width-responsive="true"></ins></div></div>';
    h += '<div class="ver-arquivo"><a href="https://whatsapp.com/channel/0029Vb9hMDa84OmB3OsT4o2z" target="_blank" rel="noopener" style="margin-right:18px">📲 Receba no WhatsApp</a><a href="#arquivo">Ver todas as edições anteriores →</a></div>';
    document.getElementById("conteudo").innerHTML = h;
    // inicializa os spots manuais do AdSense após inserção no DOM
    (window.adsbygoogle = window.adsbygoogle || []);
    document.querySelectorAll(".anuncio ins.adsbygoogle").forEach(function(ins){
      adsbygoogle.push({});
      // Mostra o bloco só quando o AdSense preencher o anúncio
      var observer = new MutationObserver(function(){
        var status = ins.getAttribute("data-ad-status");
        if(status === "filled"){
          ins.closest(".anuncio").classList.add("ativo");
        }
      });
      observer.observe(ins, {attributes:true, attributeFilter:["data-ad-status","style"]});
    });
    podcastCapa(ed);
    getUltimas(ed.data).then(function(lista){
      if(!lista.length) return;
      var L = ultimasArtigos(ed, lista), el = document.getElementById("ultimas-capa"), urg = document.getElementById("urgente");
      if(el) el.innerHTML = '<section class="secao"><h3><a href="'+linkSecao(ed,"ultimas")+'">Últimas notícias →</a> <small>Publicado depois da edição da manhã</small></h3>'+ultimasListaHTML(L.slice(0,3))+(L.length>3?'<a class="mais-secao" href="'+linkSecao(ed,"ultimas")+'">Ver as '+L.length+' atualizações do dia →</a>':'')+'</section>';
      var u = L.filter(function(x){ return x.urgente; })[0];
      if(u && urg && ed.data === hoje) urg.innerHTML = '<a class="urgente" href="#'+u.id+'"><b>Urgente</b><span>'+esc(u.hora)+' · '+esc(u.titulo)+'</span></a>';
    });
    getColunas().then(function(l){
      var cc = document.getElementById("colunas-capa");
      if(cc){
        var L = l.filter(function(x){ return x.data <= ed.data; }).map(function(x,i){ return [x,i]; })
          .sort(function(p,q){ return p[0].data < q[0].data ? 1 : p[0].data > q[0].data ? -1 : p[1]-q[1]; }).map(function(p){ return p[0]; });
        var vistos = {}; L = L.filter(function(x){ var k = x.autor || AUTOR; if(vistos[k]) return false; vistos[k] = 1; return true; }).slice(0,4);
        cc.innerHTML = '<p class="kicker">Colunistas</p>' + L.map(function(c, i){
          var u = '#coluna-'+esc(c.id);
          return '<aside class="destaque-coluna"><a class="retrato" href="'+u+'"><img src="'+(c.foto||'img/autor/doido-neves.jpg')+'" alt="'+(c.autor||AUTOR)+', autor da coluna" loading="lazy"></a>'+
            '<div><p class="kicker">'+(c.secao||NOME_COLUNA)+' · <a href="'+urlColunista({nome:c.autor||AUTOR})+'">'+(c.autor||AUTOR)+'</a></p><h2><a href="'+u+'">'+esc(c.titulo)+'</a></h2>'+
            '<p class="por">'+dataBR(c.data)+'</p><a class="ler" href="'+u+'">Ler a coluna →</a></div></aside>';
        }).join("") + '<a class="mais-secao" href="/colunistas/">Todos os colunistas →</a>';
        return;
      }
      var c = l.filter(function(x){ return x.data === ed.data; })[0] || (ed.data === hoje ? l[0] : null);
      var el = document.getElementById("destaque-coluna"); if(!c || !el) return;
      var u = '#coluna-'+esc(c.id);
      el.innerHTML = '<aside class="destaque-coluna"><a class="retrato" href="'+u+'"><img src="'+(c.foto||'img/autor/doido-neves.jpg')+'" alt="'+(c.autor||'Doido Neves')+', autor da coluna" loading="lazy"></a>'+
        '<div><p class="kicker">'+(c.secao||NOME_COLUNA)+' · A coluna de '+(c.autor||AUTOR)+'</p><h2><a href="'+u+'">'+esc(c.titulo)+'</a></h2>'+
        (c.linhaFina?'<p class="fina">'+esc(c.linhaFina)+'</p>':'')+'<p class="por">Por '+(c.autor||AUTOR)+' · '+dataBR(c.data)+'</p>'+
        '<a class="ler" href="'+u+'">Ler a coluna →</a></div></aside>';
    });
  }

  // ---------- PÁGINA DE SEÇÃO ----------
  function chamadaFoto(img, id) {
    if(!img || !img.arquivo) return '';
    return '<a href="#'+id+'"><img class="thumb" src="'+esc(img.arquivo)+'" alt="'+esc(img.legenda)+'" loading="lazy"></a>';
  }
  function creditoFoto(img) {
    var autor = img.origem ? '<a href="'+esc(img.origem)+'">'+esc(img.credito)+'</a>' : esc(img.credito);
    var licenca = img.licenca ? ' · <a href="'+esc(img.licenca)+'">'+esc(img.rotuloLicenca)+'</a>' : '';
    return img.credito ? ' <span>'+autor+licenca+'</span>' : '';
  }
  function secao(ed, aba){
    topo(ed); nav(ed, aba);
    var S = SECOES[aba], A = artigos(ed).filter(function(a){ return a.aba === aba; });
    var h = aviso(ed) + '<header class="cab-secao"><h1>'+S.nome+'</h1><p>'+S.sub+' · '+esc(ed.dataExtenso)+'</p></header>';
    if(aba === "economia") h += indicadores(ed);
    if(aba === "opiniao"){
      var e = ed.editorial, id = "ed-"+ed.data+"-editorial";
      h += '<article class="artigo-pag editorial-pag"><div class="selo"><span>Editorial</span><em>Opinião do jornal</em></div><h1><a href="#'+id+'">'+esc(e.titulo)+'</a></h1><div class="corpo">'+ps(e.texto.slice(0,1))+'</div><p><a class="leia" href="#'+id+'">Ler editorial completo →</a></p>'+fontes(e.fontes)+'<p class="nota">Este texto expressa a posição editorial de A Nevasca.</p>'+share(id, "Editorial: "+e.titulo)+'</article>';
      h += '<section class="secao" id="bloco-especiais" hidden><h3>Matérias especiais d\'A Nevasca</h3><div id="lista-especiais"></div></section>';
      h += '<section class="secao bloco-coluna"><h3>'+NOME_COLUNA+' <small>a coluna de '+AUTOR+'</small></h3><p class="epigrafe">'+EPIGRAFE+'</p><div id="lista-col"></div></section>';
      h += '<section class="secao"><h3>Editoriais anteriores</h3><ul class="lista-ed" id="lista-ed"><li>Carregando…</li></ul></section>';
      document.getElementById("conteudo").innerHTML = h;
      getColunas().then(function(l){ document.getElementById("lista-col").innerHTML = listaColunasHTML(l, null); });
      getEspeciais().then(function(l){ if(l.length){ document.getElementById("lista-especiais").innerHTML = listaEspeciaisHTML(l); document.getElementById("bloco-especiais").hidden = false; } });
      getArquivo().then(function(l){
        var outros = l.filter(function(x){ return x.data !== ed.data && x.editorial; });
        document.getElementById("lista-ed").innerHTML = outros.length ? outros.map(function(x){
          return '<li><span>'+esc(x.rotulo)+'</span><a href="#ed-'+esc(x.data)+'-editorial">'+esc(x.editorial)+'</a></li>'; }).join("") : '<li>Os próximos editoriais aparecerão aqui.</li>';
      }).catch(function(){});
      return;
    }
    if(aba === "contexto"){ h += contextoHTML(ed); document.getElementById("conteudo").innerHTML = h; return; }
    if(aba === "ultimas"){
      h += '<section class="secao"><div id="lista-ult"><p class="em-breve">Carregando…</p></div></section>';
      document.getElementById("conteudo").innerHTML = h;
      getUltimas(ed.data).then(function(lista){
        var el = document.getElementById("lista-ult"); if(!el) return;
        el.innerHTML = lista.length ? ultimasListaHTML(ultimasArtigos(ed, lista)) : '<p class="em-breve">Ainda não há atualizações neste dia. Elas saem por volta do meio-dia e das 19h.</p>';
      });
      return;
    }
    h += '<div class="grade-secao">' + A.map(function(a, i){ return cartao(a, i === 0 && a.chave === "manchete"); }).join("") + '</div>';
    if(aba === "politica") h += contextoHTML(ed);
    document.getElementById("conteudo").innerHTML = h;
  }

  // relacionadas (opcional em qualquer matéria): ids da mesma edição, como "manchete" ou "mundo-1"
  function itemDe(ed, a){
    var c = a.id.slice(("ed-"+ed.data+"-").length), m = /^(.+)-(\d+)$/.exec(c), x;
    if(m) x = (ed[m[1]==="destaque" ? "destaques" : m[1]] || [])[m[2]-1]; else x = ed[c];
    return x || {};
  }
  function relacionadasDe(ed, a){ return itemDe(ed, a).relacionadas; }
  // ---------- PÁGINA DA MATÉRIA ----------
  function materia(ed, a){
    topo(ed); nav(ed, a.aba);
    setMeta(a.titulo + " — A Nevasca", a.fina || a.resumo || a.titulo);
    var h = aviso(ed) + '<article class="artigo-pag'+(a.editorial?" editorial-pag":"")+'">';
    h += '<p class="migalha"><a href="'+linkCapa(ed)+'">Capa</a> › <a href="'+linkSecao(ed,a.aba)+'">'+SECOES[a.aba].nome+'</a></p>';
    h += a.editorial ? '<div class="selo"><span>Editorial</span><em>Opinião do jornal</em></div>' : '<p class="kicker">'+SEL(a)+esc(a.secao)+'</p>';
    h += '<h1>'+esc(a.titulo)+'</h1>' + (a.fina ? '<p class="fina">'+esc(a.fina)+'</p>' : '');
    h += '<p class="assinatura">'+(a.editorial?"Editorial":(a.exclusivo?"Apuração própria | Redação A Nevasca":"Da redação"))+' · '+esc(ed.dataExtenso)+(a.hora?' · Publicado às '+esc(a.hora):'')+'<span id="leituras-mat"></span></p>';
    if(a.img && a.img.arquivo) h += '<figure class="foto"><img src="'+esc(a.img.arquivo)+'" alt="'+esc(a.img.legenda||a.titulo)+'" loading="lazy"><figcaption>'+esc(a.img.legenda||"")+creditoFoto(a.img)+'</figcaption></figure>';
    h += ouvirHTML(a) + resumoHTML(a);
    h += grafico(a.graf) + '<div class="corpo">';
    if(a.id === "ed-2026-11-26-manchete"){
      // Os documentos da USAID só aparecem nesta matéria: o bloco fica em fragmentos/arte-usaid.html
      // e é buscado só aqui, para não pesar em todas as outras páginas.
      h += ps(a.texto.slice(0,3)) + '<div id="arte-usaid"></div>' + ps(a.texto.slice(3));
      fetch("/fragmentos/arte-usaid.html").then(function(r){ return r.ok ? r.text() : ""; }).then(function(t){
        var alvo = document.getElementById("arte-usaid"); if(alvo && t) alvo.outerHTML = t;
      }).catch(function(){});
    } else if(itemDe(ed, a).ilustracoes){
      h += a.texto.map(function(paragrafo, i){
        var extras = itemDe(ed, a).ilustracoes.filter(function(item){ return item.apos === i + 1; });
        return ps([paragrafo]) + extras.map(function(item){
          var fotos = (item.fotos || []).map(function(foto){
            return '<figure class="foto"><img src="'+esc(foto.arquivo)+'" alt="'+esc(foto.legenda)+'" loading="lazy"><figcaption>'+esc(foto.legenda)+creditoFoto(foto)+'</figcaption></figure>';
          }).join("");
          return fotos + (item.intertitulo ? '<h3>'+esc(item.intertitulo)+'</h3>' : "");
        }).join("");
      }).join("");
    } else {
      h += ps(a.texto);
    }
    h += '</div>';
    if(a.video && /^https:\/\/www\.facebook\.com\//.test(a.video.facebookUrl||"")) h += '<figure class="video"><div class="video-quadro"'+(a.video.vertical?' style="aspect-ratio:9/16;max-width:360px;margin:0 auto;padding:0;height:auto"':'')+'><iframe src="https://www.facebook.com/plugins/video.php?href='+encodeURIComponent(a.video.facebookUrl)+'&show_text=false" title="'+esc(a.video.legenda||a.titulo)+'" loading="lazy" style="border:0;width:100%;height:100%" allow="encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe></div><figcaption>'+esc(a.video.legenda||"")+(a.video.credito?' <span>'+esc(a.video.credito)+'</span>':'')+'</figcaption></figure>';
    if(a.video && /^[A-Za-z0-9_-]{11}$/.test(a.video.youtubeId||"")) h += '<figure class="video"><div class="video-quadro"><iframe src="https://www.youtube-nocookie.com/embed/'+a.video.youtubeId+'" title="'+esc(a.video.legenda||a.titulo)+'" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div><figcaption>'+esc(a.video.legenda||"")+(a.video.credito?' <span>'+esc(a.video.credito)+'</span>':'')+'</figcaption></figure>';
    if(a.editorial) h += '<p class="nota">Este texto expressa a posição editorial de A Nevasca.</p>';
    if(a.pqi) h += '<aside class="pqi"><h2>Não entendeu a matéria? A Nevasca explica</h2><p>'+esc(a.pqi)+'</p></aside>';
    var rel = (relacionadasDe(ed, a) || []).map(function(c){ return artigos(ed).filter(function(x){ return x.id === "ed-"+ed.data+"-"+c; })[0]; }).filter(Boolean);
    if(rel.length) h += '<div class="fontes">Leia também nesta edição: ' + rel.map(function(x){ return '<a href="#'+x.id+'">'+esc(x.titulo)+'</a>'; }).join("; ") + '</div>';
    h += fontes(a.fontes) + share(a.id, (a.editorial?"Editorial: ":"")+a.titulo) + comente(a.id) + '</article>';
    var outras = artigos(ed).filter(function(x){ return x.id !== a.id; });
    h += '<section class="secao mais-edicao"><h3>Mais nesta edição</h3><ul>' + outras.map(function(x){
      return '<li><span class="kicker'+(x.editorial?"":" azul")+'">'+esc(x.secao)+'</span><a href="#'+x.id+'">'+esc(x.titulo)+'</a></li>'; }).join("") + '</ul></section>';
    document.getElementById("conteudo").innerHTML = h;
    ouvirLigar(a);
  }


  // ---------- PODCAST "Nevasca em 10 minutos" na capa (aparece só quando o episódio existe) ----------
  function podcastCapa(ed){
    var url = AUDIO_BASE + "pod-" + ed.data + ".mp3?t=" + Math.floor(Date.now()/600000), a = new Audio();
    a.preload = "metadata";
    a.addEventListener("loadedmetadata", function(){
      var el = document.getElementById("podcast-capa"); if(!el) return;
      var min = Math.max(1, Math.round(a.duration / 60));
      el.innerHTML = '<section class="podcast"><div class="pod-txt"><span class="pod-kicker">🎧 Podcast</span><strong>Nevasca em 10 minutos</strong>'+
        '<small>O resumo desta edição em ' + min + ' minutos, com Junior Neves e Maressa Neves.</small></div>'+
        '<audio controls preload="none" src="' + url + '"></audio>'+
        '<div class="pod-links"><a class="pod-spotify" href="https://open.spotify.com/show/6P4XdGoHyP2Goz3Q7Z1JPL" target="_blank" rel="noopener"><svg class="ico-pod" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1db954"/><path d="M6.2 9.3c3.9-1.1 8.2-.8 11.6 1.1M6.8 12.5c3.2-.9 6.7-.6 9.5 1M7.4 15.5c2.6-.7 5.3-.5 7.5.8" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg>Ouça no Spotify</a><a class="pod-youtube" href="https://www.youtube.com/@anevascajornal" target="_blank" rel="noopener"><svg class="ico-pod" viewBox="0 0 24 24" aria-hidden="true"><rect x="0" y="4" width="24" height="16" rx="5" fill="#ff0000"/><path d="M9.6 8.4v7.2l6.2-3.6z" fill="#fff"/></svg>Veja no YouTube</a><a class="pod-amazon" href="https://music.amazon.com.br/podcasts/1b37fe37-1554-483f-af5d-a11604e3870d/nevasca-em-10-minutos" target="_blank" rel="noopener"><svg class="ico-pod" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#25d1da"/><path d="M10 16.5V8.2l6-1.4v8.1" fill="none" stroke="#0b1f2a" stroke-width="1.7" stroke-linejoin="round"/><circle cx="8.6" cy="16.6" r="1.8" fill="#0b1f2a"/><circle cx="14.6" cy="15.2" r="1.8" fill="#0b1f2a"/></svg>Ouça no Amazon Music</a><a href="' + url + '" download>⬇ Baixar episódio</a><a href="https://anevasca.com.br/podcast.xml" target="_blank" rel="noopener">Feed do podcast (RSS)</a></div></section>';
    });
    a.src = url;
  }

  // ---------- OUVIR A MATÉRIA (voz do próprio aparelho) e RESUMO ----------
  var VEL = [1, 1.25, 1.5, 2, 3, 4], ouvir = null, ouvirAudio = null;
  var AUDIO_BASE = "https://anevasca.com.br/audio/", AUDIO_RESERVA = "https://github.com/anevasca/site/releases/download/audio/";
  function resumoHTML(a){
    var r = a.resumo || "";
    if(!r) return "";
    return '<div class="resumo-box"><button type="button" class="resumo-bt" aria-expanded="false">Ler resumo <span>+</span></button><div class="resumo-txt" hidden><p>'+esc(r)+'</p></div></div>';
  }
  function ouvirHTML(a){
    if(!("speechSynthesis" in window)) return "";
    var barras = "", sd = 0;
    for(var k = 0; k < a.id.length; k++) sd = (sd * 31 + a.id.charCodeAt(k)) % 9973;
    for(var i = 0; i < 64; i++){ sd = (sd * 7919 + 13) % 9973; barras += '<i style="height:'+(30 + sd % 70)+'%"></i>'; }
    return '<div class="ouvir"><span class="ouvir-rot">Ouvir notícia</span><div class="ouvir-linha">'+
      '<button type="button" class="ouvir-play" aria-label="Ouvir"><span class="ico-play"></span></button>'+
      '<div class="ouvir-ondas" title="Toque para pular para esse ponto">'+barras+'</div>'+
      '<span class="ouvir-tempo"></span><button type="button" class="ouvir-vel" aria-label="Velocidade">1x</button></div>'+
      '<a class="ouvir-baixar" href="'+AUDIO_BASE+a.id+'.mp3" download="A-Nevasca-'+a.id.replace(/^ed-/, "")+'.mp3" hidden>⬇ Baixar áudio (MP3)</a></div>';
  }
  function ouvirParar(){ if(ouvir){ ouvir.tok++; ouvir.tocando = false; } if(ouvirAudio){ try{ ouvirAudio.pause(); ouvirAudio.removeAttribute("src"); ouvirAudio.load(); }catch(e){} ouvirAudio = null; } try{ speechSynthesis.cancel(); }catch(e){} }
  function ouvirLigar(a){
    ouvirParar();
    var box = document.querySelector(".resumo-box");
    if(box){ var bt = box.querySelector(".resumo-bt"), tx = box.querySelector(".resumo-txt");
      bt.addEventListener("click", function(){ var ab = tx.hidden; tx.hidden = !ab; bt.setAttribute("aria-expanded", ab); bt.querySelector("span").textContent = ab ? "−" : "+"; }); }
    var el = document.querySelector(".ouvir"); if(!el) return;
    var texto = [a.titulo + "."].concat(a.fina ? [a.fina] : [], a.texto || []).join(" ");
    var frases = (texto.match(/[^.!?…]+[.!?…]+["”’)]*\s*|[^.!?…]+$/g) || [texto]).map(function(f){ return f.trim(); }).filter(Boolean);
    var pedacos = [];
    frases.forEach(function(f){ while(f.length > 220){ var c = f.lastIndexOf(" ", 220); if(c < 80) c = 220; pedacos.push(f.slice(0, c)); f = f.slice(c).trim(); } if(f) pedacos.push(f); });
    var tam = pedacos.map(function(p){ return p.length; }), totalC = tam.reduce(function(x, y){ return x + y; }, 0);
    ouvir = {i:0, vel:0, tocando:false, tok:0, modo:"?"};
    // Áudio gravado com voz neural (se existir); senão, voz do aparelho
    var au = new Audio(); au.preload = "metadata"; ouvirAudio = au;
    var rot = el.querySelector(".ouvir-rot");
    function rotulo(){ rot.textContent = "Ouvir notícia" + (o.modo === "audio" ? " · voz " + (a.voz || "Francisca") : o.modo === "tts" ? " · voz do aparelho" : ""); }
    au.addEventListener("loadedmetadata", function(){ if(o.modo !== "tts"){ o.modo = "audio"; pinta(0); rotulo(); var bx = el.querySelector(".ouvir-baixar"); if(bx){ bx.href = au.currentSrc || au.src; bx.hidden = false; } } });
    var tentouReserva = false;
    au.addEventListener("error", function(){ if(o.modo !== "?") return; if(!tentouReserva){ tentouReserva = true; au.src = AUDIO_RESERVA + a.id + ".mp3"; return; } o.modo = "tts"; rotulo(); });
    au.addEventListener("timeupdate", function(){ if(o.modo === "audio" && au.duration) pinta(au.currentTime / au.duration); });
    au.addEventListener("ended", function(){ o.tocando = false; icone(); au.currentTime = 0; pinta(0); });
    au.src = AUDIO_BASE + a.id + ".mp3";
    var o = ouvir, play = el.querySelector(".ouvir-play"), velBt = el.querySelector(".ouvir-vel"), ondas = el.querySelector(".ouvir-ondas"), barras = ondas.children, tempo = el.querySelector(".ouvir-tempo");
    function voz(){
      var vs = speechSynthesis.getVoices().filter(function(v){ return /^pt[-_]BR/i.test(v.lang); });
      if(!vs.length) vs = speechSynthesis.getVoices().filter(function(v){ return /^pt/i.test(v.lang); });
      var nota = function(v){ var n = v.name;
        if(a.voz && /antonio|felipe|daniel|ricardo|male|masc/i.test(n)) return 6;
        if(/online.*natural|natural|neural/i.test(n)) return 5;
        if(/google/i.test(n)) return 4;
        if(/luciana|francisca|thalita|antonio|felipe|daniel/i.test(n)) return 3;
        if(/espeak|desktop|maria/i.test(n)) return 0;
        return v.localService ? 1 : 2; };
      return vs.sort(function(x, y){ return nota(y) - nota(x); })[0] || null;
    }
    function feito(i, extra){ var c = 0; for(var k = 0; k < i; k++) c += tam[k]; return Math.min(1, (c + (extra || 0)) / totalC); }
    function pinta(p){
      var n = Math.round(p * barras.length);
      for(var k = 0; k < barras.length; k++) barras[k].className = k < n ? "on" : "";
      var seg = (o.modo === "audio" && au.duration) ? Math.round(au.duration * (1 - p) / VEL[o.vel]) : Math.round(totalC * (1 - p) / (14.5 * VEL[o.vel]));
      tempo.textContent = Math.floor(seg / 60) + ":" + ("0" + (seg % 60)).slice(-2);
    }
    function icone(){ play.querySelector("span").className = o.tocando ? "ico-pausa" : "ico-play"; play.setAttribute("aria-label", o.tocando ? "Pausar" : "Ouvir"); }
    function fala(){
      if(o.i >= pedacos.length){ o.tocando = false; o.i = 0; icone(); pinta(0); return; }
      var t = ++o.tok, u = new SpeechSynthesisUtterance(pedacos[o.i]);
      u.lang = "pt-BR"; u.rate = VEL[o.vel]; var v = voz(); if(v) u.voice = v;
      u.onboundary = function(ev){ if(t === o.tok && ev.charIndex != null) pinta(feito(o.i, ev.charIndex)); };
      u.onend = function(){ if(t !== o.tok || !o.tocando) return; o.i++; pinta(feito(o.i)); fala(); };
      u.onerror = function(){ if(t !== o.tok) return; o.tocando = false; icone(); };
      speechSynthesis.speak(u);
    }
    function recomeca(){ o.tok++; speechSynthesis.cancel(); if(o.tocando) setTimeout(fala, 60); }
    function tts(){ o.modo = "tts"; rotulo(); o.tocando = true; speechSynthesis.cancel(); setTimeout(fala, 60); icone(); }
    play.addEventListener("click", function(){
      if(o.tocando){ o.tocando = false; o.tok++; if(o.modo === "audio") au.pause(); else speechSynthesis.cancel(); icone(); return; }
      if(o.modo === "tts"){ tts(); return; }
      au.playbackRate = VEL[o.vel];
      au.play().then(function(){ o.modo = "audio"; o.tocando = true; icone(); }).catch(function(){ tts(); });
    });
    velBt.addEventListener("click", function(){
      o.vel = (o.vel + 1) % VEL.length; velBt.textContent = String(VEL[o.vel]).replace(".", ",") + "x";
      if(o.modo === "audio"){ au.playbackRate = VEL[o.vel]; pinta(au.duration ? au.currentTime / au.duration : 0); return; }
      pinta(feito(o.i)); recomeca();
    });
    ondas.addEventListener("click", function(ev){
      var fr = Math.max(0, Math.min(1, (ev.clientX - ondas.getBoundingClientRect().left) / ondas.getBoundingClientRect().width));
      if(o.modo === "audio" && au.duration){ au.currentTime = fr * au.duration; pinta(fr); return; }
      var alvo = fr * totalC, c = 0, k = 0;
      while(k < pedacos.length - 1 && c + tam[k] <= alvo){ c += tam[k]; k++; }
      o.i = k; pinta(feito(k)); recomeca();
    });
    pinta(0);
    if(speechSynthesis.getVoices().length === 0 && "onvoiceschanged" in speechSynthesis) speechSynthesis.onvoiceschanged = function(){};
  }

  // ---------- CONTADOR DE LEITURAS (GoatCounter) ----------
  function contador(caminho, idEl, antes, sing, plur){
    fetch("https://anevasca.goatcounter.com/counter/" + encodeURIComponent(caminho) + ".json")
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        var el = document.getElementById(idEl); if(!el || !d || d.count == null) return;
        var n = String(d.count).replace(/[\s\u202f,]/g, "");
        var num = parseInt(n, 10); if(!num) return;
        el.textContent = antes + num.toLocaleString("pt-BR") + " " + (num === 1 ? sing : plur);
      }).catch(function(){});
  }

  var listaColunas = null;
  var NOME_COLUNA = "O Doido Sensato", AUTOR = "Doido Neves", EPIGRAFE = "“Nós somos loucos por amor de Cristo.” — 1 Coríntios 4.10";
  function getColunas(){
    if(listaColunas) return Promise.resolve(listaColunas);
    return fetch("colunas.json", {cache:"no-store"}).then(function(r){ return r.ok ? r.json() : []; }).catch(function(){ return []; }).then(function(l){ listaColunas = l || []; return listaColunas; });
  }
  function slugNome(n){ return String(n||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/^(pr|pra|dr|dra|prof|profa|rev)\.?\s+/,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
  function urlColunista(p){ return "/colunista/" + slugNome(p.nome) + "/"; }
  var listaEspeciais = null;
  function getEspeciais(){
    if(listaEspeciais) return Promise.resolve(listaEspeciais);
    return fetch("especiais.json", {cache:"no-store"}).then(function(r){ return r.ok ? r.json() : []; }).catch(function(){ return []; }).then(function(l){ listaEspeciais = (l||[]).slice().sort(function(a,b){ return a.data < b.data ? 1 : -1; }); return listaEspeciais; });
  }
  function listaEspeciaisHTML(l){
    if(!l.length) return "";
    return '<ul class="lista-ed">' + l.map(function(x){ return '<li><span>'+dataBR(x.data)+'</span><a href="'+esc(x.url.replace(/^\//,""))+'">'+esc(x.titulo)+'</a></li>'; }).join("") + '</ul>';
  }
  function dataBR(d){ var p = d.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
  function listaColunasHTML(l, excluir, quem){
    var x = l.filter(function(c){ return c.id !== excluir; });
    if(!x.length) return '<p class="em-breve">Em breve, outros textos de '+(quem||AUTOR)+' aparecem aqui.</p>';
    return '<ul class="lista-ed">' + x.map(function(c){ return '<li><span>'+dataBR(c.data)+'</span><a href="#coluna-'+esc(c.id)+'">'+esc(c.titulo)+'</a></li>'; }).join("") + '</ul>';
  }
  // Coluna com "ilustracoes" (mesmo formato das matérias): fotos depois do parágrafo "apos".
  function corpoColuna(c){
    if(!c.ilustracoes) return ps(c.texto);
    return (c.texto||[]).map(function(paragrafo, i){
      return ps([paragrafo]) + c.ilustracoes.filter(function(item){ return item.apos === i + 1; }).map(function(item){
        return (item.fotos || []).map(function(foto){
          return '<figure class="foto"><img src="'+esc(foto.arquivo)+'" alt="'+esc(foto.legenda)+'" loading="lazy"><figcaption>'+esc(foto.legenda)+creditoFoto(foto)+'</figcaption></figure>';
        }).join("") + (item.intertitulo ? '<h3>'+esc(item.intertitulo)+'</h3>' : "");
      }).join("");
    }).join("");
  }
  function paginaColuna(c){
    nav(null, "opiniao");
    setMeta(c.titulo + " — " + AUTOR + " · A Nevasca", c.linhaFina || c.titulo);
    document.getElementById("topo-data").innerHTML = "<strong>"+NOME_COLUNA+"</strong>";
    document.getElementById("topo-atual").textContent = ""; document.getElementById("ed-num").textContent = "";
    var id = "coluna-" + c.id, ac = {id:id, titulo:c.titulo, fina:c.linhaFina, texto:c.texto, voz:c.voz||"Antonio"};
    var NOME_C = c.secao || NOME_COLUNA, AUTOR_C = c.autor || AUTOR;
    var h = '<article class="artigo-pag coluna-pag"><p class="migalha"><a href="#hoje">Capa</a> › <a href="/colunistas/">Colunistas</a> › <a href="'+urlColunista({nome:AUTOR_C})+'">'+AUTOR_C+'</a></p>'+
    '<p class="sala-voltar" style="margin:0 0 16px"><a href="'+urlColunista({nome:AUTOR_C})+'" id="link-colunista">← Todas as colunas de '+AUTOR_C+'</a></p>'+
      '<div class="selo azul"><span>Coluna</span><em>'+NOME_C+'</em></div><h1>'+esc(c.titulo)+'</h1>'+(c.linhaFina?'<p class="fina">'+esc(c.linhaFina)+'</p>':'')+
      '<div class="autor"><img src="'+(c.foto||'img/autor/doido-neves-rosto.jpg')+'" alt="'+AUTOR_C+'" width="56" height="56" loading="lazy"><p class="assinatura">Por <a href="'+urlColunista({nome:AUTOR_C})+'"><strong>'+AUTOR_C+'</strong></a> · '+dataBR(c.data)+'</p></div>'+ouvirHTML(ac)+'<div class="corpo">'+corpoColuna(c)+'</div>'+
      '<p class="nota">Textos assinados expressam a opinião de quem assina. '+NOME_C+' · '+EPIGRAFE+'</p>'+share(id, c.titulo+" — "+AUTOR_C)+comente(id)+'</article>';
    h += '<section class="secao mais-edicao"><h3>Outras colunas de '+AUTOR_C+'</h3><div id="outras-col"></div><a class="mais-secao" href="'+urlColunista({nome:AUTOR_C})+'">Ver a página de '+AUTOR_C+' →</a></section>';
    h += '<section class="secao mais-edicao" id="bloco-especiais" hidden><h3>Matérias especiais d\'A Nevasca</h3><div id="lista-especiais"></div></section>';
    document.getElementById("conteudo").innerHTML = h;
    ouvirLigar(ac);
    getColunas().then(function(l){ document.getElementById("outras-col").innerHTML = listaColunasHTML(l.filter(function(x){ return (x.autor||AUTOR) === AUTOR_C; }), c.id, AUTOR_C); });
    getEspeciais().then(function(l){ if(l.length){ document.getElementById("lista-especiais").innerHTML = listaEspeciaisHTML(l); document.getElementById("bloco-especiais").hidden = false; } });
  }

  var listaArquivo = null;
  function getArquivo(){
    if(listaArquivo) return Promise.resolve(listaArquivo);
    return fetch("arquivo.json", {cache:"no-store"}).then(function(r){ return r.json(); }).then(function(l){ listaArquivo = l; hoje = l.length ? l[0].data : null; return l; });
  }
  function carregar(data){
    var url = (!data || data === hoje) ? "edicao.json" : "edicoes/" + data + ".json";
    if(cache[url]) return Promise.resolve(cache[url]);
    return fetch(url, {cache:"no-store"}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(ed){ cache[url] = ed; return ed; });
  }
  function rodapeArquivo(atual){
    getArquivo().then(function(lista){
      var el = document.getElementById("lista-arquivo");
      el.innerHTML = lista.slice(0, 7).map(function(x){
        return '<a href="#ed-'+esc(x.data)+'">'+esc(x.rotulo)+(x.data===atual?" (aberta)":"")+'</a>';
      }).join("") + '<a href="#arquivo"><strong>Todas as edições →</strong></a>';
    }).catch(function(){ document.getElementById("lista-arquivo").innerHTML = "<p>Arquivo indisponível.</p>"; });
  }

  function paginaArquivo(){
    getArquivo().then(function(lista){
      document.title = "A Nevasca — Arquivo"; document.getElementById("topo-data").innerHTML="<strong>Arquivo de edições</strong>"; document.getElementById("topo-atual").textContent=""; document.getElementById("ed-num").textContent="";
      var h = '<section class="secao arquivo-pag"><h3>Arquivo <small>'+lista.length+' edição(ões)</small></h3>';
      h += '<div class="busca"><input type="search" id="busca-arq" placeholder="Buscar por assunto, nome ou data…" aria-label="Buscar no arquivo"></div><ul id="lista-arq">';
      h += lista.map(function(x){
        var busca = (x.rotulo+" "+(x.manchete||"")+" "+(x.editorial||"")).toLowerCase();
        return '<li data-busca="'+esc(busca)+'"><div class="arq-data"><a href="#ed-'+esc(x.data)+'">'+esc(x.rotulo)+'</a></div><div>'+
          (x.manchete?'<a class="arq-manchete" href="#ed-'+esc(x.data)+'-manchete">'+esc(x.manchete)+'</a>':'')+
          (x.editorial?'<a class="arq-editorial" href="#ed-'+esc(x.data)+'-editorial"><span>Editorial</span> '+esc(x.editorial)+'</a>':'')+
          '</div></li>';
      }).join("") + '</ul></section>';
      document.getElementById("conteudo").innerHTML = h;
      document.getElementById("busca-arq").addEventListener("input", function(ev){
        var q = ev.target.value.toLowerCase().trim();
        Array.prototype.forEach.call(document.querySelectorAll("#lista-arq li"), function(li){
          li.hidden = q && li.getAttribute("data-busca").indexOf(q) < 0;
        });
      });
      window.scrollTo(0,0);
    });
  }


  function paginaComoFazemos(){
    document.title = "A Nevasca — Como fazemos";
    document.getElementById("topo-data").innerHTML = "<strong>Como fazemos A Nevasca</strong>";
    document.getElementById("topo-atual").textContent = ""; document.getElementById("ed-num").textContent = "";
    var sec = function(t, corpo){ return '<section class="crit-bloco"><h2>'+t+'</h2>'+corpo+'</section>'; };
    var h = '<article class="criterios como"><p class="kicker">Curadoria</p><h1>Como fazemos A Nevasca</h1>'+
      '<p class="destaque-frase">A gente lê tudo. Você lê o essencial.</p>'+
      '<p class="fina">A Nevasca é um jornal de curadoria: lemos os principais veículos do Brasil e do mundo, conferimos os fatos e entregamos o essencial do dia, com as fontes.</p>';
    h += sec("Por que este jornal existe", '<p>A Nevasca nasceu de uma necessidade simples: ninguém tem tempo de ler dez jornais por dia, assistir a vários canais e ainda separar o fato da opinião. O editor, Junior Neves, começou a reunir as notícias do dia para se manter bem informado, e decidiu abrir esse trabalho para todo mundo. Você não precisa procurar onde ler nem quem ouvir: o trabalho de pesquisa já foi feito, e o resultado está aqui.</p>');
    h += sec("O que é curadoria", '<p>Curadoria não é copiar matéria. Cada texto de A Nevasca é escrito do zero, depois de lermos a mesma notícia em vários veículos. Juntamos os números, as datas, o que cada lado disse e o que acontece em seguida, num texto só. Assim, você não fica com a versão de um único jornal: recebe o fato conferido em várias fontes, com os links para checar cada uma.</p>');
    h += sec("Como funciona no dia a dia", '<ol><li><strong>Edição da manhã.</strong> Todos os dias, bem cedo, sai a edição completa: manchete, economia, Brasília, mundo, cultura e editorial.</li><li><strong>Últimas notícias.</strong> Por volta do meio-dia e das 19h, publicamos matérias novas sobre o que aconteceu depois da edição da manhã. Cada uma traz o horário de publicação. O que já foi publicado não é reescrito: se um assunto avança, sai uma matéria nova contando o desdobramento.</li><li><strong>Checagem cruzada.</strong> Cada fato é conferido em pelo menos dois veículos diferentes, de preferência três, antes de ser publicado.</li><li><strong>Fontes à vista.</strong> Toda matéria termina com os nomes e os links dos veículos usados.</li><li><strong>Gráficos com os números do dia.</strong> Quando a notícia tem números, como o dólar, uma votação ou uma pesquisa, desenhamos o gráfico com os dados das fontes citadas, para você entender de relance.</li></ol>');
    h += sec("Feito com inteligência artificial, com regras de gente", '<p>Não escondemos: A Nevasca é feita com a ajuda de inteligência artificial, que lê os veículos, organiza as informações e redige os textos. Mas quem manda são as regras. Elas estão na página <a href="#criterios">Nossos critérios</a>: checagem em mais de um veículo, fontes sempre citadas, nada de boato, notícia separada de opinião e correção pública quando erramos.</p><p>O editor responsável, Junior Neves, define as pautas, a linha editorial e os critérios, acompanha as edições e responde pelo conteúdo. A opinião do jornal fica só no <strong>Editorial</strong>, e a coluna <em>O Doido Sensato</em> é escrita por ele.</p>');
    h += sec("Ajude A Nevasca a chegar mais longe", '<p>Gostou? Compartilhe as matérias no WhatsApp e no X: todo texto tem os botões de compartilhar. Viu algum erro ou tem uma sugestão de pauta? Escreva para <strong>redacaoanevasca@gmail.com</strong> ou fale com a gente em <a href="https://x.com/anevasca_br" target="_blank" rel="noopener">@anevasca_br</a>.</p>');
    h += '<p class="crit-voltar"><a href="#hoje">← Voltar para a edição de hoje</a></p></article>';
    document.getElementById("conteudo").innerHTML = h;
    window.scrollTo(0,0);
  }

  function paginaCriterios(){
    document.title = "A Nevasca — Nossos critérios";
    document.getElementById("topo-data").innerHTML = "<strong>Nossos critérios</strong>";
    document.getElementById("topo-atual").textContent = ""; document.getElementById("ed-num").textContent = "";
    var sec = function(t, corpo){ return '<section class="crit-bloco"><h2>'+t+'</h2>'+corpo+'</section>'; };
    var h = '<article class="criterios"><p class="kicker">Transparência</p><h1>Nossos critérios</h1>'+
      '<p class="fina">Como A Nevasca escolhe as notícias, de onde elas vêm, onde termina a notícia e começa a opinião, e o que fazemos quando erramos.</p>';
    h += sec("Quem somos", '<p>A Nevasca é um jornal digital de convicção reformada e conservadora. Cremos que Cristo é Senhor de cada centímetro da vida, e por isso defendemos o governo limitado, a liberdade econômica, a responsabilidade fiscal, a família, a igreja livre e a justiça. Somos independentes: não somos porta-voz de nenhum partido, de nenhum governo nem de nenhum político, e cobramos também a direita quando ela troca princípio por cargo.</p>');
    h += sec("Como escolhemos as notícias", '<ol><li><strong>Relevância do dia.</strong> A manchete é o fato político mais importante do Brasil nas últimas 24 horas.</li><li><strong>Cobertura completa.</strong> Toda edição passa por Câmara, Senado, STF, partidos e oposição, Planalto, economia, segurança, família, educação, liberdade religiosa e mundo.</li><li><strong>Atualidade.</strong> Publicamos fatos recentes. Quando um fato mais antigo ajuda a entender o dia, ele aparece como contexto e com a data.</li></ol>');
    h += sec("De onde vêm as informações", '<ol><li><strong>Referências de pauta:</strong> a <em>Revista Oeste</em> e a <em>Gazeta do Povo</em> orientam prioritariamente a escolha das manchetes e dos temas do dia.</li><li><strong>Fontes oficiais:</strong> Agência Câmara, Agência Senado, portal do STF, Diário Oficial, Banco Central e IBGE.</li><li><strong>Grandes veículos nacionais:</strong> Folha, Estadão, O Globo, Metrópoles, CNN Brasil e Poder360, entre outros.</li><li><strong>Internacional:</strong> Reuters, AP e grandes jornais estrangeiros.</li></ol><p><strong>Checagem cruzada:</strong> cada matéria é apurada em pelo menos dois veículos diferentes, de preferência três, antes de ser publicada.</p><p>Toda notícia traz o nome do veículo e o link da matéria original, para que o leitor confira. Quando um fato aparece em um único veículo, dizemos isso no texto (“segundo a Gazeta do Povo…”). Não publicamos boato, print sem origem nem vídeo sem contexto.</p>');
    h += sec("Notícia é notícia, opinião é opinião", '<p>As notícias relatam fatos, com títulos informativos e sem adjetivos de torcida. Declarações de políticos aparecem como declarações: quem disse, onde e quando. A opinião do jornal fica no <strong>Editorial</strong>, sempre identificado com o selo vermelho. Textos assinados, quando houver, expressam a opinião de quem assina.</p>');
    h += sec("Uso de inteligência artificial", '<p>A edição da manhã e as matérias publicadas ao longo do dia são preparadas com auxílio de inteligência artificial, que pesquisa, organiza e redige os textos com base nas fontes citadas. O editor responsável, Junior Neves, define as pautas e os critérios e responde pelo conteúdo. Veja mais em <a href="#como-fazemos">Como fazemos A Nevasca</a>.</p>');
    h += sec("Quando erramos", '<p>Errou, corrige e avisa. Se uma informação estiver errada, a matéria é corrigida e recebe uma nota de <strong>Correção</strong> explicando o que mudou. Não apagamos erros em silêncio. Encontrou algum problema? Escreva para <strong>redacaoanevasca@gmail.com</strong>, de preferência com o link da matéria.</p><p>Quem se sentir ofendido ou citado de forma incorreta tem direito de resposta, nos termos da Lei 13.188/2015. Pedidos de resposta também devem ser enviados para redacaoanevasca@gmail.com.</p>');
    h += sec("Fale com a redação", '<p>Sugestões de pauta, correções, críticas e pedidos de direito de resposta: <strong>redacaoanevasca@gmail.com</strong> ou pelo X, em <a href="https://x.com/anevasca_br" target="_blank" rel="noopener">@anevasca_br</a>. Todas as mensagens são lidas pelo editor responsável.</p>');
    h += '<p class="crit-voltar"><a href="#hoje">← Voltar para a edição de hoje</a></p></article>';
    document.getElementById("conteudo").innerHTML = h;
    window.scrollTo(0,0);
  }


  // Roteiro oculto do podcast (#roteiro): texto para Junior e Maressa gravarem. Não aparece no menu nem é contado.
  var DIAS_EXT = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var MESES_EXT = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  function pontua(t){ t = String(t || "").replace(/\s+/g, " ").trim(); return !t || /[.!?…:]$/.test(t) ? t : t + "."; }
  function roteiroPodcast(ed, colunas){
    var d = ed.data.split("-"), dt = new Date(+d[0], +d[1] - 1, +d[2]);
    var quando = DIAS_EXT[dt.getDay()] + ", " + (+d[2]) + " de " + MESES_EXT[+d[1] - 1];
    var M = "MARESSA", J = "JUNIOR", R = [];
    var m = ed.manchete || {};
    var outras = [].concat(ed.politica || [], ed.destaques || [], ed.mundo || [], ed.negocios || [], ed.tecnologia || [], ed.cultura || [], ed.marketing || [], ed.moda || [], ed.filosofia || []);
    R.push([M, "Bom dia. Hoje é " + quando + ". Este é o Nevasca em 10 minutos, o resumo do dia do jornal A Nevasca. Eu sou Maressa Neves."]);
    R.push([J, "E eu sou Junior Neves. Os destaques desta edição."]);
    [m.titulo].concat(outras.slice(0, 4).map(function(x){ return x.titulo; })).forEach(function(t, i){ R.push([i % 2 ? J : M, pontua(t)]); });
    R.push([J, "A manchete. " + pontua(m.titulo) + " " + pontua(m.resumo || m.linhaFina || (m.texto || [])[0])]);
    var vez = 1;
    [["Em Brasília.", ed.politica], ["Na economia.", ed.destaques], ["No mundo.", ed.mundo], ["Em negócios.", ed.negocios], ["Em tecnologia.", ed.tecnologia], ["Cultura e games.", ed.cultura], ["Em marketing e publicidade.", ed.marketing], ["Na moda.", ed.moda], ["Em teologia e filosofia.", ed.filosofia]].forEach(function(b){
      (b[1] || []).forEach(function(a, j){
        R.push([vez++ % 2 ? M : J, (j === 0 ? b[0] + " " : "") + pontua(a.titulo) + " " + pontua(a.resumo || (a.texto || [""])[0])]);
      });
    });
    var col = (colunas || []).filter(function(c){ return c.data === ed.data; })[0];
    if(col){
      R.push([M, "E agora, a coluna O Doido Sensato, por Doido Neves: " + pontua(col.titulo)]);
      R.push([J, (col.texto || []).map(pontua).join(" ")]);
    }
    R.push([M, "Este foi o Nevasca em 10 minutos. As matérias completas, com todas as fontes, estão em anevasca.com.br."]);
    R.push([J, "Até amanhã."]);
    return R;
  }
  function paginaRoteiro(data){
    document.title = "A Nevasca — Roteiro do podcast";
    document.getElementById("topo-data").innerHTML = "<strong>Roteiro do podcast</strong>";
    document.getElementById("topo-atual").textContent = ""; document.getElementById("ed-num").textContent = "";
    var alvo = document.getElementById("conteudo");
    alvo.innerHTML = '<div class="carregando">Montando o roteiro…</div>';
    Promise.all([carregar(data || hoje), getColunas().catch(function(){ return []; })]).then(function(r){
      var ed = r[0], R = roteiroPodcast(ed, r[1]);
      var palavras = R.reduce(function(s, x){ return s + x[1].split(" ").length; }, 0);
      var datas = (listaArquivo || []).slice(0, 7).map(function(x){
        var d = x.data.split("-"), t = d[2] + "/" + d[1];
        return x.data === ed.data ? "<strong>" + t + "</strong>" : '<a href="#roteiro-' + x.data + '">' + t + "</a>";
      }).join(" · ");
      alvo.innerHTML = '<article class="criterios roteiro"><p class="kicker">Só para a redação</p><h1>Nevasca em 10 minutos</h1>' +
        '<p class="painel-nota">Edição de ' + esc(ed.dataExtenso || ed.data) + ' · ' + R.length + ' blocos · cerca de ' + Math.round(palavras / 150) + ' minutos de leitura. Edição: ' + datas + '</p>' +
        '<div class="rot-dicas"><strong>Como gravar:</strong> um arquivo só, no celular, num cômodo silencioso e com o celular parado entre vocês dois, a um palmo de distância. ' +
        'Deixem uma pausa curta entre os blocos. Se errar, gravem de novo ou cortem no celular antes de mandar: eu não consigo ouvir para cortar os erros. ' +
        'A vinheta de abertura e de encerramento eu coloco na montagem.</div>' +
        R.map(function(x, i){
          return '<div class="rot-bloco ' + (x[0] === "MARESSA" ? "rot-m" : "rot-j") + '"><span>' + (i + 1) + ' · ' + x[0] + '</span><p>' + esc(x[1]) + '</p></div>';
        }).join("") + '</article>';
      window.scrollTo(0, 0);
    }).catch(function(){ alvo.innerHTML = '<div class="carregando">Não foi possível montar o roteiro.</div>'; });
  }

  // Painel oculto da redação (#redacao): leituras por matéria. Não aparece no menu.
  function contagem(caminho){
    return fetch("https://anevasca.goatcounter.com/counter/" + encodeURIComponent(caminho) + ".json")
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){ return d && d.count != null ? (parseInt(String(d.count).replace(/[\s ,.]/g, ""), 10) || 0) : 0; })
      .catch(function(){ return 0; });
  }
  function paginaRedacao(data){
    document.title = "A Nevasca — Painel da redação";
    document.getElementById("topo-data").innerHTML = "<strong>Painel da redação</strong>";
    document.getElementById("topo-atual").textContent = ""; document.getElementById("ed-num").textContent = "";
    var alvo = document.getElementById("conteudo");
    alvo.innerHTML = '<div class="carregando">Contando as leituras…</div>';
    data = data || hoje;
    carregar(data).then(function(ed){
      return Promise.all([getUltimas(ed.data).catch(function(){ return []; }), getColunas()]).then(function(r){
        var lista = r[0];
        var itens = artigos(ed).concat(ultimasArtigos(ed, lista || []));
        (r[1] || []).filter(function(c){ return c.data === ed.data; }).forEach(function(c){
          itens.push({titulo:c.titulo, secao:"Coluna · " + (c.secao || NOME_COLUNA) + " · " + (c.autor || AUTOR), caminho:"#coluna-" + c.id, extras:["/#coluna-" + c.id, "/m/coluna-" + c.id + ".html"]});
        });
        if(ed.data === "2026-11-26") itens.push({titulo:"Dia de Ação de Graças: onde vive, o que come e por que agradece", secao:"Especial", caminho:"/especial-acao-de-gracas.html"});

        itens.forEach(function(a){ if(!a.extras && !a.caminho) a.extras = ["/#" + a.id, "/m/" + a.id + ".html"]; });
        var soma1 = function(v){ return v.reduce(function(x,y){ return x+y; }, 0); };
        return Promise.all([contagem("TOTAL")].concat(itens.map(function(a){ return a.extras ? Promise.all(a.extras.map(contagem)).then(soma1) : contagem(a.caminho || "/#" + a.id); }))).then(function(n){
          var total = n.shift(), soma = 0;
          itens.forEach(function(a, i){ a.n = n[i]; soma += n[i]; });
          itens.sort(function(x, y){ return y.n - x.n; });
          var max = itens.length ? Math.max(1, itens[0].n) : 1;
          var COR = {"Política":"#7a1f1f","Economia":"#1f4e79","Mundo":"#2e6b4f","Cultura & Games":"#6b3fa0","Tecnologia":"#0f6e7a","Negócios":"#8a5a00","Marketing & Publicidade":"#b0466e","Moda":"#a0522d","Editorial":"#121212","Coluna":"#1b2a41","Especial":"#555"};
          var grupo = function(a){ var g = String(a.secao || "").split(" · ")[0]; return COR[g] ? g : (a.editorial ? "Editorial" : (g || "Outras")); };
          var porSec = {};
          itens.forEach(function(a){ var g = grupo(a); porSec[g] = (porSec[g] || 0) + a.n; });
          var secs = Object.keys(porSec).sort(function(x,y){ return porSec[y] - porSec[x]; });
          var maxS = secs.length ? Math.max(1, porSec[secs[0]]) : 1;
          var fmt = function(v){ return v.toLocaleString("pt-BR"); };
          var campea = itens[0];
          var datas = (listaArquivo || []).slice(0, 7).map(function(x){
            var d = x.data.split("-"), r = d[2] + "/" + d[1];
            return '<a class="pn-dia' + (x.data === ed.data ? ' on' : '') + '" href="#redacao-' + x.data + '">' + r + '</a>';
          }).join("");
          var menor = (listaArquivo || []).length ? listaArquivo[listaArquivo.length - 1].data : ed.data;
          var h = '<article class="pn"><div class="pn-topo"><div><p class="kicker">Só para a redação</p><h1>Painel de leituras</h1><p class="pn-sub">' + esc(ed.dataExtenso) + ' · edição nº ' + esc(String(ed.numero || "")) + '</p></div>' +
            '<label class="pn-cal">Abrir outro dia<input type="date" id="pn-data" value="' + ed.data + '" min="' + menor + '" max="' + hoje + '"></label></div>' +
            '<nav class="pn-dias">' + datas + '</nav>' +
            '<div class="pn-cards">' +
              '<div class="pn-card"><span>' + fmt(soma) + '</span>leituras desta edição</div>' +
              '<div class="pn-card"><span>' + fmt(total) + '</span>leituras no site desde o início</div>' +
              '<div class="pn-card pn-campea"><em>Mais lida</em><b>' + (campea ? esc(campea.titulo) : "—") + '</b>' + (campea ? '<small>' + fmt(campea.n) + ' leituras · ' + esc(grupo(campea)) + '</small>' : '') + '</div>' +
            '</div>' +
            '<h2 class="pn-h">Por seção</h2><div class="pn-secs">' + secs.map(function(g){
              return '<div class="pn-sec"><span class="pn-nome">' + esc(g) + '</span><span class="pn-trilho"><i style="width:' + Math.max(2, Math.round(porSec[g] / maxS * 100)) + '%;background:' + (COR[g] || "#888") + '"></i></span><b>' + fmt(porSec[g]) + '</b></div>';
            }).join("") + '</div>' +
            '<h2 class="pn-h">Ranking das matérias</h2><ol class="pn-rank">' + itens.map(function(a, i){
              var g = grupo(a);
              return '<li><span class="pn-pos">' + (i + 1) + '</span><div class="pn-info"><a href="' + esc(a.caminho || ("#" + a.id)) + '">' + esc(a.titulo) + '</a>' +
                '<small><i class="pn-ponto" style="background:' + (COR[g] || "#888") + '"></i>' + esc(a.secao || g) + (a.hora ? " · " + esc(a.hora) : "") + '</small>' +
                '<span class="pn-trilho"><i style="width:' + Math.max(a.n ? 2 : 0, Math.round(a.n / max * 100)) + '%;background:' + (COR[g] || "#888") + '"></i></span></div><b class="pn-n">' + fmt(a.n) + '</b></li>';
            }).join("") + '</ol>' +
            '<p class="pn-nota">Conta quem leu no site e quem abriu pelo link compartilhado (WhatsApp, X). Página oculta: não aparece no menu e suas visitas não entram na conta. Os números vêm do GoatCounter, podem levar alguns minutos para atualizar, e quem usa bloqueador de anúncios não é contado. Origem dos leitores, aparelho e horários: <a href="https://anevasca.goatcounter.com" target="_blank" rel="noopener">anevasca.goatcounter.com</a> (com login).</p></article>';
          alvo.innerHTML = h; window.scrollTo(0, 0);
          var cal = document.getElementById("pn-data"); if(cal) cal.addEventListener("change", function(){ if(cal.value) location.hash = "redacao-" + cal.value; });
        });
      });
    }).catch(function(){ alvo.innerHTML = '<div class="carregando">Não foi possível carregar o painel.</div>'; });
  }

  function paginaSala(quem){
    // Endereço antigo (#sala-doido, #sala-hil): leva para a página do colunista.
    location.replace(quem === "hil" ? "/colunista/hil-zapf/" : "/colunista/doido-neves/");
  }
  function paginaEspeciais(){
    document.getElementById("conteudo").innerHTML = '<header class="cab-secao"><h1>Especial</h1><p>Matérias especiais d\'A Nevasca</p></header><section class="secao"><div id="lista-especiais"></div></section>';
    getEspeciais().then(function(l){ document.getElementById("lista-especiais").innerHTML = l.length ? listaEspeciaisHTML(l) : "<p>Nenhuma matéria especial publicada.</p>"; });
  }
  function rota(){
    ouvirParar();
    var hash = (location.hash || document.body.dataset.artigo || "").replace("#", "");
    if(hash === "brasilia") hash = "politica";
    getArquivo().catch(function(){}).then(function(){
      if(hash === "arquivo"){ nav(null, "arquivo"); rodapeArquivo(null); paginaArquivo(); return; }
      if(hash.indexOf("roteiro") === 0){ nav(null, "roteiro"); rodapeArquivo(null); paginaRoteiro(hash.slice(8) || null); return; }
      if(hash.indexOf("redacao") === 0){ nav(null, "redacao"); rodapeArquivo(null); paginaRedacao(hash.slice(8) || null); return; }
      // Colunistas têm páginas de verdade: /colunistas/ e /colunista/<nome>/ (geradas pelo build.py).
      if(hash === "colunistas-pag" || hash.indexOf("colunista-") === 0){ nav(null, "colunistas"); rodapeArquivo(null); return; }
      if(hash === "colunistas"){ location.replace("/colunistas/"); return; }
      if(hash === "especial"){ nav(null, "especial"); rodapeArquivo(null); paginaEspeciais(); return; }
      if(hash === "criterios"){ nav(null, "criterios"); rodapeArquivo(null); paginaCriterios(); return; }
      if(hash === "como-fazemos"){ nav(null, "como-fazemos"); rodapeArquivo(null); paginaComoFazemos(); return; }
      if(hash === "sala-doido" || hash === "sala-hil"){ nav(null, "colunistas"); rodapeArquivo(null); paginaSala(hash === "sala-hil" ? "hil" : "doido"); return; }
      if(hash.indexOf("coluna-") === 0){
        return getColunas().then(function(l){
          var c = l.filter(function(x){ return "coluna-"+x.id === hash; })[0];
          rodapeArquivo(null);
          if(c){ paginaColuna(c); window.scrollTo(0,0); } else { location.hash = "#opiniao"; }
        });
      }
      var m = hash.match(/^ed-(\d{4}-\d{2}-\d{2})(?:-([a-z0-9-]+))?$/);
      var data = m ? m[1] : hoje, resto = m ? m[2] : (SECOES[hash] ? "sec-"+hash : null);
      return carregar(data).then(function(ed){
        rodapeArquivo(ed.data);
        if(resto && resto.indexOf("sec-") === 0 && SECOES[resto.slice(4)]){ secao(ed, resto.slice(4)); }
        else if(resto && resto.indexOf("ultima-") === 0){
          return getUltimas(ed.data).then(function(lista){
            var u = ultimasArtigos(ed, lista).filter(function(x){ return x.id === "ed-"+ed.data+"-"+resto; })[0];
            if(u) materia(ed, u); else capa(ed);
            window.scrollTo(0,0);
          });
        }
        else if(resto === "especial" && ed.mensagem){
          // A mensagem especial do editor tem página própria (m/ed-AAAA-MM-DD-especial.html, gerada pelo build.py).
          if(document.querySelector("#conteudo .artigo-pag")){ topo(ed); nav(ed, "especial"); }
          else { location.href = "m/ed-" + ed.data + "-especial.html"; return; }
        }
        else if(resto){
          var a = artigos(ed).filter(function(x){ return x.id === "ed-"+ed.data+"-"+resto; })[0];
          if(a) materia(ed, a); else capa(ed);
        } else { capa(ed); }
        window.scrollTo(0,0);
      });
    }).catch(function(){
      if(document.querySelector("#conteudo article")) return;
      document.getElementById("conteudo").innerHTML = '<div class="carregando">Não foi possível carregar esta página. <a href="#hoje">Ir para a edição de hoje</a></div>';
    });
  }

  // ---------- INSTAGRAM e COMPARTILHAR DO CELULAR ----------
  // O Instagram não aceita link vindo de site: a gente manda a imagem da matéria (cartão)
  // pelo menu de compartilhar do celular, e o leitor escolhe Instagram (Stories ou Feed).
  var cartoes = {};
  function prepararCartao(id){
    if(cartoes[id] !== undefined) return; cartoes[id] = null;
    fetch("m/" + id + ".html").then(function(r){ return r.ok ? r.text() : ""; }).then(function(h){
      var m = h.match(/og:image" content="([^"]+)"/); if(!m) return;
      var src = m[1].replace(/^https?:\/\/[^\/]+\//, "");
      return fetch(src).then(function(r){ return r.ok ? r.blob() : null; }).then(function(bl){
        if(bl) cartoes[id] = new File([bl], "a-nevasca.jpg", {type: bl.type || "image/jpeg"});
      });
    }).catch(function(){});
  }
  new MutationObserver(function(){
    document.querySelectorAll(".share[data-id]").forEach(function(s){ prepararCartao(s.getAttribute("data-id")); });
  }).observe(document.getElementById("conteudo"), {childList: true});
  function avisar(box, txt){ var a = box.querySelector(".share-aviso"); if(!a) return; a.textContent = txt; a.hidden = false; setTimeout(function(){ a.hidden = true; }, 6000); }
  function copiarLink(box, depois){
    var url = box.getAttribute("data-url");
    try { navigator.clipboard.writeText(url).then(depois, depois); } catch(e){ depois(); }
  }
  document.addEventListener("click", function(ev){
    var ig = ev.target.closest && ev.target.closest(".ig"), nat = ev.target.closest && ev.target.closest(".nativo");
    if(!ig && !nat) return;
    var box = (ig || nat).parentNode, url = box.getAttribute("data-url"), tit = box.getAttribute("data-titulo"), id = box.getAttribute("data-id");
    if(nat){
      if(navigator.share){ navigator.share({title: tit, text: tit, url: url}).catch(function(){}); }
      else copiarLink(box, function(){ avisar(box, "Link copiado! Cole onde quiser compartilhar."); });
      return;
    }
    var arq = cartoes[id];
    if(arq && navigator.canShare && navigator.canShare({files: [arq]})){
      copiarLink(box, function(){});
      navigator.share({files: [arq], text: tit + " " + url}).catch(function(){});
      avisar(box, "Escolha Instagram. O link já foi copiado: nos Stories, cole com a figurinha \"Link\".");
    } else if(navigator.share){
      navigator.share({title: tit, text: tit, url: url}).catch(function(){});
    } else {
      copiarLink(box, function(){ avisar(box, "Link copiado! No Instagram, cole nos Stories com a figurinha \"Link\" ou na bio."); });
    }
  });

  document.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest(".copiar");
    if(!b) return;
    var box = b.parentNode, url = box.getAttribute("data-url");
    var ok = function(){ b.textContent = "Link copiado!"; setTimeout(function(){ b.textContent = "Copiar link"; }, 2000); };
    var falha = function(){ var i = box.querySelector(".link-manual"); i.hidden = false; i.select(); b.textContent = "Copie o link ao lado"; };
    try { navigator.clipboard.writeText(url).then(ok, falha); } catch(e){ falha(); }
  });
  document.getElementById("ano").textContent = new Date().getFullYear();

  // ---------- tema (claro / noturno azul / noturno preto) ----------
  (function(){
    var COR = {claro:"#fbfaf6", azul:"#1b2a41", preto:"#000000"};
    function aplicar(t, gravar){
      if(t === "claro") document.documentElement.removeAttribute("data-tema"); else document.documentElement.setAttribute("data-tema", t);
      var m = document.querySelector('meta[name="theme-color"]');
      if(!m){ m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
      m.content = COR[t];
      Array.prototype.forEach.call(document.querySelectorAll(".tema-bt"), function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-tema") === t ? "true" : "false"); });
      if(gravar){ try{ localStorage.setItem("nevasca-tema", t); }catch(e){} }
    }
    var atual = document.documentElement.getAttribute("data-tema") || "claro";
    aplicar(atual, false);
    document.addEventListener("click", function(ev){
      var b = ev.target.closest && ev.target.closest(".tema-bt");
      if(b) aplicar(b.getAttribute("data-tema"), true);
    });
  })();
  // logo: sempre volta para a capa (e sobe ao topo se já estiver nela)
  document.addEventListener("click", function(ev){
    var a = ev.target.closest && ev.target.closest("a.marca-link");
    if(!a) return;
    var naHome = (location.pathname === "/" || /\/index\.html$/.test(location.pathname)) && !document.body.dataset.artigo;
    if(naHome){
      ev.preventDefault();
      if(location.hash !== "#hoje") location.hash = "#hoje"; else window.scrollTo({top:0, behavior:"smooth"});
      window.scrollTo(0,0);
    }
  });
  window.addEventListener("hashchange", rota);
  rota();
})();

// Doodle de Natal no logo: a arte natalina do logo (estrela, neve nas letras e pisca-pisca),
// com a estrela brilhando, as luzinhas piscando e neve caindo.
// Só aparece de 24/12/2026 a 5/1/2027, no horário de Brasília: em 6/1, Dia de Reis,
// o logo volta sozinho ao normal, sem precisar mexer no site. Para ver fora dessas
// datas, abra qualquer página com ?natal=1 no endereço.
(function(){
  var br = new Date(Date.now() - 3*3600*1000);
  var y = br.getUTCFullYear(), m = br.getUTCMonth()+1, d = br.getUTCDate();
  var epoca = (y === 2026 && m === 12 && d >= 24) || (y === 2027 && m === 1 && d <= 5);
  if(!epoca && !/[?&]natal=1\b/.test(location.search)) return;
  var ARTE = "/img/natal/logo-natal-2026.webp";
  // Capa de Natal do podcast no rodapé, no mesmo período (o feed usa a mesma arte até 5/1).
  document.querySelectorAll('img[src*="podcast-logo-v2.webp"]').forEach(function(im){
    im.src = im.getAttribute("src").replace("podcast-logo-v2.webp", "img/natal/podcast-natal-2026.webp");
  });
  // lâmpadas da arte: posição (% da largura e da altura) e cor
  var LAMPADAS = [[1.6,94.9,"#ff3b2f"],[5.2,83.6,"#39d36a"],[9.1,58.7,"#ff3b2f"],[17.2,93.4,"#ffd23f"],[24.1,81.8,"#ffd23f"],[38.7,91.2,"#ff3b2f"],
                  [49.2,83.5,"#ffd23f"],[67.4,95.3,"#ffd23f"],[74.6,85.7,"#ff3b2f"],[80.7,52.7,"#ffd23f"],[94.0,81.3,"#ff3b2f"],[98.1,93.9,"#39d36a"]];
  var css = document.createElement("style");
  css.textContent =
    ".natal .n-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
    ".natal .marca{line-height:0;margin:4px 0 0}" +
    ".natal .n-arte{position:relative;display:inline-block;width:min(580px,94%);aspect-ratio:2086/685;vertical-align:top}" +
    ".natal .n-arte img{position:relative;display:block;width:100%;height:100%}" +
    ".natal .n-brilho{position:absolute;left:51.6%;top:28.3%;width:30%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,214,102,.75) 0%,rgba(255,196,64,.32) 30%,rgba(255,196,64,0) 68%);animation:n-pulsa 3s ease-in-out infinite;pointer-events:none}" +
    ".natal .n-raios{position:absolute;left:51.6%;top:28.3%;width:46%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:repeating-conic-gradient(rgba(255,210,90,.28) 0deg 4deg,rgba(255,210,90,0) 4deg 22.5deg);-webkit-mask:radial-gradient(circle,#000 18%,transparent 70%);mask:radial-gradient(circle,#000 18%,transparent 70%);animation:n-gira 40s linear infinite;pointer-events:none}" +
    ".natal .n-faisca{position:absolute;left:51.6%;top:28.3%;width:7%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(circle,#fff 0 8%,rgba(255,255,255,0) 30%),linear-gradient(90deg,transparent 46%,rgba(255,255,255,.95) 50%,transparent 54%),linear-gradient(0deg,transparent 46%,rgba(255,255,255,.95) 50%,transparent 54%);animation:n-faisca 3s ease-in-out infinite;pointer-events:none}" +
    ".natal .n-lamp{position:absolute;width:5.2%;aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none}" +
    ".natal .n-lamp::before{content:'';position:absolute;inset:-60%;border-radius:50%;background:radial-gradient(circle,var(--c) 0%,transparent 62%);opacity:.6;animation:n-acende var(--t,1.6s) ease-in-out infinite;animation-delay:var(--d,0s)}" +
    ".natal .n-lamp::after{content:'';position:absolute;inset:22%;border-radius:50%;background:radial-gradient(circle,rgba(30,18,10,.85),rgba(30,18,10,0) 75%);opacity:0;animation:n-apaga var(--t,1.6s) ease-in-out infinite;animation-delay:var(--d,0s)}" +
    ".natal .n-neve{position:absolute;inset:0;overflow:hidden;pointer-events:none}" +
    ".natal .n-neve b{position:absolute;top:-8px;border-radius:50%;background:var(--n-floco,#b9c8d6);animation:n-cai linear infinite}" +
    ".natal .marca-link{position:relative;z-index:1}" +
    ".natal .lema{position:relative;z-index:1;font-family:'Source Serif 4',Georgia,serif;font-weight:700;letter-spacing:.18em;color:var(--n-lema,#9e1f24);font-size:clamp(12px,1.6vw,17px)}" +
    "html[data-tema] .natal{--n-floco:rgba(255,255,255,.75);--n-lema:#ff8f86}" +
    "html[data-tema] .natal .n-arte img{filter:drop-shadow(0 0 1px rgba(255,255,255,.55)) drop-shadow(0 0 12px rgba(255,255,255,.16))}" +
    "@keyframes n-pulsa{0%,100%{opacity:.55;transform:translate(-50%,-50%) scale(.88)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}}" +
    "@keyframes n-gira{to{transform:translate(-50%,-50%) rotate(360deg)}}" +
    "@keyframes n-faisca{0%,100%{opacity:0;transform:translate(-50%,-50%) scale(.4) rotate(0)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.1) rotate(45deg)}}" +
    "@keyframes n-acende{0%,100%{opacity:.7}50%{opacity:.05}}" +
    "@keyframes n-apaga{0%,100%{opacity:0}50%{opacity:.75}}" +
    "@keyframes n-cai{to{transform:translate(var(--dx,8px),var(--h,260px))}}" +
    "@media (prefers-reduced-motion:reduce){.natal .n-brilho,.natal .n-raios,.natal .n-faisca,.natal .n-lamp::before,.natal .n-lamp::after{animation:none}.natal .n-faisca,.natal .n-lamp::after{opacity:0}.natal .n-neve{display:none}}";

  function natal(hd, arte){
    var mk = hd && hd.querySelector(".marca");
    if(!mk || hd.classList.contains("natal")) return;
    var img = new Image();
    img.alt = "";
    img.decoding = "async";
    img.onload = function(){
      if(!css.parentNode) document.head.appendChild(css);
      hd.classList.add("natal");
      var nome = mk.textContent;
      mk.innerHTML = '<span class="n-sr">' + nome + '</span><span class="n-arte" aria-hidden="true"><span class="n-raios"></span><span class="n-brilho"></span></span>';
      var box = mk.querySelector(".n-arte");
      box.appendChild(img);
      var f = document.createElement("span"); f.className = "n-faisca"; box.appendChild(f);
      LAMPADAS.forEach(function(l, i){
        var e = document.createElement("span"); e.className = "n-lamp";
        // pisca em sequência, em três grupos, como pisca-pisca de verdade
        e.style.cssText = "left:" + l[0] + "%;top:" + l[1] + "%;--c:" + l[2] + ";--d:" + ((i % 3)*0.55).toFixed(2) + "s;--t:1.65s";
        box.appendChild(e);
      });
      var lema = hd.querySelector(".lema");
      if(lema) lema.textContent = "Feliz Natal · Soli Deo Gloria";
      var neve = document.createElement("div"); neve.className = "n-neve"; neve.setAttribute("aria-hidden", "true");
      var flocos = "";
      for(var i = 0; i < 18; i++){
        var z = (2 + Math.random()*4).toFixed(1);
        flocos += '<b style="left:' + (Math.random()*100).toFixed(1) + '%;width:' + z + 'px;height:' + z + 'px;--dx:' + (Math.random()*30-15).toFixed(0) +
          'px;animation-duration:' + (7 + Math.random()*5).toFixed(1) + 's;animation-delay:-' + (Math.random()*10).toFixed(1) + 's;opacity:' + (0.5 + Math.random()*0.5).toFixed(2) + '"></b>';
      }
      neve.innerHTML = flocos;
      if(getComputedStyle(hd).position === "static") hd.style.position = "relative";
      hd.insertBefore(neve, hd.firstChild);
      var medir = function(){ hd.style.setProperty("--h", (hd.clientHeight + 16) + "px"); };
      medir();
      if(window.ResizeObserver) new ResizeObserver(medir).observe(hd); else window.addEventListener("resize", medir);
    };
    img.src = arte || ARTE;
  }
  window.nevascaNatal = natal;
  natal(document.querySelector("header.masthead"));
})();
