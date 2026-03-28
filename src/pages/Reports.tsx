import React from 'react';
import { motion } from 'framer-motion';
import { PieChart, Download, Calendar } from 'lucide-react';

export function ReportsPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Relatórios</h1>
          <p className="text-zinc-500 mt-1">Geração e exportação de relatórios fiscais.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
            <Calendar className="w-4 h-4" />
            Últimos 30 dias
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors">
            <Download className="w-4 h-4" />
            Exportar PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col items-center justify-center h-64 text-zinc-500">
          <PieChart className="w-12 h-12 mb-4 opacity-20" />
          <p>Gráfico de Distribuição de Impostos</p>
          <p className="text-xs mt-2">Em desenvolvimento</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col items-center justify-center h-64 text-zinc-500">
          <PieChart className="w-12 h-12 mb-4 opacity-20" />
          <p>Gráfico de Retenções por Fonte</p>
          <p className="text-xs mt-2">Em desenvolvimento</p>
        </div>
      </div>
    </motion.div>
  );
}
