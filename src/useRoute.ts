import { useCallback, useEffect, useState } from 'react';

/**
 * Minimal History API router — three routes, no dependency.
 *
 * Real URLs matter here: the quantum lab needs a link that can go in an
 * article or a message, which state-based view switching cannot give you.
 */
export type Route = '/' | '/quantum-lab' | '/diary';

const ROUTES: Route[] = ['/', '/quantum-lab', '/diary'];

function normalise(pathname: string): Route {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (ROUTES.find(r => r === clean) ?? '/') as Route;
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? '/' : normalise(window.location.pathname)
  );

  useEffect(() => {
    const onPop = () => setRoute(normalise(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: Route) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0 });
  }, []);

  return { route, navigate };
}
