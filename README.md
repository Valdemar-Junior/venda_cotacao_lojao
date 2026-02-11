# Sistema de Vendas e Cotações - Lojão dos Móveis

Sistema desenvolvido com **Nuxt 3**, **Supabase** e **Tailwind CSS** (via CSS vanilla) para gerenciamento de vendas, cotações e emissão de PDFs.

## 🚀 Como Iniciar (Setup)

Se você acabou de clonar este repositório, siga os passos abaixo para rodar o projeto:

### 1. Instalar Dependências

Abra o terminal na pasta do projeto e execute:

```bash
npm install
```

### 2. Configurar Variáveis de Ambiente (.env)

O arquivo `.env` não é enviado para o GitHub por segurança. Você precisa criar um arquivo chamado `.env` na raiz do projeto e adicionar as chaves do Supabase:

```bash
# Crie o arquivo .env e adicione:
SUPABASE_URL="Sua URL do Supabase"
SUPABASE_KEY="Sua Anon Key do Supabase"
```

> **Nota:** Se você não tiver essas chaves, solicite ao administrador do projeto ou pegue do seu painel no Supabase.

### 3. Rodar o Projeto

Após configurar o `.env`, inicie o servidor de desenvolvimento:

```bash
npm run dev
```

O sistema estará acessível em: `http://localhost:3000`

## 🛠️ Tecnologias

- **Framework:** Nuxt 3
- **Banco de Dados:** Supabase (PostgreSQL)
- **Estilização:** CSS Vanilla (com variáveis CSS)
- **PDF:** html2canvas + jspdf
- **Ícones:** Phosphor Icons e Material Design Icons (via CDN/Nuxt)

## 📄 Funcionalidades Principais

- **Venda Rápida / Entrega:** Cadastro de vendas com cálculo automático.
- **Cotação:** Geração de orçamentos sem baixa de estoque (lógica visual).
- **Emissão de PDF:**
  - Pedido de Venda (Vermelho/Padrão)
  - Cotação (Layout adaptado)
- **Integração:** Busca de produtos e clientes via Webhook (n8n/ERP).
- **Histórico:** Salvamento de pedidos no Supabase.
