import { PurchaseOrderItem } from '@/types/purchases';

export interface DetailsCustomer {
  code: string;
  name: string;
  document: string;
}

export interface DetailsOrderRef {
  orderNumber: string;
  orderDate?: string | null;
  type?: 'order' | 'invoice';
  detailsUrl?: string;
}

export interface DetailsSalesRep {
  code: string;
  name: string;
}

export interface DetailsHeader {
  customer: DetailsCustomer;
  order: DetailsOrderRef;
  salesRepresentative: DetailsSalesRep;
  issueDate: string;
}

export interface DetailsFinancialSummary {
  originalAmount: number;
  historicalAmount?: number | null;
  penaltyAmount?: number | null;
  interestAmount?: number | null;
  additionalAmount?: number | null;
  discountAmount?: number | null;
  receivedTotal?: number | null;
}

export interface DetailsInstallmentData {
  id: string;
  company: {
    code: string;
    legalName: string;
    name?: string;
    document?: string;
  };
  invoice: {
    number?: string | null;
    status: 'issued' | 'pending';
    url?: string;
  };
  dueDate: string;
  issueDate?: string | null;
  situation: string;
  bank: string;
  ourNumber: string;
  ourNumberUrl?: string;
  installmentNumber: string;
  species: string;
  barcode: string;
  pixQrCode: string;
  pixCopyPaste: string;
  paymentDate?: string | null;
  paymentMethod?: string | null;
  settledBy?: string | null;
  parcelaResidualId?: number | null;
  parcelaOrigemId?: number | null;
  historicalAmount?: number | null;
  financialSummary: DetailsFinancialSummary;
}

export interface LinkedCompanySummary {
  companyId: string;
  companyName: string;
  totalAmount: number;
  installmentCount: number;
  invoices: string[];
  condition: string;
}

export interface LinkedOrderSummary {
  totalAmount: number;
  totalInstallments: number;
  paymentCondition: string;
  hasMultipleCompanies: boolean;
  companies: LinkedCompanySummary[];
}

export interface LinkedInstallmentItem {
  id: string;
  installment: string;
  dueDate: string;
  amount: number;
  originalAmount?: number;
  historicalAmount?: number | null;
  parcelaResidualId?: number | null;
  parcelaOrigemId?: number | null;
  penaltyAmount?: number | null;
  interestAmount?: number | null;
  totalAmount?: number;
  paidAmount?: number | null;
  paymentDate?: string | null;
  paymentMethod?: string | null;
  status: 'upcoming' | 'overdue' | 'paid';
  company?: {
    id: string;
    name: string;
    legalName?: string;
  };
  invoice?: {
    number?: string | null;
    status?: 'issued' | 'pending';
    url?: string;
  };
  isCurrent?: boolean;
}

export type AttachmentType = 'pdf' | 'xml' | 'spreadsheet' | 'image' | 'other';

export interface AttachmentItem {
  id: string;
  name: string;
  type: AttachmentType;
  size: string;
  url: string;
}

export interface ReceivableDetails {
  header: DetailsHeader;
  installment: DetailsInstallmentData;
  linkedInstallments: LinkedInstallmentItem[];
  linkedSummary?: LinkedOrderSummary;
  attachments: AttachmentItem[];
  orderItems?: PurchaseOrderItem[];
  orderTotals?: {
    valorProdutos?: number;
    desconto?: number;
    acrescimo?: number;
    valorTotal?: number;
  };
}
