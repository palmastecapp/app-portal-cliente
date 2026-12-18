import { create } from 'zustand';
import {
  ReceivableStatus,
  SearchType,
  PeriodFilter,
  SortField,
  SortDirection,
  ReceivableItem,
} from '@/types/finance';

interface FinanceState {
  statusFilter: ReceivableStatus;
  searchQuery: string;
  searchType: SearchType;
  periodFilter: PeriodFilter;
  sortField: SortField;
  sortDirection: SortDirection;
  selectedIds: string[];
  activeDetailsId: string | null;
  activeBoletoItem: ReceivableItem | null;
  activeReceiptItem: ReceivableItem | null;

  setStatusFilter: (status: ReceivableStatus) => void;
  setSearchQuery: (query: string) => void;
  setSearchType: (type: SearchType) => void;
  setPeriodFilter: (period: PeriodFilter) => void;
  setSorting: (field: SortField, direction: SortDirection) => void;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  openDetailsModal: (id: string) => void;
  closeDetailsModal: () => void;
  openBoletoModal: (item: ReceivableItem) => void;
  closeBoletoModal: () => void;
  openReceiptModal: (item: ReceivableItem) => void;
  closeReceiptModal: () => void;
  resetFilters: () => void;
}

export const useFinanceStore = create<FinanceState>((set) => ({
  statusFilter: 'all_open',
  searchQuery: '',
  searchType: 'all',
  periodFilter: { preset: 'all' },
  sortField: 'dueDate',
  sortDirection: 'asc',
  selectedIds: [],
  activeDetailsId: null,
  activeBoletoItem: null,
  activeReceiptItem: null,

  setStatusFilter: (statusFilter) =>
    set({
      statusFilter,
      sortField: statusFilter === 'paid' ? 'paidAt' : 'dueDate',
      sortDirection: statusFilter === 'paid' ? 'desc' : 'asc',
    }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSearchType: (searchType) => set({ searchType }),
  setPeriodFilter: (periodFilter) => set({ periodFilter }),
  setSorting: (sortField, sortDirection) => set({ sortField, sortDirection }),
  toggleSelect: (id) =>
    set((state) => {
      const exists = state.selectedIds.includes(id);
      return {
        selectedIds: exists
          ? state.selectedIds.filter((itemId) => itemId !== id)
          : [...state.selectedIds, id],
      };
    }),
  clearSelection: () => set({ selectedIds: [] }),
  openDetailsModal: (activeDetailsId) => set({ activeDetailsId }),
  closeDetailsModal: () => set({ activeDetailsId: null }),
  openBoletoModal: (activeBoletoItem) => set({ activeBoletoItem }),
  closeBoletoModal: () => set({ activeBoletoItem: null }),
  openReceiptModal: (activeReceiptItem) => set({ activeReceiptItem }),
  closeReceiptModal: () => set({ activeReceiptItem: null }),
  resetFilters: () =>
    set({
      statusFilter: 'all_open',
      searchQuery: '',
      searchType: 'all',
      periodFilter: { preset: 'all' },
      sortField: 'dueDate',
      sortDirection: 'asc',
    }),
}));
