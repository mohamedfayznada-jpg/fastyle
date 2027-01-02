/* ============================================================================
   FASTYLE — demo guard for store-v2.html
   ----------------------------------------------------------------------------
   This build is a preview. Nothing a visitor does here may reach the real
   store: no order row in Supabase, no email to the owner, no WhatsApp thread.
   The guard is always on; it needs no query parameter.
   ========================================================================== */
(function () {
  'use strict';
  window.__FASTYLE_DEMO__ = true;

  /* 1. the order RPC — answer locally, never call the network */
  function fakeOrder(body) {
    var p = (body && body.p) || {};
    var items = p.items || [];
    var subtotal = items.reduce(function (s, it) {
      return s + (Number(it.price) || 0) * (Number(it.qty) || 0);
    }, 0);
    var ship = (p.shipping === null || p.shipping === undefined) ? null : Number(p.shipping);
    return {
      order_no: 'DEMO-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      created_at: new Date().toISOString(),
      status: 'new',
      subtotal: subtotal,
      shipping: ship,
      total: subtotal + (ship || 0)
    };
  }

  function install() {
    var origRpc = window.sbRpc;
    if (typeof origRpc !== 'function') { setTimeout(install, 50); return; }
    window.sbRpc = function (fn, body) {
      if (fn === 'fastyle_place_order') {
        var o = fakeOrder(body);
        window.__demoOrder = { payload: (body && body.p) || {}, order: o };
        return Promise.resolve(o);
      }
      return origRpc.apply(this, arguments);
    };
  }
  install();

  /* 2. the owner-notification email — swallow it */
  var origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (url.indexOf('formsubmit.co') >= 0) {
        return Promise.resolve(new Response('{"success":"true"}', {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      return origFetch.apply(this, arguments);
    };
  }

  /* 3. the WhatsApp hand-off — no tab, no thread */
  var origOpen = window.open;
  window.open = function (url) {
    if (url && String(url).indexOf('wa.me') >= 0) return null;
    return origOpen.apply(this, arguments);
  };

  /* 4. clear anything a previous test run left behind, so the retry queue
        can never flush a demo order later */
  try {
    localStorage.removeItem('fastyle_pending_orders');
  } catch (e) {}
})();
