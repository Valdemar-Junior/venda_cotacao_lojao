<script setup lang="ts">
import { useSalesActions } from '~/composables/useSalesStore'
import { useErpService } from '~/services/erp'

const { adicionarItem } = useSalesActions()
const erp = useErpService()

const thermoBusca = ref('')
const loading = ref(false)
const resultados = ref<any[]>([])
const activeIndex = ref(-1)

const buscar = async () => {
    if (thermoBusca.value.length < 3) {
        resultados.value = []
        return
    }
    
    loading.value = true
    const { data } = await erp.buscarProdutos(thermoBusca.value)
    console.log('Componente recebeu:', data)
    loading.value = false
    
    if (data) {
        resultados.value = data
    }
}

// Debounce simplificado
let timeout: any
const onInput = () => {
    clearTimeout(timeout)
    timeout = setTimeout(buscar, 300)
}

const selecionarProduto = (produto: any) => {
    adicionarItem(produto)
    thermoBusca.value = ''
    resultados.value = []
    activeIndex.value = -1
}

// Navegação teclado
const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
        if (activeIndex.value < resultados.value.length - 1) activeIndex.value++
    } else if (e.key === 'ArrowUp') {
        if (activeIndex.value > 0) activeIndex.value--
    } else if (e.key === 'Enter') {
        if (activeIndex.value >= 0 && resultados.value[activeIndex.value]) {
            selecionarProduto(resultados.value[activeIndex.value])
        }
    }
}
</script>

<template>
    <div class="card sales-products">
        <h2 class="card-title">Produtos</h2>
        
        <div class="search-container">
            <div class="input-wrapper">
                <input 
                    v-model="thermoBusca" 
                    @input="onInput"
                    @keydown="onKeydown"
                    placeholder="Pesquise por Nome, SKU ou Cód. Barras..." 
                    class="search-input"
                />
                <button @click="buscar" :disabled="loading" class="btn-search">
                    🔍 {{ loading ? '...' : 'Buscar' }}
                </button>
            </div>
            <!-- Spinner removed as it's now in the button text or handled differently -->
        </div>

        <!-- Dropdown de Resultados -->
        <ul v-if="resultados.length > 0" class="results-list">
            <li 
                v-for="(prod, index) in resultados" 
                :key="index"
                :class="{ active: index === activeIndex }"
                @click="selecionarProduto(prod)"
                @mouseover="activeIndex = index"
            >
                <div class="prod-info">
                    <strong>{{ prod.nome }}</strong>
                    <div class="meta-info">
                        <span class="sku">Cód: {{ prod.sku }} | {{ prod.marca }}</span>
                        <span class="table-badge">{{ prod.tabela_preco }}</span>
                    </div>
                </div>
                <div class="prod-price">
                    R$ {{ prod.preco.toFixed(2) }}
                </div>
            </li>
        </ul>
    </div>
</template>

<style scoped>
.card {
    background: white;
    padding: 1.5rem;
    border-radius: 0.75rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    position: relative; /* Para o dropdown absoluto se precisar */
}
.card-title {
    font-size: 1.1rem;
    font-weight: 600;
    margin-bottom: 1rem;
    color: #334155;
}
.search-container {
    margin-bottom: 0.5rem;
}
.input-wrapper {
    display: flex;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}
.search-input {
    flex: 1;
    padding: 0.8rem;
    border: 1px solid #cbd5e1;
    border-right: none;
    border-radius: 0.5rem 0 0 0.5rem;
    outline: none;
    font-size: 1rem;
}
.search-input:focus {
    border-color: #3b82f6;
    z-index: 1;
}
.btn-search {
    background: #0f172a;
    color: white;
    border: none;
    padding: 0 1.5rem;
    border-radius: 0 0.5rem 0.5rem 0;
    font-weight: 600;
    cursor: pointer;
    min-width: 100px;
}
.btn-search:disabled {
    opacity: 0.7;
    cursor: not-allowed;
}
.results-list {
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 0;
    border: 1px solid #e2e8f0;
    border-radius: 0.5rem;
    max-height: 200px;
    overflow-y: auto;
    background: white;
    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
}
.results-list li {
    padding: 0.75rem;
    border-bottom: 1px solid #f1f5f9;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.results-list li:hover, .results-list li.active {
    background: #f8fafc;
}
.prod-info {
    display: flex;
    flex-direction: column;
}
.sku {
    font-size: 0.8rem;
    color: #64748b;
}
.prod-price {
    font-weight: 700;
    color: #0f172a;
}
.meta-info {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin-top: 0.2rem;
}
.table-badge {
    background: #e2e8f0;
    color: #475569;
    font-size: 0.7rem;
    padding: 0.1rem 0.3rem;
    border-radius: 0.2rem;
    font-weight: 600;
}
@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
</style>
