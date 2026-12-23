import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { VisualEditor, type SiteSettings } from './components/VisualEditor';
import { AdminLogin } from './components/AdminLogin';
import { PagesManager } from './components/PagesManager';
import { supabase } from './lib/supabase';
import './style.css';

function App() {
  const [preview, setPreview] = useState<SiteSettings | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    async function check() {
      if (!supabase) { if (active) setChecking(false); return; }
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!active) return;
      if (!error && user) {
        const { data, error: roleError } = await supabase.rpc('lm_nova_is_admin');
        if (active) setAuthorized(!roleError && data === true);
      } else setAuthorized(false);
      if (active) setChecking(false);
    }
    void check();
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!session) { setAuthorized(false); setPreview(null); }
      else if (_event === 'SIGNED_IN' || _event === 'USER_UPDATED') {
        // Revalidar a autorização após troca de conta ou actualização de sessão.
        void supabase?.rpc('lm_nova_is_admin').then(({ data, error }) => {
          if (active) setAuthorized(!error && data === true);
        });
      }
    });
    return () => { active = false; subscription?.data.subscription.unsubscribe(); };
  }, []);

  async function signOut() {
    await supabase?.auth.signOut();
    setAuthorized(false);
    setPreview(null);
  }

  return <main>
    <header className="brand-header"><img className="brand-logo" src="/brand/lampmind-vector.svg" alt="LampMind — Inteligência para criar o futuro" /><div><h1>LampMind · Editor de desenvolvimento</h1>
      <p>Ambiente isolado, sem publicação automática.</p></div></header>
    {checking ? <p role="status">A verificar sessão…</p> :
      authorized ? <>
        <button type="button" onClick={() => void signOut()}>Terminar sessão</button>
        <VisualEditor onPreview={setPreview} />
        <PagesManager />
        {preview && <section className="preview" style={{borderColor:preview.accentColor}}>
          <h2>Pré-visualização</h2>
          {preview.logoUrl && <img src={preview.logoUrl} alt="Logótipo pré-visualizado" width="70" />}
          <h3 style={{color:preview.accentColor}}>{preview.brandName}</h3>
          {preview.announcement && <p>{preview.announcement}</p>}
        </section>}
      </> : <AdminLogin onAuthorized={() => setAuthorized(true)} />}
    <p className="warning">O editor ainda é um protótipo. Não publica alterações e a interface LampMind 5.5 não foi migrada.</p>
  </main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
