import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

export function AdminLogin({ onAuthorized }: { onAuthorized: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) { setMessage('Supabase não configurado neste ambiente.'); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setPassword('');
      if (error) { setMessage('Não foi possível iniciar sessão.'); return; }
      const { data, error: roleError } = await supabase.rpc('lm_nova_is_admin');
      if (roleError || data !== true) {
        await supabase.auth.signOut();
        setMessage('Esta conta não tem autorização administrativa.');
        return;
      }
      setMessage('');
      onAuthorized();
    } finally { setBusy(false); }
  }
  return <form onSubmit={signIn} className="lm-editor">
    <h2>Área administrativa</h2>
    <label>Email<input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></label>
    <label>Palavra-passe<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
    <button type="submit" disabled={busy}>{busy ? 'A validar…' : 'Entrar'}</button>
    <p role="status">{message}</p>
  </form>;
}
