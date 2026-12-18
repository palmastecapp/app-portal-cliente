import { erpWebService } from './erpweb/erpWebService';
import {
  mapErpWebOrderToPurchaseOrder,
  mapErpWebSaleToPurchaseOrder,
} from './erpweb/erpWebMappers';
import { ErpWebSalesQueryParams } from '@/types/erpWeb';
import { ClientAccount } from '@/types/auth';
import {
  PurchaseSummary,
  PurchasesListParams,
  PurchaseOrder,
  PurchasesPagedResponse,
} from '@/types/purchases';

function parseScopeIds(accountId?: string): string[] {
  if (!accountId || accountId === 'all') return [];
  return accountId
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('group:'));
}

export const purchasesService = {
  async getPurchases(
    params: PurchasesListParams,
    accounts: ClientAccount[] = []
  ): Promise<PurchasesPagedResponse> {
    try {
      const page = params.page || 1;
      const pageSize = params.pageSize || 20;
      const baseSaleParams: ErpWebSalesQueryParams = {
        pagina: page,
        porPagina: pageSize,
      };

      if (params.periodFilter?.startDate) {
        baseSaleParams.criadoDeUtc = `${params.periodFilter.startDate}T00:00:00Z`;
      }
      if (params.periodFilter?.endDate) {
        baseSaleParams.criadoAteUtc = `${params.periodFilter.endDate}T23:59:59Z`;
      }

      const trimmedSearch = params.searchQuery?.trim() || '';
      const searchType = params.searchType || 'all';
      if (
        trimmedSearch &&
        /^\d+$/.test(trimmedSearch) &&
        (searchType === 'all' || searchType === 'order_number')
      ) {
        const num = parseInt(trimmedSearch, 10);
        baseSaleParams.numeroDe = num;
        baseSaleParams.numeroAte = num;
      }

      const rawIds = parseScopeIds(params.accountId);
      let items: PurchaseOrder[] = [];
      let totalItems = 0;
      let totalPages = 1;
      let currentPage = page;

      if (rawIds.length > 1) {
        const responses = await Promise.all(
          rawIds.map((singleId) => {
            const acc = accounts.find((a) => a.id === singleId);
            const scopedParams: ErpWebSalesQueryParams = {
              ...baseSaleParams,
              pagina: 1,
              porPagina: 100,
              ...(acc?.type === 'client' ? { clienteId: singleId } : { empresaId: singleId }),
            };
            return erpWebService.getSales(scopedParams);
          })
        );
        const uniqueMap = new Map<string, PurchaseOrder>();
        responses
          .flatMap((r) => r.items || [])
          .forEach((sale) => {
            if (!uniqueMap.has(sale.id)) {
              uniqueMap.set(sale.id, mapErpWebSaleToPurchaseOrder(sale));
            }
          });
        items = Array.from(uniqueMap.values());
        totalItems = items.length;
      } else {
        if (rawIds.length === 1) {
          const singleId = rawIds[0];
          const acc = accounts.find((a) => a.id === singleId);
          if (acc?.type === 'client') {
            baseSaleParams.clienteId = singleId;
          } else {
            baseSaleParams.empresaId = singleId;
          }
        }

        const resp = await erpWebService.getSales(baseSaleParams);
        items = (resp.items || []).map(mapErpWebSaleToPurchaseOrder);
        currentPage = resp.pagina || 1;
        totalItems = resp.total ?? items.length;
        totalPages = resp.paginas || 1;
      }

      if (trimmedSearch) {
        const q = trimmedSearch.toLowerCase();
        items = items.filter((it) => {
          const matchOrder = String(it.ordem).toLowerCase().includes(q);
          const matchClient = (it.clienteNome || '').toLowerCase().includes(q);
          const matchSeller = (it.vendedorNome || '').toLowerCase().includes(q);
          const matchProduct = (it.itens || []).some(
            (prod) =>
              (prod.descricao || '').toLowerCase().includes(q) ||
              (prod.produtoCodigo || '').toLowerCase().includes(q)
          );

          if (searchType === 'order_number') return matchOrder;
          if (searchType === 'product') return matchProduct;
          if (searchType === 'seller') return matchSeller;
          if (searchType === 'client') return matchClient;
          return matchOrder || matchClient || matchSeller || matchProduct;
        });
      }

      items = items.filter(
        (it) =>
          (it.status || '').toUpperCase() !== 'C' &&
          (it.status || '').toUpperCase() !== 'CANCELLED'
      );

      if (params.statusFilter === 'abertos') {
        items = items.filter((it) => (it.status || '').toUpperCase() !== 'F');
      } else if (params.statusFilter === 'pagos') {
        items = items.filter((it) => (it.status || '').toUpperCase() === 'F');
      }

      return {
        page: currentPage,
        pageSize,
        totalItems,
        totalPages,
        items,
      };
    } catch (err) {
      console.warn('[purchasesService] Erro ao buscar vendas:', err);
      return {
        page: 1,
        pageSize: 20,
        totalItems: 0,
        totalPages: 0,
        items: [],
      };
    }
  },

  async getSummary(
    accountId?: string,
    accounts: ClientAccount[] = []
  ): Promise<PurchaseSummary> {
    try {
      const rawIds = parseScopeIds(accountId);
      const scopes = rawIds.length > 0 ? rawIds : [undefined];

      const responses = await Promise.all(
        scopes.map((singleId) => {
          const saleParams: ErpWebSalesQueryParams = { pagina: 1, porPagina: 100 };
          if (singleId) {
            const acc = accounts.find((a) => a.id === singleId);
            if (acc?.type === 'client') {
              saleParams.clienteId = singleId;
            } else {
              saleParams.empresaId = singleId;
            }
          }
          return erpWebService.getSales(saleParams);
        })
      );

      const uniqueSales = new Map<string, (typeof responses)[0]['items'][0]>();
      responses.flatMap((r) => r.items || []).forEach((s) => uniqueSales.set(s.id, s));

      let pedidosAbertos = 0;
      let valorAbertos = 0;
      let pedidosPagos = 0;
      let valorPagos = 0;

      for (const sale of uniqueSales.values()) {
        const st = (sale.status || '').toUpperCase();
        if (st === 'CANCELLED' || st === 'C') continue;
        const valor = sale.valorTotalGeral ?? sale.valores?.totalGeral ?? 0;

        if (
          st === 'ISSUED' ||
          st === 'AUTHORIZED' ||
          st === 'FINALIZED' ||
          st === 'F' ||
          st === 'PAID'
        ) {
          pedidosPagos++;
          valorPagos += valor;
        } else {
          pedidosAbertos++;
          valorAbertos += valor;
        }
      }

      return {
        pedidosAbertos,
        valorAbertos: Math.round(valorAbertos * 100) / 100,
        pedidosAPagar: 0,
        valorAPagar: 0,
        pedidosAtrasados: 0,
        valorAtrasados: 0,
        pedidosPagos,
        valorPagos: Math.round(valorPagos * 100) / 100,
      };
    } catch {
      return {
        pedidosAbertos: 0,
        valorAbertos: 0,
        pedidosAPagar: 0,
        valorAPagar: 0,
        pedidosAtrasados: 0,
        valorAtrasados: 0,
        pedidosPagos: 0,
        valorPagos: 0,
      };
    }
  },

  async getPurchaseDetails(saleOrOrderId: number | string): Promise<PurchaseOrder | null> {
    try {
      const saleId = String(saleOrOrderId);
      const [saleDto, receivablesResp] = await Promise.all([
        erpWebService.getSaleById(saleId),
        erpWebService.getAccountsReceivable({ vendaId: saleId, porPagina: 100 }).catch(() => null),
      ]);
      const mapped = mapErpWebSaleToPurchaseOrder(saleDto);
      if (receivablesResp?.items && receivablesResp.items.length > 0) {
        mapped.parcelas = receivablesResp.items.map((r) => {
          const st = (r.status || '').toUpperCase();
          const isPaid = st === 'SETTLED' || st === 'PAID';
          const isOverdue =
            !isPaid && (st === 'OVERDUE' || (r.diasAtraso != null && r.diasAtraso > 0));
          return {
            parcelaId: r.id,
            numeroParcela: r.parcelaAtual || 1,
            vencimento: r.dueDate,
            valor: r.totalAtualizado || r.amount,
            valorPago: r.valorRecebido ?? (isPaid ? r.amount : null),
            dataPagamento: r.settledAtUtc || r.boletoPagoEmUtc || null,
            status: isPaid ? 'Pago' : isOverdue ? 'Vencido' : 'A Vencer',
            linhaDigitavel: r.boletoLinhaDigitavel || null,
            codigoBarras: r.boletoCodigoBarras || null,
          };
        });
      }
      return mapped;
    } catch {
      try {
        const orderDto = await erpWebService.getOrderById(String(saleOrOrderId));
        return mapErpWebOrderToPurchaseOrder(orderDto);
      } catch {
        return null;
      }
    }
  },
};

export default purchasesService;
