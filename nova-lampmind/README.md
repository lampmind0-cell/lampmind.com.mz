# LampMind — nova plataforma (desenvolvimento)

Este directório é um ambiente de desenvolvimento separado da produção existente.

## Objectivo
Migrar fielmente a interface **LampMind 5.5 · Identidade Visual + Donna** para React/TypeScript e permitir alterações pelo painel administrativo.

## Estado real
- Ramo de desenvolvimento criado sem modificar o ramo main.
- Componente React de edição visual adicionado em `frontend/src/components/VisualEditor.tsx`.
- Guarda rascunhos **apenas no navegador**; não publica e não permite administração remota.
- **A migração integral da interface 5.5, Supabase Auth, Donna e publicação ainda estão pendentes.**
- O ficheiro de referência 5.5 foi desenvolvido na conversa ChatGPT e não deve ser substituído pelo HTML simplificado de demonstração.

## Regras
1. Preservar a interface e as funcionalidades da versão 5.5.
2. Não alterar o website público existente sem autorização.
3. Usar permissões verificadas do lado do servidor para o editor.
4. Implementar histórico e reversão antes da publicação de conteúdos.
5. Não apresentar pré-visualizações como funcionalidades concluídas.
