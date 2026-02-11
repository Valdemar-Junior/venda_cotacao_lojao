<script setup lang="ts">
import { useSalesStore, useSalesActions } from '~/composables/useSalesStore'
import ProductStockModal from './ProductStockModal.vue'
import ProductPriceModal from './ProductPriceModal.vue'

const store = useSalesStore()
const { removerItem, atualizarQuantidade, atualizarPreco, adicionarItem } = useSalesActions()

const showStockModal = ref(false)
const showPriceModal = ref(false)
const selectedItemIndex = ref(-1)

// Computed helper to get current product for modal
const currentItem = computed(() => {
    return selectedItemIndex.value >= 0 ? store.value.itens[selectedItemIndex.value] : null
})

const openStockModal = (index: number) => {
    selectedItemIndex.value = index
    showStockModal.value = true
}

const openPriceModal = (index: number) => {
    selectedItemIndex.value = index
    showPriceModal.value = true
}

const handleStockSave = (selections: { local: string, quantity: number }[]) => {
    if (selectedItemIndex.value >= 0 && selections.length > 0) {
        // 1. Update the CURRENT item with the FIRST selection
        const firstSelection = selections[0]
        atualizarQuantidade(selectedItemIndex.value, firstSelection.quantity)
        const item = store.value.itens[selectedItemIndex.value]
        item.local_estoque_selecionado = firstSelection.local

        // 2. If there are MORE selections, ADD new items for them
        if (selections.length > 1) {
            const produtoBase = item.produto
            const tabelaBase = item.tabela_preco_selecionada
            const precoBase = item.preco_unitario

            for (let i = 1; i < selections.length; i++) {
                const sel = selections[i]
                adicionarItem(produtoBase, {
                    quantidade: sel.quantity,
                    local: sel.local,
                    tabela: tabelaBase,
                    preco: precoBase // Keep same unit price
                })
            }
        }
    }
    showStockModal.value = false
}

const handlePriceSelect = (priceInfo: any) => {
    if (selectedItemIndex.value >= 0) {
        // Update both price and selected table name
        const item = store.value.itens[selectedItemIndex.value]
        item.tabela_preco_selecionada = priceInfo.tabela
        atualizarPreco(selectedItemIndex.value, priceInfo.preco)
    }
    showPriceModal.value = false
}

const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
}
</script>

<template>
    <div class="card sales-cart">
        <h2 class="card-title">Itens da Venda</h2>
        
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Produto</th>
                        <th width="100">Qtd</th>
                        <th>Tabela</th>
                        <th width="120">Unitário</th>
                        <th width="120">Total</th>
                        <th width="50"></th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-if="store.itens.length === 0">
                        <td colspan="6" class="empty-msg">Nenhum item adicionado.</td>
                    </tr>
                    <tr v-for="(item, index) in store.itens" :key="index">
                        <td>
                            <div class="item-name">{{ item.produto.nome }}</div>
                            <div class="item-sku">
                                {{ item.produto.sku }}
                                <span v-if="item.local_estoque_selecionado" class="badge-local">
                                    📍 {{ item.local_estoque_selecionado }}
                                </span>
                            </div>
                        </td>
                        <td>
                            <!-- Clickable Quantity Input -->
                            <div class="input-fake" 
                                :class="{ 'pending': item.quantidade === 0 }"
                                @click="openStockModal(index)">
                                {{ item.quantidade > 0 ? item.quantidade : 'Definir' }}
                                <span class="edit-icon">✏️</span>
                            </div>
                        </td>
                        <td>
                            <!-- Clickable Price Badge -->
                            <div class="badge-table clickable" 
                                :class="{ 'pending': !item.tabela_preco_selecionada }"
                                @click="openPriceModal(index)">
                                {{ item.tabela_preco_selecionada || 'Selecionar Tabela' }}
                            </div>
                        </td>
                        <td>
                            <input 
                                type="number" 
                                v-model.number="item.preco_unitario" 
                                @change="atualizarPreco(index, item.preco_unitario)"
                                step="0.01"
                                class="input-price"
                                :class="{ 'pending': item.preco_unitario === 0 }"
                            />
                        </td>
                        <td class="col-total">
                            {{ formatCurrency(item.total) }}
                        </td>
                        <td>
                            <button @click="removerItem(index)" class="btn-trash" title="Remover">
                                &times;
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="cart-summary-bar">
            <span>Itens: {{ store.itens.length }}</span>
            <span>Total: <strong>{{ formatCurrency(store.totais.subtotal) }}</strong></span>
        </div>

        <!-- Modals -->
        <ProductStockModal 
            :isOpen="showStockModal"
            :produto="currentItem?.produto"
            :filiais="[]" 
            :initialQuantity="currentItem?.quantidade || 0"
            @close="showStockModal = false"
            @save="handleStockSave"
        />

        <ProductPriceModal
            :isOpen="showPriceModal"
            :produto="currentItem?.produto"
            @close="showPriceModal = false"
            @select="handlePriceSelect"
        />
    </div>
</template>

<style scoped>
.card {
    background: white;
    padding: 1.5rem;
    border-radius: 0.75rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    flex: 1; /* Ocupa o resto da altura disponível se flex container */
    position: relative;
    z-index: 5;
}
.card-title {
    font-size: 1.1rem;
    font-weight: 600;
    margin-bottom: 1rem;
    color: #334155;
}
.table-container {
    overflow-x: auto;
}
table {
    width: 100%;
    border-collapse: collapse;
}
th {
    text-align: left;
    padding: 0.75rem;
    color: #64748b;
    font-size: 0.85rem;
    font-weight: 600;
    border-bottom: 1px solid #e2e8f0;
}
td {
    padding: 0.75rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
}
.item-name { font-weight: 500; color: #1e293b; }
.item-sku { font-size: 0.75rem; color: #94a3b8; display: flex; gap: 0.5rem; align-items: center; margin-top: 0.25rem; }

.badge-local {
    display: inline-flex;
    align-items: center;
    padding: 0.1rem 0.4rem;
    background-color: #f1f5f9;
    color: #475569;
    border-radius: 0.25rem;
    font-size: 0.7rem;
    font-weight: 600;
    border: 1px solid #e2e8f0;
}

.input-price {
    width: 100%;
    padding: 0.4rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
}

.input-fake {
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    padding: 0.4rem;
    cursor: pointer;
    background: #f8fafc;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
}
.input-fake:hover {
    border-color: #3b82f6;
    background: white;
}
.edit-icon { font-size: 0.7rem; opacity: 0.5; }

.badge-table {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    background-color: #e0f2fe;
    color: #0369a1;
    border-radius: 0.25rem;
    font-size: 0.8rem;
    font-weight: 600;
    text-transform: uppercase;
    cursor: pointer;
    transition: all 0.2s;
}
.badge-table:hover.clickable {
    background-color: #bae6fd;
    transform: translateY(-1px);
}
.badge-table.pending {
    background-color: #ffedd5;
    color: #c2410c;
    border: 1px dashed #fdba74;
}

.input-fake.pending {
    color: #c2410c;
    background-color: #ffedd5;
    border: 1px dashed #fdba74;
}

.input-price.pending {
    background-color: #fff7ed;
    border-color: #fdba74;
}

.col-total {
    font-weight: 700;
    color: #0f172a;
}
.btn-trash {
    background: none;
    border: none;
    color: #ef4444;
    font-size: 1.2rem;
    cursor: pointer;
    line-height: 1;
}
.btn-trash:hover { color: #b91c1c; }
.empty-msg {
    text-align: center;
    color: #94a3b8;
    padding: 2rem;
}
.cart-summary-bar {
    margin-top: 1rem;
    display: flex;
    justify-content: flex-end;
    gap: 1.5rem;
    padding-top: 1rem;
    border-top: 2px dashed #f1f5f9;
    color: #64748b;
}
.cart-summary-bar strong {
    color: #1e293b;
    font-size: 1.1rem;
}
</style>
