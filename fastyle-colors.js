/*!
 * fastyle-colors.js — colour swatches for the Fastyle catalogue.
 * Standalone: no framework, no page assumptions. Point it at a product and an
 * <img>, it renders the swatches and swaps the image when a colour is picked.
 *
 *   FastyleColors.init({ jsonUrl: 'fastyle-colors.json', imageBase: 'https://…/fastyle/' })
 *     .then(function () {
 *       FastyleColors.mount({
 *         productId: '3137',              // id or code from fastyle-colors.json
 *         container: document.querySelector('#colors'),
 *         image:     document.querySelector('#photo'),
 *         onSelect:  function (color) { /* optional *\/ }
 *       });
 *     });
 *
 * A colour whose `image` is null is shown as a swatch with no photo. It is never
 * picked automatically and never replaces the current photo; the tooltip says so.
 */
(function (global) {
  'use strict';

  var DATA = null;            // { products: [...] }
  var IMAGE_BASE = '';        // prefix for image filenames
  var byKey = Object.create(null);

  function normKey(v) {
    return String(v == null ? '' : v).trim().toLowerCase().replace(/[^0-9a-z\u0600-\u06ff]/g, '');
  }

  function index() {
    byKey = Object.create(null);
    (DATA.products || []).forEach(function (p) {
      byKey[normKey(p.id)] = p;
      if (p.code) byKey[normKey(p.code)] = p;
    });
  }

  function imageUrl(file) {
    if (!file) return null;
    if (/^(https?:)?\/\//.test(file) || file.charAt(0) === '/') return file;
    return IMAGE_BASE + file;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var FastyleColors = {
    init: function (opts) {
      opts = opts || {};
      IMAGE_BASE = opts.imageBase || '';
      if (opts.data) {
        DATA = opts.data;
        index();
        return Promise.resolve(DATA);
      }
      var url = opts.jsonUrl || 'fastyle-colors.json';
      return fetch(url, { credentials: 'same-origin' })
        .then(function (r) {
          if (!r.ok) throw new Error('fastyle-colors: cannot load ' + url);
          return r.json();
        })
        .then(function (json) { DATA = json; index(); return DATA; });
    },

    get: function (key) { return byKey[normKey(key)] || null; },

    /** Colours of one product: [{name, family, image, hex, source}] */
    colors: function (key) {
      var p = this.get(key);
      return p ? p.colors : [];
    },

    mount: function (opts) {
      opts = opts || {};
      var product = typeof opts.product === 'object' && opts.product
        ? opts.product
        : this.get(opts.productId);
      if (!product) throw new Error('fastyle-colors: unknown product ' + opts.productId);
      var box = opts.container;
      if (!box) throw new Error('fastyle-colors: container required');
      var img = opts.image || null;
      var list = (product.colors || []).filter(function (c) { return c && c.name; });

      box.innerHTML = '';
      box.classList.add('fs-colors');
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', 'الألوان');

      if (!list.length) {
        box.classList.add('fs-colors--empty');
        return { product: product, selected: null };
      }

      var buttons = [];
      var current = null;

      function select(btn, color, silent) {
        if (!color.image) return;
        current = color;
        buttons.forEach(function (b) {
          var on = b === btn;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('is-on', on);
        });
        if (img) {
          img.src = imageUrl(color.image);
          img.alt = (product.name || '') + ' — ' + color.name;
        }
        if (!silent && typeof opts.onSelect === 'function') opts.onSelect(color, product);
      }

      list.forEach(function (color) {
        var b = el('button', 'fs-swatch');
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.dataset.color = color.name;

        var dot = el('span', 'fs-swatch__dot');
        if (color.hex) dot.style.setProperty('--fs-dot', color.hex);
        if (color.image) {
          b.classList.add('fs-swatch--hasimg');
          b.title = color.name;
        } else {
          b.classList.add('fs-swatch--noimg');
          b.disabled = true;
          b.title = color.name + ' — من غير صورة';
          b.setAttribute('aria-disabled', 'true');
        }
        b.appendChild(dot);
        b.appendChild(el('span', 'fs-swatch__name', color.name));

        if (color.image) {
          b.addEventListener('click', function () { select(b, color); });
        }
        buttons.push(b);
        box.appendChild(b);
      });

      var first = list.filter(function (c) { return c.image; })[0];
      if (first) {
        var btn = buttons[list.indexOf(first)];
        select(btn, first, true);
      } else if (img && product.image) {
        // No colour has a photo of its own: show the product's main photo and
        // leave every swatch disabled. Never pretend a colour photo exists.
        img.src = imageUrl(product.image);
        img.alt = product.name || '';
      }

      return {
        product: product,
        colors: list,
        get selected() { return current; },
        selectByName: function (name) {
          var i = list.map(function (c) { return c.name; }).indexOf(name);
          if (i >= 0 && list[i].image) select(buttons[i], list[i]);
        }
      };
    }
  };

  if (typeof module === 'object' && module.exports) module.exports = FastyleColors;
  global.FastyleColors = FastyleColors;
})(typeof window !== 'undefined' ? window : this);
