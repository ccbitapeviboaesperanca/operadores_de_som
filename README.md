# Escala – Operadores de Som

App (PWA) com a escala dos irmãos operadores de som da Congregação Cristã no Brasil.
É um app **separado** dos outros apps: link, dados, senha e cache próprios.
Funciona no celular e no PC, pode ser instalado e funciona sem internet.

## Escalas (abas)
| Aba | Irmãos |
|---|---|
| Quinta – Culto Oficial | DENES |
| Sábado – Culto Oficial | ADRIEL |
| Domingo – Culto Oficial | WILLIAM |
| Domingo – Culto de Jovens | Rodízio: PIETRO, RAFAEL, JOÃO, WILLIAM (05/07/2026 = PIETRO) |

Ao abrir, o app mostra a aba usada por último. Na primeira vez, abre na aba do próximo culto.
Link direto: `?escala=quinta`, `?escala=sabado`, `?escala=domingo` ou `?escala=jovens`.

## Publicar uma atualização
- Substitua os arquivos alterados no GitHub (repositório próprio, arquivos na raiz).
- Em `service-worker.js`, aumente a versão: `const CACHE = PREFIXO + '3';` → `'4'`, `'5'`...

## ADM
- Botão **ADM**. Senha inicial: **2580** (trocar em ADM → Trocar senha).
- Sempre clique em **Salvar alterações**.

## Exportar Excel (no ADM)
- **Exportar Excel – [escala]**: só a escala aberta.
- **Exportar Excel – todos os cultos**: aba "Todos os cultos" (Data | Culto | Som) + uma aba por escala.
- Cada mês começa com um cabeçalho verde-claro (#d1fae5).

## Dados e backup
- Os dados ficam salvos no próprio aparelho. ADM → Exportar JSON / Importar JSON para levar a outro aparelho.
- O app só aceita JSON do próprio app do Som.
