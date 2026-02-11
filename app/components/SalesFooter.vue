<script setup lang="ts">
import { useSalesStore, useSalesActions } from '~/composables/useSalesStore'
import { useErpService } from '~/services/erp'
import { jsPDF } from 'jspdf'
import SalesReceipt from '~/components/SalesReceipt.vue'

const store = useSalesStore()
const { recalcularTotais, resetarVenda } = useSalesActions()
const erp = useErpService()

const loading = ref(false)

const metodosPagamento = [
    { id: 'DINHEIRO', label: 'Dinheiro' },
    { id: 'PIX', label: 'PIX' },
    { id: 'DEBITO', label: 'Débito' },
    { id: 'CREDITO', label: 'Crédito' },
    { id: 'BOLETO', label: 'Boleto' },
]

const atualizarDesconto = () => {
    recalcularTotais()
}

const atualizarParcelas = () => {
    recalcularTotais()
}

const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
}

const finalizarOperacao = async () => {
    if (store.value.itens.length === 0) {
        alert('Adicione itens à venda.')
        return
    }

    // Validação de Campos Obrigatórios
    if (!store.value.vendedor || !store.value.vendedor.trim()) {
        alert('Por favor, informe o nome do Vendedor.')
        return
    }

    if (!store.value.filial) {
        alert('Por favor, selecione a Filial.')
        return
    }

    loading.value = true

    // Monta payload
    const payload = {
        tipo: store.value.tipoOperacao,
        cliente: store.value.cliente,
        itens: store.value.itens,
        pagamento: store.value.pagamento,
        totais: store.value.totais,
        vendedor: store.value.vendedor,
        filial: store.value.filial,
        observacoes: store.value.observacoes, // Added observaçoes
        data: new Date().toISOString()
    }

    if (store.value.tipoOperacao === 'COTACAO') {
        // 1. Salva Cotação no Banco
        const { success, id_pedido, error } = await erp.enviarPedido(payload)
        
        if (success) {
            // 2. Gera PDF com o número
            gerarPdfCotacao(payload, id_pedido)
            loading.value = false
            if (confirm(`Cotação #${id_pedido} salva e gerada! Deseja limpar a tela?`)) {
                resetarVenda()
            }
        } else {
            loading.value = false
            alert(`Erro ao salvar cotação: ${error}`)
        }

    } else {
        // Venda
        const { success, id_pedido, error, message } = await erp.enviarPedido(payload)
        loading.value = false
        
        if (success) {
            await gerarPdfVenda(payload, id_pedido)
            alert(`Pedido #${id_pedido} gerado com sucesso!\n${message}`)
            resetarVenda()
        } else {
            alert(`Erro ao gerar pedido: ${error}`)
        }
    }
}

const receiptData = ref<any>(null)
const showReceipt = ref(false)

const gerarPdfVenda = async (dados: any, numeroPedido: number, titulo: string = 'Pedido de Venda') => {
    console.log('Dados para PDF:', dados)
    
    // Debug temporário para validar se os dados estão chegando
    if (!dados.filial || !dados.vendedor) {
        console.warn('Atenção: Filial ou Vendedor não preenchidos no payload.', { filial: dados.filial, vendedor: dados.vendedor })
    }

    // Prepara dados para o componente de recibo
    receiptData.value = {
        title: titulo,
        orderNumber: numeroPedido,
        issueDate: new Date().toLocaleString(),
        filial: dados.filial,
        vendedor: dados.vendedor,
        cliente: dados.cliente,
        itens: dados.itens,
        pagamento: dados.pagamento,
        totais: dados.totais,
        observacoes: dados.observacoes || store.value.observacoes // Added observaçoes
    }
    
    // Mostra o componente temporariamente para renderização
    showReceipt.value = true
    
    // Aguarda renderização do Vue
    await nextTick()
    
    const element = document.getElementById('sales-receipt')
    if (element) {
        try {
            // Importação dinâmica para evitar erro de SSR se houver
            const html2canvas = (await import('html2canvas')).default
            
            const canvas = await html2canvas(element, {
                scale: 2, // Melhor resolução
                useCORS: true,
                logging: false
             })
            
            const imgData = canvas.toDataURL('image/png')
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            })
            
            const pdfWidth = pdf.internal.pageSize.getWidth()
            const pdfHeight = pdf.internal.pageSize.getHeight()
            
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
            
            // Abre em nova aba para impressão
            const pdfBlob = pdf.output('bloburl')
            window.open(pdfBlob, '_blank')
            
        } catch (err) {
            console.error('Erro ao gerar PDF:', err)
            alert('Falha ao gerar o arquivo PDF.')
        } finally {
            showReceipt.value = false
        }
    }
}

const gerarPdfCotacao = async (dados: any, numeroCotacao: number) => {
     await gerarPdfVenda(dados, numeroCotacao, 'Cotação')
}
</script>

<template>
    <div class="card sales-footer">
        <h2 class="card-title">Pagamento & Total</h2>

        <!-- Subtotais e Descontos -->
        <div class="totals-section">
            <div class="row">
                <span>Subtotal</span>
                <span>{{ formatCurrency(store.totais.subtotal) }}</span>
            </div>
            <div class="row highlight">
                <span>Desconto (R$)</span>
                <input 
                    type="number" 
                    v-model.number="store.totais.desconto" 
                    @change="atualizarDesconto"
                    class="input-discount"
                    min="0"
                />
            </div>
            <div class="row total-final">
                <span>TOTAL</span>
                <span>{{ formatCurrency(store.totais.total) }}</span>
            </div>
        </div>

        <hr class="divider" />

        <!-- Forma de Pagamento -->
        <div class="payment-section">
            <label>Forma de Pagamento</label>
            <div class="payment-grid">
                <button 
                    v-for="metodo in metodosPagamento" 
                    :key="metodo.id"
                    :class="['btn-payment', { active: store.pagamento.metodo === metodo.id }]"
                    @click="store.pagamento.metodo = metodo.id; recalcularTotais()"
                >
                    {{ metodo.label }}
                </button>
            </div>

            <!-- Parcelamento (Só se Credito) -->
            <div v-if="store.pagamento.metodo === 'CREDITO'" class="installments-box">
                <label>Parcelas</label>
                <select v-model="store.pagamento.parcelas" @change="atualizarParcelas">
                    <option v-for="n in 12" :key="n" :value="n">
                        {{ n }}x de {{ formatCurrency(store.totais.total / n) }}
                    </option>
                </select>
            </div>
        </div>

        <div class="observations-section">
            <label>Observações</label>
            <textarea 
                v-model="store.observacoes" 
                placeholder="Observações sobre a venda..." 
                class="input-obs"
                rows="3"
            ></textarea>
        </div>

        <div class="actions">
            <button class="btn-cancel" @click="resetarVenda">Cancelar / Limpar</button>
            <button class="btn-finalize" @click="finalizarOperacao" :disabled="loading">
                <span v-if="store.tipoOperacao === 'COTACAO'">Gerar Cotação (PDF)</span>
                <span v-else>Finalizar Venda</span>
            </button>
        </div>
    </div>

    
    <!-- Componente Oculto para Impressão -->
    <div v-if="showReceipt" class="receipt-wrapper">
        <SalesReceipt :data="receiptData" />
    </div>
</template>

<style scoped>
.card {
    background: white;
    padding: 1.5rem;
    border-radius: 0.75rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}
.card-title {
    font-size: 1.1rem;
    font-weight: 600;
    margin-bottom: 1rem;
    color: #334155;
}
.totals-section {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}
.row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 1rem;
    color: #475569;
}
.row.highlight { color: #d97706; }
.row.total-final {
    font-size: 1.5rem;
    font-weight: 800;
    color: #0f172a;
    margin-top: 0.5rem;
    padding-top: 0.5rem;
    border-top: 2px solid #e2e8f0;
}
.input-discount {
    width: 100px;
    text-align: right;
    padding: 0.25rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
}
.divider {
    border: none;
    border-top: 1px solid #e2e8f0;
    margin: 1.5rem 0;
}
.payment-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
    margin-top: 0.5rem;
}
.btn-payment {
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    background: white;
    border-radius: 0.25rem;
    cursor: pointer;
    font-size: 0.9rem;
}
.btn-payment.active {
    background: #0f172a;
    color: white;
    border-color: #0f172a;
}
.installments-box {
    margin-top: 1rem;
}
.installments-box select {
    width: 100%;
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    margin-top: 0.25rem;
}

.observations-section {
    margin-top: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.observations-section label {
    font-size: 0.9rem;
    color: #475569;
    font-weight: 600;
}

.input-obs {
    width: 100%;
    padding: 0.5rem;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    font-family: inherit;
    resize: vertical;
}

.actions {
    margin-top: 2rem;
    display: flex;
    gap: 1rem;
}
.btn-cancel {
    flex: 1;
    padding: 0.75rem;
    border: 1px solid #ef4444;
    color: #ef4444;
    background: white;
    border-radius: 0.5rem;
    font-weight: 600;
    cursor: pointer;
}
.btn-finalize {
    flex: 2;
    padding: 0.75rem;
    background: #10b981; /* Emerald 500 */
    color: white;
    border: none;
    border-radius: 0.5rem;
    font-weight: 700;
    font-size: 1.1rem;
    cursor: pointer;
    transition: background 0.2s;
}
.btn-finalize:hover { background: #059669; }
.btn-finalize:disabled { background: #94a3b8; cursor: not-allowed; }
</style>
