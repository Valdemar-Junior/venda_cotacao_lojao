<script setup lang="ts">
import { useSalesStore, useSalesActions } from '~/composables/useSalesStore'

const store = useSalesStore()
const { removerItem, atualizarQuantidade, atualizarPreco } = useSalesActions()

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
                            <div class="item-sku">{{ item.produto.sku }}</div>
                        </td>
                        <td>
                            <input 
                                type="number" 
                                v-model.number="item.quantidade" 
                                @change="atualizarQuantidade(index, item.quantidade)"
                                min="1"
                                class="input-qtd"
                            />
                        </td>
                        <td>
                            <div class="badge-table">
                                {{ item.tabela_preco_selecionada }}
                            </div>
                        </td>
                        <td>
                            <input 
                                type="number" 
                                v-model.number="item.preco_unitario" 
                                @change="atualizarPreco(index, item.preco_unitario)"
                                step="0.01"
                                class="input-price"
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
    </div>
</template>

<style scoped>
.card {
    background: white;
    padding: 1.5rem;
    border-radius: 0.75rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    flex: 1; /* Ocupa o resto da altura disponível se flex container */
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
.item-sku { font-size: 0.75rem; color: #94a3b8; }

input[type=number] {
    width: 100%;
    padding: 0.4rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
}
.select-table {
    width: 100%;
    padding: 0.4rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    background: white;
}
.badge-table {
    display: inline-block;
    padding: 0.25rem 0.5rem;
    background-color: #e0f2fe;
    color: #0369a1;
    border-radius: 0.25rem;
    font-size: 0.8rem;
    font-weight: 600;
    text-transform: uppercase;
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
