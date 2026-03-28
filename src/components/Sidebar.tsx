import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FileText, Upload, Settings, PieChart, ShieldAlert, BotMessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: Upload, label: 'Nova Análise', path: '/upload' },
  { icon: FileText, label: 'Notas Fiscais', path: '/invoices' },
  { icon: BotMessageSquare, label: 'Assistente IA', path: '/assistant' },
  { icon: PieChart, label: 'Relatórios', path: '/reports' },
  { icon: ShieldAlert, label: 'Auditoria', path: '/audit' },
  { icon: Settings, label: 'Configurações', path: '/settings' },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-zinc-950 text-zinc-300 flex flex-col h-screen border-r border-zinc-800">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
          <FileText className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-xl text-white tracking-tight">Fiscal Analyzer Pro</span>
      </div>
      
      <nav className="flex-1 px-4 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              isActive 
                ? "bg-indigo-600/10 text-indigo-400" 
                : "hover:bg-zinc-900 hover:text-white"
            )}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-zinc-800">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
            <span className="text-xs font-medium text-white">AD</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-white">Admin User</span>
            <span className="text-xs text-zinc-500">admin@empresa.com</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
