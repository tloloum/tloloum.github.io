(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var racine = document.documentElement;
  var film = $('film'), ecran = $('ecran'), stage = $('stage'), volet = $('volet');
  var bLangue = $('langue'), bLecture = $('lecture'), bCopier = $('copier');

  /* ---------- Textes pilotés par le script ---------- */
  var T = {
    fr: { autre: 'English', pause: 'Pause', lire: 'Lecture', copier: 'Copier', copie: 'Copié',
          volet: 'Séparation entre images brutes et débris suivis, en pourcentage' },
    en: { autre: 'Français', pause: 'Pause', lire: 'Play', copier: 'Copy', copie: 'Copied',
          volet: 'Divider between raw footage and tracked debris, in percent' }
  };
  function textes() {
    var t = T[racine.lang];
    bLangue.textContent = t.autre;
    bLangue.lang = '';
    bLecture.textContent = film.paused ? t.lire : t.pause;
    bCopier.textContent = t.copier;
    volet.setAttribute('aria-label', t.volet);
  }
  bLangue.addEventListener('click', function () {
    racine.lang = racine.lang === 'fr' ? 'en' : 'fr';
    try { localStorage.setItem('lang', racine.lang); } catch (e) {}
    textes();
  });

  /* ---------- Film : images brutes en haut du fichier, suivi en bas ---------- */
  var ctx = ecran.getContext('2d');
  var portrait = window.matchMedia('(max-width: 799px)');
  var FL = 960, FH = 515;

  function dessiner() {
    if (film.readyState < 2) return;
    var l = ecran.width, h = ecran.height, x = l * volet.value / 100;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, l, h);
    [[0, 0, x], [FH, x, l - x]].forEach(function (m) {
      if (m[2] <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(m[1], 0, m[2], h);
      ctx.clip();
      if (portrait.matches) {
        /* quart de tour : la cible passe en haut (24,8 % = son bord gauche) */
        var larg = l * 1.3, long = larg * FL / FH, dx = l * 0.0513 - larg * 0.248;
        ctx.setTransform(0, 1, -1, 0, dx + larg, 0);
        ctx.drawImage(film, 0, m[0], FL, FH, 0, 0, long, larg);
      } else {
        ctx.drawImage(film, 0, m[0], FL, FH, 0, 0, l, h);
      }
      ctx.restore();
    });
    /* la cible filmée est remplacée par le bloc noir de la page */
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    if (portrait.matches) ctx.fillRect(0, 0, l, l * 0.192);
    else ctx.fillRect(0, 0, l * 0.077, h);
    stage.classList.add('pret');
  }
  function tailler() {
    var r = Math.min(window.devicePixelRatio || 1, 2);
    ecran.width = Math.round(stage.clientWidth * r);
    ecran.height = Math.round(stage.clientHeight * r);
    dessiner();
  }
  function boucle() {
    dessiner();
    if (!film.paused) requestAnimationFrame(boucle);
  }

  volet.addEventListener('input', function () {
    stage.style.setProperty('--pos', volet.value + '%');
    dessiner();
  });
  film.addEventListener('play', function () { textes(); boucle(); });
  film.addEventListener('pause', textes);
  film.addEventListener('seeked', dessiner);
  film.addEventListener('loadeddata', dessiner);
  new ResizeObserver(tailler).observe(stage);

  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var voulu = !calme;            /* ce que la personne souhaite */
  function lancer() { var p = film.play(); if (p) p.catch(function () { textes(); }); }

  bLecture.addEventListener('click', function () {
    voulu = film.paused;
    if (voulu) lancer(); else film.pause();
  });
  if (calme) film.currentTime = 7;
  new IntersectionObserver(function (e) {
    if (e[e.length - 1].isIntersecting) { if (voulu) lancer(); } else film.pause();
  }).observe(stage);

  /* ---------- BibTeX ---------- */
  bCopier.addEventListener('click', function () {
    navigator.clipboard.writeText($('bib').textContent).then(function () {
      bCopier.textContent = T[racine.lang].copie;
      setTimeout(textes, 2000);
    });
  });

  bLangue.hidden = bLecture.hidden = false;
  bCopier.hidden = !navigator.clipboard;
  textes();
})();
