<script setup lang="ts">
import { useSalesStore, type Branch } from '~/composables/useSalesStore'

const store = useSalesStore()
const client = useSupabaseClient()

const { data: lojas } = await useAsyncData<Branch[]>('lojas', async () => {
    const { data } = await client.from('lojas').select('*')
    return data as Branch[]
})

const user = useSupabaseUser()
const router = useRouter()

const handleLogout = async () => {
    await client.auth.signOut()
    router.push('/login')
}

definePageMeta({
    layout: 'default'
})
</script>

<template>
    <div class="sales-page">
        <div class="container">
<!-- ... (rest of template) ... -->


            <div class="top-bar">
                <div class="user-info">
                    <span class="user-welcome">Olá, {{ user?.email }}</span>
                </div>
                <div class="actions">
                    <NuxtLink to="/vendas/history" class="history-link">
                        📜 Histórico
                    </NuxtLink>
                    <button @click="handleLogout" class="logout-btn">
                        Sair
                    </button>
                </div>
            </div>

            <!-- Header / Operation Selector -->
            <header class="sales-header">
                <h1 class="page-title">Nova Operação</h1>
                <div class="operation-selector">
                    <button 
                        :class="['op-btn', { active: store.tipoOperacao === 'VENDA_RAPIDA' }]"
                        @click="store.tipoOperacao = 'VENDA_RAPIDA'"
                    >
                        Venda Rápida
                    </button>
                    <button 
                        :class="['op-btn', { active: store.tipoOperacao === 'VENDA_ENTREGA' }]"
                        @click="store.tipoOperacao = 'VENDA_ENTREGA'"
                    >
                        Venda Entrega
                    </button>
                    <button 
                        :class="['op-btn', 'quote', { active: store.tipoOperacao === 'COTACAO' }]"
                        @click="store.tipoOperacao = 'COTACAO'"
                    >
                        Cotação
                    </button>
                </div>
            </header>

            <!-- Sales Info Bar (Vendedor / Filial) -->
            <div class="sales-info-bar">
                <div class="field">
                    <label>Vendedor</label>
                    <input 
                        v-model="store.vendedor" 
                        placeholder="Nome do vendedor" 
                        class="input-sales"
                    />
                </div>
                <div class="field">
                    <label>Filial</label>
                    <select v-model="store.filial" class="input-sales">
                        <option :value="null" disabled>Selecione a Filial</option>
                        <option v-for="loja in lojas" :key="loja.id" :value="loja">
                            {{ loja.nome }}
                        </option>
                    </select>
                </div>
            </div>
    
            <div class="sales-content">
                <!-- Left Column: Customer, Products & Cart -->
                <div class="left-col">
                    <SalesCustomer />
                    <SalesProducts />
                    <SalesCart />
                </div>
    
                <!-- Right Column: Summary & Payment -->
                <div class="right-col">
                    <SalesFooter />
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.sales-page {
    background-color: #f1f5f9;
    min-height: 100vh;
    font-family: 'Inter', sans-serif;
    display: flex;
    justify-content: center;
}

.container {
    width: 100%;
    max-width: 1600px;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
}

.sales-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
}

.page-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: #1e293b;
    margin: 0;
}

.operation-selector {
    display: flex;
    gap: 0.5rem;
    background: #e2e8f0;
    padding: 0.25rem;
    border-radius: 0.5rem;
}

.op-btn {
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 0.25rem;
    font-weight: 600;
    cursor: pointer;
    background: transparent;
    color: #64748b;
    transition: all 0.2s;
}

.op-btn.active {
    background: white;
    color: #0f172a;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.op-btn.quote.active {
    background: #f59e0b; /* Amber for quote */
    color: white;
}

.sales-content {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: 1.5rem;
    height: calc(100vh - 120px);
}

.sales-info-bar {
    display: flex;
    gap: 1.5rem;
    margin-bottom: 1.5rem;
    background: white;
    padding: 1rem;
    border-radius: 0.5rem;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}

.field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex: 1;
}

.field label {
    font-size: 0.85rem;
    color: #64748b;
    font-weight: 600;
}

.input-sales {
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    font-size: 1rem;
    width: 100%;
}

.left-col, .right-col {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

/* Top Bar */
.top-bar {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 1rem;
    padding: 0.5rem 0;
    margin-bottom: 0.5rem;
    border-bottom: 1px solid #e5e7eb;
}

.user-welcome {
    font-size: 0.9rem;
    color: #4b5563;
    font-weight: 500;
}

.logout-btn {
    background: none;
    border: 1px solid #d1d5db;
    padding: 0.25rem 0.75rem;
    border-radius: 0.375rem;
    font-size: 0.8rem;
    color: #ef4444; /* red-500 */
    cursor: pointer;
    transition: all 0.2s;
}

.actions {
    display: flex;
    gap: 1rem;
    align-items: center;
}

.history-link {
    text-decoration: none;
    color: #4b5563;
    font-size: 0.9rem;
    font-weight: 500;
    padding: 0.25rem 0.5rem;
    border-radius: 0.375rem;
    transition: background 0.2s;
}

.history-link:hover {
    background: #f1f5f9;
    color: #1e293b;
}

.logout-btn:hover {
    background: #fef2f2;
    border-color: #ef4444;
}
</style>
