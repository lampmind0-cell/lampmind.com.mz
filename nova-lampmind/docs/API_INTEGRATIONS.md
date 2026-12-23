# Integração de APIs — LampMind

## Arquitectura de referência
Frontend React → gateway FastAPI autenticado → serviços externos.

## Serviços previstos
- **Donna / Chat:** fornecedor configurável (Gemini como primeira opção), quotas e fallback.
- **Criação de websites:** ferramentas de geração e publicação com aprovação explícita.
- **Criação de chatbots:** projectos isolados por utilizador e consumo medido.
- **Vídeo e avatar:** fornecedores opcionais, activados por credenciais e consentimento.
- **Simuladores:** endpoints específicos de engenharia; sem dependência obrigatória de IA.

## Regras obrigatórias antes de activar APIs
1. Guardar credenciais no servidor/gestor de segredos; nunca em VITE_ ou no GitHub.
2. Validar JWT Supabase no servidor, não confiar no estado React.
3. Definir limites por utilizador, tamanho de pedido, tempo e custo.
4. Evitar expor prompts, dados privados ou tokens nos registos.
5. Usar retries limitados e circuit breaker, sem repetir cobranças involuntárias.
6. Exigir aprovação antes de publicar, comprar domínios ou realizar operações externas.
7. Testar os fornecedores separadamente e documentar custos reais.

## Estado
O gateway está preparado, mas /api/chat devolve 503 por segurança até estarem operacionais a autenticação, as quotas e a integração de fornecedor. Nenhuma API paga está activada.

## Ligação partilhada pelo utilizador
https://share.google/aimode/3Kz3elEPmxMFP3v2u

O conteúdo desta ligação não foi acessível através da ferramenta de consulta; não assumir que identifica um fornecedor ou API sem confirmação.
