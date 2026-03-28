import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      invoices: [],
      stats: {
        totalInvoices: 0,
        totalValue: 0,
        totalTaxes: 0,
        riskInvoices: 0
      },
      isLoading: false,
      fetchInvoices: async () => {
        // No-op since we use persist
        set({ isLoading: false });
      },
      fetchStats: async () => {
        const { invoices } = get();
        
        let totalValue = 0;
        let totalTaxes = 0;
        let riskInvoices = 0;

        invoices.forEach(inv => {
          totalValue += inv.data.totalValue || 0;
          
          if (inv.data.taxes && Array.isArray(inv.data.taxes)) {
            inv.data.taxes.forEach((tax: any) => {
              totalTaxes += tax.value || 0;
            });
          }

          if ((inv.data.riskScore || 0) > 50) {
            riskInvoices++;
          }
        });

        set({
          stats: {
            totalInvoices: invoices.length,
            totalValue,
            totalTaxes,
            riskInvoices
          }
        });
      },
      addInvoice: (invoice) => {
        set((state) => ({ 
          invoices: [invoice, ...state.invoices] 
        }));
        get().fetchStats();
      },
    }),
    {
      name: 'fiscal-analyzer-storage',
    }
  )
);
