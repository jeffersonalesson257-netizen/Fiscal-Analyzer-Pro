import { create } from 'zustand';

interface Invoice {
  id: string;
  fileName: string;
  uploadDate: string;
  status: string;
  data: any;
}

interface DashboardStats {
  totalInvoices: number;
  totalValue: number;
  totalTaxes: number;
  riskInvoices: number;
}

interface AppState {
  invoices: Invoice[];
  stats: DashboardStats;
  isLoading: boolean;
  fetchInvoices: () => Promise<void>;
  fetchStats: () => Promise<void>;
  addInvoice: (invoice: Invoice) => void;
}

export const useAppStore = create<AppState>((set) => ({
  invoices: [],
  stats: {
    totalInvoices: 0,
    totalValue: 0,
    totalTaxes: 0,
    riskInvoices: 0
  },
  isLoading: false,
  fetchInvoices: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/invoices');
      const data = await res.json();
      set({ invoices: data, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch invoices', error);
      set({ isLoading: false });
    }
  },
  fetchStats: async () => {
    try {
      const res = await fetch('/api/dashboard-stats');
      const data = await res.json();
      set({ stats: data });
    } catch (error) {
      console.error('Failed to fetch stats', error);
    }
  },
  addInvoice: (invoice) => set((state) => ({ 
    invoices: [invoice, ...state.invoices] 
  })),
}));
