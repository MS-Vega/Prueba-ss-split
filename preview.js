document.addEventListener('DOMContentLoaded', function () {
  // Estilos 
  const style = document.createElement('style');
  style.textContent = `
    #ref-preview {
      position: absolute;
      display: none;
      width: max-content;
      max-width: min(600px, 92vw);
      max-height: 320px;
      overflow: auto;
      padding: 12px 16px;
      background: #fff;
      color: #000;
      border: 1px solid #888;
      border-radius: 6px;
      box-shadow: 0 4px 16px rgba(0,0,0,.25);
      z-index: 1000;
      font-size: 0.95em;
    }
    #ref-preview .ref-go {
      display: block;
      margin-top: 8px;
      font-size: 0.85em;
    }

    #ref-preview > ul,
    #ref-preview > ol,
    #ref-preview > dl {
      padding-left: 1.3em;   /* prueba con 1em, 2em... hasta que te guste */
      margin-left: 0;
      margin-top: 0;
      margin-bottom: 0;
    }

    #ref-preview .ref-source {
      margin-top: 8px;
      font-size: 0.75em;
      color: #777;
      text-align: left;
    }

  `;
  document.head.appendChild(style);

  // ---- Caja flotante ----
  const box = document.createElement('div');
  box.id = 'ref-preview';
  document.body.appendChild(box);

  // Enlaces con ancla (#...): a esta misma pagina o a otra del libro (Ch2.html#S1, bib.html#bib2)
  const SELECTOR = 'a[href*="#"]';
  const isTouch = window.matchMedia('(hover: none)').matches;
  let showTimer, hideTimer;
  let actual = null;          // enlace cuya vista previa se esta mostrando o cargando
  const paginas = {};         // memoria de las paginas ya pedidas (version dividida)

  // Analiza un enlace. Devuelve { id, pagina, mismaPagina } o null si no hay vista previa.
  function analizar(link) {
    if (link.closest('nav, .ltx_toc')) return null;   // ignora el índice y la barra
    const href = link.getAttribute('href');
    if (!href) return null;
    let url;
    try { url = new URL(href, document.baseURI); } catch (e) { return null; }
    if (url.hash.length < 2) return null;
    if (url.protocol !== location.protocol || url.host !== location.host) return null;  // enlaces externos
    let id = url.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    const pagina = url.href.split('#')[0];
    return { id: id, pagina: pagina, mismaPagina: pagina === location.href.split('#')[0] };
  }

  // Guardamos el title en otro atributo para que el navegador no muestre su tooltip
  document.querySelectorAll(SELECTOR).forEach(a => {
    if (a.hasAttribute('title') && analizar(a)) {
      a.dataset.refTitle = a.getAttribute('title');
      a.removeAttribute('title');
    }
  });

  // Devuelve el elemento destino, ya sea de esta página o de otra
  function obtenerDestino(info) {
    if (info.mismaPagina) return Promise.resolve(document.getElementById(info.id));
    if (!paginas[info.pagina]) {
      paginas[info.pagina] = fetch(info.pagina)
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(t => new DOMParser().parseFromString(t, 'text/html'))
        .catch(() => { delete paginas[info.pagina]; return null; });   // p. ej. file:// bloquea fetch
    }
    return paginas[info.pagina].then(doc => doc ? doc.getElementById(info.id) : null);
  }

  function show(link) {
    const info = analizar(link);
    if (!info) return false;
    actual = link;

    if (info.mismaPagina) {
      const target = document.getElementById(info.id);
      if (!target) return false;
      mostrar(link, target);
      return true;
    }

    // Destino en otra página: se pide, se busca el id y se muestra
    obtenerDestino(info).then(target => {
      if (actual !== link) return;                 // el usuario ya se fue de ese enlace
      if (target) mostrar(link, target);
      else if (isTouch) location.href = link.href; // sin vista previa: se navega como siempre
    });
    return true;
  }

  function mostrar(link, target) {
    const clone = target.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    clone.querySelectorAll('[title]').forEach(el => el.removeAttribute('title'));

    box.innerHTML = '';
    let content = clone;
    // Si el destino es un elemento de lista (p. ej. una entrada de bibliografía),
    // lo envolvemos en una copia vacía de su lista para conservar los estilos
    if (/^(LI|DT|DD)$/.test(target.tagName) && target.parentElement) {
      const wrap = target.parentElement.cloneNode(false);
      wrap.removeAttribute('id');
      wrap.appendChild(clone);
      content = wrap;
    }
    box.appendChild(content);

    // En pantallas táctiles añadimos un botón para ir al destino
    if (isTouch) {
      const go = document.createElement('a');
      go.href = link.getAttribute('href');
      go.className = 'ref-go';
      go.textContent = 'Ir →';
      go.addEventListener('click', hide);
      box.appendChild(go);
    }
    if (link.dataset.refTitle) {
      const src = document.createElement('div');
      src.className = 'ref-source';
      src.textContent = link.dataset.refTitle;
      box.appendChild(src);
    }

    box.style.display = 'block';
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([box]);

    // Posición: debajo del enlace; si no cabe, encima
    const r = link.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    const top = below > box.offsetHeight + 12 || below > r.top
      ? r.bottom + 6
      : r.top - box.offsetHeight - 6;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - box.offsetWidth - 8));
    box.style.top = (window.scrollY + top) + 'px';
    box.style.left = (window.scrollX + left) + 'px';
  }

  function hide() {
    clearTimeout(showTimer);
    actual = null;
    box.style.display = 'none';
  }

  // cursor (escritorio)
  if (!isTouch) {
    document.addEventListener('mouseover', e => {
      const link = e.target.closest(SELECTOR);
      if (link && !box.contains(link)) {
        clearTimeout(hideTimer);
        clearTimeout(showTimer);
        showTimer = setTimeout(() => show(link), 250);
      } else if (box.contains(e.target)) {
        clearTimeout(hideTimer);          // el cursor está sobre la caja
      }
    });

    document.addEventListener('mouseout', e => {
      const link = e.target.closest(SELECTOR);
      if ((link && !box.contains(link)) || box.contains(e.target)) {
        clearTimeout(showTimer);
        hideTimer = setTimeout(hide, 300);
      }
    });
  }

  // Táctil: un toque = vista previa
  if (isTouch) {
    document.addEventListener('click', e => {
      const link = e.target.closest(SELECTOR);
      if (link && !box.contains(link) && show(link)) {
        e.preventDefault();
        return;
      }
      if (!box.contains(e.target)) hide();
    });
  }

  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
});
