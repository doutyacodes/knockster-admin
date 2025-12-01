// app/(dashboard)/entities/page.js
"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import DataTable from "@/components/DataTable";
import { Plus, Briefcase, Building2, CreditCard, Calendar, Shield } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function EntitiesPage() {
  const [entities, setEntities] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingEntity, setEditingEntity] = useState(null);
  const [formData, setFormData] = useState({
    organization_id: "",
    plan_id: "",
    entity_name: "",
    entity_code: "",
    entity_type: "",
    description: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    pincode: "",
    contact_person_name: "",
    contact_person_phone: "",
    contact_person_email: "",
    subscription_start_date: "",
    subscription_end_date: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [entitiesRes, orgsRes, plansRes] = await Promise.all([
        fetch("/api/entities"),
        fetch("/api/organizations"),
        fetch("/api/plans"),
      ]);

      const entitiesData = await entitiesRes.json();
      const orgsData = await orgsRes.json();
      const plansData = await plansRes.json();

      setEntities(entitiesData.entities || []);
      setOrganizations(orgsData.organizations || []);
      setPlans(plansData.plans || []);
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingEntity
        ? `/api/entities/${editingEntity.id}`
        : "/api/entities";
      const method = editingEntity ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success(
          editingEntity
            ? "Entity updated successfully"
            : "Entity created successfully"
        );
        setShowModal(false);
        resetForm();
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || "Operation failed");
      }
    } catch (error) {
      toast.error("Something went wrong");
    }
  };

  const handleEdit = (entity) => {
    setEditingEntity(entity);
    setFormData({
      organization_id: entity.organization_id || "",
      plan_id: entity.plan_id,
      entity_name: entity.entity_name,
      entity_code: entity.entity_code,
      entity_type: entity.entity_type || "",
      description: entity.description || "",
      address: entity.address || "",
      city: entity.city || "",
      state: entity.state || "",
      country: entity.country || "India",
      pincode: entity.pincode || "",
      contact_person_name: entity.contact_person_name || "",
      contact_person_phone: entity.contact_person_phone || "",
      contact_person_email: entity.contact_person_email || "",
      subscription_start_date: entity.subscription_start_date
        ? new Date(entity.subscription_start_date).toISOString().split("T")[0]
        : "",
      subscription_end_date: entity.subscription_end_date
        ? new Date(entity.subscription_end_date).toISOString().split("T")[0]
        : "",
    });
    setShowModal(true);
  };

  const handleDelete = async (entity) => {
    if (!confirm("Are you sure you want to delete this entity?")) return;

    try {
      const res = await fetch(`/api/entities/${entity.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Entity deleted successfully");
        fetchData();
      } else {
        toast.error("Failed to delete entity");
      }
    } catch (error) {
      toast.error("Something went wrong");
    }
  };

  const resetForm = () => {
    setFormData({
      organization_id: "",
      plan_id: "",
      entity_name: "",
      entity_code: "",
      entity_type: "",
      description: "",
      address: "",
      city: "",
      state: "",
      country: "India",
      pincode: "",
      contact_person_name: "",
      contact_person_phone: "",
      contact_person_email: "",
      subscription_start_date: "",
      subscription_end_date: "",
    });
    setEditingEntity(null);
  };

  const columns = [
    {
      key: "entity_name",
      label: "Entity",
      render: (value, row) => (
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-slate-100">{value}</p>
            <p className="text-xs text-slate-400">{row.entity_code}</p>
          </div>
        </div>
      ),
    },
    {
      key: "organization_name",
      label: "Organization",
      render: (value) => (
        <div className="flex items-center space-x-2 text-slate-300">
          <Building2 className="w-4 h-4 text-slate-400" />
          <span>{value || "Independent"}</span>
        </div>
      ),
    },
    {
      key: "plan_name",
      label: "Plan",
      render: (value, row) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            row.plan_type === "PRO"
              ? "bg-purple-500/20 text-purple-400"
              : row.plan_type === "INTERMEDIATE"
              ? "bg-blue-500/20 text-blue-400"
              : "bg-green-500/20 text-green-400"
          }`}
        >
          {value}
        </span>
      ),
    },
    {
      key: "is_subscription_active",
      label: "Subscription",
      render: (value) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            value
              ? "bg-green-500/20 text-green-400"
              : "bg-red-500/20 text-red-400"
          }`}
        >
          {value ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "contact_person_name",
      label: "Contact Person",
      render: (value, row) => (
        <div>
          <p className="text-slate-100">{value || "N/A"}</p>
          <p className="text-xs text-slate-400">{row.contact_person_phone}</p>
        </div>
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
          <h1 className="text-4xl font-bold text-slate-100 mb-2">Entities</h1>
          <p className="text-slate-400">
            Manage entities and their subscriptions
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
          <span>Add Entity</span>
        </motion.button>
      </motion.div>

      {/* Data Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <DataTable
          columns={columns}
          data={entities}
          onEdit={handleEdit}
          onDelete={handleDelete}
          searchPlaceholder="Search entities..."
        />
      </motion.div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-4xl glass-effect rounded-2xl p-8 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-2xl font-bold text-slate-100 mb-6">
              {editingEntity ? "Edit Entity" : "Add New Entity"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Organization */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Organization (Optional)
                  </label>
                  <select
                    value={formData.organization_id}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        organization_id: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  >
                    <option value="">Independent Entity</option>
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Plan */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Plan *
                  </label>
                  <select
                    value={formData.plan_id}
                    onChange={(e) =>
                      setFormData({ ...formData, plan_id: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    required
                  >
                    <option value="">Select Plan</option>
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.plan_name} - ₹{plan.price_monthly}/month
                      </option>
                    ))}
                  </select>
                </div>

                {/* Entity Name */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Entity Name *
                  </label>
                  <input
                    type="text"
                    value={formData.entity_name}
                    onChange={(e) =>
                      setFormData({ ...formData, entity_name: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter entity name"
                    required
                  />
                </div>

                {/* Entity Code */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Entity Code *
                  </label>
                  <input
                    type="text"
                    value={formData.entity_code}
                    onChange={(e) =>
                      setFormData({ ...formData, entity_code: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="E.g., ENT001"
                    required
                  />
                </div>

                {/* Entity Type */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Entity Type
                  </label>
                  <input
                    type="text"
                    value={formData.entity_type}
                    onChange={(e) =>
                      setFormData({ ...formData, entity_type: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="E.g., Hospital, School, Office"
                  />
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

                {/* Contact Person Name */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    value={formData.contact_person_name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact_person_name: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter name"
                  />
                </div>

                {/* Contact Person Phone */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Contact Person Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.contact_person_phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact_person_phone: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter phone"
                  />
                </div>

                {/* Contact Person Email */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Contact Person Email
                  </label>
                  <input
                    type="email"
                    value={formData.contact_person_email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact_person_email: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="Enter email"
                  />
                </div>

                {/* Subscription Start Date */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Subscription Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.subscription_start_date}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        subscription_start_date: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Subscription End Date */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Subscription End Date
                  </label>
                  <input
                    type="date"
                    value={formData.subscription_end_date}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        subscription_end_date: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center space-x-4 pt-4">
                {editingEntity && (
                  <Link
                    href={`/entities/${editingEntity.id}/security-layers`}
                    className="flex-1 py-2 px-4 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg text-blue-400 text-sm font-medium transition-all flex items-center justify-center space-x-2"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Manage Layers</span>
                  </Link>
                )}
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-3 px-4 gradient-primary rounded-xl text-white font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all"
                >
                  {editingEntity ? "Update Entity" : "Create Entity"}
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
