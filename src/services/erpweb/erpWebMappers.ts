import {
  ErpWebLoginResponse,
  ErpWebReceivableItemDto,
  ErpWebTotaisFiltroDto,
  ErpWebOrderDto,
  ErpWebSaleDto,
  ErpWebChargeDto,
  ErpWebCustomerDto,
  ErpWebGroupDto,
  ErpWebGroupMemberDto,
} from '@/types/erpWeb';
import { UserProfile, ClientAccount } from '@/types/auth';
import { ReceivableItem, FinanceSummary, ItemStatus } from '@/types/finance';
import { PurchaseOrder, PurchaseOrderItem } from '@/types/purchases';
import {
  ReceivableDetails,
  DetailsHeader,
  DetailsInstallmentData,
  AttachmentItem,
  LinkedInstallmentItem,
  LinkedOrderSummary,
} from '@/types/details';
import {
  ScopeClientItem,
  ScopeGroupItem,
  ScopeGroupMemberItem,
} from '@/types/scope';
import { getDaysDifference } from '@/utils/dateUtils';

export function mapErpWebLoginToSession(data: ErpWebLoginResponse): {
  user: UserProfile;
  accounts: ClientAccount[];
  token: string;
} {
  const mainCompany =
    data.companies.find((c) => c.companyId === data.activeCompanyId) ||
    data.companies[0];

  const resolvedRole: 'admin' | 'client' =
    data.user.activeRole ??
    (data.user.globalRoles?.includes('Admin') ? 'admin' : 'client');
  const resolvedAvailableRoles =
    data.user.availableRoles && data.user.availableRoles.length > 0
      ? data.user.availableRoles
      : [resolvedRole];

  const user: UserProfile = {
    id: data.user.id,
    name: data.user.fullName || data.user.email || data.user.username || 'Usuário',
    email: data.user.email || undefined,
    login: data.user.username || undefined,
    document: data.user.document || mainCompany?.document || undefined,
    role: resolvedRole,
    activeRole: resolvedRole,
    availableRoles: resolvedAvailableRoles,
    preferredRole: data.user.preferredRole ?? null,
    code: data.user.codigo || undefined,
    primeiroAcesso: Boolean(data.user.primeiroAcesso),
    trocaObrigatoria: Boolean(data.user.trocaObrigatoria),
  };

  const accounts: ClientAccount[] = data.companies.map((c) => ({
    id: c.companyId,
    code: c.code || undefined,
    legalName: c.name,
    tradeName: c.tradeName || c.name,
    document: c.document || '',
    type: c.type === 'client' ? 'client' : undefined,
    isMain:
      c.companyId === data.activeCompanyId ||
      (data.companies.length === 1 && c.type === 'client'),
    isDefault:
      c.companyId === data.activeCompanyId ||
      (data.companies.length === 1 && c.type === 'client'),
  }));

  return {
    user,
    accounts,
    token: data.accessToken,
  };
}

export function mapErpWebReceivableToItem(dto: ErpWebReceivableItemDto): ReceivableItem {
  const statusUpper = (dto.status || '').toUpperCase();
  const dueDateIso = dto.dueDate ? dto.dueDate.split('T')[0] : '';
  const calculatedDays = dueDateIso ? getDaysDifference(dueDateIso) : 0;
  const daysOverdue =
    dto.diasAtraso != null && dto.diasAtraso > 0 ? dto.diasAtraso : calculatedDays;

  let itemStatus: ItemStatus = 'upcoming';
  if (statusUpper === 'CANCELLED' || statusUpper === 'SETTLED' || statusUpper === 'PAID') {
    itemStatus = 'paid';
  } else if (statusUpper === 'OVERDUE' || daysOverdue > 0) {
    itemStatus = 'overdue';
  } else {
    itemStatus = 'upcoming';
  }

  const isBoletoAvailable = Boolean(
    dto.boletoLinhaDigitavel || dto.boletoCodigoBarras || dto.boletoNossoNumero
  );

  return {
    id: dto.id,
    accountId: dto.companyId,
    documentType: dto.nota ? 'invoice' : 'order',
    documentNumber: dto.nota || dto.pedido || dto.formattedNumber || dto.id,
    orderNumber: dto.pedido || '',
    company: {
      id: dto.companyId,
      name: dto.empresaNome || 'PalmasTec',
      legalName: dto.empresaNome || undefined,
    },
    invoice: {
      number: dto.nota || null,
      status: dto.nota ? 'issued' : 'pending',
    },
    boleto: {
      ourNumber: dto.boletoNossoNumero || '',
      barcode: dto.boletoCodigoBarras || dto.boletoLinhaDigitavel || '',
      bankName: dto.banco || (isBoletoAvailable ? 'Banco Inter' : undefined),
    },
    dueDate: dto.dueDate,
    installment:
      dto.totalParcelas > 1 ? `${dto.parcelaAtual} de ${dto.totalParcelas}` : '1 de 1',
    originalAmount: dto.amount,
    daysOverdue: itemStatus === 'paid' ? 0 : daysOverdue,
    penaltyAmount: dto.multa || 0,
    interestAmount: dto.juros || 0,
    additionalAmount: dto.acrescimo || 0,
    discountAmount: dto.desconto || 0,
    totalAmount: dto.totalAtualizado || dto.amount,
    status: itemStatus,
    paidAt: dto.settledAtUtc || dto.boletoPagoEmUtc || null,
    paidAmount: dto.valorRecebido || (itemStatus === 'paid' ? dto.amount : null),
    clientName: dto.clienteNome || null,
    clientDocument: dto.clienteDocumento || null,
    canPay: itemStatus !== 'paid' && statusUpper !== 'CANCELLED',
  };
}

export function mapErpWebTotaisToFinanceSummary(
  totais?: ErpWebTotaisFiltroDto,
  items: ErpWebReceivableItemDto[] = []
): FinanceSummary {
  if (totais) {
    const overdueCount = items.filter(
      (i) => (i.diasAtraso && i.diasAtraso > 0) || i.status?.toUpperCase() === 'OVERDUE'
    ).length;
    const upcomingCount = items.filter(
      (i) =>
        (!i.diasAtraso || i.diasAtraso <= 0) &&
        i.status?.toUpperCase() !== 'SETTLED' &&
        i.status?.toUpperCase() !== 'CANCELLED'
    ).length;

    const overdueAmount = totais.valorVencido || 0;
    const totalDebtAmount =
      totais.totalAtualizado ??
      totais.valorAberto ??
      Number((overdueAmount + (totais.valorAVencer || 0)).toFixed(2));
    const upcomingAmount = Math.max(
      0,
      Number((totalDebtAmount - overdueAmount).toFixed(2))
    );

    return {
      overdueAmount,
      overdueCount,
      upcomingAmount,
      upcomingCount,
      totalDebtAmount,
      totalDebtCount: overdueCount + upcomingCount,
    };
  }

  return {
    overdueAmount: 0,
    overdueCount: 0,
    upcomingAmount: 0,
    upcomingCount: 0,
    totalDebtAmount: 0,
    totalDebtCount: 0,
  };
}

export function mapTipoCobrancaToEspecie(tipo?: number | null, hasBoleto?: boolean): string {
  if (hasBoleto) return 'BOLETO';
  switch (tipo) {
    case 1:
      return 'BOLETO';
    case 2:
      return 'PIX';
    case 3:
      return 'DINHEIRO';
    case 4:
      return 'CARTÃO';
    case 5:
      return 'DUPLICATA';
    case 6:
      return 'FATURA';
    case 7:
      return 'NOTA PROMISSÓRIA';
    case 8:
      return 'CARTEIRA';
    case 9:
      return 'OUTROS';
    default:
      return 'DUPLICATA';
  }
}

export function mapErpWebReceivableToLinkedItem(
  dto: ErpWebReceivableItemDto,
  currentId?: string,
  totalInstallments?: number
): LinkedInstallmentItem {
  const statusUpper = (dto.status || '').toUpperCase();
  const dueDate = dto.dueDate;
  const dueDateIso = dueDate ? dueDate.split('T')[0] : '';
  const calculatedDays = dueDateIso ? getDaysDifference(dueDateIso) : 0;
  const daysOverdue =
    dto.diasAtraso != null && dto.diasAtraso > 0 ? dto.diasAtraso : calculatedDays;

  let status: 'upcoming' | 'overdue' | 'paid' = 'upcoming';
  if (statusUpper === 'SETTLED' || statusUpper === 'PAID') {
    status = 'paid';
  } else if (statusUpper === 'OVERDUE' || daysOverdue > 0) {
    status = 'overdue';
  }

  const hasBoleto = Boolean(
    dto.boletoNossoNumero || dto.boletoCodigoBarras || dto.boletoLinhaDigitavel
  );
  const species = mapTipoCobrancaToEspecie(dto.tipoCobranca, hasBoleto);

  const total = dto.totalParcelas || totalInstallments || 1;
  const currentNum = dto.parcelaAtual || 1;
  const installmentText = total > 1 ? `${currentNum} de ${total}` : '1 de 1';

  return {
    id: dto.id,
    installment: installmentText,
    dueDate: dueDateIso,
    amount: dto.amount,
    originalAmount: dto.amount,
    penaltyAmount: dto.multa && dto.multa > 0 ? dto.multa : null,
    interestAmount: dto.juros && dto.juros > 0 ? dto.juros : null,
    totalAmount: dto.totalAtualizado || dto.amount,
    paidAmount: dto.valorRecebido || (status === 'paid' ? dto.amount : null),
    paymentDate: dto.settledAtUtc
      ? dto.settledAtUtc.split('T')[0]
      : dto.boletoPagoEmUtc
      ? dto.boletoPagoEmUtc.split('T')[0]
      : null,
    paymentMethod: dto.banco || (hasBoleto ? 'BOLETO BANCÁRIO' : species),
    status,
    company: {
      id: dto.companyId || '1',
      name: dto.empresaNome || 'PalmasTec',
      legalName: dto.empresaNome || 'PALMAS TEC DISTRIBUIDORA LTDA',
    },
    invoice: {
      number: dto.nota || null,
      status: dto.nota ? 'issued' : 'pending',
      url: dto.nota ? `/api/reports/commercial-invoice/${dto.id}` : undefined,
    },
    isCurrent: currentId ? String(dto.id) === String(currentId) : false,
  };
}

export function mapErpWebReceivableToDetails(
  dto: ErpWebReceivableItemDto,
  linkedListDto?: ErpWebReceivableItemDto[],
  extraInfo?: {
    orderItems?: PurchaseOrderItem[];
    orderTotals?: {
      valorProdutos?: number;
      desconto?: number;
      acrescimo?: number;
      valorTotal?: number;
    };
    charge?: ErpWebChargeDto | null;
  }
): ReceivableDetails {
  const statusUpper = (dto.status || '').toUpperCase();
  const dueDate = dto.dueDate;
  const dueDateIso = dueDate ? dueDate.split('T')[0] : '';
  const calculatedDays = dueDateIso ? getDaysDifference(dueDateIso) : 0;
  const daysOverdue =
    dto.diasAtraso != null && dto.diasAtraso > 0 ? dto.diasAtraso : calculatedDays;

  let situation = 'ABERTA';
  if (statusUpper === 'SETTLED' || statusUpper === 'PAID') {
    situation = 'PAGA';
  } else if (statusUpper === 'OVERDUE' || daysOverdue > 0) {
    situation = 'VENCIDA';
  } else if (statusUpper === 'CANCELLED') {
    situation = 'CANCELADA';
  }

  const header: DetailsHeader = {
    customer: {
      code: dto.clienteCodigo || dto.customerId,
      name: dto.clienteNome || 'Cliente',
      document: dto.clienteDocumento || '',
    },
    order: {
      orderNumber: dto.pedido || dto.formattedNumber || dto.id,
      orderDate: dto.createdAtUtc ? dto.createdAtUtc.split('T')[0] : null,
      type: dto.nota ? 'invoice' : 'order',
    },
    salesRepresentative: {
      code: dto.sellerCode || '',
      name: dto.sellerName || 'Vendedor',
    },
    issueDate: dto.createdAtUtc ? dto.createdAtUtc.split('T')[0] : dueDate,
  };

  const hasBoleto = Boolean(
    dto.boletoNossoNumero || dto.boletoCodigoBarras || dto.boletoLinhaDigitavel
  );
  const species = mapTipoCobrancaToEspecie(dto.tipoCobranca, hasBoleto);

  const installment: DetailsInstallmentData = {
    id: dto.id,
    company: {
      code: dto.empresaCodigo || '1',
      legalName: dto.empresaNome || 'PALMAS TEC DISTRIBUIDORA LTDA',
      name: dto.empresaNome || 'PalmasTec',
      document: '11.882.936/0001-00',
    },
    invoice: {
      number: dto.nota || null,
      status: dto.nota ? 'issued' : 'pending',
      url: dto.nota ? `/api/reports/commercial-invoice/${dto.id}` : undefined,
    },
    dueDate,
    issueDate: dto.createdAtUtc ? dto.createdAtUtc.split('T')[0] : null,
    situation,
    bank: dto.banco || (hasBoleto ? 'BANCO INTER' : 'CARTEIRA'),
    ourNumber: dto.boletoNossoNumero || dto.formattedNumber || '',
    installmentNumber:
      dto.totalParcelas > 1 ? `${dto.parcelaAtual} de ${dto.totalParcelas}` : '1 de 1',
    species,
    barcode: dto.boletoCodigoBarras || dto.boletoLinhaDigitavel || '',
    pixQrCode: extraInfo?.charge?.pixQrCodeDataUrl || '',
    pixCopyPaste: extraInfo?.charge?.pixCopyPaste || '',
    paymentDate: dto.settledAtUtc || dto.boletoPagoEmUtc || null,
    paymentMethod: dto.banco || (hasBoleto ? 'BOLETO BANCÁRIO' : species),
    settledBy: dto.canceladoPor || null,
    financialSummary: {
      originalAmount: dto.amount,
      penaltyAmount: dto.multa || 0,
      interestAmount: dto.juros || 0,
      additionalAmount: dto.acrescimo || 0,
      discountAmount: dto.desconto || 0,
      receivedTotal: dto.valorRecebido || (situation === 'PAGA' ? dto.amount : null),
    },
  };

  const attachments: AttachmentItem[] = [];
  if (dto.boletoNossoNumero || dto.boletoLinhaDigitavel) {
    attachments.push({
      id: `att-bol-${dto.id}`,
      name: `Boleto_${dto.formattedNumber?.replace('/', '-') || dto.id}.pdf`,
      type: 'pdf',
      size: 'PDF Oficial',
      url: `/api/reports/boleto/${dto.id}`,
    });
  }
  if (dto.nota) {
    attachments.push({
      id: `att-nf-${dto.id}`,
      name: `Fatura_${dto.nota}.pdf`,
      type: 'pdf',
      size: 'PDF Oficial',
      url: `/api/reports/commercial-invoice/${dto.id}`,
    });
  }
  if (Array.isArray(dto.anexos) && dto.anexos.length > 0) {
    dto.anexos.forEach((anexo) => {
      const ext = (anexo.nome || '').split('.').pop()?.toLowerCase() || '';
      const tipoLower = (anexo.tipo || '').toLowerCase();
      const ctLower = (anexo.contentType || '').toLowerCase();

      let attType: AttachmentItem['type'] = 'other';
      if (ext === 'pdf' || tipoLower === 'pdf' || ctLower.includes('pdf')) {
        attType = 'pdf';
      } else if (
        ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext) ||
        ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(tipoLower) ||
        ctLower.startsWith('image/')
      ) {
        attType = 'image';
      } else if (ext === 'xml' || tipoLower === 'xml' || ctLower.includes('xml')) {
        attType = 'xml';
      } else if (['xlsx', 'xls', 'csv', 'ods'].includes(ext)) {
        attType = 'spreadsheet';
      }

      attachments.push({
        id: anexo.id,
        name: anexo.nome,
        type: attType,
        size: anexo.tamanho || anexo.size || '—',
        url: `/api/finance/accounts-receivable/${dto.id}/attachments/${anexo.id}`,
      });
    });
  }

  const allLinked = linkedListDto && linkedListDto.length > 0 ? [...linkedListDto] : [];
  if (!allLinked.some((item) => String(item.id) === String(dto.id))) {
    allLinked.push(dto);
  }

  allLinked.sort((a, b) => {
    const parcA = a.parcelaAtual || 0;
    const parcB = b.parcelaAtual || 0;
    if (parcA !== parcB) return parcA - parcB;
    return (a.dueDate || '').localeCompare(b.dueDate || '');
  });

  const computedTotal = Math.max(
    dto.totalParcelas || 1,
    allLinked.length,
    ...allLinked.map((item) => item.totalParcelas || item.parcelaAtual || 1)
  );

  const linkedInstallments: LinkedInstallmentItem[] = allLinked.map((item) =>
    mapErpWebReceivableToLinkedItem(item, dto.id, computedTotal)
  );

  const companyMap = new Map<
    string,
    {
      companyId: string;
      companyName: string;
      totalAmount: number;
      installmentCount: number;
      invoices: string[];
      indices: number[];
    }
  >();

  linkedInstallments.forEach((item, idx) => {
    const cId = item.company?.id || '1';
    const cName = item.company?.name || 'PalmasTec';
    if (!companyMap.has(cId)) {
      companyMap.set(cId, {
        companyId: cId,
        companyName: cName,
        totalAmount: 0,
        installmentCount: 0,
        invoices: [],
        indices: [],
      });
    }
    const entry = companyMap.get(cId)!;
    entry.totalAmount += item.totalAmount || item.amount;
    entry.installmentCount += 1;
    entry.indices.push(idx + 1);
    if (item.invoice?.number && !entry.invoices.includes(item.invoice.number)) {
      entry.invoices.push(item.invoice.number);
    }
  });

  const distinctCompanies = Array.from(companyMap.values());
  const linkedSummary: LinkedOrderSummary = {
    totalAmount: linkedInstallments.reduce(
      (sum, curr) => sum + (curr.totalAmount || curr.amount),
      0
    ),
    totalInstallments: linkedInstallments.length,
    paymentCondition: '—',
    hasMultipleCompanies: distinctCompanies.length > 1,
    companies: distinctCompanies.map((c) => ({
      companyId: c.companyId,
      companyName: c.companyName,
      totalAmount: c.totalAmount,
      installmentCount: c.installmentCount,
      invoices: c.invoices,
      condition: c.indices.map((i) => `${i * 30}`).join(', ') + ' dias',
    })),
  };

  return {
    header,
    installment,
    linkedInstallments,
    linkedSummary,
    attachments,
    orderItems: extraInfo?.orderItems,
    orderTotals: extraInfo?.orderTotals,
  };
}

export function mapErpWebOrderToPurchaseOrder(dto: ErpWebOrderDto): PurchaseOrder {
  const orderTotal = dto.valorTotalGeral ?? dto.valorTotal ?? 0;
  const orderDate = dto.createdAtUtc || dto.criadoEmUtc || null;
  const parsedClientId =
    dto.clienteCodigo && !isNaN(Number(dto.clienteCodigo))
      ? Number(dto.clienteCodigo)
      : Number(dto.clienteId) || 0;

  return {
    id: dto.id,
    ordem: Number(dto.numero) || 0,
    clienteId: parsedClientId,
    clienteNome: dto.clienteNome || '',
    empresaNome: dto.empresaNome || '',
    vendedorNome: dto.vendedorNome || null,
    dataOrdem: orderDate,
    status: dto.status || 'aberto',
    valorProdutos: orderTotal,
    valorTotal: orderTotal,
    itens: (dto.items || []).map((it, idx) => ({
      itemOrdem: idx + 1,
      produtoId: Number(it.produtoId) || idx + 1,
      produtoCodigo: it.codigo || null,
      descricao: it.descricao || it.nome || 'Produto',
      quantidade: it.quantidade || 1,
      unidadeMedida: it.unidade || 'UN',
      precoUnitario: it.precoUnitario || it.valorTotal || 0,
      valorTotal: it.valorTotal || 0,
    })),
  };
}

export function mapErpWebSaleToPurchaseOrder(dto: ErpWebSaleDto): PurchaseOrder {
  const orderTotal =
    dto.valorTotalGeral ?? dto.valores?.totalGeral ?? dto.valores?.totalLiquido ?? 0;
  const orderDate = dto.createdAtUtc || dto.dataCriacaoUtc || null;
  const parsedClientId =
    dto.clienteCodigo && !isNaN(Number(dto.clienteCodigo))
      ? Number(dto.clienteCodigo)
      : Number(dto.clienteId) || 0;

  const rawStatus = (dto.status || 'Draft').toUpperCase();
  const normalizedStatus =
    rawStatus === 'ISSUED' ||
    rawStatus === 'AUTHORIZED' ||
    rawStatus === 'FINALIZED' ||
    rawStatus === 'PAID'
      ? 'F'
      : rawStatus === 'CANCELLED' || rawStatus === 'C'
      ? 'C'
      : 'A';

  return {
    id: dto.id,
    ordem: Number(dto.numero) || 0,
    clienteId: parsedClientId,
    clienteNome: dto.clienteNome || '',
    empresaNome: dto.empresaNome || '',
    vendedorNome: dto.vendedorNome || null,
    dataOrdem: orderDate,
    status: normalizedStatus,
    valorProdutos: dto.valores?.totalBase ?? orderTotal,
    valorTotal: orderTotal,
    itens: (dto.itens || []).map((it, idx) => {
      const qty = Number(it.quantidade) || 1;
      const unit = Number(it.valorUnitario) || 0;
      const lineTotal = Number(it.valorTotal ?? it.total ?? qty * unit) || 0;
      return {
        itemOrdem: it.linha || idx + 1,
        produtoId: Number(it.produtoId) || idx + 1,
        produtoCodigo: it.produtoCodigo || undefined,
        produtoImagemUrl: it.produtoImagemUrl || null,
        descricao: it.produtoDescricao || 'Produto',
        quantidade: qty,
        unidadeMedida: it.produtoUnidade || 'UN',
        precoUnitario: unit,
        valorTotal: lineTotal,
      };
    }),
  };
}

export function mapErpWebCustomerToScopeClient(dto: ErpWebCustomerDto): ScopeClientItem {
  return {
    id: dto.id,
    codigo: dto.codigo ? (isNaN(Number(dto.codigo)) ? dto.codigo : Number(dto.codigo)) : dto.id,
    nome: dto.razaoSocial || dto.nomeFantasia || `Cliente ${dto.id}`,
    fantasia: dto.nomeFantasia,
    cpfCnpj: dto.documento,
    cnpjCpf: dto.documento,
    cidade: dto.cidade,
    uf: dto.estado,
  };
}

export function mapErpWebGroupMemberToScopeMember(
  member: ErpWebGroupMemberDto
): ScopeGroupMemberItem {
  return {
    codigo: member.codigo ?? member.id ?? '',
    nome: member.razaoSocial || member.nome || member.nomeFantasia || 'Cliente',
    fantasia: member.nomeFantasia,
    cpfCnpj: member.documento || member.cpfCnpj,
    cidade: member.cidade,
    uf: member.uf || member.estado,
  };
}

export function mapErpWebGroupToScopeGroup(dto: ErpWebGroupDto): ScopeGroupItem {
  const rawMembers = dto.clientes || dto.members || dto.items || [];
  return {
    codigo: dto.codigo ?? dto.id,
    nome: dto.nome,
    totalClientes: dto.totalClientes ?? dto.totalMembers ?? rawMembers.length,
    clientes: rawMembers.map(mapErpWebGroupMemberToScopeMember),
  };
}
