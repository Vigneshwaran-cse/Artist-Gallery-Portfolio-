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
              `flex items-center justify-between px-3.5 py-2.5 text-sm rounded-[2px] border transition-colors ${
                isActive
                  ? 'bg-[#3A281F] text-[#F7F1E8] border-[#3A281F]'
                  : 'text-[#3A281F] border-transparent hover:bg-[#E9DCCE]/70'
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
    <div className="min-h-screen flex bg-[#F7F1E8] text-[#3A281F]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#F3EBDD] border-r border-[#704638]/18">
        <div className="px-5 py-6 border-b border-[#704638]/15 space-y-2">
          <Link to="/" className="block">
            <AtelierLogo size="sm" />
          </Link>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
            Artist Studio Workspace
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">{renderLinks()}</div>

        <div className="p-4 border-t border-[#704638]/15 space-y-3">
          <a
            href={storefrontPublicUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3 py-2 text-xs uppercase tracking-[0.12em] border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:border-[#A85F48] rounded-[2px] transition-colors"
          >
            <span>View Public Gallery</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#3A281F] truncate">{displayName}</p>
              <p className="text-[11px] text-[#704638] truncate">{email}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign Out"
              aria-label="Sign Out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#704638]/25 text-[#704638] hover:bg-[#E9DCCE] hover:text-[#3A281F]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header & Drawer */}
      <div className="flex-1 flex flex-col lg:pl-72 min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-16 bg-[#F3EBDD] border-b border-[#704638]/18">
          <Link to="/">
            <AtelierLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center border border-[#704638]/30 rounded-[2px]"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div className="w-72 max-w-[85vw] bg-[#F3EBDD] h-full p-4 flex flex-col border-r border-[#704638]/25 shadow-xl">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#704638]/15">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#A85F48]">
                  Artist Studio
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="p-1"
                >
                  <X className="h-5 w-5" />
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
                  className="flex items-center justify-center gap-2 py-2.5 text-xs uppercase tracking-[0.12em] border border-[#704638]/30 bg-[#F7F1E8] rounded-[2px]"
                >
                  View Gallery <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="w-full py-2.5 text-xs uppercase tracking-[0.12em] border border-[#704638]/30 text-[#704638] rounded-[2px]"
                >
                  Sign Out
                </button>
              </div>
            </div>
            <div
              className="flex-1 bg-[#3A281F]/40"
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
