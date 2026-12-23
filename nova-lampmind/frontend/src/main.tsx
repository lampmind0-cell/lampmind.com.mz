import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { VisualEditor, type SiteSettings } from './components/VisualEditor';
import { AdminLogin } from './components/AdminLogin';
import './style.css';

function App() {
  const [preview, setPreview] = useState<SiteSettings | null>(null);
  return <main>
    <header><h1>LampMind · Editor de desenvolvimento</h1><p>Ambiente isolado, sem publicação automática.</p></header>
    <AdminLogin />
    <VisualEditor onPreview={setPreview} />
    {preview && <section className="preview" style={{borderColor:preview.accentColor}}>
      <h2>Pré-visualização</h2>
      {preview.logoUrl && <img src={preview.logoUrl} alt="Logótipo pré-visualizado" width="70" />}
      <h3 style={{color:preview.accentColor}}>{preview.brandName}</h3>
      {preview.announcement && <p>{preview.announcement}</p>}
    </section>}
    <p className="warning">Esta interface de edição é uma etapa técnica separada. A interface LampMind 5.5 ainda não foi migrada e não foi substituída.</p>
  </main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
