import {
  mapErpWebLoginToSession,
  mapErpWebReceivableToItem,
  mapErpWebSaleToPurchaseOrder,
} from '../erpWebMappers';

describe('erpWebMappers', () => {
  it('maps login response to user profile and accounts', () => {
    const session = mapErpWebLoginToSession({
      accessToken: 'jwt-123',
      refreshToken: 'ref-456',
      user: {
        id: 'u1',
        email: 'cliente@empresa.com',
        fullName: 'Empresa Teste LTDA',
        activeRole: 'client',
        availableRoles: ['client'],
        primeiroAcesso: false,
        trocaObrigatoria: false,
      },
      companies: [
        {
          companyId: 'c1',
          name: 'Empresa Teste LTDA',
          tradeName: 'Empresa Teste',
          document: '11882936000100',
          type: 'client',
        },
      ],
      activeCompanyId: 'c1',
    });

    expect(session.token).toBe('jwt-123');
    expect(session.user.activeRole).toBe('client');
    expect(session.accounts).toHaveLength(1);
    expect(session.accounts[0].type).toBe('client');
  });

  it('maps future receivable with negative daysOverdue instead of 0', () => {
    const futureDate = new Date(Date.now() + 10 * 86_400_000).toISOString().split('T')[0];
    const mapped = mapErpWebReceivableToItem({
      id: 'rec-1',
      companyId: 'comp-1',
      customerId: 'cust-1',
      amount: 500,
      dueDate: futureDate,
      status: 'Pending',
      diasAtraso: null,
      parcelaAtual: 1,
      totalParcelas: 2,
      pedido: '9001',
    });

    expect(mapped.status).toBe('upcoming');
    expect(mapped.daysOverdue).toBeLessThan(0);
    expect(mapped.installment).toBe('1 de 2');
    expect(mapped.canPay).toBe(true);
  });

  it('maps sale DTO to PurchaseOrder with normalized status', () => {
    const order = mapErpWebSaleToPurchaseOrder({
      id: 'sale-1',
      numero: 442,
      status: 'ISSUED',
      clienteNome: 'João Silva',
      valorTotalGeral: 350,
      itens: [
        {
          linha: 1,
          produtoDescricao: 'Teclado USB',
          quantidade: 2,
          valorUnitario: 175,
          valorTotal: 350,
        },
      ],
    });

    expect(order.ordem).toBe(442);
    expect(order.status).toBe('F');
    expect(order.itens).toHaveLength(1);
    expect(order.valorTotal).toBe(350);
  });
});
