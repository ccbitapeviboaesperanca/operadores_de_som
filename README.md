# Escala – Operadores de Som

App (PWA) com a escala dos irmãos operadores de som da Congregação Cristã no Brasil.
É um app **separado** dos apps da Porta e do Estacionamento: link, dados, senha e cache próprios.
Funciona no celular e no PC, pode ser instalado e funciona sem internet.

## Escalas
| Aba | Como funciona |
|---|---|
| Todos os cultos | Todos os cultos do mês em ordem de data. No domingo, o Culto de Jovens vem antes do Oficial |
| Quinta – Culto Oficial | DENES |
| Sábado – Culto Oficial | ADRIEL |
| Domingo – Culto Oficial | WILLIAM |
| Domingo – Culto de Jovens | Rodízio: PIETRO, RAFAEL, JOÃO, WILLIAM (05/07/2026 = PIETRO) |

## Publicar no GitHub Pages
- Crie um **repositório novo** (ex.: `escala-som`). Não coloque dentro dos repositórios da Porta ou do Estacionamento.
- Envie todos os arquivos para a **raiz** do repositório.
- Settings → Pages → branch main, pasta / (root).
- Envie o link só para os irmãos do som.

## Publicar uma atualização
- Substitua os arquivos alterados no GitHub.
- Em `service-worker.js`, aumente a versão: `const CACHE = PREFIXO + '1';` → `'2'`, `'3'`...

## ADM
- Botão **ADM**. Senha inicial: **2580** (trocar em ADM → Trocar senha).
- Abra a aba de uma escala para editar os irmãos. Sempre clique em **Salvar alterações**.
- A senha só evita alterações por engano; não é proteção de segurança.

## Exportar Excel
- **Exportar Excel – todos os cultos**: aba "Todos os cultos" (Data | Culto | Som) + uma aba por escala.
- **Exportar Excel – [escala]**: só a escala aberta.
- Cada mês começa com um cabeçalho verde-claro (#d1fae5).

## Dados e backup
- Os dados ficam salvos no próprio aparelho. Para levar a outro aparelho: ADM → Exportar JSON e ADM → Importar JSON.
- O app só aceita JSON do próprio app do Som.
