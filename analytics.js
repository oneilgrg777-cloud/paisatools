(function () {
  'use strict';
  var id = 'G-9698C7EQ2C';
  var key = 'paisatools_analytics_consent';
  var choice = null;
  var loaded = false;
  try { choice = localStorage.getItem(key); } catch (e) { /* Consent remains session-only. */ }

  function clearAnalyticsCookies() {
    var hosts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (item) {
      var name = item.trim().split('=')[0];
      if (!/^_ga(?:_|$)/.test(name)) return;
      var domains = [''];
      for (var i = 0; i < hosts.length - 1; i++) domains.push(hosts.slice(i).join('.'));
      domains.forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '') + '; SameSite=Lax';
      });
    });
  }

  function startAnalytics() {
    if (loaded) {
      window['ga-disable-' + id] = false;
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    loaded = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', id, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: ''
    });
    gtag('event', 'page_view', {
      page_location: location.origin + location.pathname,
      page_referrer: '',
      page_title: document.title
    });
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(tag);
  }

  var panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Analytics consent');
  panel.style.cssText = 'position:fixed;z-index:9999;bottom:0;left:0;right:0;background:#fff;color:#172b24;padding:1rem;box-shadow:0 -2px 12px rgba(0,0,0,.18);font:16px sans-serif;';
  panel.innerHTML = '<div style="max-width:1100px;margin:auto"><p style="margin:0 0 .75rem">May we use Google Analytics cookies to understand site visits? Calculator inputs and results are not sent. <a href="privacy.html">Privacy Policy</a></p><button type="button" data-choice="accepted">Accept analytics</button> <button type="button" data-choice="rejected">Reject analytics</button></div>';
  panel.hidden = true;
  document.body.appendChild(panel);
  var settings = document.createElement('button');
  settings.type = 'button';
  settings.textContent = 'Analytics settings';
  settings.style.cssText = 'background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;padding:0';
  var nav = document.querySelector('footer nav') || document.querySelector('footer') || document.body;
  nav.appendChild(settings);
  settings.addEventListener('click', function () { panel.hidden = false; panel.querySelector('button').focus(); });
  panel.addEventListener('click', function (event) {
    var value = event.target.getAttribute('data-choice');
    if (!value) return;
    try { localStorage.setItem(key, value); } catch (e) { /* Apply the choice for this page. */ }
    panel.hidden = true;
    if (value === 'accepted') startAnalytics();
    else {
      window['ga-disable-' + id] = true;
      if (loaded) window.gtag('consent', 'update', { analytics_storage: 'denied' });
      clearAnalyticsCookies();
    }
    settings.focus();
  });
  if (choice === 'accepted') startAnalytics();
  else if (choice !== 'rejected') panel.hidden = false;
})();
