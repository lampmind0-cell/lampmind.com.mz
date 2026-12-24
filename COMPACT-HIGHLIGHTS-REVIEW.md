# Correção do destaque e painel principal — 25/12/2026
Base oficial: 8cdd7bc919ba9f404978db62fd16954436ec4645.

A pedido de Aires, retirados efectivamente do DOM do destaque os controlos de vídeo e pausa/carrossel, todos os créditos e legendas visíveis. Não se trata de os esconder ao rato/foco. Os vídeos reproduzem automaticamente, em silêncio, quando a amostra está visível e o dispositivo não pede redução de movimento. Desliga ao sair da vista/abrir a Loja e respeita a preferência de movimento reduzido. Acessibilidade: no rodapé, fora do painel, controlo de redução de movimento e ligação dos créditos ao vídeo. Modelo do motor por MEDIAWITTROCK, CC BY 4.0, adaptação LampMind, crédito e licença preservados. O MP4 original foi inspeccionado em cinco momentos: não contém texto "Blender"; não foi recortado/re-encodificado. SHA256 e114d6824379869c87fcfd5d72c2e2df2d76a91f7fc2b49ef01aa6cd72a02182. Textos do painel descrevem resultados e recursos; o simulador 3D permanece em desenvolvimento, não vendido como produto concluído.

## Medições reais Chromium (altura em px)
| Ecrã | Percurso antes/depois | Destaque antes/depois | Fim do destaque antes/depois | Seis cartões antes/depois |
|---|---:|---:|---:|---:|
| 360×780 | 362/171 | 529/392 | 1039/708 | 2031/965 |
| 390×844 | 333/182 | 551/409 | 1034/740 | 2031/929 |
| 768×1024 | 234/200 | 357/303 | 753/659 | 1061/724 |
| 820×1180 | 237/200 | 366/309 | 765/666 | 1061/724 |
| 1280×900 | 256/256 | 453/420 | 837/804 | 746/746 |
| 1440×900 | 257/257 | 456/423 | 842/809 | 702/702 |

Texto do destaque permanece 14px no telefone/tablet, 16px desktop. O telefone usa três atalhos compactos lado a lado; as seis secções usam lista horizontal com ícone, título, descrição e CTA. Tablet usa grelha de duas colunas, arte com 76px em vez de 130px. Alvos de toque no mínimo 44px. As setas do destaque ficam livres da posição por defeito da Donna. Grelha original desktop preservada.

594 verificações Chromium PASS, incluindo seis tamanhos, reprodução automática real e silenciosa de ambos vídeos em 390 e 1440, opção de movimento no rodapé (stop/resume), contraste de texto, sem overflow, 6 cartões/CTAs, 14 produtos/8 gratuitos, pesquisa, links e Donna tátil, navegação dos editores e Academia. O catálogo é byte-identical à produção anterior. Não houve alteração de pagamento, API real, IA real, Supabase, admin ou ficheiros de dados.
