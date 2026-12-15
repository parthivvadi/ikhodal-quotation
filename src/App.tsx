import { useEffect } from 'react';
import { Header } from './components/Header';
import { ConfirmHost, ToastHost } from './components/ui';
import { useRoute } from './lib/router';
import { useSettings } from './lib/store';
import { Dashboard } from './pages/Dashboard';
import { Editor } from './pages/editor/Editor';
import { Preview } from './pages/Preview';
import { Settings } from './pages/Settings';

export function App() {
  const route = useRoute();
  const { uiLang } = useSettings();

  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.name, route.name === 'edit' || route.name === 'preview' ? route.id : '']);

  return (
    <div className="app">
      <Header active={route.name} />
      <main className="app-main">
        {route.name === 'home' && <Dashboard />}
        {route.name === 'settings' && <Settings tab={route.tab} />}
        {route.name === 'edit' && <Editor key={route.id} id={route.id} step={route.step} />}
        {route.name === 'preview' && <Preview key={route.id} id={route.id} />}
      </main>
      <ConfirmHost />
      <ToastHost />
    </div>
  );
}
