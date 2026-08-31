'use client';

import React, { useState } from 'react';
import { DataTable, Column } from '../../../components/common/DataTable';
import { mockUsers } from '../../../utils/mockData';
import { User, UserRole } from '../../../types';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { formatDate } from '../../../utils/formatters';
import { Users, Shield, UserX, UserCheck, Key } from 'lucide-react';

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>(mockUsers);

  const toggleUserStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' } : u
      )
    );
  };

  const changeUserRole = (userId: string, newRole: UserRole) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    );
  };

  const columns: Column<User>[] = [
    {
      header: 'User Name',
      accessorKey: 'name',
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold text-xs flex items-center justify-center border border-primary/30">
            {row.name.charAt(0)}
          </div>
          <div>
            <span className="font-bold text-foreground text-xs block">{row.name}</span>
            <span className="text-[10px] text-muted block font-mono">{row.id}</span>
          </div>
        </div>
      ),
    },
    {
      header: 'Email Address',
      accessorKey: 'email',
      cell: (row) => <span className="font-mono text-xs text-muted">{row.email}</span>,
    },
    {
      header: 'Role Level',
      cell: (row) => (
        <select
          value={row.role}
          onChange={(e) => changeUserRole(row.id, e.target.value as UserRole)}
          className="bg-background border border-border text-primary font-bold text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-primary font-mono"
        >
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
        </select>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status === 'ACTIVE' ? 'active' : 'error'} label={row.status} />,
    },
    {
      header: 'Last Active',
      cell: (row) => <span className="text-xs text-muted">{formatDate(row.lastLogin)}</span>,
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => toggleUserStatus(row.id)}
            className={`p-1.5 border rounded-lg transition-colors ${
              row.status === 'ACTIVE'
                ? 'border-border text-muted hover:text-danger hover:border-danger'
                : 'border-success/30 bg-success/10 text-success'
            }`}
            title={row.status === 'ACTIVE' ? 'Suspend User' : 'Activate User'}
          >
            {row.status === 'ACTIVE' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => alert(`Password reset link sent to ${row.email}`)}
            className="p-1.5 border border-border hover:border-primary text-muted hover:text-foreground rounded-lg transition-colors"
            title="Reset Password"
          >
            <Key className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="border-b border-border pb-6">
        <div className="flex items-center gap-2 mb-1">
          <Users className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">User & Role Management</h1>
        </div>
        <p className="text-xs text-muted">
          Manage user permissions, assign ADMIN / SUPER_ADMIN roles, and control active user sessions.
        </p>
      </div>

      <DataTable columns={columns} data={users} searchPlaceholder="Search users by name, email, or role..." />
    </div>
  );
}
