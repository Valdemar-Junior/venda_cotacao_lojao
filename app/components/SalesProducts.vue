<script setup lang="ts">
import { useSalesActions } from '~/composables/useSalesStore'
import { useErpService } from '~/services/erp'
import ProductStockModal from './ProductStockModal.vue'
import ProductPriceModal from './ProductPriceModal.vue'

const { adicionarItem } = useSalesActions()
const erp = useErpService()

const thermoBusca = ref('')
const loading = ref(false)
const resultados = ref<any[]>([])
const activeIndex = ref(-1)

// Modals State
const showStockModal = ref(false)
const showPriceModal = ref(false)
const selectedProductForModal = ref<any>(null)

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

const abrirModalEstoque = (prod: any, event: Event) => {
    event.stopPropagation() // Prevent row selection
    selectedProductForModal.value = prod
    showStockModal.value = true
}

const abrirModalPreco = (prod: any, event: Event) => {
    event.stopPropagation() // Prevent row selection
    selectedProductForModal.value = prod
    showPriceModal.value = true
}

const selecionarPreco = (precoInfo: any) => {
    if (!selectedProductForModal.value) return

    const produtoFinal = {
        id: selectedProductForModal.value.id,
        nome: selectedProductForModal.value.nome,
        sku: selectedProductForModal.value.sku,
        referencia: selectedProductForModal.value.referencia,
        marca: selectedProductForModal.value.marca,
        preco: precoInfo.preco,
        tabela_preco: precoInfo.tabela,
        estoque: selectedProductForModal.value.estoque,
        precos: selectedProductForModal.value.precos
    }

    adicionarItem(produtoFinal)
    resetSearch()
}

// Default selection (picks first price or lowest?)
// Changed per user request: Add with 0 quantity and empty table/price
const selecionarProdutoDireto = (prod: any) => {
    // Pass essential product info, but init as "pending"
    const produtoFinal = {
        id: prod.id,
        nome: prod.nome,
        sku: prod.sku,
        referencia: prod.referencia,
        marca: prod.marca,
        preco: 0, // Pending
        tabela_preco: '', // Pending
        estoque: prod.estoque,
        precos: prod.precos
    }
    
    adicionarItem(produtoFinal, {
        quantidade: 0,
        preco: 0,
        tabela: ''
    })
    resetSearch()
}

const resetSearch = () => {
    thermoBusca.value = ''
    resultados.value = []
    activeIndex.value = -1
    showStockModal.value = false
    showPriceModal.value = false
    selectedProductForModal.value = null
}

// Navegação teclado
const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
        if (activeIndex.value < resultados.value.length - 1) activeIndex.value++
    } else if (e.key === 'ArrowUp') {
        if (activeIndex.value > 0) activeIndex.value--
    } else if (e.key === 'Enter') {
        if (activeIndex.value >= 0 && resultados.value[activeIndex.value]) {
            selecionarProdutoDireto(resultados.value[activeIndex.value])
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
        </div>

        <!-- Dropdown de Resultados -->
        <ul v-if="resultados.length > 0" class="results-list">
            <li 
                v-for="(prod, index) in resultados" 
                :key="index"
                :class="{ active: index === activeIndex }"
                @click="selecionarProdutoDireto(prod)"
                @mouseover="activeIndex = index"
            >
                <div class="prod-name-simple">
                    {{ prod.nome }}
                </div>
            </li>
        </ul>

        <!-- Modals -->
        <ProductStockModal 
            :isOpen="showStockModal"
            :produto="selectedProductForModal"
            :filiais="[]" 
            @close="showStockModal = false"
        />

        <ProductPriceModal
            :isOpen="showPriceModal"
            :produto="selectedProductForModal"
            @close="showPriceModal = false"
            @select="selecionarPreco"
        />
    </div>
</template>

<style scoped>
.card {
    background: white;
    padding: 1.5rem;
    border-radius: 0.75rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    position: relative;
    z-index: 10; /* Ensure modals overlay correctly relative to page if needed */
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
    max-height: 300px;
    overflow-y: auto;
    background: white;
    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
    position: absolute; /* Floating dropdown */
    width: calc(100% - 3rem);
    z-index: 20;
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

.prod-name-simple {
    font-size: 0.95rem;
    color: #1e293b;
    font-weight: 500;
}
</style>
