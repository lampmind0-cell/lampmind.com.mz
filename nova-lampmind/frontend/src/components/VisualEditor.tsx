import React, { useState } from 'react';

export type SiteSettings = {
  brandName: string;
  accentColor: string;
  announcement: string;
  logoUrl: string;
};
const DEFAULTS: SiteSettings = {
  brandName: 'LampMind', accentColor: '#facc15', announcement: '', logoUrl: ''
};
const STORAGE_KEY = 'lampmind:editor:draft:v1';

export function VisualEditor({ onPreview }: { onPreview?: (value: SiteSettings) => void }) {
  const [settings, setSettings] = useState<SiteSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
    } catch { return DEFAULTS; }
  });
  const [message, setMessage] = useState('');
  const update = (field: keyof SiteSettings, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }));
    setMessage('');
  };
  const saveDraft = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setMessage('Rascunho guardado neste navegador. Ainda não foi publicado.');
  };
  const exportDraft = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'lampmind-configuracao.json'; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label="Editor visual da LampMind" className="lm-editor">
      <h2>Personalizar LampMind</h2>
      <p>Pré-visualiza e guarda rascunhos sem modificar o website público.</p>
      <label>Nome da marca
        <input value={settings.brandName} maxLength={80} onChange={e => update('brandName', e.target.value)} />
      </label>
      <label>Cor de destaque
        <input type="color" value={settings.accentColor} onChange={e => update('accentColor', e.target.value)} />
      </label>
      <label>URL do logótipo
        <input type="url" value={settings.logoUrl} onChange={e => update('logoUrl', e.target.value)} />
      </label>
      <label>Aviso no topo
        <textarea value={settings.announcement} maxLength={300} onChange={e => update('announcement', e.target.value)} />
      </label>
      <div className="lm-editor__actions">
        <button type="button" onClick={() => onPreview?.(settings)}>Pré-visualizar</button>
        <button type="button" onClick={saveDraft}>Guardar rascunho</button>
        <button type="button" onClick={exportDraft}>Exportar JSON</button>
      </div>
      {message && <p role="status">{message}</p>}
      <small>A publicação remota requer autenticação administrativa e políticas de acesso no Supabase.</small>
    </section>
  );
}
