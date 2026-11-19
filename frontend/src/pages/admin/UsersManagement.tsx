import React from 'react';

export interface UsersManagementProps {
  onBack?: () => void;
}

export function UsersManagement({ onBack }: UsersManagementProps) {
  return (
    <div className="p-6">
      {onBack && (
        <button
          onClick={onBack}
          className="mb-4 text-xs font-semibold text-neutral-400 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          ← Back to Overview
        </button>
      )}
      <h2 className="text-2xl font-bold text-white mb-6">Users Management</h2>
      <div className="bg-[#1a1a1a] rounded-xl p-6 border border-white/10">
        <p className="text-neutral-400">User management module coming soon.</p>
      </div>
    </div>
  );
}
