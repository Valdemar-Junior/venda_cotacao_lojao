<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import SalesReceipt from '~/components/SalesReceipt.vue'
import jsPDF from 'jspdf'

const client = useSupabaseClient()
const loading = ref(true)
const pedidos = ref<any[]>([])
const showReceipt = ref(false)
const receiptData = ref<any>(null)

// Function to fetch orders
const fetchPedidos = async () => {
    loading.value = true
    const { data, error } = await client
        .from('pedidos')
        .select(`
            *,
            pedido_itens (
                *
            ),
            loja: lojas (*)
        `)
        .order('created_at', { ascending: false })
    
    if (error) {
        console.error('Erro ao buscar pedidos:', error)
    } else {
        pedidos.value = data || []
    }
    loading.value = false
}

// Function to reprint
const imprimirPedido = async (pedido: any) => {
    // Format data for Receipt using stored snapshot data
    const itensFormatados = pedido.pedido_itens.map((item: any) => ({
        produto: {
            id: item.id_produto_erp || 0,
            nome: item.nome_produto || 'Produto', // Uses stored name
            sku: item.sku || '', // Uses stored SKU
            referencia: '', // We didn't save reference in snapshot, can be empty
            preco: item.preco_unitario
        },
        quantidade: item.quantidade,
        preco_unitario: item.preco_unitario,
        tabela_preco_selecionada: item.tabela_preco || 'N/A'
    }))

    receiptData.value = {
        title: pedido.tipo === 'COTACAO' || pedido.tipo === 'Cotação' ? 'Cotação' : 'Pedido de Venda',
        orderNumber: pedido.numero,
        issueDate: new Date(pedido.created_at).toLocaleString('pt-BR'),
        filial: pedido.loja, // Joined from 'lojas' table (can be null)
        vendedor: pedido.vendedor,
        cliente: pedido.cliente_json || { nome: pedido.cliente_nome, cpf: pedido.cliente_cpf },
        itens: itensFormatados,
        pagamento: pedido.pagamento_json || { metodo: pedido.pagamento_metodo, parcelas: pedido.pagamento_parcelas },
        totais: {
            subtotal: pedido.subtotal || pedido.total, 
            desconto: pedido.desconto || 0,
            total: pedido.total
        },
        observacoes: pedido.observacoes
    }

    showReceipt.value = true
    await nextTick()

    // Generate PDF (Reusing logic)
    const element = document.getElementById('history-receipt')
    if (element) {
        try {
            const html2canvas = (await import('html2canvas')).default
            const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false })
            const imgData = canvas.toDataURL('image/png')
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
            const pdfWidth = pdf.internal.pageSize.getWidth()
            const pdfHeight = pdf.internal.pageSize.getHeight()
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
            
            const pdfBlob = pdf.output('bloburl')
            window.open(pdfBlob, '_blank')
        } catch (err) {
            console.error(err)
            alert('Erro ao gerar PDF')
        } finally {
            showReceipt.value = false
        }
    }
}

onMounted(() => {
    fetchPedidos()
})

definePageMeta({
    layout: 'default'
})
</script>

<template>
    <div class="history-page">
        <div class="container">
            <header class="header">
                <h1>Histórico de Operações</h1>
                <NuxtLink to="/vendas" class="back-btn">Voltar para Vendas</NuxtLink>
            </header>

            <div v-if="loading" class="loading">Carregando...</div>

            <div v-else class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Nº</th>
                            <th>Data</th>
                            <th>Tipo</th>
                            <th>Cliente</th>
                            <th>Vendedor</th>
                            <th>Total</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="pedido in pedidos" :key="pedido.id">
                            <td>{{ pedido.numero }}</td>
                            <td>{{ new Date(pedido.created_at).toLocaleDateString('pt-BR') }}</td>
                            <td>
                                <span :class="['badge', pedido.tipo === 'VENDA' ? 'sale' : 'quote']">
                                    {{ pedido.tipo }}
                                </span>
                            </td>
                            <td>{{ pedido.cliente_snapshot?.nome || pedido.cliente_nome || 'Consumidor Final' }}</td>
                            <td>{{ pedido.vendedor || '-' }}</td>
                            <td>{{ new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pedido.total) }}</td>
                            <td>
                                <button @click="imprimirPedido(pedido)" class="print-btn">
                                    🖨️ Imprimir
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Hidden Receipt for Printing -->
        <div v-if="showReceipt" class="receipt-wrapper">
            <SalesReceipt :data="receiptData" id="history-receipt" />
        </div>
    </div>
</template>

<style scoped>
.history-page {
    background-color: #f1f5f9;
    min-height: 100vh;
    padding: 2rem;
    font-family: 'Inter', sans-serif;
    display: flex;
    justify-content: center;
}
.container {
    width: 100%;
    max-width: 1200px;
}
.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
}
.header h1 {
    font-size: 1.5rem;
    font-weight: 700;
    color: #1e293b;
}
.back-btn {
    padding: 0.5rem 1rem;
    background: #fff;
    border: 1px solid #cbd5e1;
    border-radius: 0.25rem;
    color: #475569;
    text-decoration: none;
    font-weight: 500;
}
.table-container {
    background: white;
    border-radius: 0.5rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    overflow: hidden;
}
table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
}
th {
    background: #f8fafc;
    padding: 1rem;
    font-size: 0.85rem;
    font-weight: 600;
    color: #64748b;
    border-bottom: 1px solid #e2e8f0;
}
td {
    padding: 1rem;
    border-bottom: 1px solid #e2e8f0;
    font-size: 0.9rem;
    color: #334155;
}
.badge {
    padding: 0.25rem 0.5rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 600;
}
.badge.sale { background: #dcfce7; color: #166534; }
.badge.quote { background: #fef3c7; color: #92400e; }

.print-btn {
    background: #e0f2fe;
    color: #0369a1;
    border: none;
    padding: 0.5rem 0.75rem;
    border-radius: 0.375rem;
    cursor: pointer;
    font-weight: 500;
    transition: background 0.2s;
}
.print-btn:hover { background: #bae6fd; }

.receipt-wrapper {
    position: absolute;
    top: -9999px;
    left: -9999px;
}
</style>
