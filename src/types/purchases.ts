import { PeriodPreset } from '@/types/finance';

export type PurchaseStatusFilter = 'abertos' | 'a_pagar' | 'atrasados' | 'pagos';
export type PurchaseSearchType = 'all' | 'order_number' | 'product' | 'seller' | 'client';

export interface PurchaseSummary {
  pedidosAbertos: number;
  valorAbertos: number;
  pedidosAPagar: number;
  valorAPagar: number;
  pedidosAtrasados: number;
  valorAtrasados: number;
  pedidosPagos: number;
  valorPagos: number;
}

export interface PurchasePeriodFilter {
  preset?: PeriodPreset;
  startDate?: string | null;
  endDate?: string | null;
  label?: string;
}

export interface PurchaseOrderItem {
  itemOrdem?: number;
  codigo?: number;
  ordem?: number;
  produtoId: number;
  produtoCodigo?: string | null;
  produtoImagemUrl?: string | null;
  descricao: string;
  quantidade: number;
  unidade?: string;
  unidadeMedida?: string;
  precoUnitario: number;
  valorUnitario?: number;
  desconto?: number;
  valorTotal: number;
  total?: number;
}

export interface PurchaseOrderParcela {
  parcelaId: string | number;
  numeroParcela: number;
  vencimento: string;
  valor: number;
  valorPago?: number | null;
  dataPagamento?: string | null;
  status: 'Pago' | 'Vencido' | 'A Vencer';
  linhaDigitavel?: string | null;
  codigoBarras?: string | null;
}

export interface PurchaseOrder {
  id?: string;
  ordem: number;
  clienteId: number;
  clienteNome: string;
  empresaNome?: string;
  dataOrdem?: string | null;
  status: string;
  vendedorNome?: string | null;
  condicaoPagamentoNome?: string | null;
  especieNome?: string | null;
  valorProdutos: number;
  valorTotal: number;
  itens: PurchaseOrderItem[];
  parcelas?: PurchaseOrderParcela[];
}

export interface PurchasesPagedResponse {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  items: PurchaseOrder[];
}

export interface PurchasesListParams {
  accountId?: string;
  scopeIds?: (string | number)[];
  statusFilter: PurchaseStatusFilter;
  searchQuery?: string;
  searchType?: PurchaseSearchType;
  periodFilter?: PurchasePeriodFilter;
  page?: number;
  pageSize?: number;
}
