import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  Users, 
  ClipboardList, 
  FileCheck, 
  Building2, 
  LogOut,
  Stethoscope
} from "lucide-react";
import { cn } from "@/lib/utils";

import logoImg from "@assets/1768491192118_1768491349744.jpg";

export function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  if (!user) return null;

  const links = [
    { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
    { href: "/patients", label: "Patients", icon: Users },
    { href: "/visits", label: "Consultations", icon: Stethoscope },
  ];

  // Only show validations tab to doctors
  if (user.role === 'main_doctor' || user.role === 'doctor') {
    links.push({ href: "/validations", label: "Validations", icon: FileCheck });
  }

  return (
    <div className="w-64 h-screen bg-card border-r border-border flex flex-col sticky top-0">
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-white p-0.5 flex items-center justify-center shadow-sm">
            <img src={logoImg} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight tracking-tight text-primary">EST_Centre Médical</h1>
            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">Système de Gestion</p>
          </div>
        </div>
      </div>

      <div className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location === link.href;
          
          return (
            <Link key={link.href} href={link.href}>
              <div className={cn(
                "sidebar-link cursor-pointer",
                isActive && "active"
              )}>
                <Icon className={cn("w-5 h-5", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                <span>{link.label}</span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-border/50 bg-muted/20">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-bold font-mono text-sm">
            {user.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-semibold truncate">{user.fullName}</p>
            <p className="text-xs text-muted-foreground truncate capitalize">{user.role.replace('_', ' ')}</p>
          </div>
        </div>
        
        <button 
          onClick={() => logout()}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </button>
      </div>
    </div>
  );
}
