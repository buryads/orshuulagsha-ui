'use client';

import { useEffect } from 'react';

interface AnalyticsConfig {
  umamiWebsiteId: string | null;
  ymId: string | null;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const YM_ID_RE = /^\d+$/;

function injectUmami(websiteId: string) {
  if (document.querySelector('script[data-umami-injected="1"], script[src="/u/script.js"]')) {
    return;
  }
  const s = document.createElement('script');
  s.defer = true;
  s.src = '/u/script.js';
  s.setAttribute('data-website-id', websiteId);
  s.setAttribute('data-host-url', '/u');
  s.setAttribute('data-umami-injected', '1');
  document.head.appendChild(s);
}

function injectYandexMetrika(counterId: string) {
  const win = window as unknown as Record<string, unknown>;
  if (win.__burmnYmLoaded || document.getElementById(`yandex-metrika-${counterId}`)) {
    return;
  }
  win.__burmnYmLoaded = true;
  const s = document.createElement('script');
  s.id = `yandex-metrika-${counterId}`;
  s.text = `(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${counterId},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:false});`;
  document.head.appendChild(s);
}

export function AnalyticsRuntimeBootstrap() {
  useEffect(() => {
    let cancelled = false;
    fetch('/u/config')
      .then((res) => (res.ok ? (res.json() as Promise<AnalyticsConfig>) : null))
      .then((cfg) => {
        if (cancelled || !cfg) return;
        if (cfg.umamiWebsiteId && UUID_RE.test(cfg.umamiWebsiteId)) {
          injectUmami(cfg.umamiWebsiteId);
        }
        if (cfg.ymId && YM_ID_RE.test(cfg.ymId)) {
          injectYandexMetrika(cfg.ymId);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
