# LampMind — proposta de organização da Loja e início
**Revisão privada para aprovação. Não publicada.**
Base exacta: e4f140b5378411397ed503796e6716136bd46bbc (main no início da revisão).

## O que está diferente
* Início: três caminhos de acção claros — Comprar, Criar com IA, Aprender e simular — sem eliminar os destaques e as restantes áreas existentes.
* Menu inferior móvel com ícones e texto, cabeçalho compacto com busca de largura completa, acesso à conta/preferências, e Donna mantida acima do menu, arrastável sem esticar. Na Academia existe ligação directa a Simuladores.
* Loja: pesquisa visível, categorias com contagem real, filtro rápido Só gratuitos, filtros avançados por categoria/tema/preço e limpeza imediata. Grelha de 2 colunas no telefone, 3 no tablet e 4 no computador, excepto ecrãs muito estreitos. Produtos gratuitos e capas reais no início, preços e estados claros, botões de acesso reais.
* Imagens adicionais: cinco capturas reais locais dos três aplicativos e dois editores, WebP optimizado, com carregamento diferido. Não foram inventadas imagens de produtos inexistentes. Todas as capas dos e-books mantidas.
* Catálogo integral idêntico byte a byte: 14 itens, 8 gratuitos (5 PDFs e 3 apps), 2 ligações Hotmart, 2 serviços, 1 simulador em preparação, 1 curso com aula gratuita. Sem conta para recursos livres; nenhum carrinho/pagamento interno prometido.
* A referência Eu Quero (https://www.euqueromz.com/) foi observada no browser cloud a 1348×923: busca imediata, campanha principal, categorias e cartões com hierarquia clara de imagem/título/preço. A tentativa de emular 360/390 no Chromium isolado recebeu ERR_EMPTY_RESPONSE; não afirmamos que a referência foi testada em telemóvel. Foram adoptados apenas princípios de organização, sem marca, texto, arte, ratings ou afirmações comerciais copiados.
* Não alterámos ePay, Supabase, permissões, autenticação, modelos IA, admin ou produção.

## Experimentar
Extrai o ZIP numa pasta nova. Executa nessa pasta:
```
python -m http.server 8000 --bind 127.0.0.1
```
Abre http://127.0.0.1:8000/#inicio ou http://127.0.0.1:8000/#loja.
É a versão privada funcional. Links externos e PDFs dependem de internet; nenhum pagamento interno é activado pela revisão. Não usar o servidor local para publicar a produção.
## Verificação
216 verificações Chromium PASS nos tamanhos 360×780, 390×844, 768×1024, 820×1180, 1280×900 e 1440×900; incluindo o toque real emulado na Donna, posições, abertura/fecho, rotas, pesquisa, categorias, filtros, 14 detalhes e destinos locais. Comparação exacta do JSON do catálogo com main: SHA256 a8e3c14dc788e6914490c1810c3faa127cd69bb1022ac78323cbee372d6bf0d0.
Os testes de browser bloquearam todas as chamadas externas, preservando as URLs externas exactas sem executar compras. A aprovação externa, PDFs a partir de Supabase em tempo real, sessões de autenticação reais e aprovação numa tela física não foram validadas nesta revisão. O ficheiro antigo tests/catalog-studio-recovery.test.mjs tem 4/5 testes PASS; 1 falha histórica porque espera 11 itens, embora a base main e revisão contenham 14, sem alterações entre elas.

## Revisão adicional do dia 25
Melhorámos a legibilidade móvel: título dos cartões 14px, texto 12px, preço 15px e botão 12px com alvo mínimo de 44px; selo de estado no canto direito, preservando o logótipo da capa. "Voltar" com seta, navegação pelo percurso, no cabeçalho da Loja (e do detalhe), editores de website/chatbot/documentos/media e configurador de serviços. Não alterámos controlos de fecho de modais. A pesquisa global foi preservada e testada com chatbot, motor e Ladder. 384 verificações passaram em seis larguras, incluindo retorno dos cinco serviços/editores e ausência de overflow nos cabeçalhos. A publicação desta revisão, se autorizada, destina-se exclusivamente à branch de pré-visualização, nunca à produção.

## Destaques com amostras reais
Cinco slides com capturas originais de aplicações, editor e capas. Duas amostras silenciosas MP4 locais: 4,6s animação Blender (modelo MEDIAWITTROCK, CC BY4.0, adaptação LampMind devidamente creditada) e 6,8s captura real da criação e pré-visualização de um site no editor local. Nenhum serviço de IA ou pagamento foi chamado. Reprodução por visibilidade e preferência de movimento, posters e carregamento MP4 diferido, setas/pontos acessíveis, pausa persistente e controlo de cada vídeo. 481 verificações Chromium PASS; ambos os vídeos reproduzidos efectivamente e pausados em 390×844 e 1440×900. O teste de movimento normal avançou automaticamente, pausou de forma persistente, retomou e navegou manualmente.
