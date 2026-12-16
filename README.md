https://guilhermesilvestre.github.io/App_Nutri_Ingrid/

# Meu Plano Alimentar

App web simples (abre no navegador, funciona offline) para facilitar a montagem das refeicoes do plano, usando os 3 PDFs da pasta como base.

## O que o app faz

- **Meu dia**: mostra as refeicoes do plano (cafe da manha, almoco, lanche, jantar) com as porcoes de cada grupo.
- **Porcao -> gramas**: ao tocar em um item do plano, o app abre as opcoes do grupo ja convertidas para a quantidade do plano (ex.: 3 porcoes de carne = 120 g de file de frango). Mostra tambem a medida caseira e os gramas por porcao.
- **Alimentos**: lista completa dos grupos com a equivalencia "1 porcao = X kcal" e os alimentos com medida caseira + gramas.
- **Pratos prontos**: preparacoes comuns com calorias (lanches, sopas, salgados, pizzas etc.).
- **Trocas**: regras de substituicao entre grupos e itens livres.

## Como usar

1. Abra o arquivo `index.html` no navegador (duplo clique).
2. Na aba **Meu dia**, toque em um alimento do plano para ver as opcoes em gramas.
3. Use a busca para encontrar um alimento ou prato.

Para instalar como app (PWA), rode um servidor local na pasta e abra no navegador:

```bash
python -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## De onde vem os dados

Os dados foram organizados no arquivo `data.js` a partir destes PDFs (mantidos na pasta):

- `- INGRID OHANA DE PINA XAVIER.pdf` - plano alimentar (refeicoes e porcoes)
- `LISTA DE SUBSTITUICAO 2023.pdf` - lista de substituicao (gramas por porcao / medida caseira)
- `RELACAO DE ALIMENTOS PRONTOS - ADAILTON PELA.pdf` - alimentos prontos e calorias

Para ajustar ou incluir alimentos, edite o `data.js` (estrutura `window.DADOS`).

## Arquivos

- `index.html` - estrutura da pagina
- `style.css` - estilos
- `app.js` - logica do app (abas, busca, modal e calculo de gramas)
- `data.js` - dados do plano/alimentos
- `manifest.json` - metadados do PWA
- `icon.png` - icone
