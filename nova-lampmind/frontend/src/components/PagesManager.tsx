import React, { useEffect, useState } from 'react';
import { createDraft, getPageVersions, listAdminPages, publishPage, saveDraft, type PageRecord, type PageVersion } from '../lib/cms';

export function PagesManager() {
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [selected, setSelected] = useState<PageRecord | null>(null);
  const [versions, setVersions] = useState<PageVersion[]>([]);
  const [inspectedVersion, setInspectedVersion] = useState<PageVersion | null>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [slug, setSlug] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  async function refresh() {
    const items = await listAdminPages();
    setPages(items);
    return items;
  }
  useEffect(() => {
    let alive = true;
    listAdminPages().then(items => { if (alive) setPages(items); })
      .catch(e => { if (alive) setMessage(String(e.message)); });
    return () => { alive = false; };
  }, []);
  async function choose(page: PageRecord) {
    if (dirty && !window.confirm('Existem alterações por guardar. Abandoná-las?')) return;
    setSelected(page); setInspectedVersion(null); setDirty(false); setTitle(page.title);
    setText(typeof page.content.body === 'string' ? page.content.body : '');
    setVersions(await getPageVersions(page.id));
    setMessage('');
  }
  async function action(run: () => Promise<void>) {
    setBusy(true); setMessage('');
    try { await run(); const items = await refresh();
      if (selected) {
        const updated = items.find(item => item.id === selected.id);
        if (updated) { setSelected(updated); setVersions(await getPageVersions(updated.id)); }
      }
    }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Erro inesperado.'); }
    finally { setBusy(false); }
  }
  return <section className="lm-editor" aria-label="Gestão de páginas">
    <h2>Páginas e conteúdos</h2>
    <p>Gestão de conteúdos com rascunhos e histórico. Não substitui a interface 5.5.</p>
    <form onSubmit={e => { e.preventDefault(); void action(async () => {
      const page = await createDraft(slug, newTitle);
      setSlug(''); setNewTitle(''); setDirty(false); await choose(page); setMessage('Rascunho criado.');
    }); }}>
      <label>Identificador da nova página<input value={slug} pattern="[a-z0-9-]+" required onChange={e => setSlug(e.target.value)} placeholder="sobre-nos" /></label>
      <label>Título da nova página<input value={newTitle} required onChange={e => setNewTitle(e.target.value)} /></label>
      <button disabled={busy} type="submit">Criar rascunho</button>
    </form>
    <h3>Páginas existentes</h3>
    {pages.length === 0 ? <p>Não há páginas disponíveis ou a migração ainda não foi aplicada.</p> :
      <ul>{pages.map(page => <li key={page.id}>
        <button type="button" disabled={busy} onClick={() => void choose(page)}>{page.title} — {page.status}</button>
      </li>)}</ul>}
    {selected && <div>
      <h3>Editar: {selected.slug}</h3>
      <label>Título<input value={title} onChange={e => {setTitle(e.target.value); setDirty(true);}} /></label>
      <label>Conteúdo<textarea rows={6} value={text} onChange={e => {setText(e.target.value); setDirty(true);}} /></label>
      <div className="lm-editor__actions">
        <button type="button" disabled={busy} onClick={() => void action(async () => {
          await saveDraft(selected.id, title, {...selected.content, body: text});
          setDirty(false);
          setMessage('Rascunho guardado. Ainda não publicado.');
        })}>Guardar rascunho</button>
        <button type="button" disabled={busy} onClick={() => {
          if (dirty) { setMessage('Guarda primeiro as alterações do rascunho antes de publicar.'); return; }
          if (!window.confirm('Publicar esta página? A alteração ficará visível aos visitantes.')) return;
          void action(async () => { await publishPage(selected.id); setMessage('Página publicada.'); });
        }}>Publicar página</button>
      </div>
      <h4>Versões anteriores</h4>
      <ul>{versions.map(v => <li key={v.id}><button type="button" disabled={busy} onClick={() => setInspectedVersion(v)}>Consultar versão de {new Date(v.created_at).toLocaleString('pt-PT')}</button></li>)}</ul>
      {inspectedVersion && <aside aria-label="Versão histórica" className="lm-version">
        <h4>Versão de {new Date(inspectedVersion.created_at).toLocaleString('pt-PT')}</h4>
        <p>Consulta apenas. A versão actual não será modificada.</p>
        <pre>{JSON.stringify(inspectedVersion.snapshot, null, 2)}</pre>
        <button type="button" onClick={() => setInspectedVersion(null)}>Fechar histórico</button>
      </aside>}
    </div>}
    <p role="status">{message}</p>
  </section>;
}
