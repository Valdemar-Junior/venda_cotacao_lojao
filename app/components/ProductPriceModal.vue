<script setup lang="ts">
defineProps<{
    isOpen: boolean
    produto: any
}>()

const emit = defineEmits(['close', 'select'])

const selectPrice = (precoOption: any) => {
    emit('select', precoOption)
}
</script>

<template>
    <Teleport to="body">
        <div v-if="isOpen" class="modal-overlay" @click="emit('close')">
            <div class="modal-content" @click.stop>
                <div class="modal-header">
                    <h3>Tabelas de Preço</h3>
                    <button class="close-btn" @click="emit('close')">×</button>
                </div>
                
                <div class="product-summary">
                    <strong>Produto:</strong> 
                    <span>{{ produto?.sku }} - {{ produto?.nome }}</span>
                </div>

                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Tabela de Preço</th>
                                <th>Preço (R$)</th>
                                <th>Ação</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(info, index) in produto?.precos" :key="index" :class="{ 'highlight': index === 0 }">
                                <td>{{ info.tabela }}</td>
                                <td class="price">R$ {{ info.preco.toFixed(2) }}</td>
                                <td class="action-col">
                                    <button class="btn-select" @click="selectPrice(info)">
                                        Selecionar
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<style scoped>
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
}

.modal-content {
    background: white;
    width: 90%;
    max-width: 700px;
    border-radius: 0.5rem;
    overflow: hidden;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.modal-header {
    background: #3b82f6;
    color: white;
    padding: 1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.modal-header h3 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 500;
}

.close-btn {
    background: none;
    border: none;
    color: white;
    font-size: 1.5rem;
    cursor: pointer;
}

.product-summary {
    padding: 1rem;
    background: #f1f5f9;
    border-bottom: 1px solid #e2e8f0;
    color: #475569;
}

.table-container {
    padding: 1rem;
}

table {
    width: 100%;
    border-collapse: collapse;
}

th {
    background: #e2e8f0;
    padding: 0.75rem;
    text-align: left;
    font-size: 0.9rem;
    color: #475569;
}

td {
    padding: 0.75rem;
    border-bottom: 1px solid #e2e8f0;
    color: #334155;
    vertical-align: middle;
}

.price {
    font-weight: 700;
    color: #0f172a;
}

.action-col {
    text-align: right;
}

.btn-select {
    background: #3b82f6;
    color: white;
    border: none;
    padding: 0.4rem 0.8rem;
    border-radius: 0.25rem;
    cursor: pointer;
    font-size: 0.85rem;
    transition: background 0.2s;
}

.btn-select:hover {
    background: #2563eb;
}

tr:hover {
    background-color: #f8fafc;
}
</style>
