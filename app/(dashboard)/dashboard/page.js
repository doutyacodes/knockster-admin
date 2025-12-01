// app/(dashboard)/dashboard/page.js
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import StatCard from '@/components/StatCard';
import {
  Building2,
  Briefcase,
  PackageCheck,
  TrendingUp,
  Users,
  Shield,
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe'];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then((res) => res.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const monthlyData = [
    { name: 'Jan', visitors: 4000, entities: 24 },
    { name: 'Feb', visitors: 3000, entities: 28 },
    { name: 'Mar', visitors: 5000, entities: 32 },
    { name: 'Apr', visitors: 4500, entities: 35 },
    { name: 'May', visitors: 6000, entities: 40 },
    { name: 'Jun', visitors: 5500, entities: 42 },
  ];

  const planDistribution = [
    { name: 'Base', value: stats?.plans?.base || 0 },
    { name: 'Intermediate', value: stats?.plans?.intermediate || 0 },
    { name: 'Pro', value: stats?.plans?.pro || 0 },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-bold text-slate-100 mb-2">
          Dashboard
        </h1>
        <p className="text-slate-400">
          Welcome back! Here's what's happening with your system.
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Organizations"
          value={stats?.organizations || 0}
          icon={Building2}
          trend="up"
          trendValue="+12.5%"
          gradient="from-purple-500 to-blue-600"
          delay={0.1}
        />
        <StatCard
          title="Active Entities"
          value={stats?.entities || 0}
          icon={Briefcase}
          trend="up"
          trendValue="+8.3%"
          gradient="from-blue-500 to-cyan-600"
          delay={0.2}
        />
        <StatCard
          title="Total Plans"
          value={stats?.totalPlans || 0}
          icon={PackageCheck}
          trend="up"
          trendValue="+5.7%"
          gradient="from-pink-500 to-purple-600"
          delay={0.3}
        />
        <StatCard
          title="Monthly Revenue"
          value={`₹${(stats?.revenue || 0).toLocaleString()}`}
          icon={TrendingUp}
          trend="up"
          trendValue="+15.2%"
          gradient="from-green-500 to-emerald-600"
          delay={0.4}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Visitors Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-effect rounded-2xl p-6 border border-slate-800"
        >
          <h2 className="text-xl font-bold text-slate-100 mb-6">
            Monthly Visitors
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#667eea" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#667eea" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '0.5rem',
                }}
              />
              <Area
                type="monotone"
                dataKey="visitors"
                stroke="#667eea"
                fillOpacity={1}
                fill="url(#colorVisitors)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Plan Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-effect rounded-2xl p-6 border border-slate-800"
        >
          <h2 className="text-xl font-bold text-slate-100 mb-6">
            Plan Distribution
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={planDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${(percent * 100).toFixed(0)}%`
                }
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {planDistribution.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '0.5rem',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="glass-effect rounded-2xl p-6 border border-slate-800"
      >
        <h2 className="text-xl font-bold text-slate-100 mb-6">
          Recent Activity
        </h2>
        <div className="space-y-4">
          {[
            {
              action: 'New organization registered',
              time: '2 hours ago',
              icon: Building2,
            },
            {
              action: 'Entity upgraded to Pro plan',
              time: '5 hours ago',
              icon: TrendingUp,
            },
            {
              action: 'New security checkpoint added',
              time: '1 day ago',
              icon: Shield,
            },
            {
              action: '50+ visitors checked in',
              time: '1 day ago',
              icon: Users,
            },
          ].map((activity, index) => {
            const Icon = activity.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + index * 0.1 }}
                className="flex items-center space-x-4 p-4 rounded-xl hover:bg-slate-800/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-slate-100 font-medium">
                    {activity.action}
                  </p>
                  <p className="text-slate-400 text-sm">{activity.time}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}