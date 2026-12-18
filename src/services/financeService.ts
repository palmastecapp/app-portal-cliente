import { erpWebService } from './erpweb/erpWebService';
import {
  mapErpWebReceivableToItem,
  mapErpWebReceivableToDetails,
} from './erpweb/erpWebMappers';
import { registerReceivableCache } from './erpweb/receivablesCache';
import { ErpWebReceivableItemDto, ErpWebReceivablesQueryParams } from '@/types/erpWeb';
import { ClientAccount } from '@/types/auth';
import {
  FinanceSummary,
  ReceivablesResponse,
  ReceivableStatus,
  PeriodFilter,
  SortField,
  SortDirection,
  ReceivableItem,
  BoletoDetails,
  SearchType,
} from '@/types/finance';
import { ReceivableDetails } from '@/types/details';
import { PurchaseOrderItem } from '@/types/purchases';
import { formatDate } from '@/utils/formatters';
import { formatDateToISO, parseISODate } from '@/utils/dateUtils';
import {
  formatDigitableLine,
  formatInterNossoNumero,
  parseFebrabanMetadata,
  resolveBarcode44,
} from '@/utils/barcodeUtils';

function addDaysToIsoDate(isoDate: string | null | undefined, days: number): string | null {
  if (!isoDate) return null;
  const clean = isoDate.split('T')[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const parsed = parseISODate(clean);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setDate(parsed.getDate() + days);
  return formatDateToISO(parsed);
}

function toTitleCasePtBr(value: string): string {
  const preps = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
  return value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word, idx) =>
      idx > 0 && preps.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}

function parseScopeIds(accountId?: string): string[] {
  if (!accountId || accountId === 'all') return [];
  return accountId
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('group:'));
}

function matchesReceivableSearchType(
  item: ReceivableItem,
  query: string,
  searchType: SearchType
): boolean {
  if (!query || searchType === 'all') return true;
  const q = query.toLowerCase();
  const qDigits = query.replace(/\D/g, '');

  const matchField = (raw?: string | null): boolean => {
    if (!raw) return false;
    if (raw.toLowerCase().includes(q)) return true;
    if (qDigits && raw.replace(/\D/g, '').includes(qDigits)) return true;
    return false;
  };

  if (searchType === 'order_number') {
    return matchField(item.orderNumber) || matchField(item.documentNumber);
  }
  if (searchType === 'invoice') {
    return matchField(item.invoice?.number);
  }
  if (searchType === 'our_number') {
    return matchField(item.boleto?.ourNumber);
  }
  return true;
}

export const financeService = {
  async getSummary(
    accountId: string = 'all',
    accounts: ClientAccount[] = []
  ): Promise<FinanceSummary> {
    try {
      const rawIds = parseScopeIds(accountId);

      const buildScopeParams = (singleId?: string): ErpWebReceivablesQueryParams => {
        const base: ErpWebReceivablesQueryParams = { pagina: 1, porPagina: 1, status: 'Open' };
        if (!singleId) return base;
        const acc = accounts.find((a) => a.id === singleId);
        if (acc?.type === 'client') {
          base.clienteId = singleId;
        } else {
          base.empresaId = singleId;
        }
        return base;
      };

      const scopes = rawIds.length > 0 ? rawIds : [undefined];

      const results = await Promise.all(
        scopes.map(async (scopeId) => {
          const base = buildScopeParams(scopeId);
          const [allOpenResp, overdueResp] = await Promise.all([
            erpWebService.getAccountsReceivable(base),
            erpWebService.getAccountsReceivable({ ...base, situacao: 'VENCIDAS' }),
          ]);
          const totalDebtAmount =
            allOpenResp.totaisFiltro?.totalAtualizado ??
            allOpenResp.totaisFiltro?.valorAberto ??
            0;
          const totalDebtCount = allOpenResp.total || 0;
          const overdueAmount =
            overdueResp.totaisFiltro?.totalAtualizado ??
            overdueResp.totaisFiltro?.valorVencido ??
            0;
          const overdueCount = overdueResp.total || 0;

          return {
            overdueAmount,
            overdueCount,
            upcomingAmount: Math.max(0, Number((totalDebtAmount - overdueAmount).toFixed(2))),
            upcomingCount: Math.max(0, totalDebtCount - overdueCount),
            totalDebtAmount,
            totalDebtCount,
          };
        })
      );

      return {
        overdueAmount: Number(results.reduce((s, r) => s + r.overdueAmount, 0).toFixed(2)),
        overdueCount: results.reduce((s, r) => s + r.overdueCount, 0),
        upcomingAmount: Number(results.reduce((s, r) => s + r.upcomingAmount, 0).toFixed(2)),
        upcomingCount: results.reduce((s, r) => s + r.upcomingCount, 0),
        totalDebtAmount: Number(results.reduce((s, r) => s + r.totalDebtAmount, 0).toFixed(2)),
        totalDebtCount: results.reduce((s, r) => s + r.totalDebtCount, 0),
      };
    } catch (err) {
      console.warn('[financeService] Falha ao obter resumo:', err);
      return {
        overdueAmount: 0,
        overdueCount: 0,
        upcomingAmount: 0,
        upcomingCount: 0,
        totalDebtAmount: 0,
        totalDebtCount: 0,
      };
    }
  },

  async getReceivables(params: {
    accountId: string;
    accounts?: ClientAccount[];
    status: ReceivableStatus;
    query?: string;
    searchType?: SearchType;
    periodFilter?: PeriodFilter;
    sortBy?: SortField;
    sortOrder?: SortDirection;
    page?: number;
    limit?: number;
  }): Promise<ReceivablesResponse> {
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? params.limit : 30;
    const accounts = params.accounts || [];
    const trimmedQuery = params.query?.trim() || '';
    const searchType: SearchType = params.searchType || 'all';

    const baseParams: ErpWebReceivablesQueryParams = {
      pagina: page,
      porPagina: limit,
      busca: trimmedQuery || undefined,
    };

    if (params.status === 'overdue') {
      baseParams.status = 'Open';
      baseParams.situacao = 'VENCIDAS';
    } else if (params.status === 'all_open') {
      baseParams.status = 'Open';
    } else if (params.status === 'paid') {
      baseParams.status = 'Settled';
    }

    if (params.periodFilter?.startDate) {
      baseParams.vencimentoDe = params.periodFilter.startDate;
    }
    if (params.periodFilter?.endDate) {
      baseParams.vencimentoAte = params.periodFilter.endDate;
    }

    if (params.sortBy) {
      const dir = params.sortOrder === 'desc' ? 'desc' : 'asc';
      if (params.sortBy === 'dueDate') {
        baseParams.ordenarPor = `vencimento_${dir}`;
      } else if (params.sortBy === 'totalAmount') {
        baseParams.ordenarPor = `valor_${dir}`;
      }
    }

    const rawIds = parseScopeIds(params.accountId);

    if (rawIds.length > 1) {
      const responses = await Promise.all(
        rawIds.map((singleId) => {
          const acc = accounts.find((a) => a.id === singleId);
          const scopedParams: ErpWebReceivablesQueryParams = {
            ...baseParams,
            pagina: 1,
            porPagina: 100,
            ...(acc?.type === 'client' ? { clienteId: singleId } : { empresaId: singleId }),
          };
          return erpWebService.getAccountsReceivable(scopedParams);
        })
      );

      const mergedItems = responses
        .flatMap((r) => r.items || [])
        .map(mapErpWebReceivableToItem);
      const uniqueMap = new Map<string, ReceivableItem>();
      mergedItems.forEach((item) => uniqueMap.set(item.id, item));
      const allMapped = Array.from(uniqueMap.values()).filter((item) =>
        matchesReceivableSearchType(item, trimmedQuery, searchType)
      );

      allMapped.sort((a, b) => {
        if (params.sortBy === 'totalAmount') {
          return params.sortOrder === 'desc'
            ? b.totalAmount - a.totalAmount
            : a.totalAmount - b.totalAmount;
        }
        const dateA = a.dueDate || '';
        const dateB = b.dueDate || '';
        return params.sortOrder === 'desc'
          ? dateB.localeCompare(dateA)
          : dateA.localeCompare(dateB);
      });

      const startIdx = (page - 1) * limit;
      const sliced = allMapped.slice(startIdx, startIdx + limit);
      registerReceivableCache(allMapped);

      return {
        items: sliced,
        totalCount: allMapped.length,
        hasMore: startIdx + limit < allMapped.length,
        nextCursor: startIdx + limit < allMapped.length ? String(page + 1) : null,
      };
    }

    if (rawIds.length === 1) {
      const singleId = rawIds[0];
      const acc = accounts.find((a) => a.id === singleId);
      if (acc?.type === 'client') {
        baseParams.clienteId = singleId;
      } else {
        baseParams.empresaId = singleId;
      }
    }

    const resp = await erpWebService.getAccountsReceivable(baseParams);
    let mappedItems = (resp.items || []).map(mapErpWebReceivableToItem);
    if (trimmedQuery && searchType !== 'all') {
      mappedItems = mappedItems.filter((item) =>
        matchesReceivableSearchType(item, trimmedQuery, searchType)
      );
    }
    registerReceivableCache(mappedItems);

    return {
      items: mappedItems,
      totalCount:
        trimmedQuery && searchType !== 'all'
          ? mappedItems.length
          : resp.total || mappedItems.length,
      hasMore: resp.pagina < resp.paginas,
      nextCursor: resp.pagina < resp.paginas ? String(page + 1) : null,
    };
  },

  async getReceivableDetails(id: string): Promise<ReceivableDetails> {
    const itemDto = await erpWebService.getAccountsReceivableById(id);

    let linkedItemsDto: ErpWebReceivableItemDto[] = [];
    if (itemDto.saleId) {
      try {
        const resp = await erpWebService.getAccountsReceivable({
          vendaId: itemDto.saleId,
          porPagina: 100,
        });
        if (resp.items && resp.items.length > 0) {
          linkedItemsDto = resp.items;
        }
      } catch {
        // Ignora falha na busca de vinculadas
      }
    }

    if (linkedItemsDto.length === 0 && (itemDto.pedido || itemDto.nota)) {
      const searchTerm = itemDto.pedido || itemDto.nota;
      if (searchTerm) {
        try {
          const resp = await erpWebService.getAccountsReceivable({
            busca: searchTerm,
            porPagina: 100,
          });
          if (resp.items && resp.items.length > 0) {
            const filtered = resp.items.filter((i) => {
              const samePedido =
                itemDto.pedido &&
                i.pedido &&
                String(i.pedido).trim() === String(itemDto.pedido).trim();
              const sameNota =
                itemDto.nota && i.nota && String(i.nota).trim() === String(itemDto.nota).trim();
              const sameSale =
                itemDto.saleId &&
                i.saleId &&
                String(i.saleId).trim() === String(itemDto.saleId).trim();
              return Boolean(samePedido || sameNota || sameSale);
            });
            if (filtered.length > 0) {
              linkedItemsDto = filtered;
            }
          }
        } catch {
          // Ignora falha na busca por termo
        }
      }
    }

    let orderItems: PurchaseOrderItem[] | undefined;
    let orderTotals:
      | {
          valorProdutos?: number;
          desconto?: number;
          acrescimo?: number;
          valorTotal?: number;
        }
      | undefined;

    if (itemDto.saleId) {
      try {
        const saleDto = await erpWebService.getSaleById(String(itemDto.saleId));
        if (saleDto?.itens && saleDto.itens.length > 0) {
          orderItems = saleDto.itens.map((it, idx) => {
            const qty = Number(it.quantidade) || 1;
            const unit = Number(it.valorUnitario) || 0;
            const lineTotal = Number(it.valorTotal ?? it.total ?? qty * unit) || 0;
            return {
              codigo: it.linha || idx + 1,
              ordem: it.linha || idx + 1,
              produtoId: typeof it.produtoId === 'number' ? it.produtoId : idx + 1,
              produtoCodigo: it.produtoCodigo ? String(it.produtoCodigo) : undefined,
              produtoImagemUrl: it.produtoImagemUrl || null,
              descricao: String(it.produtoDescricao || 'Produto'),
              unidade: it.produtoUnidade ? String(it.produtoUnidade) : 'UN',
              quantidade: qty,
              precoUnitario: unit,
              valorUnitario: unit,
              valorTotal: lineTotal,
              total: lineTotal,
              desconto: it.desconto != null ? Number(it.desconto) : undefined,
            };
          });
          orderTotals = {
            valorProdutos: saleDto.valores?.totalBase ?? saleDto.valorTotalGeral ?? 0,
            desconto: saleDto.valores?.totalDescontos ?? 0,
            acrescimo: saleDto.valores?.totalAcrescimos ?? 0,
            valorTotal: saleDto.valores?.totalGeral ?? saleDto.valorTotalGeral ?? 0,
          };
        }
      } catch {
        // Fallback para getOrderById abaixo
      }
    }

    if (!orderItems && itemDto.pedido) {
      try {
        const orderDto = await erpWebService.getOrderById(String(itemDto.pedido));
        if (orderDto?.items && orderDto.items.length > 0) {
          orderItems = orderDto.items.map((it, idx) => ({
            codigo: idx + 1,
            ordem: idx + 1,
            produtoId: typeof it.produtoId === 'number' ? it.produtoId : idx + 1,
            produtoCodigo: it.codigo ? String(it.codigo) : undefined,
            descricao: String(it.descricao || it.nome || 'Produto'),
            unidade: it.unidade ? String(it.unidade) : 'UN',
            quantidade: Number(it.quantidade) || 1,
            precoUnitario: Number(it.precoUnitario) || Number(it.valorTotal) || 0,
            valorUnitario: Number(it.precoUnitario) || Number(it.valorTotal) || 0,
            valorTotal: Number(it.valorTotal) || 0,
            total: Number(it.valorTotal) || 0,
            desconto: it.desconto != null ? Number(it.desconto) : undefined,
          }));
          orderTotals = {
            valorProdutos: orderDto.valorTotalGeral ?? orderDto.valorTotal ?? 0,
            desconto: 0,
            acrescimo: 0,
            valorTotal: orderDto.valorTotalGeral ?? orderDto.valorTotal ?? 0,
          };
        }
      } catch {
        // Ignora
      }
    }

    const hasBoleto = Boolean(
      itemDto.boletoNossoNumero || itemDto.boletoLinhaDigitavel || itemDto.boletoCodigoBarras
    );
    const charge = hasBoleto
      ? await erpWebService.getCharge(itemDto.companyId, itemDto.id)
      : null;

    return mapErpWebReceivableToDetails(itemDto, linkedItemsDto, {
      orderItems,
      orderTotals,
      charge,
    });
  },

  async getBoleto(parcelaId: number | string): Promise<BoletoDetails> {
    const itemDto = await erpWebService.getAccountsReceivableById(String(parcelaId));
    const [chargeRes, customerRes, meRes] = await Promise.allSettled([
      erpWebService.getCharge(itemDto.companyId, itemDto.id),
      itemDto.customerId ? erpWebService.getCustomerById(itemDto.customerId) : Promise.resolve(null),
      erpWebService.getMe(),
    ]);

    const charge = chargeRes.status === 'fulfilled' ? chargeRes.value : null;
    const customer = customerRes.status === 'fulfilled' ? customerRes.value : null;
    const me = meRes.status === 'fulfilled' ? meRes.value : null;

    const company = me?.companies?.find((c) => c.companyId === itemDto.companyId);
    const primaryAddress =
      customer?.enderecos?.find((a) => a.padrao) || customer?.enderecos?.[0] || null;
    const [parsedCity, parsedUf] = (primaryAddress?.cidadeUf || '')
      .split(/[/-]/)
      .map((s) => s.trim());

    const bancoStr = itemDto.banco || 'BANCO INTER';
    const rawLine = itemDto.boletoLinhaDigitavel || charge?.digitableLine || null;
    const rawBarcode = itemDto.boletoCodigoBarras || charge?.barcode || null;
    const codigoBarras = resolveBarcode44(rawBarcode, rawLine) || null;
    const linhaDigitavel = formatDigitableLine(rawLine, codigoBarras) || null;
    const febrabanMeta = parseFebrabanMetadata(codigoBarras, linhaDigitavel);

    const isInter = /inter/i.test(bancoStr) || febrabanMeta?.bankCode === '077';
    const bancoCodigoFebraban = febrabanMeta?.bankCode
      ? Number(febrabanMeta.bankCode)
      : isInter
      ? 77
      : undefined;

    const effectiveDueDate = charge?.dueDate || febrabanMeta?.dueDateIso || itemDto.dueDate;
    const nominalAmount = charge?.nominalAmount ?? febrabanMeta?.nominalAmount ?? itemDto.amount;

    const rawAgency = charge?.agency || itemDto.agencia || (isInter ? '00019' : '0001');
    const agencia =
      isInter && rawAgency.replace(/\D/g, '') === '0001' ? '00019' : rawAgency;
    const carteira = charge?.wallet || febrabanMeta?.interWallet || (isInter ? '112' : null);

    const rawNossoNumero =
      charge?.ourNumberFormatted ||
      itemDto.boletoNossoNumero ||
      charge?.ourNumber ||
      febrabanMeta?.interOurNumber ||
      itemDto.formattedNumber ||
      '';
    const nossoNumero = isInter
      ? formatInterNossoNumero(rawNossoNumero, agencia, carteira)
      : rawNossoNumero;

    const beneficiarioCnpj =
      charge?.beneficiaryDocument || company?.document || '11.882.936/0001-00';
    const isPalmasTecBenef = beneficiarioCnpj.replace(/\D/g, '') === '11882936000100';
    const beneficiarioNome =
      charge?.beneficiaryName ||
      company?.name ||
      (isPalmasTecBenef
        ? 'PALMAS TEC DISTRIBUIDORA LTDA'
        : itemDto.empresaNome || 'PALMAS TEC DISTRIBUIDORA LTDA');
    const beneficiarioFinalNome =
      charge?.finalBeneficiaryName ||
      (itemDto.empresaNome
        ? toTitleCasePtBr(itemDto.empresaNome)
        : toTitleCasePtBr(beneficiarioNome));

    const instrucoesLines: string[] = [];
    if (charge?.instructions) {
      instrucoesLines.push(charge.instructions.trim());
    } else {
      const nextDayIso = addDaysToIsoDate(effectiveDueDate, 1);
      const nextDayLabel = nextDayIso ? formatDate(nextDayIso) : '';
      const firstClauseParts: string[] = [];
      if (itemDto.multaPercentual && itemDto.multaPercentual > 0) {
        firstClauseParts.push(
          `MULTA DE ${itemDto.multaPercentual}%${nextDayLabel ? ` EM ${nextDayLabel}` : ''}.`
        );
      }
      if (itemDto.jurosDiarioPercentual && itemDto.jurosDiarioPercentual > 0) {
        const moraValor = ((nominalAmount * itemDto.jurosDiarioPercentual) / 100).toLocaleString(
          'pt-BR',
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        );
        firstClauseParts.push(
          `MORA DE R$${moraValor}${nextDayLabel ? ` A PARTIR DE ${nextDayLabel}` : ''}.`
        );
      }
      if (firstClauseParts.length > 0) {
        instrucoesLines.push(firstClauseParts.join(' '));
      }
      if (isInter || (itemDto.multaPercentual && itemDto.multaPercentual > 0)) {
        const multaPct = itemDto.multaPercentual || 2;
        const jurosPct = String(itemDto.jurosDiarioPercentual || 0.2).replace('.', ',');
        if (instrucoesLines.length > 0) instrucoesLines.push('');
        instrucoesLines.push(
          `MULTA DE ${multaPct}% APÓS O VENCIMENTO - JUROS DE ${jurosPct}% AO DIA APÓS VENCIMENTO.`
        );
      }
    }

    const dataLimitePagamento = charge?.paymentLimitDate
      ? formatDate(charge.paymentLimitDate)
      : (() => {
          const limitIso = addDaysToIsoDate(effectiveDueDate, 60);
          return limitIso ? formatDate(limitIso) : null;
        })();

    const statusUpper = (itemDto.status || '').toUpperCase();
    const isSettled =
      statusUpper === 'SETTLED' ||
      statusUpper === 'PAID' ||
      Boolean(itemDto.valorRecebido && itemDto.valorRecebido > 0);
    const moraMultaTotal = (itemDto.multa || 0) + (itemDto.juros || 0);

    return {
      parcelaId: itemDto.id,
      clienteId: itemDto.customerId,
      clienteNome: itemDto.clienteNome || customer?.razaoSocial || 'Cliente',
      clienteCpfCnpj: itemDto.clienteDocumento || customer?.documento || '',
      clienteEndereco: primaryAddress?.endereco || null,
      clienteNumero: primaryAddress?.numero || null,
      clienteBairro: primaryAddress?.bairro || null,
      clienteCidade: customer?.cidade || parsedCity || null,
      clienteUf: customer?.estado || parsedUf || null,
      clienteCep: primaryAddress?.cep || null,
      beneficiarioNome,
      beneficiarioCnpj,
      beneficiarioEndereco:
        charge?.beneficiaryAddress ||
        (isPalmasTecBenef ? 'QUADRA 106 NORTE ALAMEDA 17 SN LOTE 09' : null),
      beneficiarioCidadeUf:
        charge?.beneficiaryCityState || (isPalmasTecBenef ? '77006-070 PALMAS - TO' : null),
      beneficiarioFinalNome,
      bancoCodigoFebraban,
      bancoNome: bancoStr,
      agencia,
      contaCorrente: charge?.account || itemDto.conta || '',
      codigoCedente: charge?.beneficiaryCode || null,
      carteira,
      localPagamento: 'PAGÁVEL EM QUALQUER BANCO',
      nossoNumero,
      numeroDocumento:
        charge?.seuNumero ||
        charge?.documentNumber ||
        itemDto.nota ||
        itemDto.pedido ||
        itemDto.formattedNumber ||
        '',
      pedidoId: itemDto.pedido || '',
      faturaNumero: itemDto.nota || '',
      numeroParcela: itemDto.parcelaAtual || 1,
      dataDocumento: itemDto.createdAtUtc || null,
      dataProcessamento: itemDto.createdAtUtc || null,
      vencimento: effectiveDueDate,
      valorNominal: nominalAmount,
      valorTotal: itemDto.totalAtualizado || nominalAmount,
      especieDocumento: 'DM',
      especieMoeda: 'BRL',
      aceite: 'NÃO',
      instrucoes: instrucoesLines.length > 0 ? instrucoesLines.join('\n') : null,
      dataLimitePagamento,
      desconto: isSettled && itemDto.desconto ? itemDto.desconto : null,
      moraMulta: isSettled && moraMultaTotal > 0 ? moraMultaTotal : null,
      outrosAcrescimos: isSettled && itemDto.acrescimo ? itemDto.acrescimo : null,
      valorCobrado: itemDto.valorRecebido || null,
      linhaDigitavel,
      codigoBarras,
      urlBoleto: erpWebService.getBoletoReportPath(itemDto.id),
      pixCopyPaste: charge?.pixCopyPaste || null,
      pixQrCodeDataUrl: charge?.pixQrCodeDataUrl || null,
      status: itemDto.status,
    };
  },
};

export default financeService;
