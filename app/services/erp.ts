
// URLs reais do n8n
const N8N_BASE_URL = 'https://n8n.lojaodosmoveis.shop/webhook'
const WEBHOOK_CLIENTE = `${N8N_BASE_URL}/pega-cliente` // POST { cpf: "..." }
const WEBHOOK_PRODUTO = `${N8N_BASE_URL}/pega-produto` // GET ?q=...
const WEBHOOK_PEDIDO = `${N8N_BASE_URL}/pedido`   // POST { ...payload }

export const useErpService = () => {

    // Buscar Cliente por CPF
    const buscarClientePorCpf = async (cpf: string) => {
        try {
            console.log(`Buscando cliente CPF: ${cpf} em ${WEBHOOK_CLIENTE}`)

            // O retorno agora é um array
            const response: any = await $fetch(WEBHOOK_CLIENTE, {
                method: 'POST',
                body: { cpf },
                headers: {
                    'Content-Type': 'application/json'
                }
            })

            console.log('Resposta Cliente:', response)

            const clienteData = Array.isArray(response) ? response[0] : response

            // Mapeia resposta do n8n para interface interna Customer
            if (clienteData && (clienteData.id_cliente || clienteData.codigo_cliente)) {
                return {
                    data: {
                        id: clienteData.id_cliente,
                        codigo_cliente: clienteData.codigo_cliente,
                        nome: clienteData.nome_cliente,
                        cpf: clienteData.cpf_cnpj,
                        telefone: clienteData.telefone,
                        email: clienteData.email,
                        logradouro: clienteData.logradouro,
                        numero: clienteData.numero,
                        endereco: `${clienteData.logradouro}, ${clienteData.numero}`,
                        bairro: clienteData.bairro,
                        cidade: clienteData.cidade,
                        estado: clienteData.uf,
                        cep: clienteData.cep,
                        data_nascimento: clienteData.data_nascimento
                    },
                    error: null
                }
            }

            return { data: null, error: 'Cliente não encontrado.' }
        } catch (e) {
            console.error(e)
            return { data: null, error: 'Erro ao conectar com o servidor.' }
        }
    }

    // Buscar Produto por termo (Nome, SKU, EAN)
    const buscarProdutos = async (termo: string) => {
        try {
            console.log(`Buscando produtos: ${termo} em ${WEBHOOK_PRODUTO}`)
            const response: any = await $fetch(`${WEBHOOK_PRODUTO}?q=${termo}`)

            let listaProdutosRaw: any[] = []

            // Normalização da resposta
            if (Array.isArray(response)) {
                listaProdutosRaw = response
            } else if (response && (response.id_produto || response.codigo_produto)) {
                listaProdutosRaw = [response]
            } else if (response && typeof response === 'object') {
                listaProdutosRaw = Object.values(response)
            }

            if (listaProdutosRaw.length === 0) return { data: [], error: null }

            // Agrupamento por ID do produto
            const produtosMap = new Map<number, any>()

            listaProdutosRaw.forEach((p: any) => {
                const id = p.id_produto
                if (!produtosMap.has(id)) {
                    // Parse estoque
                    let estoque: any[] = []
                    if (p.estoque_por_local) {
                        estoque = p.estoque_por_local.split('|').map((part: string) => {
                            const [local, qtd] = part.split(':').map(s => s.trim())
                            return {
                                local: local,
                                quantidade: parseFloat(qtd) || 0
                            }
                        })
                    }

                    produtosMap.set(id, {
                        id: p.id_produto,
                        nome: p.nome_produto,
                        sku: p.codigo_produto,
                        referencia: p.referencia_fornecedor,
                        marca: p.marca,
                        grupo: p.grupo,
                        estoque: estoque,
                        precos: []  // Lista de tabelas de preço
                    })
                }

                // Adiciona opção de preço
                const produto = produtosMap.get(id)
                produto.precos.push({
                    tabela: p.nome_tabela_preco || 'Padrão',
                    preco: parseFloat(p.valor_venda),
                    // Se a API retornar validade futuramente, adicionar aqui
                })
            })

            // Converte Map para Array
            const listaAgrupada = Array.from(produtosMap.values())

            return {
                data: listaAgrupada,
                error: null
            }

        } catch (e) {
            console.error(e)
            return { data: [], error: 'Erro ao buscar produtos' }
        }
    }

    // Enviar Pedido / Salvar Cotação
    const enviarPedido = async (payload: any) => {
        console.log('Salvando pedido no Supabase:', payload)
        const client = useSupabaseClient()

        try {
            // 1. Determina o tipo (VENDA ou COTACAO)
            const tipoRegistro = payload.tipo === 'COTACAO' ? 'COTACAO' : 'VENDA'

            // 2. Insere na tabela pedidos
            // @ts-ignore
            const { data: pedido, error: erroPedido } = await client
                .from('pedidos')
                .insert({
                    tipo: tipoRegistro,
                    cliente_nome: payload.cliente?.nome || 'Consumidor Final',
                    cliente_cpf: payload.cliente?.cpf || null,
                    cliente_json: payload.cliente,
                    vendedor: payload.vendedor,
                    id_filial: payload.filial?.id || null,
                    total: payload.totais.total,
                    subtotal: payload.totais.subtotal,
                    desconto: payload.totais.desconto,
                    pagamento_metodo: payload.pagamento.metodo,
                    pagamento_parcelas: payload.pagamento.parcelas,
                    pagamento_json: payload.pagamento,
                    observacoes: payload.observacoes, // Added
                    status: 'FINALIZADO'
                } as any)
                .select()
                .single() as any

            if (erroPedido) throw erroPedido

            // 3. Insere itens
            if (payload.itens.length > 0) {
                const itensParaInserir = payload.itens.map((item: any) => ({
                    id_pedido: pedido.id,
                    id_produto_erp: item.produto.id,
                    nome_produto: item.produto.nome,
                    sku: item.produto.sku,
                    quantidade: item.quantidade,
                    preco_unitario: item.preco_unitario,
                    total: item.total,
                    tabela_preco: item.tabela_preco_selecionada
                }))

                const { error: erroItens } = await client
                    .from('pedido_itens')
                    .insert(itensParaInserir as any)

                if (erroItens) throw erroItens
            }

            // Retorna sucesso com o número gerado (sequence)
            return {
                success: true,
                id_pedido: pedido.numero, // O número sequencial (1, 2, 3...)
                message: `${tipoRegistro === 'COTACAO' ? 'Cotação salva' : 'Venda realizada'} com sucesso!`,
                error: null
            }

        } catch (e: any) {
            console.error('Erro ao salvar pedido:', e)
            return {
                success: false,
                id_pedido: 0,
                message: '',
                error: e.message || 'Erro desconhecido ao salvar.'
            }
        }
    }

    // Cadastrar Cliente (Se necessário enviar para ERP)
    const cadastrarCliente = async (dadosCliente: any) => {
        console.log('Cadastrando cliente no ERP (Mock):', dadosCliente)
        await new Promise(resolve => setTimeout(resolve, 1000))
        return { success: true, id_cliente: 999 }
    }

    return {
        buscarClientePorCpf,
        buscarProdutos,
        enviarPedido,
        cadastrarCliente
    }
}
