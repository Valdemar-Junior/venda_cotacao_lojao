
export interface Product {
    id: string | number;
    nome: string;
    sku: string;
    referencia?: string;
    preco: number;
    tabela_preco: string;
    estoque?: any[];
    precos?: any[];
}

export interface SalesItem {
    produto: Product;
    quantidade: number;
    preco_unitario: number;
    total: number;
    tabela_preco_selecionada: string;
    local_estoque_selecionado?: string;
    ajuste_manual: boolean;
}

export interface Customer {
    id?: string | number;
    codigo_cliente?: string;
    nome: string;
    cpf: string;
    telefone: string;
    email?: string; // Adicionado para completude
    logradouro?: string;
    numero?: string;
    endereco: string; // Mantido para compatibilidade, mas o form pode usar logradouro/numero
    bairro: string;
    cidade: string;
    estado: string;
    cep: string;
    data_nascimento?: string;
}

export interface Branch {
    id: number;
    nome: string;
    razao_social: string;
    cnpj: string;
    endereco: string;
}

export const useSalesStore = () => {
    return useState('sales', () => ({
        tipoOperacao: 'VENDA_RAPIDA' as 'VENDA_RAPIDA' | 'VENDA_ENTREGA' | 'COTACAO',
        vendedor: '',
        filial: null as Branch | null,
        cliente: null as Customer | null,
        itens: [] as SalesItem[],
        pagamento: {
            metodo: 'DINHEIRO', // DINHEIRO, PIX, DEBITO, CREDITO, BOLETO
            parcelas: 1,
            valor_parcela: 0
        },
        totais: {
            subtotal: 0,
            desconto: 0,
            total: 0
        }
    }))
}

export const useSalesActions = () => {
    const store = useSalesStore()

    const adicionarItem = (produto: Product) => {
        const itemExistente = store.value.itens.find(i =>
            i.produto.id === produto.id &&
            i.tabela_preco_selecionada === produto.tabela_preco &&
            i.local_estoque_selecionado === (produto.estoque?.[0]?.local || undefined) // Simple default logic or undefined
        )

        // Wait, the produto passed to adicionarItem might NOT have a selected local yet?
        // Usually it comes from "search" which doesn't pick local.
        // So we match items that have NO local or default local?
        // Let's rely on exact match. If new product has no local, it matches existing item with no local.

        const localASerAdicionado = produto.estoque && produto.estoque.length === 1 ? produto.estoque[0].local : undefined;
        // Actually, let's keep it simple. If I add from search, it has no local.
        // So I match with line that has no local.

        const match = store.value.itens.find(i =>
            i.produto.id === produto.id &&
            i.tabela_preco_selecionada === produto.tabela_preco &&
            i.local_estoque_selecionado === localASerAdicionado
        )

        if (match) {
            match.quantidade++
            recalcularTotais()
        } else {
            store.value.itens.push({
                produto,
                quantidade: 1,
                preco_unitario: produto.preco,
                total: produto.preco,
                tabela_preco_selecionada: produto.tabela_preco,
                local_estoque_selecionado: localASerAdicionado,
                ajuste_manual: false
            })
            recalcularTotais()
        }
    }

    const removerItem = (index: number) => {
        store.value.itens.splice(index, 1)
        recalcularTotais()
    }

    const atualizarQuantidade = (index: number, novaQtd: number) => {
        if (novaQtd <= 0) return
        if (store.value.itens[index]) {
            store.value.itens[index].quantidade = novaQtd
            store.value.itens[index].total = store.value.itens[index].preco_unitario * novaQtd
            recalcularTotais()
        }
    }

    const atualizarPreco = (index: number, novoPreco: number) => {
        if (store.value.itens[index]) {
            store.value.itens[index].preco_unitario = novoPreco
            store.value.itens[index].total = novoPreco * store.value.itens[index].quantidade
            store.value.itens[index].ajuste_manual = true
            recalcularTotais()
        }
    }

    const recalcularTotais = () => {
        store.value.totais.subtotal = store.value.itens.reduce((acc, item) => acc + item.total, 0)
        store.value.totais.total = store.value.totais.subtotal - store.value.totais.desconto

        // Atualiza valor da parcela se necessário
        if (store.value.pagamento.metodo === 'CREDITO') {
            store.value.pagamento.valor_parcela = store.value.totais.total / store.value.pagamento.parcelas
        }
    }

    const setCliente = (cliente: Customer) => {
        store.value.cliente = cliente
    }

    const setTipoOperacao = (tipo: 'VENDA_RAPIDA' | 'VENDA_ENTREGA' | 'COTACAO') => {
        store.value.tipoOperacao = tipo
    }

    const resetarVenda = () => {
        store.value.cliente = null
        store.value.itens = []
        store.value.tipoOperacao = 'VENDA_RAPIDA'
        store.value.pagamento = { metodo: 'DINHEIRO', parcelas: 1, valor_parcela: 0 }
        store.value.totais = { subtotal: 0, desconto: 0, total: 0 }
        // Não resetar vendedor e filial propositalmente para manter sessão
    }

    return {
        adicionarItem,
        removerItem,
        atualizarQuantidade,
        atualizarPreco,
        recalcularTotais,
        setCliente,
        setTipoOperacao,
        resetarVenda
    }
}
