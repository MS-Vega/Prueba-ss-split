// menu para la version dividida por capitulos

document.addEventListener('DOMContentLoaded', function () {
  var nav = document.querySelector('nav.ltx_TOC.ltx_toc_toc');
  if (!nav) {
    console.warn('menu-split: la pagina no trae el indice general (vuelve a correr ' +
                 'conv-aut-split.sh); se usa un indice reducido.');
    nav = indiceReducido();
    colocarIndice(nav);
  }
  var docTitle = document.querySelector('.ltx_title_document');
  var titulo = docTitle ? docTitle.textContent.trim() : tituloDesdeHead();
  iniciarMenu(nav, titulo);
});

//Indice igual que en la pagina principal
function colocarIndice(nav){
    var cont = document.querySelector('.ltx_page_content') ||
    document.body;
      var envoltura = document.createElement('article');
      envoltura.className = 'ltx_document';
      envoltura.style.display = 'contents';
      envoltura.appendChild(nav);
      cont.insertBefore(envoltura, cont.firstChild);
}

// Título del libro a partir de <link rel="start"> o del título de la página
function tituloDesdeHead() {
  var start = document.querySelector('link[rel="start"]');
  if (start && start.title) return start.title.trim();
  return document.title.split('‣').pop().trim();
}

// Índice mínimo armado con los <link> de navegación del <head>
function indiceReducido() {
  var nav = document.createElement('nav');
  nav.className = 'ltx_TOC ltx_list_toc ltx_toc_toc';
  var h = document.createElement('h6');
  h.className = 'ltx_title ltx_title_contents';
  h.textContent = 'Índice general';
  nav.appendChild(h);

  var ol = document.createElement('ol');
  ol.className = 'ltx_toclist';
  var vistos = {};
  var selector = 'link[rel="start"], link[rel="prev"], link[rel="next"], ' +
                 'link[rel="chapter"], link[rel="bibliography"], link[rel="index"]';
  document.querySelectorAll(selector).forEach(function (l) {
    var href = l.getAttribute('href');
    if (!href || vistos[href]) return;
    vistos[href] = true;
    var nombre = (l.title || href).split('‣')[0].trim();
    var li = document.createElement('li');
    li.className = 'ltx_tocentry';
    var a = document.createElement('a');
    a.className = 'ltx_ref';
    a.href = href;
    var s = document.createElement('span');
    s.className = 'ltx_text ltx_ref_title';
    s.textContent = nombre;
    a.appendChild(s);
    li.appendChild(a);
    ol.appendChild(li);
  });
  nav.appendChild(ol);
  return nav;
}

function iniciarMenu(nav, tituloLibro) {
  var title = nav.querySelector('.ltx_title_contents');
  if (!title) return;

// --- Botón del índice: ícono ☰ + texto "Índice general" ---
  var textoIndice = title.textContent.trim();
  title.textContent = '';

  var boton = document.createElement('span');
  boton.className = 'barra-boton';
  boton.setAttribute('role', 'button');
  boton.setAttribute('tabindex', '0');
  boton.setAttribute('aria-expanded', 'false');

  var icono = document.createElement('span');
  icono.className = 'barra-icono';
  icono.textContent = '☰';

  var etiqueta = document.createElement('span');
  etiqueta.textContent = textoIndice;
  etiqueta.className = 'barra-etiqueta';

  boton.appendChild(icono);
  boton.appendChild(etiqueta);
  title.appendChild(boton);

// --- Abrir y cerrar el menu --
  var yAbierto = 0;   // posición de la página cuando se abrió el menú

  function setOpen(open) {
    nav.classList.toggle('open', open);
    boton.setAttribute('aria-expanded', open);
    boton.setAttribute('aria-label', textoIndice);
    icono.textContent = open ? '✕' : '☰';
    if (open) yAbierto = window.scrollY;
  }

  boton.addEventListener('click', function () {
    setOpen(!nav.classList.contains('open'));
  });
  boton.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen(!nav.classList.contains('open'));
    }
  });

// Cerrar al elegir una entrada, al hacer clic fuera o con Escape
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setOpen(false);
  });

// Cerrar al hacer scroll en la página
  window.addEventListener('scroll', function () {
    if (nav.classList.contains('open') && Math.abs(window.scrollY - yAbierto) > 10) {
      setOpen(false);
    }
  }, { passive: true });

// --- Para que salga "Índice general" dentro del propio índice ---
  var listaToc = nav.querySelector(':scope > .ltx_toclist');
  if (listaToc && !listaToc.querySelector('.ltx_tocentry_toc')) {
    var liToc = document.createElement('li');
    liToc.className = 'ltx_tocentry ltx_tocentry_toc';

    var aToc = document.createElement('a');
    aToc.className = 'ltx_ref';
    aToc.href = '#';

    var tToc = document.createElement('span');
    tToc.className = 'ltx_text ltx_ref_title';
    tToc.textContent = textoIndice;

    aToc.appendChild(tToc);
    liToc.appendChild(aToc);
    listaToc.insertBefore(liToc, listaToc.firstChild);   // primera entrada
  }

// --- Título del documento (enlace) ---
  // El libro empieza en el primer capitulo (ya no hay pagina principal)
  var primerCap = nav.querySelector('.ltx_tocentry_chapter > a');
  var urlInicio = primerCap ? primerCap.getAttribute('href') : '#';
  var urlTitulo = urlInicio;   // cambiar si tiene que ir a otro lado como la ficha tecnica
  var span = document.createElement('span');
  span.className = 'barra-titulo';
  var enlaceTitulo = document.createElement('a');
  enlaceTitulo.href = urlTitulo;
  enlaceTitulo.textContent = tituloLibro;   // el titulo del libro aparece en la barra
  span.appendChild(enlaceTitulo);
  title.appendChild(span);

// --- Dos logos a la derecha, cada uno con su enlace ---
  var logosInfo = [
    { archivo: 'logo1.svg', url: 'https://texedores.matem.unam.mx/', nombre: 'Texedores' },
    { archivo: 'logo2.png', url: 'https://www.matem.unam.mx/', nombre: 'Matem' }
  ];

  var logos = document.createElement('span');
  logos.className = 'barra-logos';

  logosInfo.forEach(function (info, i) {
    var enlace = document.createElement('a');
    enlace.className = 'barra-logo-enlace';
    enlace.href = info.url;
    enlace.target = '_blank';
    enlace.rel = 'noopener noreferrer';
    enlace.title = info.nombre;
    enlace.setAttribute('aria-label', info.nombre);

    var img = document.createElement('img');
    img.className = 'barra-logo ltx_no_dark_filter barra-logo-' + (i + 1);
    img.src = info.archivo;
    img.alt = '';
    img.onerror = function () { enlace.remove(); };   // si falta el archivo, se quita el enlace completo

    enlace.appendChild(img);
    logos.appendChild(enlace);
  });

  title.appendChild(logos);

// Saca un nombre legible de una dirección para las bread-crumbs: i.e.  .../index.html -> "Inicio", .../papyrhos -> "Papyrhos"
  function nombreDeUrl(url) {
    var partes;
    try {
      partes = new URL(url, window.location.href).pathname.split('/').filter(Boolean);
    } catch (e) { return url; }
    var nombre = partes.pop() || '';
    nombre = nombre.replace(/\.(html?|php)$/i, '');
    if (nombre.toLowerCase() === 'index') nombre = partes.pop() || '';   // index -> usa la carpeta
    if (!nombre) return 'Inicio';
    try { nombre = decodeURIComponent(nombre); } catch (e) {}
    nombre = nombre.replace(/[-_]+/g, ' ');
    return nombre.charAt(0).toUpperCase() + nombre.slice(1);
  }

  var ruta = [   // el nombre sale de la dirección
    { url: 'https://texedores.matem.unam.mx/index.html', nueva: false },
    { url: 'https://texedores.matem.unam.mx/colecciones.html', nueva: true },
    { url: '#',    nueva: true },
    { texto: tituloLibro, url: urlInicio }
  ];

  var migas = document.createElement('nav');
  migas.className = 'barra-migas';
  migas.setAttribute('aria-label', 'Ruta de navegación');

  var lista = document.createElement('ol');
  ruta.forEach(function (paso, i) {
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = paso.url;
    a.textContent = paso.texto || nombreDeUrl(paso.url);
    if (paso.nueva) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    if (i === ruta.length - 1) a.setAttribute('aria-current', 'page');
    li.appendChild(a);
    lista.appendChild(li);
  });

  migas.appendChild(lista);
  document.body.appendChild(migas);

// --- Ocultar la barra de bread-crumbs al bajar, mostrarla al subir  ---
  var ultimoY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (Math.abs(y - ultimoY) < 8) return;          // ignora movimientos pequeños
    var bajando = y > ultimoY;
    migas.classList.toggle('oculta', bajando && y > 80);
    ultimoY = y;
  }, { passive: true });
}
