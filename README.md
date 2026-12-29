https://guilhermesilvestre.github.io/App_Nutri_Ingrid/

# Meu Plano Alimentar

App web simples (abre no navegador, funciona offline) para facilitar a montagem das refeicoes do plano, usando os 3 PDFs da pasta como base.

## O que o app faz

- **Meu dia** mostra o peso de cada item da refeição. Ao tocar em um item, você pode escolher outro alimento do grupo com o peso já calculado para a refeição.
- **Alimentos** permite pesquisar em todos os grupos e mostra o peso e a medida caseira por porção.
- **Pratos prontos** mostra o peso e as calorias da porção descrita na fonte.
- **Trocas** reúne as equivalências entre grupos e a lista de itens livres.
- **Registrar peso** permite salvar a pesagem de uma porção quando a fonte só traz a medida caseira ou o volume. Os pesos registrados e as escolhas das refeições ficam no navegador. O símbolo ≈ indica um peso estimado com uma referência externa.

## Como usar

1. Abra o arquivo `index.html` no navegador (duplo clique).
2. Em **Meu dia**, escolha a refeição. Toque em um alimento para trocar.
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
