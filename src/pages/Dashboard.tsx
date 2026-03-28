import React, { useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FileText, TrendingUp, AlertTriangle, DollarSign } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, cn } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function Dashboard() {
  const { stats, fetchStats, invoices, fetchInvoices } = useAppStore();

  useEffect(() => {
    fetchStats();
    fetchInvoices();
  }, []);

  const chartData = useMemo(() => {
    if (!invoices || invoices.length === 0) {
      return [
        { name: 'N/A', impostos: 0, retencoes: 0 }
      ];
    }

    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const dataMap = new Map();

    invoices.forEach(inv => {
      if (!inv.data.issueDate) return;
      const date = new Date(inv.data.issueDate);
      if (isNaN(date.getTime())) return;
      
      const monthName = months[date.getMonth()];
      const year = date.getFullYear();
      const key = `${monthName}/${year.toString().slice(2)}`;
      const monthTimestamp = new Date(year, date.getMonth(), 1).getTime();

      if (!dataMap.has(key)) {
        dataMap.set(key, { name: key, impostos: 0, retencoes: 0, timestamp: monthTimestamp });
      }
      
      const entry = dataMap.get(key);
      
      if (inv.data.taxes && Array.isArray(inv.data.taxes)) {
        inv.data.taxes.forEach((tax: any) => {
          if (tax.isRetained) {
            entry.retencoes += (tax.value || 0);
          } else {
            entry.impostos += (tax.value || 0);
          }
        });
      }
    });

    const sortedData = Array.from(dataMap.values()).sort((a, b) => a.timestamp - b.timestamp);
    return sortedData.slice(-6);
  }, [invoices]);

  const statCards = [
    { title: 'Total Analisado', value: formatCurrency(stats.totalValue), icon: DollarSign, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { title: 'Impostos Identificados', value: formatCurrency(stats.totalTaxes), icon: TrendingUp, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
    { title: 'Notas Processadas', value: stats.totalInvoices.toString(), icon: FileText, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { title: 'Inconsistências', value: stats.riskInvoices.toString(), icon: AlertTriangle, color: 'text-rose-500', bg: 'bg-rose-500/10' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard Fiscal</h1>
        <p className="text-zinc-500 mt-1">Visão geral das análises e saúde fiscal da empresa.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{stat.title}</p>
                <p className="text-2xl font-bold mt-2">{stat.value}</p>
              </div>
              <div className={cn("w-12 h-12 rounded-full flex items-center justify-center", stat.bg)}>
                <stat.icon className={cn("w-6 h-6", stat.color)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <h3 className="text-lg font-semibold mb-6">Evolução de Impostos e Retenções</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#3f3f46" opacity={0.2} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} tickFormatter={(value) => `R$ ${(value/1000).toFixed(1)}k`} />
                <Tooltip 
                  cursor={{ fill: '#27272a', opacity: 0.4 }}
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Bar dataKey="impostos" fill="#6366f1" radius={[4, 4, 0, 0]} name="Impostos" />
                <Bar dataKey="retencoes" fill="#10b981" radius={[4, 4, 0, 0]} name="Retenções" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col">
          <h3 className="text-lg font-semibold mb-4">Últimas Análises</h3>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {invoices.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500">
                <FileText className="w-8 h-8 mb-2 opacity-20" />
                <p className="text-sm">Nenhuma nota analisada ainda.</p>
              </div>
            ) : (
              invoices.slice(0, 5).map((inv) => (
                <div key={inv.id} className="flex items-center justify-between p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      (inv.data.riskScore || 0) > 50 ? "bg-rose-500" : "bg-emerald-500"
                    )} />
                    <div>
                      <p className="text-sm font-medium truncate w-32">{inv.fileName}</p>
                      <p className="text-xs text-zinc-500">{formatCurrency(inv.data.totalValue || 0)}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                    {inv.data.invoiceType || 'N/A'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
