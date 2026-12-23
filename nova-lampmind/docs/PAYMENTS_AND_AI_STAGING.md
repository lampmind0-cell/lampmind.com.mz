# LampMind: pagamentos, levantamentos e AI Studio — desenvolvimento

## Pagamentos

O módulo `backend/app/payments_sandbox.py` implementa apenas um simulador local com valores, identificadores e contas fictícios. O frontend público não efectua cobranças. Por omissão o módulo está desactivado; exige modo local de desenvolvimento e dois segredos de teste distintos com pelo menos 32 caracteres. Nunca usar estes endpoints, dados de exemplo ou tokens de teste em produção.

Fluxo: cliente autenticado cria encomenda, servidor calcula valor MZN em unidades menores, método de teste M-Pesa/e-Mola/banco, referência e idempotência; o evento mock com assinatura confirma a encomenda; as obrigações de parceiro e afiliado ficam pendentes e são libertadas apenas após reconciliação manual simulada; levantamento reserva saldo disponível acima do mínimo e requer apreciação do fundador. A aprovação não executa transferência. Não há carteira recarregável para clientes, divisão bancária automática, taxas reais, pagamento externo ou armazenamento de números de telefone/dados bancários. O módulo utiliza estado em memória e não deve tratar dinheiro real.

A integrar posteriormente, após requisitos legais, contratuais e segurança: identidade Supabase verificada; perfis aprovados e MFA do fundador; catálogo e preços canónicos; ledger durável e transacções atómicas; webhooks assinados segundo a especificação do prestador, conciliação, devoluções, chargebacks e retenções; conta de comerciante, aprovação e condições do prestador. Os valores e percentagens usados nos testes são exclusivamente sintéticos.

Referências: [M-Pesa API](https://developer.mpesa.vm.co.mz/documentation/), [iMali Way documentação](https://www.imaliway.co.mz/doc2/doc.html), [Vodacom API Aberta](https://www.vm.co.mz/m-pesa/artigo/api-aberta-do-m-pesa), [Movitel e-Mola Empresas](https://www.movitel.co.mz/digital-services/1730189963189). A escolha do prestador não está finalizada. Não assumir licença ou elegibilidade de conta individual sem validação.

## AI Studio

Foram recuperados os conceitos de projectos, configuração e conversação da LampMind-AI Sprint043. O editor de websites genera HTML responsivo a partir de modelos locais, permite editar campos, pré-visualizar num iframe sandbox e exportar HTML. O Chatbot Studio permite configuração, respostas de teste locais e exportação de configuração. Nenhum serviço chama um fornecedor de IA, publica websites ou chatbots, nem recolhe chaves no navegador.

O módulo `backend/app/chatbot_demo.py` tem operações de criação, configuração, conversação e histórico isoladas por identidade, via SQLite. Está desactivado por omissão. Para activação de teste, o servidor deve injectar uma identidade verificada; nunca usar um cabeçalho de identidade controlado pelo cliente. Não constitui armazenamento definitivo. Para produção, reutilizar o modelo de projectos e propriedade, configurar Supabase de staging, RLS e autenticação, escolher fornecedor elegível e aplicar quotas. Nenhum fallback pago automático.

## Verificações locais

- `node --test tests/*.test.cjs tests/*.test.mjs` na raiz.
- `python -m pytest -q` em `nova-lampmind/backend`, com dependências instaladas.
- Verificação visual no endereço de pré-visualização antes de qualquer publicação de produção.
