# Calculadora de preços para marketplaces

Aplicação web estática para cadastrar produtos e calcular preço sugerido, receita líquida, comissões, impostos, desconto e lucro por plataforma.

## Recursos

- Cadastro de produtos com SKU, custo, custos extras e meta de margem.
- Configuração independente para Mercado Livre e Shopee.
- Cálculo instantâneo de preço sugerido considerando:
  - custo do produto;
  - comissões percentuais;
  - taxa fixa;
  - desconto promocional;
  - impostos;
  - margem desejada.
- Base de produtos salva em `localStorage` do navegador.
- Busca rápida e exportação da base em JSON.

## Como usar

Como é uma aplicação estática, basta abrir o arquivo `index.html` em um navegador moderno.

Se preferir servir localmente com Python:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.
