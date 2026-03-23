const STORAGE_KEY = 'marketplace-price-calculator-products';

const form = document.getElementById('product-form');
const formTitle = document.getElementById('form-title');
const resetButton = document.getElementById('reset-button');
const tableBody = document.getElementById('products-table-body');
const previewResults = document.getElementById('preview-results');
const searchInput = document.getElementById('search-input');
const exportButton = document.getElementById('export-button');
const totalProducts = document.getElementById('total-products');
const bestMargin = document.getElementById('best-margin');
const resultCardTemplate = document.getElementById('result-card-template');

const defaultProducts = [
  {
    id: crypto.randomUUID(),
    name: 'Fone Bluetooth X10',
    sku: 'FONE-X10',
    cost: 42.5,
    extraCost: 6,
    targetMargin: 25,
    marketplaces: {
      mercadoLivre: { commission: 16, fixedFee: 6.5, discount: 5, tax: 8 },
      shopee: { commission: 14, fixedFee: 4, discount: 8, tax: 8 }
    }
  }
];

function loadProducts() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProducts));
    return structuredClone(defaultProducts);
  }

  try {
    return JSON.parse(saved);
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProducts));
    return structuredClone(defaultProducts);
  }
}

let products = loadProducts();

function parseNumber(value) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function currency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

function percent(value) {
  return `${(value || 0).toFixed(2)}%`;
}

function statusForMargin(margin) {
  if (margin >= 20) return { label: 'Saudável', className: 'positive' };
  if (margin >= 5) return { label: 'Atenção', className: 'attention' };
  return { label: 'Baixa', className: 'negative' };
}

function calculateMarketplace(baseProduct, marketplaceConfig) {
  const totalCost = parseNumber(baseProduct.cost) + parseNumber(baseProduct.extraCost);
  const commissionRate = parseNumber(marketplaceConfig.commission) / 100;
  const taxRate = parseNumber(marketplaceConfig.tax) / 100;
  const discountRate = parseNumber(marketplaceConfig.discount) / 100;
  const targetMarginRate = parseNumber(baseProduct.targetMargin) / 100;
  const fixedFee = parseNumber(marketplaceConfig.fixedFee);

  const variableRate = commissionRate + taxRate + discountRate;
  const denominator = 1 - variableRate - targetMarginRate;
  const suggestedPrice = denominator > 0 ? (totalCost + fixedFee) / denominator : 0;
  const discountValue = suggestedPrice * discountRate;
  const commissionValue = suggestedPrice * commissionRate;
  const taxValue = suggestedPrice * taxRate;
  const netRevenue = suggestedPrice - commissionValue - taxValue - discountValue - fixedFee;
  const profit = netRevenue - totalCost;
  const actualMargin = suggestedPrice > 0 ? (profit / suggestedPrice) * 100 : 0;

  return {
    totalCost,
    suggestedPrice,
    commissionValue,
    taxValue,
    discountValue,
    fixedFee,
    netRevenue,
    profit,
    actualMargin
  };
}

function getFormProduct() {
  return {
    id: document.getElementById('product-id').value || crypto.randomUUID(),
    name: document.getElementById('name').value.trim(),
    sku: document.getElementById('sku').value.trim(),
    cost: parseNumber(document.getElementById('cost').value),
    extraCost: parseNumber(document.getElementById('extraCost').value),
    targetMargin: parseNumber(document.getElementById('targetMargin').value),
    marketplaces: {
      mercadoLivre: {
        commission: parseNumber(document.getElementById('mlCommission').value),
        fixedFee: parseNumber(document.getElementById('mlFixedFee').value),
        discount: parseNumber(document.getElementById('mlDiscount').value),
        tax: parseNumber(document.getElementById('mlTax').value)
      },
      shopee: {
        commission: parseNumber(document.getElementById('shopeeCommission').value),
        fixedFee: parseNumber(document.getElementById('shopeeFixedFee').value),
        discount: parseNumber(document.getElementById('shopeeDiscount').value),
        tax: parseNumber(document.getElementById('shopeeTax').value)
      }
    }
  };
}

function saveProducts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function renderPreview() {
  const product = getFormProduct();
  const marketplaces = [
    ['Mercado Livre', product.marketplaces.mercadoLivre],
    ['Shopee', product.marketplaces.shopee]
  ];

  previewResults.innerHTML = '';

  marketplaces.forEach(([label, config]) => {
    const metrics = calculateMarketplace(product, config);
    const status = statusForMargin(metrics.actualMargin);
    const card = resultCardTemplate.content.firstElementChild.cloneNode(true);

    card.querySelector('h3').textContent = label;
    const pill = card.querySelector('.pill');
    pill.textContent = `${status.label} · ${percent(metrics.actualMargin)}`;
    pill.className = `pill ${status.className}`;

    const items = [
      ['Preço sugerido', currency(metrics.suggestedPrice)],
      ['Receita líquida', currency(metrics.netRevenue)],
      ['Lucro', currency(metrics.profit)],
      ['Custo total', currency(metrics.totalCost)],
      ['Comissão', currency(metrics.commissionValue + metrics.fixedFee)],
      ['Desconto + imposto', currency(metrics.discountValue + metrics.taxValue)]
    ];

    const list = card.querySelector('dl');
    items.forEach(([term, description]) => {
      const dt = document.createElement('dt');
      dt.textContent = term;
      const dd = document.createElement('dd');
      dd.textContent = description;
      list.append(dt, dd);
    });

    previewResults.appendChild(card);
  });
}

function renderProducts() {
  const term = searchInput.value.trim().toLowerCase();
  const filtered = products.filter((product) => {
    return !term || product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term);
  });

  tableBody.innerHTML = '';

  if (!filtered.length) {
    const row = document.createElement('tr');
    row.innerHTML = `<td colspan="5" class="empty-state">Nenhum produto encontrado para o filtro atual.</td>`;
    tableBody.appendChild(row);
  }

  filtered.forEach((product) => {
    const ml = calculateMarketplace(product, product.marketplaces.mercadoLivre);
    const shopee = calculateMarketplace(product, product.marketplaces.shopee);

    const row = document.createElement('tr');
    row.innerHTML = `
      <td class="product-cell">
        <strong>${product.name}</strong>
        <span>${product.sku || 'Sem SKU'}</span>
      </td>
      <td>
        <div class="platform-metrics">
          <span>${currency(parseNumber(product.cost) + parseNumber(product.extraCost))}</span>
          <small>Meta de lucro: ${percent(product.targetMargin)}</small>
        </div>
      </td>
      <td>
        <div class="platform-metrics">
          <span>Preço: ${currency(ml.suggestedPrice)}</span>
          <span>Lucro: ${currency(ml.profit)}</span>
          <small>Margem: ${percent(ml.actualMargin)}</small>
        </div>
      </td>
      <td>
        <div class="platform-metrics">
          <span>Preço: ${currency(shopee.suggestedPrice)}</span>
          <span>Lucro: ${currency(shopee.profit)}</span>
          <small>Margem: ${percent(shopee.actualMargin)}</small>
        </div>
      </td>
      <td>
        <button class="icon-button" type="button" data-action="edit" data-id="${product.id}">Editar</button>
        <button class="icon-button delete" type="button" data-action="delete" data-id="${product.id}">Excluir</button>
      </td>
    `;
    tableBody.appendChild(row);
  });

  totalProducts.textContent = String(products.length);
  const margins = products.flatMap((product) => {
    return [
      calculateMarketplace(product, product.marketplaces.mercadoLivre).actualMargin,
      calculateMarketplace(product, product.marketplaces.shopee).actualMargin
    ];
  });
  bestMargin.textContent = percent(Math.max(0, ...margins));
}

function resetForm() {
  form.reset();
  document.getElementById('product-id').value = '';
  document.getElementById('extraCost').value = '0';
  document.getElementById('targetMargin').value = '20';
  document.getElementById('mlCommission').value = '16';
  document.getElementById('mlFixedFee').value = '6.5';
  document.getElementById('mlDiscount').value = '0';
  document.getElementById('mlTax').value = '8';
  document.getElementById('shopeeCommission').value = '14';
  document.getElementById('shopeeFixedFee').value = '4';
  document.getElementById('shopeeDiscount').value = '0';
  document.getElementById('shopeeTax').value = '8';
  formTitle.textContent = 'Novo produto';
  renderPreview();
}

function fillForm(product) {
  document.getElementById('product-id').value = product.id;
  document.getElementById('name').value = product.name;
  document.getElementById('sku').value = product.sku;
  document.getElementById('cost').value = product.cost;
  document.getElementById('extraCost').value = product.extraCost;
  document.getElementById('targetMargin').value = product.targetMargin;
  document.getElementById('mlCommission').value = product.marketplaces.mercadoLivre.commission;
  document.getElementById('mlFixedFee').value = product.marketplaces.mercadoLivre.fixedFee;
  document.getElementById('mlDiscount').value = product.marketplaces.mercadoLivre.discount;
  document.getElementById('mlTax').value = product.marketplaces.mercadoLivre.tax;
  document.getElementById('shopeeCommission').value = product.marketplaces.shopee.commission;
  document.getElementById('shopeeFixedFee').value = product.marketplaces.shopee.fixedFee;
  document.getElementById('shopeeDiscount').value = product.marketplaces.shopee.discount;
  document.getElementById('shopeeTax').value = product.marketplaces.shopee.tax;
  formTitle.textContent = `Editando: ${product.name}`;
  renderPreview();
}

form.addEventListener('input', renderPreview);
resetButton.addEventListener('click', resetForm);
searchInput.addEventListener('input', renderProducts);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const product = getFormProduct();
  if (!product.name) return;

  const index = products.findIndex((item) => item.id === product.id);
  if (index >= 0) {
    products[index] = product;
  } else {
    products.unshift(product);
  }

  saveProducts();
  renderProducts();
  resetForm();
});

tableBody.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;
  const product = products.find((item) => item.id === id);
  if (!product) return;

  if (action === 'edit') {
    fillForm(product);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (action === 'delete') {
    products = products.filter((item) => item.id !== id);
    saveProducts();
    renderProducts();
    if (document.getElementById('product-id').value === id) {
      resetForm();
    }
  }
});

exportButton.addEventListener('click', () => {
  const data = JSON.stringify(products, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'produtos-marketplaces.json';
  link.click();
  URL.revokeObjectURL(url);
});

renderPreview();
renderProducts();
