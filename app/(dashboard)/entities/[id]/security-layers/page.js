// knockster-admin/app/(dashboard)/entities/[id]/security-layers/page.js
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Shield,
  Plus,
  Edit,
  Trash2,
  Power,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  QrCode,
  Smartphone,
  CreditCard,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function EntitySecurityLayersPage() {
  const params = useParams();
  const router = useRouter();
  const entityId = params.id;

  const [entity, setEntity] = useState(null);
  const [layers, setLayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingLayer, setEditingLayer] = useState(null);
  const [formData, setFormData] = useState({
    security_layer: 'L1',
    layer_name: '',
    description: '',
    requires_aadhaar: false,
    requires_otp: false,
    max_daily_visitors: 100,
  });

  useEffect(() => {
    fetchData();
  }, [entityId]);

  const fetchData = async () => {
    try {
      const [entityRes, layersRes] = await Promise.all([
        fetch(`/api/entities/${entityId}`),
        fetch(`/api/entities/${entityId}/security-layers`),
      ]);

      const entityData = await entityRes.json();
      const layersData = await layersRes.json();

      setEntity(entityData.entity);
      setLayers(layersData.layers || []);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingLayer
        ? `/api/entities/${entityId}/security-layers/${editingLayer.id}`
        : `/api/entities/${entityId}/security-layers`;
      const method = editingLayer ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success(
          editingLayer
            ? 'Security layer updated successfully'
            : 'Security layer created successfully'
        );
        setShowModal(false);
        resetForm();
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Operation failed');
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  const handleEdit = (layer) => {
    setEditingLayer(layer);
    setFormData({
      security_layer: layer.security_layer,
      layer_name: layer.layer_name,
      description: layer.description || '',
      requires_aadhaar: layer.requires_aadhaar,
      requires_otp: layer.requires_otp,
      max_daily_visitors: layer.max_daily_visitors || 100,
    });
    setShowModal(true);
  };

  const handleDelete = async (layer) => {
    if (
      !confirm(
        'Are you sure you want to delete this security layer? All associated checkpoints will be affected.'
      )
    )
      return;

    try {
      const res = await fetch(
        `/api/entities/${entityId}/security-layers/${layer.id}`,
        {
          method: 'DELETE',
        }
      );

      if (res.ok) {
        toast.success('Security layer deleted successfully');
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete security layer');
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  const toggleStatus = async (layer) => {
    try {
      const res = await fetch(
        `/api/entities/${entityId}/security-layers/${layer.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_active: !layer.is_active }),
        }
      );

      if (res.ok) {
        toast.success('Security layer status updated');
        fetchData();
      } else {
        toast.error('Failed to update status');
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  const resetForm = () => {
    setFormData({
      security_layer: 'L1',
      layer_name: '',
      description: '',
      requires_aadhaar: false,
      requires_otp: false,
      max_daily_visitors: 100,
    });
    setEditingLayer(null);
  };

  const getLayerIcon = (layer) => {
    switch (layer) {
      case 'L1':
        return QrCode;
      case 'L2':
        return Smartphone;
      case 'L3':
        return CreditCard;
      default:
        return Shield;
    }
  };

  const getLayerColor = (layer) => {
    switch (layer) {
      case 'L1':
        return 'from-green-500 to-emerald-600';
      case 'L2':
        return 'from-blue-500 to-cyan-600';
      case 'L3':
        return 'from-purple-500 to-pink-600';
      default:
        return 'from-slate-500 to-slate-600';
    }
  };

  const getLayerDescription = (layer) => {
    switch (layer) {
      case 'L1':
        return 'QR Code scanning only';
      case 'L2':
        return 'QR Code + OTP verification';
      case 'L3':
        return 'Full Aadhaar verification';
      default:
        return 'Unknown';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
        <Link
          href="/entities"
          className="inline-flex items-center space-x-2 text-slate-400 hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Entities</span>
        </Link>
      </motion.div>

      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-4xl font-bold text-slate-100 mb-2">
            Security Layers
          </h1>
          <p className="text-slate-400">
            Configure security verification levels for{' '}
            <span className="text-purple-400 font-semibold">
              {entity?.entity_name}
            </span>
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
          <span>Add Security Layer</span>
        </motion.button>
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-blue-500/30 bg-blue-500/5"
      >
        <div className="flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" />
          <div>
            <h3 className="text-lg font-semibold text-blue-400 mb-2">
              About Security Layers
            </h3>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>
                • <strong>L1 (QR Only)</strong>: Basic verification with QR code
                scanning
              </li>
              <li>
                • <strong>L2 (QR + OTP)</strong>: Enhanced security with OTP
                verification
              </li>
              <li>
                • <strong>L3 (Aadhaar)</strong>: Maximum security with Aadhaar
                verification
              </li>
            </ul>
          </div>
        </div>
      </motion.div>

      {/* Layers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {layers.map((layer, index) => {
          const Icon = getLayerIcon(layer.security_layer);
          return (
            <motion.div
              key={layer.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="glass-effect rounded-2xl p-6 border border-slate-800 hover:border-slate-700 transition-all"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-14 h-14 rounded-xl bg-gradient-to-br ${getLayerColor(
                      layer.security_layer
                    )} flex items-center justify-center shadow-lg`}
                  >
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-100">
                      {layer.security_layer}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {getLayerDescription(layer.security_layer)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => toggleStatus(layer)}
                  className={`p-2 rounded-lg transition-colors ${
                    layer.is_active
                      ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                      : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                  }`}
                >
                  <Power className="w-4 h-4" />
                </button>
              </div>

              {/* Layer Name */}
              <div className="mb-4">
                <h4 className="text-lg font-semibold text-slate-100 mb-2">
                  {layer.layer_name}
                </h4>
                {layer.description && (
                  <p className="text-sm text-slate-400">{layer.description}</p>
                )}
              </div>

              {/* Requirements */}
              <div className="space-y-2 mb-4 p-4 bg-slate-800/30 rounded-xl">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">OTP Required</span>
                  {layer.requires_otp ? (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  ) : (
                    <span className="text-slate-500">No</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Aadhaar Required</span>
                  {layer.requires_aadhaar ? (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  ) : (
                    <span className="text-slate-500">No</span>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="mb-4 p-3 bg-blue-500/10 rounded-xl border border-blue-500/20">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-blue-400">Max Daily Visitors</span>
                  <span className="text-blue-400 font-bold text-lg">
                    {layer.max_daily_visitors || '∞'}
                  </span>
                </div>
              </div>

              {/* Status */}
              <div className="mb-4">
                <span
                  className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                    layer.is_active
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  {layer.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleEdit(layer)}
                  className="flex-1 py-2 px-4 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-100 text-sm font-medium transition-all flex items-center justify-center space-x-2"
                >
                  <Edit className="w-4 h-4" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDelete(layer)}
                  className="flex-1 py-2 px-4 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 text-sm font-medium transition-all flex items-center justify-center space-x-2"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Empty State */}
      {layers.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <Shield className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-300 mb-2">
            No security layers configured
          </h3>
          <p className="text-slate-400 mb-6">
            Add security layers to enable checkpoint verification
          </p>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="px-6 py-3 gradient-primary rounded-xl text-white font-semibold"
          >
            Add Security Layer
          </button>
        </motion.div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl glass-effect rounded-2xl p-8"
          >
            <h2 className="text-2xl font-bold text-slate-100 mb-6">
              {editingLayer ? 'Edit Security Layer' : 'Add New Security Layer'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Security Layer Type */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Security Layer Type *
                </label>
                <select
                  value={formData.security_layer}
                  onChange={(e) => {
                    const layer = e.target.value;
                    setFormData({
                      ...formData,
                      security_layer: layer,
                      requires_otp: layer === 'L2' || layer === 'L3',
                      requires_aadhaar: layer === 'L3',
                    });
                  }}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  required
                  disabled={editingLayer}
                >
                  <option value="L1">L1 - QR Code Only</option>
                  <option value="L2">L2 - QR Code + OTP</option>
                  <option value="L3">L3 - Aadhaar Verification</option>
                </select>
                {editingLayer && (
                  <p className="text-xs text-slate-400 mt-2">
                    Security layer type cannot be changed
                  </p>
                )}
              </div>

              {/* Layer Name */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Layer Name *
                </label>
                <input
                  type="text"
                  value={formData.layer_name}
                  onChange={(e) =>
                    setFormData({ ...formData, layer_name: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="e.g., Basic Entry, Secure Access, VIP Entry"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                  placeholder="Describe the purpose and use case for this security layer"
                />
              </div>

              {/* Max Daily Visitors */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Max Daily Visitors
                </label>
                <input
                  type="number"
                  value={formData.max_daily_visitors}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      max_daily_visitors: parseInt(e.target.value) || 0,
                    })
                  }
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="100"
                  min="0"
                />
                <p className="text-xs text-slate-400 mt-2">
                  Set to 0 for unlimited visitors
                </p>
              </div>

              {/* Requirements Display */}
              <div className="glass-effect rounded-xl p-4 border border-slate-800">
                <h3 className="text-sm font-semibold text-slate-300 mb-3">
                  Verification Requirements
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    {formData.requires_otp ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-600"></div>
                    )}
                    <span className="text-sm text-slate-300">OTP Verification</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {formData.requires_aadhaar ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-600"></div>
                    )}
                    <span className="text-sm text-slate-300">
                      Aadhaar Verification
                    </span>
                  </div>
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
                  {editingLayer ? 'Update Security Layer' : 'Create Security Layer'}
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