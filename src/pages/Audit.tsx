import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Clock } from 'lucide-react';

export function AuditPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Auditoria</h1>
        <p className="text-zinc-500 mt-1">Logs de sistema e histórico de ações dos usuários.</p>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="p-12 flex flex-col items-center justify-center text-zinc-500">
          <ShieldAlert className="w-12 h-12 mb-4 opacity-20" />
          <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">Módulo de Auditoria</h3>
          <p className="text-center max-w-md">
            O registro detalhado de logs e trilhas de auditoria estará disponível na próxima versão do sistema.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
