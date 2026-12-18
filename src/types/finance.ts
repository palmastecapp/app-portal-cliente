export type ReceivableStatus = 'all_open' | 'overdue' | 'paid';
export type ItemStatus = 'upcoming' | 'overdue' | 'paid';
export type SearchType = 'all' | 'order_number' | 'invoice' | 'our_number';

export interface CompanyCreditor {
  id: string;
  name: string;
  legalName?: string;
  document?: string;
}

export interface InvoiceRef {
  number?: string | null;
  series?: string;
  accessKey?: string;
  issueDate?: string;
  status: 'issued' | 'pending';
  pdfUrl?: string;
  xmlUrl?: string;
}

export interface BoletoRef {
  ourNumber: string;
  barcode: string;
  bankName?: string;
  pdfUrl?: string;
  urlBoleto?: string | null;
}

export interface BoletoDetails {
  parcelaId: number | string;
  clienteId: number | string;
  clienteNome: string;
  clienteCpfCnpj?: string | null;
  clienteEndereco?: string | null;
  clienteNumero?: string | null;
  clienteBairro?: string | null;
  clienteCidade?: string | null;
  clienteUf?: string | null;
  clienteCep?: string | null;
  beneficiarioNome: string;
  beneficiarioCnpj: string;
  beneficiarioEndereco?: string | null;
  beneficiarioCidadeUf?: string | null;
  beneficiarioFinalNome?: string | null;
  bancoCodigoFebraban?: number | null;
  bancoNome?: string | null;
  agencia?: string | null;
  agenciaDv?: string | null;
  contaCorrente?: string | null;
  codigoCedente?: string | null;
  carteira?: string | null;
  carteiraSigla?: string | null;
  localPagamento?: string | null;
  nossoNumero?: string | null;
  numeroDocumento?: string | null;
  pedidoId?: number | string | null;
  faturaNumero?: string | null;
  numeroParcela: number;
  dataDocumento?: string | null;
  dataProcessamento?: string | null;
  vencimento?: string | null;
  valorNominal: number;
  valorTotal: number;
  especieDocumento: string;
  aceite: string;
  instrucoes?: string | null;
  linhaDigitavel?: string | null;
  codigoBarras?: string | null;
  urlBoleto?: string | null;
  pixCopyPaste?: string | null;
  pixQrCodeDataUrl?: string | null;
  status: string;
  desconto?: number | null;
  outrasDeducoes?: number | null;
  moraMulta?: number | null;
  outrosAcrescimos?: number | null;
  valorCobrado?: number | null;
  dataLimitePagamento?: string | null;
  usoDoBanco?: string | null;
  especieMoeda?: string | null;
  quantidadeMoeda?: string | null;
  valorMoeda?: string | null;
}

export type DocumentSourceType = 'order' | 'invoice';

export interface ReceivableItem {
  id: string;
  accountId: string;
  documentType?: DocumentSourceType;
  documentNumber?: string;
  orderNumber: string;
  company: CompanyCreditor;
  invoice: InvoiceRef;
  boleto: BoletoRef;
  dueDate: string;
  installment: string;
  originalAmount: number;
  daysOverdue: number;
  penaltyAmount: number;
  interestAmount: number;
  additionalAmount?: number;
  discountAmount?: number;
  totalAmount: number;
  status: ItemStatus;
  paidAt?: string | null;
  paidAmount?: number | null;
  paymentMethod?: string | null;
  settledBy?: string | null;
  settlementDiscount?: number | null;
  clientName?: string | null;
  clientDocument?: string | null;
  parcelaResidualId?: number | null;
  parcelaOrigemId?: number | null;
  historicalAmount?: number | null;
  canPay: boolean;
}

export interface FinanceSummary {
  overdueAmount: number;
  overdueCount: number;
  upcomingAmount: number;
  upcomingCount: number;
  totalDebtAmount: number;
  totalDebtCount: number;
}

export interface ReceivablesResponse {
  items: ReceivableItem[];
  nextCursor?: string | null;
  hasMore: boolean;
  totalCount: number;
}

export type PeriodPreset =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'next_month'
  | 'next_30_days'
  | 'last_30_days'
  | 'last_90_days'
  | 'last_180_days'
  | 'custom';

export interface PeriodFilter {
  preset: PeriodPreset;
  startDate?: string;
  endDate?: string;
}

export type SortField = 'dueDate' | 'paidAt' | 'orderNumber' | 'totalAmount' | 'originalAmount';
export type SortDirection = 'asc' | 'desc';
