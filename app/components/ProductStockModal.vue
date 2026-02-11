<script setup lang="ts">
import { ref, watch, computed } from 'vue'

const props = defineProps<{
    isOpen: boolean
    produto: any
    filiais: any[]
    initialQuantity: number
}>()

const emit = defineEmits(['close', 'save'])

const quantities = ref<Record<string, number>>({})

// Reset/Init when opening
watch(() => props.isOpen, (newVal) => {
    if (newVal && props.produto) {
        quantities.value = {}
        // Initialize with 0 or distribute initial quantity?
        // For now, let's just let user type.
        // Or if we had location-specific data, we would load it.
        // Since we don't store allocation per location in Cart yet, start clean or 0?
        // User wants to "select by typing quantity".
    }
})

const totalSelected = computed(() => {
    return Object.values(quantities.value).reduce((a, b) => a + (b || 0), 0)
})

const save = () => {
    const total = totalSelected.value
    if (total > 0) {
        // Collect all selections
        const selections: { local: string, quantity: number }[] = []
        
        Object.entries(quantities.value).forEach(([indexStr, qty]) => {
            if (qty > 0) {
                const index = parseInt(indexStr)
                if (props.produto && props.produto.estoque && props.produto.estoque[index]) {
                    selections.push({
                        local: props.produto.estoque[index].local,
                        quantity: qty
                    })
                }
            }
        })
        
        // Se a lista estiver vazia por algum motivo mas total > 0 (fallback), não deve acontecer se lógica correta
        if (selections.length > 0) {
            emit('save', selections)
        }
    }
    emit('close')
}

const updateQtd = (localIndex: number, val: number) => {
    quantities.value[localIndex] = val
}
</script>

<template>
    <Teleport to="body">
        <div v-if="isOpen" class="modal-overlay" @click="emit('close')">
            <div class="modal-content" @click.stop>
                <div class="modal-header">
                    <h3>Quantidade por Local de Estocagem</h3>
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
                                <th>Local de Estocagem</th>
                                <th>Estoque Disponível</th>
                                <th width="120">Quantidade</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(est, index) in produto?.estoque" :key="index">
                                <td>{{ est.local }}</td>
                                <td class="text-right">{{ est.quantidade }}</td>
                                <td>
                                    <input 
                                        type="number" 
                                        min="0"
                                        class="input-qty"
                                        :value="quantities[index]" 
                                        @input="(e) => updateQtd(index, parseFloat((e.target as HTMLInputElement).value))"
                                    />
                                </td>
                            </tr>
                            <tr v-if="!produto?.estoque?.length">
                                <td colspan="3" class="text-center">Nenhuma informação de estoque disponível.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="modal-footer">
                    <div class="total-info">
                        Total Selecionado: <strong>{{ totalSelected }}</strong>
                    </div>
                    <button class="btn-primary" @click="save">Concluir</button>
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
    z-index: 9999; /* Increased Z-Index */
}

.modal-content {
    background: white;
    width: 90%;
    max-width: 800px;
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
}

.text-right {
    text-align: right;
}

.text-center {
    text-align: center;
    color: #94a3b8;
}

.input-qty {
    width: 60px;
    padding: 0.25rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    text-align: center;
}

.modal-footer {
    padding: 1rem;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.total-info {
    font-size: 1.1rem;
    color: #1e293b;
}

.btn-primary {
    background: #22c55e;
    color: white;
    border: none;
    padding: 0.5rem 1.5rem;
    border-radius: 0.25rem;
    cursor: pointer;
    font-weight: 600;
}
</style>
