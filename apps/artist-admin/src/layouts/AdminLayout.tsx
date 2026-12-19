import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  PlusCircle,
  ShoppingBag,
  X,
} from 'lucide-react';
import { AtelierLogo } from '@atelier/shared-ui';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  useAllCommissionRequestsAdmin,
  useAllEnquiriesAdmin,
  useAllOrderRequestsAdmin,
} from '../hooks/useAdminQueries';
import { storefrontPublicUrl } from '../lib/supabase';

export const AdminLayout: React.FC = () => {
  const { email, displayName, signOut } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: orders = [] } = useAllOrderRequestsAdmin();
  const { data: commissions = [] } = useAllCommissionRequestsAdmin();
  const { data: enquiries = [] } = useAllEnquiriesAdmin();

  const newOrdersCount = orders.filter((o) => o.status === 'New').length;
  const newCommissionsCount = commissions.filter(
    (c) => c.status === 'New' || c.status === 'Reviewing',
  ).length;
  const newEnquiriesCount = enquiries.filter((e) => e.status === 'New').length;

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, badge: 0, end: true },
    { to: '/artworks', label: 'Artworks', icon: ImageIcon, badge: 0 },
    { to: '/artworks/new', label: 'Upload Artwork', icon: PlusCircle, badge: 0 },
    { to: '/categories', label: 'Categories', icon: FolderTree, badge: 0 },
    { to: '/orders', label: 'Order Requests', icon: ShoppingBag, badge: newOrdersCount },
    { to: '/commissions', label: 'Commissions', icon: Palette, badge: newCommissionsCount },
    { to: '/enquiries', label: 'Enquiries', icon: Inbox, badge: newEnquiriesCount },
    { to: '/studio-content', label: 'Studio Content', icon: FileText, badge: 0 },
  ];

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center justify-between px-4 py-2.5 text-sm rounded-full border transition-all ${
                isActive
                  ? 'bg-[#3A281F] text-[#F7F1E8] border-[#3A281F] shadow-[0_8px_18px_-8px_rgba(58,40,31,0.45)]'
                  : 'text-[#3A281F] border-transparent hover:bg-[#F7F1E8]/75 hover:border-[#704638]/15'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.badge > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-medium bg-[#A85F48] text-[#F7F1E8] rounded-full">
                {item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="relative min-h-screen flex bg-[#EFE1D0] text-[#3A281F]">
      {/* Sunlit Warm Cream Plaster Backdrop matching Storefront */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 studio-plaster-wall opacity-95" />
        <div className="absolute inset-0 bg-[radial-gradient(62%_48%_at_82%_14%,rgba(255,250,240,0.42)_0%,transparent_72%),radial-gradient(48%_44%_at_18%_76%,rgba(216,182,165,0.18)_0%,transparent_74%)]" />
      </div>

      {/* Floating Frosted Glass Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[296px] lg:flex-col lg:fixed lg:inset-y-0 lg:p-4 z-20">
        <div className="flex-1 flex flex-col studio-glass-strong rounded-2xl overflow-hidden">
          <div className="px-5 py-6 border-b border-[#704638]/12 space-y-2.5">
            <Link to="/" className="block">
              <AtelierLogo variant="blend" size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <span className="h-[1.5px] w-5 bg-[#A85F48]/60" aria-hidden="true" />
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
                Artist Studio
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3.5 py-5">{renderLinks()}</div>

          <div className="p-4 border-t border-[#704638]/12 space-y-3 bg-[#F7EBDC]/35">
            <a
              href={storefrontPublicUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between px-4 py-2 text-xs uppercase tracking-[0.12em] border border-[#704638]/25 bg-[#F7F1E8]/85 text-[#3A281F] hover:border-[#A85F48] hover:text-[#A85F48] rounded-full transition-colors"
            >
              <span>View Public Gallery</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#2B1C14] truncate">{displayName}</p>
                <p className="text-[11px] text-[#704638] truncate">{email}</p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                title="Sign Out"
                aria-label="Sign Out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#704638]/25 bg-[#F7F1E8]/70 text-[#704638] hover:bg-[#3A281F] hover:text-[#F7F1E8] transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Header & Frosted Drawer */}
      <div className="relative z-10 flex-1 flex flex-col lg:pl-[296px] min-w-0">
        <header className="lg:hidden sticky top-0 z-30 p-3 pb-0">
          <div className="studio-glass-strong rounded-full flex items-center justify-between px-4 h-14">
            <Link to="/">
              <AtelierLogo variant="blend" size="sm" className="!h-8" />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#704638]/25 bg-[#F7F1E8]/80 rounded-full"
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div className="w-72 max-w-[85vw] studio-glass-strong h-full p-4 flex flex-col border-r border-[#704638]/20 shadow-2xl">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#704638]/15">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#9A4F38] font-semibold">
                  Artist Studio
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="p-1.5 rounded-full hover:bg-[#E9DCCE]/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderLinks(() => setSidebarOpen(false))}
              </div>
              <div className="pt-4 border-t border-[#704638]/15 space-y-2">
                <a
                  href={storefrontPublicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 py-2.5 text-xs uppercase tracking-[0.12em] border border-[#704638]/30 bg-[#F7F1E8]/85 rounded-full"
                >
                  View Gallery <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="w-full py-2.5 text-xs uppercase tracking-[0.12em] border border-[#704638]/30 text-[#704638] rounded-full"
                >
                  Sign Out
                </button>
              </div>
            </div>
            <div
              className="flex-1 bg-[#3A281F]/35 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-[1360px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
