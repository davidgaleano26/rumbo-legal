/*
 * Verificación de seguridad de Rumbo (Cloudflare Turnstile). Corre DENTRO de la app (WebView): cuando
 * Turnstile confirma que es una persona, le pasa a la app un token de un solo uso. La app valida el mensaje
 * (src/auth/captcha.ts → parseCaptchaMessage) y lo manda a Supabase, que lo comprueba con Cloudflare.
 * Esta página no guarda nada ni ve el correo ni la contraseña de la persona.
 */
(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);
  var siteKey = params.get('k') || '';
  var dark = params.get('t') === 'dark';
  // Misma regla que isValidSiteKey en src/auth/captcha.ts.
  var VALID_KEY = /^[0-3]x[A-Za-z0-9_-]{10,60}$/;
  var app = window.ReactNativeWebView;

  function send(message) {
    if (app) app.postMessage(JSON.stringify(message));
  }

  // Abierta en un navegador normal (no desde la app): solo se explica qué es.
  if (!app) {
    document.getElementById('fuera').hidden = false;
    window.rumboTurnstileLoad = function () {};
    return;
  }

  window.rumboTurnstileLoad = function () {
    if (!VALID_KEY.test(siteKey)) {
      send({ type: 'error' });
      return;
    }
    window.turnstile.render('#w', {
      sitekey: siteKey,
      theme: dark ? 'dark' : 'light',
      language: 'es',
      size: 'flexible',
      callback: function (token) {
        send({ type: 'token', token: token });
      },
      // El token vence a los 5 minutos: Turnstile pide otro solo y la app espera el nuevo.
      'expired-callback': function () {
        send({ type: 'expired' });
      },
      'error-callback': function () {
        send({ type: 'error' });
      },
      'timeout-callback': function () {
        send({ type: 'error' });
      },
    });
  };
})();
