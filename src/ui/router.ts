import type { AppRoute } from '../types';

export function getRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('mockups')) return 'mockups';
  return 'editor';
}

export function navigate(route: AppRoute): void {
  window.location.hash = route === 'editor' ? '#/' : '#/mockups';
}

export function onRouteChange(handler: (route: AppRoute) => void): () => void {
  const listener = () => handler(getRoute());
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}
