import React from 'react';
import Link from 'next/link';
import { useAuthStore } from '../../store/authStore';
import { usePluginStore } from '../../store/pluginStore';
import { ShieldCheck, Cpu } from 'lucide-react';
import { Logo } from '../common/Logo';

export const Header: React.FC = () => {
    const { user } = useAuthStore();
    const { customInstances } = usePluginStore();

    const configuredCount = customInstances.filter((i) => i.enabled).length;

    return (
        <header className="h-16 bg-card/90 border-b border-border px-6 flex items-center justify-between z-20 sticky top-0 backdrop-blur-md">
            <div className="flex items-center gap-5">
                {/* Brand: Logo + Access AI */}
                <Link href="/admin" className="hover:opacity-90 transition-opacity">
                    <Logo />
                </Link>

                <div className="h-6 w-px bg-border hidden sm:block" />

                {/* Plugin Registry Indicator */}
                <Link
                    href="/admin/plugins"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-background border border-border text-xs hover:border-primary/50 transition-colors"
                >
                    <Cpu className="w-4 h-4 text-primary" />
                    <span className="text-muted font-medium hidden md:inline">Plugin Registry:</span>
                    <span className="font-bold text-foreground">
                        {configuredCount} provider{configuredCount !== 1 ? 's' : ''} registered
                    </span>
                </Link>

                {/* Auth status indicator */}
                <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-success font-semibold px-2.5 py-1 rounded-full bg-success/10 border border-success/20">
                    <ShieldCheck className="w-3.5 h-3.5" /> X-Service-Token Auth Active
                </div>
            </div>

            <div className="flex items-center gap-3">
                {/* User avatar & name badge */}
                <div className="flex items-center gap-2.5">
                    <div className="text-right hidden sm:block">
                        <span className="text-xs font-semibold text-foreground block">{user.name}</span>
                        <span className="text-[10px] text-muted block font-mono">{user.email}</span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-secondary text-white font-bold text-xs flex items-center justify-center shadow-md border border-primary/30">
                        {user.name.charAt(0)}
                    </div>
                </div>
            </div>
        </header>
    );
};
