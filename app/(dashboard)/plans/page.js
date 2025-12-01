// app/(dashboard)/plans/page.js
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import DataTable from '@/components/DataTable';
import {
  Plus,
  PackageCheck,
  Check,
  Zap,
  Crown,
  Shield,
  Users,
  MapPin,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formData, setFormData] = useState({
    plan_name: '',
    plan_type: 'BASE',
    description: '',
    max_checkpoints: 1,
    max_security_personnel: 5,
    allowed_layers: ['L1'],
    max_monthly_visitors: 1000,
    price_monthly: 0,
    price_yearly: 0,
    features: '',
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const res = await fetch('/api/plans');
      const data = await res.json();
      setPlans(data.plans || []);
    } catch (error) {
      toast.error('Failed to fetch plans');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingPlan ? `/api/plans/${editingPlan.id}` : '/api/plans';
      const method = editingPlan ? 'PUT' : 'POST';

      const submitData = {
        ...formData,
        allowed_layers: formData.allowed_layers.join(','),
        max_checkpoints: parseInt(formData.max_checkpoints),
        max_security_personnel: parseInt(formData.max_security_personnel),
        max_monthly_visitors: parseInt(formData.max_monthly_visitors),
        price_monthly: parseInt(formData.price_monthly),
        price_yearly: parseInt(formData.price_yearly),
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });

      if (res.ok) {
        toast.success(
          editingPlan ? 'Plan updated successfully' : 'Plan created successfully'
        );
        setShowModal(false);
        resetForm();
        fetchPlans();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Operation failed');
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  const handleEdit = (plan) => {
    setEditingPlan(plan);
    setFormData({
      plan_name: plan.plan_name,
      plan_type: plan.plan_type,
      description: plan.description || '',
      max_checkpoints: plan.max_checkpoints,
      max_security_personnel: plan.max_security_personnel,
      allowed_layers: plan.allowed_layers.split(','),
      max_monthly_visitors: plan.max_monthly_visitors,
      price_monthly: plan.price_monthly,
      price_yearly: plan.price_yearly,
      features: plan.features || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (plan) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    try {
      const res = await fetch(`/api/plans/${plan.id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        toast.success('Plan deleted successfully');
        fetchPlans();
      } else {
        toast.error('Failed to delete plan');
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  const resetForm = () => {
    setFormData({
      plan_name: '',
      plan_type: 'BASE',
      description: '',
      max_checkpoints: 1,
      max_security_personnel: 5,
      allowed_layers: ['L1'],
      max_monthly_visitors: 1000,
      price_monthly: 0,
      price_yearly: 0,
      features: '',
    });
    setEditingPlan(null);
  };

  const handleLayerToggle = (layer) => {
    const newLayers = formData.allowed_layers.includes(layer)
      ? formData.allowed_layers.filter((l) => l !== layer)
      : [...formData.allowed_layers, layer];
    setFormData({ ...formData, allowed_layers: newLayers });
  };

  const columns = [
    {
      key: 'plan_name',
      label: 'Plan Name',
      render: (value, row) => {
        const Icon =
          row.plan_type === 'PRO'
            ? Crown
            : row.plan_type === 'INTERMEDIATE'
            ? Zap
            : PackageCheck;
        const gradient =
          row.plan_type === 'PRO'
            ? 'from-purple-500 to-pink-600'
            : row.plan_type === 'INTERMEDIATE'
            ? 'from-blue-500 to-cyan-600'
            : 'from-green-500 to-emerald-600';

        return (
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center`}
            >
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-slate-100">{value}</p>
              <p className="text-xs text-slate-400 capitalize">
                {row.plan_type.toLowerCase()}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'price_monthly',
      label: 'Monthly Price',
      render: (value) => (
        <span className="text-slate-100 font-semibold">
          ₹{value.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'price_yearly',
      label: 'Yearly Price',
      render: (value) => (
        <span className="text-slate-100 font-semibold">
          ₹{value.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'max_checkpoints',
      label: 'Checkpoints',
      render: (value) => (
        <div className="flex items-center space-x-2 text-slate-300">
          <MapPin className="w-4 h-4 text-slate-400" />
          <span>{value}</span>
        </div>
      ),
    },
    {
      key: 'max_monthly_visitors',
      label: 'Monthly Visitors',
      render: (value) => (
        <div className="flex items-center space-x-2 text-slate-300">
          <Users className="w-4 h-4 text-slate-400" />
          <span>{value.toLocaleString()}</span>
        </div>
      ),
    },
    {
      key: 'allowed_layers',
      label: 'Security Layers',
      render: (value) => (
        <div className="flex items-center space-x-1">
          {value.split(',').map((layer) => (
            <span
              key={layer}
              className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium"
            >
              {layer}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (value) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            value
              ? 'bg-green-500/20 text-green-400'
              : 'bg-red-500/20 text-red-400'
          }`}
        >
          {value ? 'Active' : 'Inactive'}
        </span>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-4xl font-bold text-slate-100 mb-2">Plans</h1>
          <p className="text-slate-400">
            Manage subscription plans and pricing
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center space-x-2 px-6 py-3 gradient-primary rounded-xl text-white font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all"
        >
          <Plus className="w-5 h-5" />
          <span>Add Plan</span>
        </motion.button>
      </motion.div>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan, index) => {
          const Icon =
            plan.plan_type === 'PRO'
              ? Crown
              : plan.plan_type === 'INTERMEDIATE'
              ? Zap
              : PackageCheck;
          const gradient =
            plan.plan_type === 'PRO'
              ? 'from-purple-500 to-pink-600'
              : plan.plan_type === 'INTERMEDIATE'
              ? 'from-blue-500 to-cyan-600'
              : 'from-green-500 to-emerald-600';

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="glass-effect rounded-2xl p-6 border border-slate-800 hover:border-slate-700 transition-all"
            >
              <div
                className={`w-14 h-14 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-4 shadow-lg`}
              >
                <Icon className="w-7 h-7 text-white" />
              </div>

              <h3 className="text-2xl font-bold text-slate-100 mb-2">
                {plan.plan_name}
              </h3>
              <p className="text-slate-400 text-sm mb-4 line-clamp-2">
                {plan.description}
              </p>

              <div className="mb-6">
                <div className="flex items-baseline space-x-2">
                  <span className="text-4xl font-bold text-gradient">
                    ₹{plan.price_monthly.toLocaleString()}
                  </span>
                  <span className="text-slate-400 text-sm">/month</span>
                </div>
                <p className="text-slate-500 text-sm mt-1">
                  or ₹{plan.price_yearly.toLocaleString()}/year
                </p>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center space-x-2 text-slate-300 text-sm">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>{plan.max_checkpoints} Security Checkpoints</span>
                </div>
                <div className="flex items-center space-x-2 text-slate-300 text-sm">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>{plan.max_security_personnel} Security Personnel</span>
                </div>
                <div className="flex items-center space-x-2 text-slate-300 text-sm">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>
                    {plan.max_monthly_visitors.toLocaleString()} Monthly
                    Visitors
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-slate-300 text-sm">
                  <Check className="w-4 h-4 text-green-400" />
                  <span>Layers: {plan.allowed_layers}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleEdit(plan)}
                  className="flex-1 py-2 px-4 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-100 text-sm font-medium transition-all"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(plan)}
                  className="flex-1 py-2 px-4 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 text-sm font-medium transition-all"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Data Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <DataTable
          columns={columns}
          data={plans}
          onEdit={handleEdit}
          onDelete={handleDelete}
          searchPlaceholder="Search plans..."
        />
      </motion.div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-3xl glass-effect rounded-2xl p-8 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-2xl font-bold text-slate-100 mb-6">
              {editingPlan ? 'Edit Plan' : 'Add New Plan'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Plan Name */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    value={formData.plan_name}
                    onChange={(e) =>
                      setFormData({ ...formData, plan_name: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter plan name"
                    required
                  />
                </div>

                {/* Plan Type */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Plan Type *
                  </label>
                  <select
                    value={formData.plan_type}
                    onChange={(e) =>
                      setFormData({ ...formData, plan_type: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    required
                  >
                    <option value="BASE">Base</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="PRO">Pro</option>
                  </select>
                </div>

                {/* Description */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={3}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter description"
                  />
                </div>

                {/* Max Checkpoints */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Max Checkpoints *
                  </label>
                  <input
                    type="number"
                    value={formData.max_checkpoints}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        max_checkpoints: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter number"
                    min="1"
                    required
                  />
                </div>

                {/* Max Security Personnel */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Max Security Personnel *
                  </label>
                  <input
                    type="number"
                    value={formData.max_security_personnel}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        max_security_personnel: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter number"
                    min="1"
                    required
                  />
                </div>

                {/* Max Monthly Visitors */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Max Monthly Visitors *
                  </label>
                  <input
                    type="number"
                    value={formData.max_monthly_visitors}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        max_monthly_visitors: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter number"
                    min="1"
                    required
                  />
                </div>

                {/* Allowed Layers */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Allowed Security Layers *
                  </label>
                  <div className="flex items-center space-x-4">
                    {['L1', 'L2', 'L3'].map((layer) => (
                      <label
                        key={layer}
                        className="flex items-center space-x-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={formData.allowed_layers.includes(layer)}
                          onChange={() => handleLayerToggle(layer)}
                          className="w-5 h-5 rounded bg-slate-800 border-slate-700 text-purple-500 focus:ring-2 focus:ring-purple-500"
                        />
                        <span className="text-slate-300">{layer}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Monthly Price */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Monthly Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={formData.price_monthly}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price_monthly: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter price"
                    min="0"
                    required
                  />
                </div>

                {/* Yearly Price */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Yearly Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={formData.price_yearly}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price_yearly: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter price"
                    min="0"
                    required
                  />
                </div>

                {/* Features */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Features (comma-separated)
                  </label>
                  <textarea
                    value={formData.features}
                    onChange={(e) =>
                      setFormData({ ...formData, features: e.target.value })
                    }
                    rows={3}
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Feature 1, Feature 2, Feature 3"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center space-x-4 pt-4">
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-3 px-4 gradient-primary rounded-xl text-white font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all"
                >
                  {editingPlan ? 'Update Plan' : 'Create Plan'}
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-100 font-semibold transition-all"
                >
                  Cancel
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}