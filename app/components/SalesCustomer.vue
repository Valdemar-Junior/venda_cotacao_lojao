<script setup lang="ts">
import { useSalesStore, useSalesActions } from '~/composables/useSalesStore'
import { useErpService } from '~/services/erp'

const store = useSalesStore()
const { setCliente } = useSalesActions()
const erp = useErpService()

const cpfBusca = ref('')
const loading = ref(false)
const errorMsg = ref('')
const showCadastro = ref(false)

// Dados do formulário de cadastro
const formCliente = reactive({
    nome: '',
    cpf: '',
    telefone: '',
    email: '',
    data_nascimento: '',
    cep: '',
    logradouro: '',
    numero: '',
    bairro: '',
    cidade: '',
    estado: ''
})

const formatCurrency = (val: string | number | undefined) => {
    if (!val) return 'R$ 0,00'
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val))
}

const buscarCliente = async () => {
    if (!cpfBusca.value) {
        errorMsg.value = 'Digite um CPF para buscar.'
        return
    }
    
    loading.value = true
    errorMsg.value = ''
    
    errorMsg.value = ''
    console.log('Iniciando busca do cliente...')
    
    try {
        const { data, error } = await erp.buscarClientePorCpf(cpfBusca.value)
        
        loading.value = false
        
        if (error || !data) {
            console.warn('Erro ou sem dados:', error)
            errorMsg.value = error || 'Cliente não encontrado.'
            if (confirm('Cliente não encontrado no ERP. Deseja cadastrar agora?')) {
                iniciarCadastro(cpfBusca.value)
            }
            return
        }
    
        setCliente(data)
        showCadastro.value = false
        cpfBusca.value = ''
    } catch (e) {
        console.error('Erro no componente:', e)
        errorMsg.value = 'Erro interno ao buscar.'
        loading.value = false
    }
}

const iniciarCadastro = (cpfPreenchido = '') => {
    // Reseta form
    Object.keys(formCliente).forEach(k => (formCliente as any)[k] = '')
    formCliente.cpf = cpfPreenchido
    showCadastro.value = true
    store.value.cliente = null // Limpa seleção atual
}

const cancelarCadastro = () => {
    showCadastro.value = false
    errorMsg.value = ''
}

const salvarNovoCliente = async () => {
    if (!formCliente.nome || !formCliente.cpf) {
        alert('Nome e CPF são obrigatórios.')
        return
    }

    loading.value = true
    // Monta objeto compatível com interface Customer
    const dadosParaSalvar = {
        ...formCliente,
        endereco: `${formCliente.logradouro}, ${formCliente.numero}`
    }

    const { success, id_cliente } = await erp.cadastrarCliente(dadosParaSalvar)
    
    if (success) {
        // Define o cliente na venda
        setCliente({ ...dadosParaSalvar, id: id_cliente })
        showCadastro.value = false
        errorMsg.value = ''
    }
    loading.value = false
}

const limparCliente = () => {
    store.value.cliente = null
    cpfBusca.value = ''
}
const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '-'
    // Se vier ISO (1985-12-06...), formata para PT-BR
    try {
        const date = new Date(dateString)
        return new Intl.DateTimeFormat('pt-BR').format(date)
    } catch {
        return dateString
    }
}
</script>

<template>
    <div class="card sales-customer">
        <div class="card-header">
            <h2 class="card-title">
                <span class="icon">👤</span> Cliente
            </h2>
            <button v-if="!store.cliente && !showCadastro" @click="iniciarCadastro()" class="btn-new-client">
                + Novo Cliente
            </button>
        </div>

        <!-- MODO VISUALIZAÇÃO (Cliente Selecionado) -->
        <div v-if="store.cliente" class="selected-customer">
            <div class="customer-header">
                <div class="customer-avatar">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="avatar-icon">
                        <path fill-rule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clip-rule="evenodd" />
                    </svg>
                </div>
                <div class="customer-main-info">
                    <h3>{{ store.cliente.nome }}</h3>
                    <div class="tags">
                        <span class="tag-code">Cód: {{ store.cliente.codigo_cliente || 'N/A' }}</span>
                        <span class="tag-cpf">{{ store.cliente.cpf }}</span>
                    </div>
                </div>
                <button class="btn-change" @click="limparCliente" title="Trocar Cliente">
                    🔄
                </button>
            </div>

            <div class="customer-details-grid">
                <div class="detail-item">
                    <span class="label">Telefone</span>
                    <span class="value">{{ store.cliente.telefone || '-' }}</span>
                </div>
                 <div class="detail-item">
                    <span class="label">Email</span>
                    <span class="value">{{ store.cliente.email || '-' }}</span>
                </div>
                <div class="detail-item">
                    <span class="label">Data Nasc.</span>
                    <span class="value">{{ formatDate(store.cliente.data_nascimento) }}</span>
                </div>
                <div class="detail-item full-width">
                    <span class="label">Endereço</span>
                    <span class="value">
                        {{ store.cliente.logradouro || '' }}, {{ store.cliente.numero || '' }} <br/>
                        {{ store.cliente.bairro || '' }} - {{ store.cliente.cidade }}/{{ store.cliente.estado }} <br/>
                        <span style="font-size: 0.85em; color: #64748b;">CEP: {{ store.cliente.cep || '-' }}</span>
                    </span>
                </div>
            </div>
        </div>

        <!-- MODO BUSCA -->
        <div v-else-if="!showCadastro" class="search-box">
            <div class="input-wrapper">
                <input 
                    v-model="cpfBusca" 
                    placeholder="Digite o CPF (apenas números)" 
                    @keyup.enter="buscarCliente"
                    class="input-cpf"
                />
                <button @click="buscarCliente" :disabled="loading" class="btn-search">
                    🔍 {{ loading ? 'Buscando...' : 'Buscar' }}
                </button>
            </div>
            <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>
        </div>

        <!-- MODO CADASTRO -->
        <div v-else class="new-customer-form">
            <div class="form-header">
                <h3>Novo Cadastro</h3>
                <span class="subtitle">Insira os dados completos do cliente</span>
            </div>
            
            <div class="erp-form-grid">
                <!-- Linha 1 -->
                <div class="form-group span-2">
                    <label>Nome Completo*</label>
                    <input v-model="formCliente.nome" placeholder="Ex: João da Silva" />
                </div>
                <div class="form-group">
                    <label>CPF*</label>
                    <input v-model="formCliente.cpf" placeholder="000.000.000-00" />
                </div>
                
                <!-- Linha 2 -->
                <div class="form-group">
                    <label>Data Nasc.</label>
                    <input v-model="formCliente.data_nascimento" type="date" />
                </div>
                 <div class="form-group">
                    <label>Telefone</label>
                    <input v-model="formCliente.telefone" placeholder="(00) 00000-0000" />
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input v-model="formCliente.email" placeholder="email@exemplo.com" />
                </div>

                <!-- Endereço -->
                <div class="form-group">
                    <label>CEP</label>
                    <input v-model="formCliente.cep" placeholder="00000-000" />
                </div>
                <div class="form-group span-2">
                    <label>Endereço / Logradouro</label>
                    <input v-model="formCliente.logradouro" />
                </div>
                <div class="form-group">
                    <label>Número</label>
                    <input v-model="formCliente.numero" />
                </div>
                <div class="form-group">
                    <label>Bairro</label>
                    <input v-model="formCliente.bairro" />
                </div>
                <div class="form-group">
                    <label>Cidade</label>
                    <input v-model="formCliente.cidade" />
                </div>
                <div class="form-group small">
                    <label>UF</label>
                    <input v-model="formCliente.estado" placeholder="RN" maxlength="2" />
                </div>
            </div>

            <div class="form-actions-bar">
                <button @click="cancelarCadastro" class="btn-cancel">Cancelar</button>
                <button @click="salvarNovoCliente" :disabled="loading" class="btn-save">
                    {{ loading ? 'Salvando...' : 'Salvar Cliente' }}
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.card {
    background: white;
    padding: 0; /* Header tem padding prório */
    border-radius: 0.75rem;
    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06);
    overflow: hidden;
    border: 1px solid #e2e8f0;
}

.card-header {
    background: #f8fafc;
    padding: 1rem 1.5rem;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.card-title {
    font-size: 1rem;
    font-weight: 700;
    color: #475569;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin: 0;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}
.icon { font-size: 1.2rem; }

/* Botões */
.btn-new-client {
    background: #3b82f6;
    color: white;
    border: none;
    padding: 0.4rem 0.8rem;
    border-radius: 0.375rem;
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
    transition: background 0.2s;
}
.btn-new-client:hover { background: #2563eb; }

.btn-search {
    background: #0f172a;
    color: white;
    border: none;
    padding: 0 1.5rem;
    border-radius: 0 0.5rem 0.5rem 0;
    font-weight: 600;
    cursor: pointer;
}

/* Busca */
.search-box { padding: 1.5rem; }
.input-wrapper {
    display: flex;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}
.input-cpf {
    flex: 1;
    padding: 0.8rem;
    border: 1px solid #cbd5e1;
    border-right: none;
    border-radius: 0.5rem 0 0 0.5rem;
    outline: none;
    font-size: 1rem;
}
.input-cpf:focus { border-color: #3b82f6; z-index: 1; }
.error-text { color: #ef4444; font-size: 0.85rem; margin-top: 0.75rem; font-weight: 500; }

/* Cliente Selecionado - Visual Cartão VIP */
.selected-customer { padding: 0; }
.customer-header {
    background: linear-gradient(to right, #f1f5f9, #ffffff);
    padding: 1.5rem;
    display: flex;
    align-items: center;
    gap: 1rem;
    border-bottom: 1px solid #f1f5f9;
}
.customer-avatar {
    width: 65px;
    height: 65px;
    background: #e2e8f0;
    color: #64748b;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 3px solid white;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    overflow: hidden;
}
.avatar-icon {
    width: 40px;
    height: 40px;
}
.customer-main-info { flex: 1; }
.customer-main-info h3 { margin: 0; font-size: 1.25rem; color: #1e293b; letter-spacing: -0.025em; }
.tags { display: flex; gap: 0.5rem; margin-top: 0.35rem; }
.tag-code { background: #e2e8f0; color: #475569; font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius: 0.25rem; font-weight: 600; }
.tag-cpf { background: #dbeafe; color: #1e40af; font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius: 0.25rem; font-weight: 600; }

.btn-change {
    background: white;
    border: 1px solid #cbd5e1;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #64748b;
    transition: all 0.2s;
}
.btn-change:hover { background: #f8fafc; color: #3b82f6; border-color: #3b82f6; }

.customer-details-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    padding: 1.5rem;
}
.detail-item { display: flex; flex-direction: column; }
.detail-item.full-width { grid-column: span 2; }
.detail-item .label { font-size: 0.75rem; text-transform: uppercase; color: #94a3b8; font-weight: 700; margin-bottom: 0.25rem; }
.detail-item .value { font-size: 0.95rem; color: #334155; font-weight: 500; }
.detail-item .value.highlight { color: #10b981; font-weight: 700; }

/* Formulário ERP Profissional */
.new-customer-form { padding: 1.5rem; background: #fff; }
.form-header { margin-bottom: 1.5rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.5rem; }
.form-header h3 { margin: 0; font-size: 1.1rem; color: #1e293b; }
.subtitle { font-size: 0.85rem; color: #64748b; }

.erp-form-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
}
.span-2 { grid-column: span 2; }
.small { grid-column: span 1; }

.form-group { display: flex; flex-direction: column; gap: 0.3rem; }
.form-group label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.form-group input {
    padding: 0.6rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.375rem;
    font-size: 0.9rem;
    transition: border-color 0.2s;
}
.form-group input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 2px rgba(59,130,246,0.1); }

.form-actions-bar {
    margin-top: 1.5rem;
    padding-top: 1rem;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
}
.btn-save { background: #16a34a; color: white; border: none; padding: 0.6rem 1.2rem; border-radius: 0.375rem; font-weight: 600; cursor: pointer; }
.btn-save:hover { background: #15803d; }
.btn-cancel { background: white; color: #64748b; border: 1px solid #cbd5e1; padding: 0.6rem 1.2rem; border-radius: 0.375rem; font-weight: 600; cursor: pointer; }
.btn-cancel:hover { background: #f8fafc; color: #334155; }
</style>
