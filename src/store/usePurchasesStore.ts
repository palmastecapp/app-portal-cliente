import { create } from 'zustand';
import {
  PurchaseStatusFilter,
  PurchaseSearchType,
  PurchasePeriodFilter,
  PurchaseOrder,
} from '@/types/purchases';

interface PurchasesState {
  statusFilter: PurchaseStatusFilter;
  searchQuery: string;
  searchType: PurchaseSearchType;
  periodFilter: PurchasePeriodFilter;
  activeDetailsOrder: PurchaseOrder | null;

  setStatusFilter: (status: PurchaseStatusFilter) => void;
  setSearchQuery: (query: string) => void;
  setSearchType: (type: PurchaseSearchType) => void;
  setPeriodFilter: (period: PurchasePeriodFilter) => void;
  openDetailsModal: (order: PurchaseOrder) => void;
  closeDetailsModal: () => void;
  resetFilters: () => void;
}

export const usePurchasesStore = create<PurchasesState>((set) => ({
  statusFilter: 'abertos',
  searchQuery: '',
  searchType: 'all',
  periodFilter: { preset: 'all' },
  activeDetailsOrder: null,

  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSearchType: (searchType) => set({ searchType }),
  setPeriodFilter: (periodFilter) => set({ periodFilter }),
  openDetailsModal: (activeDetailsOrder) => set({ activeDetailsOrder }),
  closeDetailsModal: () => set({ activeDetailsOrder: null }),
  resetFilters: () =>
    set({
      statusFilter: 'abertos',
      searchQuery: '',
      searchType: 'all',
      periodFilter: { preset: 'all' },
    }),
}));
