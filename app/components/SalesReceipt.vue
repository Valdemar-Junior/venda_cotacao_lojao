<script setup lang="ts">
import { type SalesItem, type Customer, type Branch } from '~/composables/useSalesStore'

interface Props {
    data: {
        orderNumber: number;
        issueDate: string;
        filial: Branch | null;
        vendedor: string;
        cliente: Customer | null;
        itens: SalesItem[];
        pagamento: {
            metodo: string;
            parcelas: number;
        };
        totais: {
            subtotal: number;
            desconto: number;
            total: number;
        };
        observacoes?: string; // Observações adicionais
        title?: string;
    }
}

const props = defineProps<Props>()

const title = computed(() => props.data.title || 'Pedido de Venda')
const isCotacao = computed(() => title.value === 'Cotação')
const operacao = computed(() => isCotacao.value ? 'Cotação' : 'Venda')

const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
}

// Helper para formatar CPF/CNPJ
const formatDoc = (doc: string) => {
    return doc || 'N/A'
}
</script>

<template>
    <div id="sales-receipt" class="receipt-container">
        <!-- Header -->
        <header class="header">
            <div class="brand">
                <img src="/logo_new.png" alt="Lojão dos Móveis" class="brand-logo" />
            </div>
            <div class="header-info">
                <h1 class="doc-title">{{ title }}</h1>
                <p v-if="!isCotacao" class="doc-subtitle">Declaração de Entrega / Retirada</p>
                <div class="meta-info">
                    <div class="meta-row">
                        <span class="meta-label">{{ isCotacao ? 'Nº COTAÇÃO:' : 'Nº LANÇAMENTO:' }}</span>
                        <span class="meta-value">{{ props.data.orderNumber }}</span>
                    </div>
                    <div class="meta-row">
                        <span class="meta-label">Data de Emissão:</span>
                        <span class="meta-value">{{ props.data.issueDate }}</span>
                    </div>
                </div>
            </div>
        </header>

        <!-- Filial e Vendedor -->
        <div class="info-grid">
            <div class="info-box">
                <h2 class="box-title">Dados da Filial</h2>
                <p class="info-highlight">{{ props.data.filial?.nome || 'Matriz' }}</p>
                <p class="info-text">{{ props.data.filial?.endereco || 'Endereço não informado' }}</p>
                <p class="info-text"><strong>CNPJ:</strong> {{ props.data.filial?.cnpj || '-' }}</p>
            </div>
            <div class="info-box">
                <h2 class="box-title">Vendedor & Operação</h2>
                <p class="info-highlight uppercase">{{ props.data.vendedor || 'Não Identificado' }}</p>
                <div class="info-row">
                    <span class="info-label">Operação:</span>
                    <span class="info-value">{{ operacao }}</span>
                </div>
            </div>
        </div>

        <!-- Cliente -->
        <section class="section-box compact">
            <h2 class="box-title">Informações do Cliente</h2>
            <div class="client-grid compact-grid">
                <div class="client-col-2">
                    <p class="info-label">Nome / Razão Social</p>
                    <p class="info-value">{{ props.data.cliente?.nome || 'Consumidor Final' }}</p>
                </div>
                <div>
                    <p class="info-label">CPF / CNPJ</p>
                    <p class="info-value">{{ formatDoc(props.data.cliente?.cpf || '') }}</p>
                </div>
                <div class="client-col-2">
                    <p class="info-label">Endereço Completo</p>
                    <p class="info-value small">
                        {{ props.data.cliente ? 
                           `${props.data.cliente.logradouro || props.data.cliente.endereco}, ${props.data.cliente.numero || 'S/N'} - ${props.data.cliente.bairro || ''} - ${props.data.cliente.cidade || ''}/${props.data.cliente.estado || ''} - CEP: ${props.data.cliente.cep || ''}` 
                           : 'Endereço não cadastrado' 
                        }}
                    </p>
                </div>
                <div>
                    <p class="info-label">Contatos</p>
                    <p class="info-value">{{ props.data.cliente?.telefone || '-' }}</p>
                </div>
            </div>
        </section>

        <!-- Itens -->
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th class="col-code">Código</th>
                        <th class="col-desc">Descrição do Produto</th>
                        <th class="col-center">Qtde.</th>
                        <th class="col-right">Valor R$</th>
                        <th class="col-center">Entrega</th>
                        <th class="col-center">Tabela</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(item, idx) in props.data.itens" :key="idx">
                        <td class="col-code mono">{{ item.produto.sku || item.produto.id }}</td>
                        <td>
                            <div class="prod-desc">
                                <span class="prod-name">{{ item.produto.nome }}</span>
                                <span class="prod-sub">{{ item.produto.referencia || '-' }}</span>
                            </div>
                        </td>
                        <td class="col-center bold">{{ item.quantidade }}</td>
                        <td class="col-right bold">{{ formatCurrency(item.preco_unitario) }}</td>
                        <td class="col-center bold text-green">Sim</td> <!-- Assumindo Sim para MVP -->
                        <td class="col-center small">{{ item.tabela_preco_selecionada }}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Pagamento e Totais -->
        <div class="footer-grid">
            <div class="payment-box">
                <h3 class="box-title">Forma de Pagamento</h3>
                <div class="payment-detail">
                    <p class="payment-method">{{ props.data.pagamento.metodo }}</p>
                    <p class="payment-installments">Parcelas: <strong>{{ props.data.pagamento.parcelas }}x</strong></p>
                </div>
            </div>
            <div class="totals-box">
                <div class="total-row">
                    <span>Subtotal:</span>
                    <span>{{ formatCurrency(props.data.totais.subtotal) }}</span>
                </div>
                <div class="total-row">
                    <span>Desconto:</span>
                    <span>{{ formatCurrency(props.data.totais.desconto) }}</span>
                </div>
                <div class="total-row main-total">
                    <span class="total-label">TOTAL</span>
                    <span class="total-value">{{ formatCurrency(props.data.totais.total) }}</span>
                </div>
            </div>
        </div>

        <!-- Assinaturas -->
        <div class="signatures">
            <div class="sign-box">
                <div class="sign-line"></div>
                <p>Ass. Cliente</p>
            </div>
            <div class="sign-box">
                <div class="sign-line"></div>
                <p>Ass. Loja</p>
            </div>
            <div class="sign-box">
                <div class="sign-line"></div>
                <p>Ass. Entrega</p>
            </div>
        </div>
        
        <!-- Observações -->
         <div v-if="props.data.observacoes" class="obs-box">
            <p><strong>Observações:</strong> {{ props.data.observacoes }}</p>
         </div>
    </div>
</template>

<style scoped>
/* Reset básico para garantir visual no PDF */
.receipt-container {
    width: 210mm; /* A4 width */
    min-height: 297mm; /* A4 height */
    padding: 10mm;
    background: white;
    font-family: 'Inter', sans-serif;
    color: #1f2937;
    box-sizing: border-box;
    position: absolute;
    top: -9999px; /* Escondido da tela */
    left: -9999px;
}

/* Header */
.header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 2rem;
}

.brand {
    display: flex;
    flex-direction: column;
}
.brand-logo {
    height: 60px; /* Ajuste conforme necessário */
    object-fit: contain;
}

.header-info {
    text-align: right;
}
.doc-title {
    font-size: 1.5rem;
    font-weight: 700;
    text-transform: uppercase;
    color: #1f2937;
    margin: 0;
}
.doc-subtitle {
    font-size: 0.75rem;
    color: #6b7280;
    font-weight: 500;
    margin: 0;
}
.meta-info {
    margin-top: 0.5rem;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.25rem;
}
.meta-row {
    display: flex;
    gap: 0.5rem;
    font-size: 0.7rem;
}
.meta-label {
    text-transform: uppercase;
    font-weight: 700;
    color: #9ca3af;
}
.meta-value {
    font-weight: 700;
    color: #111827;
}

/* Info Grid */
.info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    margin-bottom: 2rem;
}
.info-box {
    padding: 1rem;
    border-radius: 0.75rem;
    border: 1px solid #f3f4f6;
    background: #f9fafb;
}
.box-title {
    font-size: 0.6rem;
    font-weight: 700;
    color: #9ca3af;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    margin-bottom: 0.5rem;
}
.info-highlight {
    font-size: 0.8rem;
    font-weight: 700;
    color: #e11d48; /* rose-600 */
    margin-bottom: 0.25rem;
}
.info-text {
    font-size: 0.7rem;
    color: #4b5563;
    line-height: 1.2;
}
.uppercase { text-transform: uppercase; }

/* Section Box (Client) */
.section-box {
    padding: 1rem;
    border-radius: 0.75rem;
    border: 2px solid #f9fafb; /* gray-50 */
    margin-bottom: 1rem;
}
.section-box.compact {
    padding: 0.75rem 1rem;
    margin-bottom: 1rem;
}
.client-grid {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 0.5rem 1.5rem;
}
.client-grid.compact-grid {
    gap: 0.25rem 1rem;
}
.client-col-2 {
    grid-column: span 2;
}
.info-label {
    font-size: 0.6rem;
    font-weight: 700;
    color: #d1d5db; /* gray-300 */
    text-transform: uppercase;
    margin-bottom: 0.25rem;
}
.info-value {
    font-size: 0.8rem;
    font-weight: 700;
    color: #111827;
}
.info-value.small {
    font-size: 0.75rem;
    color: #374151;
}

/* Table */
.table-container {
    margin-bottom: 2rem;
    border-radius: 0.75rem;
    border: 1px solid #f3f4f6;
    overflow: hidden;
}
table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
}
thead tr {
    background: #e11d48; /* rose-600 */
    color: white;
}
th {
    padding: 0.75rem 1rem;
    font-size: 0.6rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
}
td {
    padding: 1rem;
    border-bottom: 1px solid #f3f4f6;
    vertical-align: top;
    font-size: 0.7rem;
}
.col-code { width: 10%; }
.col-desc { width: 40%; }
.col-center { text-align: center; }
.col-right { text-align: right; }
.mono { font-family: monospace; color: #9ca3af; }
.prod-desc { display: flex; flex-direction: column; }
.prod-name { font-weight: 700; color: #111827; margin-bottom: 0.25rem; font-size: 0.75rem; }
.prod-sub { font-size: 0.6rem; color: #9ca3af; text-transform: uppercase; }
.bold { font-weight: 700; color: #374151; }
.text-green { color: #16a34a; }
.small { font-size: 0.65rem; }

/* Footer Grid */
.footer-grid {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 3rem;
}
.payment-box {
    width: 45%;
}
.payment-detail {
    background: #f9fafb;
    border: 1px solid #f3f4f6;
    padding: 1rem;
    border-radius: 0.75rem;
}
.payment-method {
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    color: #111827;
    margin-bottom: 0.25rem;
}
.payment-installments {
    font-size: 0.7rem;
    color: #4b5563;
}

.totals-box {
    width: 35%;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}
.total-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.8rem;
    color: #6b7280;
    font-weight: 500;
}
.total-row.main-total {
    margin-top: 0.5rem;
    padding-top: 1rem;
    border-top: 1px solid #f3f4f6;
    align-items: baseline;
}
.total-label {
    font-size: 0.9rem;
    font-weight: 700;
    text-transform: uppercase;
    color: #111827;
}
.total-value {
    font-size: 1.5rem;
    font-weight: 900;
    color: #e11d48; /* rose-600 */
}

/* Signatures */
.signatures {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 3rem;
    margin-top: 4rem;
}
.sign-box {
    text-align: center;
}
.sign-line {
    border-top: 1px solid #9ca3af;
    margin-bottom: 0.5rem;
}
.sign-box p {
    font-size: 0.65rem;
    font-weight: 700;
    text-transform: uppercase;
    color: #111827;
}

.obs-box {
    margin-top: 2rem;
    padding: 1rem;
    border: 1px dashed #d1d5db;
    font-size: 0.7rem;
    color: #4b5563;
}
</style>
