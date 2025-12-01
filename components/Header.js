// components/Header.js
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, User } from 'lucide-react';

export default function Header() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => setUser(data.user))
      .catch(console.error);
  }, []);

  return (
    <header className="glass-effect border-b border-slate-800 sticky top-0 z-30">
      <div className="px-4 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex-1 lg:ml-16">
            {/* Search or breadcrumb can go here */}
          </div>

          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="relative p-2 rounded-xl hover:bg-slate-800/50 transition-colors"
            >
              <Bell className="w-5 h-5 text-slate-400" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </motion.button>

            {/* User Profile */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center space-x-3 px-4 py-2 rounded-xl glass-effect cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-100">
                  {user?.name || 'Admin'}
                </p>
                <p className="text-xs text-slate-400 capitalize">
                  {user?.role || 'Super Admin'}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </header>
  );
}