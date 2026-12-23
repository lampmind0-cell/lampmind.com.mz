# Avaliações sem conta — ambiente de ensaio

A migração depende das tabelas privadas dos programas e da função `public.lm_programme_is_founder()`. Aplicada e validada apenas no projecto de ensaio. Não executar automaticamente em produção.

- O cliente não precisa de conta nem de fornecer nome, e-mail ou telefone. A classificação fica pendente; apenas avaliações aprovadas são públicas. Não mostrar selo de compra verificada.
- O servidor deve validar Turnstile (hostname/action e token de uso único) antes de chamar o RPC de submissão com a credencial de serviço. Nunca fornecer essa credencial ao navegador.
- Gerar um HMAC-SHA256 diário no servidor, usando o IP validado pela plataforma de alojamento; nunca guardar o IP original, nem confiar em cabeçalhos fornecidos pelo utilizador. Rodar chave e executar a remoção de chaves antigas diariamente; o RPC de limpeza está restrito ao serviço.
- Um pedido repetido com o mesmo UUID e conteúdo no mesmo dia é idempotente; limita-se a uma avaliação por produto e oito por dia por pseudónimo. Esta barreira é adicional ao CAPTCHA e limitação de pedidos no servidor, não garantia contra abuso.
- O fundador com MFA activa decide quais produtos aceitam avaliações e pode aprovar, rejeitar ou ocultar; as mudanças são auditadas. Conteúdo com contactos ou URLs é rejeitado, e a moderação humana continua obrigatória. Renderizar comentários como texto, nunca HTML.
- O teste inclui dados sintéticos numa transacção com rollback: acesso anónimo directo negado, permissão de leitura pública restrita, MFA do administrador, lista de produtos, anti-spam, idempotência, moderação e ocultação. Sem dados reais.

Próximos passos: configurar e testar endpoint de servidor com CAPTCHA, adicionar formulário e fila de moderação na interface, definir privacidade e retenção, testar em navegador e rever antes da produção. A base de dados inicia fechada, sem produtos habilitados.