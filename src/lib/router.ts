import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'settings'; tab?: string }
  | { name: 'edit'; id: string; step: number }
  | { name: 'preview'; id: string };

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  const qs = new URLSearchParams(query);
  if (parts[0] === 'settings') return { name: 'settings', tab: parts[1] };
  if (parts[0] === 'q' && parts[1]) {
    if (parts[2] === 'preview') return { name: 'preview', id: parts[1] };
    return { name: 'edit', id: parts[1], step: Math.max(0, Math.min(4, Number(qs.get('step')) || 0)) };
  }
  return { name: 'home' };
}

export function go(path: string, replace = false) {
  const url = `#${path.startsWith('/') ? path : '/' + path}`;
  if (replace) {
    history.replaceState(null, '', url);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else window.location.hash = url;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
