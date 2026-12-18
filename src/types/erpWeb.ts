export interface ErpWebLoginRequest {
  identifier?: string;
  email?: string;
  password: string;
}

export type ErpWebPortalRole = 'admin' | 'client';

export interface ErpWebUserDto {
  id: string;
  codigo?: string | null;
  email: string;
  username?: string | null;
  document?: string | null;
  fullName: string;
  activeRole?: ErpWebPortalRole;
  availableRoles?: ErpWebPortalRole[];
  preferredRole?: ErpWebPortalRole | null;
  globalRoles?: string[];
  primeiroAcesso?: boolean;
  trocaObrigatoria?: boolean;
}

export interface ErpWebRoleSelectionPreviewDto {
  fullName: string;
  email: string;
  username?: string | null;
  customerName?: string | null;
  customerCode?: string | null;
  customerDocument?: string | null;
}

export interface ErpWebRoleSelectionRequiredResponse {
  requiresRoleSelection: true;
  roleSelectionToken: string;
  availableRoles: ErpWebPortalRole[];
  userPreview: ErpWebRoleSelectionPreviewDto;
}

export interface ErpWebCompanyDto {
  companyId: string;
  name: string;
  tradeName?: string | null;
  document?: string | null;
  profile?: string | null;
  status?: string | null;
  code?: string | null;
  type?: 'client' | 'company';
}

export interface ErpWebLoginResponse {
  requiresRoleSelection?: false;
  accessToken: string;
  refreshToken: string;
  user: ErpWebUserDto;
  companies: ErpWebCompanyDto[];
  activeCompanyId?: string | null;
}

export interface ErpWebAdminClientDto {
  id: string;
  codigo: string | number;
  nome: string;
  nomeFantasia?: string | null;
  cpfCnpj?: string | null;
  cnpjCpf?: string | null;
  email?: string | null;
  telefone?: string | null;
  cidade?: string | null;
  uf?: string | null;
  ativo: boolean;
  portalAtivo: boolean;
  portalPrimeiroAcesso: boolean;
  portalBloqueado: boolean;
  portalUltimoAcesso: string | null;
  temPerfilAdmin?: boolean;
}

export interface ErpWebAdminClientsPagedDto {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  items: ErpWebAdminClientDto[];
}

export interface ErpWebAdminClientsSummaryDto {
  total: number;
  active: number;
  inactive: number;
  blocked: number;
}

export interface ErpWebAdminUserDto {
  id: string;
  login: string;
  nome: string;
  email?: string | null;
  document?: string | null;
  perfil: string;
  ativo: boolean;
  primeiroAcesso: boolean;
  ultimoAcesso?: string | null;
  criadoEm: string;
  temPerfilCliente?: boolean;
  clienteVinculadoId?: string | null;
  clienteVinculadoCodigo?: string | null;
  clienteVinculadoNome?: string | null;
}

export type ErpWebConflictReason =
  | 'EXACT_MATCH'
  | 'SAME_CPF_DIFFERENT_EMAIL'
  | 'SAME_EMAIL_CPF_CNPJ';

export type ErpWebBlockingConflictCode =
  | 'USERNAME_ALREADY_EXISTS'
  | 'DUPLICATE_ADMIN'
  | 'CUSTOMER_ALREADY_LINKED_TO_OTHER'
  | 'AMBIGUOUS_CONFLICT'
  | 'DISTINCT_CPF_SAME_EMAIL';

export interface ErpWebConflictExistingAccount {
  id: string;
  fullName: string;
  email: string | null;
  document: string | null;
  accountDocument: string | null;
  username: string | null;
  isAdmin: boolean;
  isAdminActive: boolean;
  hasClientLink: boolean;
  isClientActive: boolean;
  hasActivePassword: boolean;
  hasPasswordSet: boolean;
  customerId: string | null;
  customerCode: string | null;
  customerName: string | null;
}

export type ErpWebConflictAnalysisResponse =
  | { status: 'none' }
  | {
      status: 'blocking';
      code: ErpWebBlockingConflictCode;
      message: string;
      existingAccount?: ErpWebConflictExistingAccount;
    }
  | {
      status: 'requires_confirmation';
      reason: ErpWebConflictReason;
      message: string;
      existingAccount: ErpWebConflictExistingAccount;
      canPreservePassword: boolean;
    };

export interface ErpWebUnifyPayload {
  targetUserId: string;
  confirm: boolean;
  emailResolution?: 'keep_existing' | 'use_new';
}

export interface ErpWebClientProvisionPayload {
  mode?: 'invite_email' | 'temp_password';
  temporaryPassword?: string;
  emailOverride?: string;
  unify?: ErpWebUnifyPayload;
}

export interface ErpWebClientProvisionResponse {
  client: ErpWebAdminClientDto;
  inviteSentTo?: string;
  temporaryPasswordApplied?: boolean;
  temporaryPassword?: string;
  linkedExistingUser?: boolean;
  passwordPreserved?: boolean;
}

export interface ErpWebAuthConfigResponse {
  emailRecoveryEnabled: boolean;
}

export interface ErpWebAdminResetPasswordResponse {
  success: boolean;
  temporaryPassword?: string;
  isGenerated?: boolean;
}

export interface ErpWebAttachmentDto {
  id: string;
  nome: string;
  data?: string | null;
  tipo?: string | null;
  size?: string | null;
  tamanho?: string | null;
  tamanhoBytes?: number | null;
  contentType?: string | null;
}

export interface ErpWebReceivableItemDto {
  id: string;
  companyId: string;
  customerId: string;
  saleId?: string | null;
  salePaymentTermId?: string | null;
  amount: number;
  dueDate: string;
  status: 'Pending' | 'Overdue' | 'Settled' | 'Cancelled' | string;
  description?: string | null;
  formattedNumber?: string | null;
  createdAtUtc?: string;
  settledAtUtc?: string | null;
  cancelledAtUtc?: string | null;
  diasAtraso?: number | null;
  clienteNome?: string | null;
  clienteCodigo?: string | null;
  clienteDocumento?: string | null;
  empresaCodigo?: string | null;
  empresaNome?: string | null;
  parcelaAtual: number;
  totalParcelas: number;
  nota?: string | null;
  pedido?: string | null;
  sellerName?: string | null;
  sellerCode?: string | null;
  tipoCobranca?: number | null;
  motivoCancelamento?: string | null;
  canceladoPor?: string | null;
  contaBancariaId?: string | null;
  banco?: string | null;
  agencia?: string | null;
  conta?: string | null;
  multaPercentual?: number;
  jurosMoraPercentualAoMes?: number;
  jurosDiarioPercentual?: number;
  desconto?: number;
  acrescimo?: number;
  multa?: number;
  juros?: number;
  totalAtualizado?: number;
  valorRecebido?: number | null;
  situacaoBoleto?: string | null;
  boletoNossoNumero?: string | null;
  boletoCodigoBarras?: string | null;
  boletoLinhaDigitavel?: string | null;
  boletoPagoEmUtc?: string | null;
  anexos?: ErpWebAttachmentDto[];
}

export interface ErpWebChargeDto {
  id: string;
  accountsReceivableId: string;
  type?: number;
  status?: number;
  externalId?: string | null;
  txId?: string | null;
  barcode?: string | null;
  digitableLine?: string | null;
  ourNumber?: string | null;
  ourNumberFormatted?: string | null;
  seuNumero?: string | null;
  documentNumber?: string | null;
  agency?: string | null;
  account?: string | null;
  beneficiaryCode?: string | null;
  wallet?: string | null;
  dueDate?: string | null;
  nominalAmount?: number | null;
  instructions?: string | null;
  paymentLimitDate?: string | null;
  beneficiaryName?: string | null;
  beneficiaryDocument?: string | null;
  beneficiaryAddress?: string | null;
  beneficiaryCityState?: string | null;
  finalBeneficiaryName?: string | null;
  externalUrl?: string | null;
  pixCopyPaste?: string | null;
  pixQrCodeDataUrl?: string | null;
  hasQrCode?: boolean;
  hasPdf?: boolean;
}

export interface ErpWebTotaisFiltroDto {
  valorAberto: number;
  valorBaixado: number;
  valorCancelado: number;
  valorVencido: number;
  valorAVencer: number;
  totalGeral: number;
  totalAtualizado: number;
}

export interface ErpWebAccountsReceivableResponse {
  pagina: number;
  porPagina: number;
  total: number;
  paginas: number;
  totaisPagina?: {
    valorAberto: number;
    valorBaixado: number;
    valorCancelado: number;
  };
  totaisFiltro?: ErpWebTotaisFiltroDto;
  items: ErpWebReceivableItemDto[];
}

export interface ErpWebReceivablesQueryParams {
  pagina?: number;
  porPagina?: number;
  status?: string;
  situacao?: string;
  empresaId?: string;
  clienteId?: string;
  vendaId?: string;
  vencimentoDe?: string;
  vencimentoAte?: string;
  busca?: string;
  ordenarPor?: string;
  sellerId?: string;
  tipoCobranca?: number;
  contaBancariaId?: string;
  periodoTipo?: string;
}

export interface ErpWebOrderDto {
  id: string;
  numero?: number | string | null;
  ano?: number | null;
  identificador?: string | null;
  tipo?: string | null;
  status?: string | null;
  clienteId?: string | null;
  clienteCodigo?: string | null;
  clienteDocumento?: string | null;
  clienteNome?: string | null;
  clienteNomeFantasia?: string | null;
  vendedorNome?: string | null;
  empresaId?: string | null;
  empresaNome?: string | null;
  valorTotalGeral?: number | null;
  valorTotal?: number | null;
  createdAtUtc?: string | null;
  updatedAtUtc?: string | null;
  criadoEmUtc?: string | null;
  totalItens?: number | null;
  totalParcelas?: number | null;
  items?: {
    produtoId?: string | number | null;
    codigo?: string | null;
    descricao?: string | null;
    nome?: string | null;
    quantidade?: number | null;
    unidade?: string | null;
    precoUnitario?: number | null;
    valorTotal?: number | null;
    desconto?: number | null;
  }[];
}

export interface ErpWebOrdersResponse {
  pagina: number;
  porPagina: number;
  total: number;
  paginas: number;
  items: ErpWebOrderDto[];
}

export interface ErpWebOrdersQueryParams {
  pagina?: number;
  porPagina?: number;
  tipo?: string;
  status?: string;
  ano?: number;
  numeroDe?: number;
  numeroAte?: number;
  clienteId?: string;
  criadoDeUtc?: string;
  criadoAteUtc?: string;
  ordenarPor?: string;
}

export interface ErpWebSaleItemDto {
  linha?: number;
  empresaId?: string;
  empresaNome?: string | null;
  produtoId?: string | number | null;
  produtoCodigo?: string | null;
  produtoReferencia?: string | null;
  produtoDescricao?: string | null;
  produtoUnidade?: string | null;
  produtoImagemUrl?: string | null;
  quantidade?: number | null;
  valorUnitario?: number | null;
  desconto?: number | null;
  valorTotal?: number | null;
  total?: number | null;
}

export interface ErpWebSaleDto {
  id: string;
  tipo?: string | null;
  status?: string | null;
  empresaId?: string | null;
  empresaNome?: string | null;
  clienteId?: string | null;
  clienteCodigo?: string | null;
  clienteDocumento?: string | null;
  clienteNome?: string | null;
  clienteNomeFantasia?: string | null;
  vendedorNome?: string | null;
  orcamentoPedidoId?: string | null;
  orcamentoPedidoVinculadoId?: string | null;
  serie?: string | null;
  ano?: number | null;
  numero?: number | string | null;
  identificador?: string | null;
  valorTotalGeral?: number | null;
  valores?: {
    totalBase?: number;
    totalDescontos?: number;
    totalAcrescimos?: number;
    totalLiquido?: number;
    totalImpostos?: number;
    totalGeral?: number;
  } | null;
  createdAtUtc?: string | null;
  dataCriacaoUtc?: string | null;
  issuedAtUtc?: string | null;
  dataEmissaoUtc?: string | null;
  totalItens?: number | null;
  totalParcelas?: number | null;
  itens?: ErpWebSaleItemDto[];
}

export interface ErpWebSalesResponse {
  pagina: number;
  porPagina: number;
  total: number;
  paginas: number;
  items: ErpWebSaleDto[];
}

export interface ErpWebSalesQueryParams {
  pagina?: number;
  porPagina?: number;
  status?: string;
  empresaId?: string;
  serie?: string;
  ano?: number;
  numeroDe?: number;
  numeroAte?: number;
  clienteId?: string;
  orcamentoPedidoId?: string;
  criadoDeUtc?: string;
  criadoAteUtc?: string;
  ordenarPor?: string;
}

export interface ErpWebCustomerAddressDto {
  padrao?: boolean;
  apelido?: string | null;
  cep?: string | null;
  endereco?: string | null;
  bairro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  cidadeUf?: string | null;
}

export interface ErpWebCustomerDto {
  id: string;
  codigo?: string | null;
  razaoSocial: string;
  nomeFantasia?: string | null;
  tipo?: string | null;
  documento?: string | null;
  rgIe?: string | null;
  contribuinteIsento?: boolean;
  regimeTributario?: string | null;
  cidade?: string | null;
  estado?: string | null;
  telefone?: string | null;
  celular?: string | null;
  email?: string | null;
  status?: string | null;
  empresaIds?: string[];
  enderecos?: ErpWebCustomerAddressDto[];
}

export interface ErpWebCustomersResponse {
  pagina: number;
  porPagina: number;
  total: number;
  paginas: number;
  items: ErpWebCustomerDto[];
}

export interface ErpWebGroupMemberDto {
  id?: string;
  codigo?: string | number | null;
  razaoSocial?: string;
  nomeFantasia?: string;
  nome?: string;
  documento?: string | null;
  cpfCnpj?: string | null;
  cidade?: string | null;
  estado?: string | null;
  uf?: string | null;
}

export interface ErpWebGroupDto {
  id: string | number;
  codigo?: string | number | null;
  nome: string;
  descricao?: string | null;
  totalClientes?: number;
  totalMembers?: number;
  clientes?: ErpWebGroupMemberDto[];
  members?: ErpWebGroupMemberDto[];
  items?: ErpWebGroupMemberDto[];
}

export interface ErpWebGroupsResponse {
  pagina?: number;
  porPagina?: number;
  total?: number;
  paginas?: number;
  items?: ErpWebGroupDto[];
}
