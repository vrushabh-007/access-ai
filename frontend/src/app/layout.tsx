'use client';

import React, { useEffect } from 'react';
import './globals.css';
import { Sidebar } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';
import { CreateProviderModal } from '../components/modals/CreateProviderModal';
import { TestProviderModal } from '../components/modals/TestProviderModal';
import { usePathname } from 'next/navigation';
import { usePluginStore } from '../store/pluginStore';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminPath = pathname.startsWith('/admin');
  const loadPlugins = usePluginStore((state) => state.loadPlugins);

  useEffect(() => {
    // Automatically test each AI plugin endpoint on website load and keep only ones returning 200 OK
    loadPlugins();
  }, [loadPlugins]);

  return (
    <html lang="en">
      <head>
        <title>Access AI Gateway Platform</title>
        <meta name="description" content="Account Aggregator AI Chat & Provider Gateway Platform" />
        <link rel="manifest" href="/site.webmanifest" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className="bg-background text-foreground min-h-screen flex flex-row font-sans">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto relative">{children}</main>
        </div>

        {/* Global Admin Modals (Only active on /admin URL routes) */}
        {isAdminPath && (
          <>
            <CreateProviderModal />
            <TestProviderModal />
          </>
        )}
      </body>
    </html>
  );
}
