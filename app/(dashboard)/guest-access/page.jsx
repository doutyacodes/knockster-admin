// app/(dashboard)/guest-access/page.js
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  QrCode,
  Phone,
  AlertCircle,
  Copy,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function GuestAccessPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [invitation, setInvitation] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!searchQuery) {
      toast.error('Please enter a phone number or invitation code');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/guest-access/search?${searchType}=${searchQuery}`
      );
      const data = await res.json();

      if (res.ok && data.invitation) {
        setInvitation(data.invitation);
        toast.success('Invitation found!');
      } else {
        toast.error(data.error || 'No invitation found');
        setInvitation(null);
      }
    } catch (error) {
      toast.error('Failed to search invitation');
    } finally {
      setLoading(false);
    }
  };

  const copyGuestLink = () => {
    const baseUrl = window.location.origin;
    const guestLink = `${baseUrl}/guest-qr/${invitation.invitation_code}`;
    
    navigator.clipboard.writeText(guestLink);
    setCopied(true);
    toast.success('Link copied to clipboard!');
    
    setTimeout(() => setCopied(false), 3000);
  };

  const openGuestLink = () => {
    const baseUrl = window.location.origin;
    const guestLink = `${baseUrl}/guest-qr/${invitation.invitation_code}`;
    window.open(guestLink, '_blank');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE':
        return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'COMPLETED':
        return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      case 'PENDING':
        return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'CANCELLED':
        return 'text-red-400 bg-red-500/20 border-red-500/30';
      default:
        return 'text-slate-400 bg-slate-500/20 border-slate-500/30';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-purple-500/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-blue-500/10 to-transparent rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center mb-6">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
              <QrCode className="w-10 h-10 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold text-slate-100 mb-4">
            Guest Access Portal
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Search for your invitation and get your unique guest access link
          </p>
        </motion.div>

        {/* Search Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <form onSubmit={handleSearch}>
            <div className="glass-effect rounded-2xl p-8 border border-slate-800">
              {/* Search Type Toggle */}
              <div className="flex items-center justify-center gap-4 mb-6">
                <button
                  type="button"
                  onClick={() => setSearchType('phone')}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all ${
                    searchType === 'phone'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-600 text-white shadow-lg shadow-purple-500/30'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Phone className="w-4 h-4 inline mr-2" />
                  Phone Number
                </button>
                <button
                  type="button"
                  onClick={() => setSearchType('code')}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all ${
                    searchType === 'code'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-600 text-white shadow-lg shadow-purple-500/30'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <QrCode className="w-4 h-4 inline mr-2" />
                  Invitation Code
                </button>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-slate-800/50 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-lg"
                  placeholder={
                    searchType === 'phone'
                      ? 'Enter your phone number'
                      : 'Enter invitation code'
                  }
                />
              </div>

              {/* Search Button */}
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full mt-6 py-4 bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 rounded-xl text-white font-bold text-lg shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                    <span>Searching...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <Search className="w-5 h-5" />
                    <span>Search Invitation</span>
                  </div>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>

        {/* Results */}
        {invitation && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="glass-effect rounded-2xl p-8 border border-slate-800">
              {/* Status Badge */}
              <div className="flex items-center justify-center mb-6">
                <div
                  className={`flex items-center gap-2 px-6 py-3 rounded-full border ${getStatusColor(
                    invitation.visit_status
                  )}`}
                >
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-semibold text-sm uppercase">
                    {invitation.visit_status}
                  </span>
                </div>
              </div>

              {/* Invitation Details */}
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-slate-100 mb-2">
                  {invitation.guest_name}
                </h2>
                <p className="text-slate-400 text-lg mb-1">
                  Meeting with {invitation.employee_name}
                </p>
                <p className="text-slate-500 text-sm">
                  {new Date(invitation.expected_start_time).toLocaleString()}
                </p>
              </div>

              {/* Guest Link Section */}
              <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 rounded-2xl p-6 border border-purple-500/20 mb-6">
                <div className="flex items-center gap-3 mb-4">
                  <QrCode className="w-6 h-6 text-purple-400" />
                  <h3 className="text-lg font-bold text-purple-300">
                    Your Guest Access Link
                  </h3>
                </div>

                <div className="bg-slate-900/50 rounded-xl p-4 mb-4 border border-slate-700">
                  <p className="text-slate-300 text-sm font-mono break-all">
                    {`${typeof window !== 'undefined' ? window.location.origin : ''}/guest-qr/${invitation.invitation_code}`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={copyGuestLink}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 hover:bg-purple-700 rounded-xl text-white font-semibold transition-all"
                  >
                    {copied ? (
                      <>
                        <CheckCircle className="w-5 h-5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-5 h-5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={openGuestLink}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl text-white font-semibold transition-all"
                  >
                    <ExternalLink className="w-5 h-5" />
                    <span>Open Link</span>
                  </motion.button>
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-blue-500/10 rounded-xl p-6 border border-blue-500/20">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-6 h-6 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-blue-400 mb-2">
                      How to Use Your Guest Link
                    </p>
                    <ul className="text-sm text-blue-300 space-y-1.5">
                      <li>• Copy the link above or open it directly</li>
                      <li>• The link will show your dynamic QR code</li>
                      <li>• Show the QR code at the security checkpoint</li>
                      <li>• For L2 security, you'll receive an OTP on your phone</li>
                      <li>• Keep this link saved for easy access</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {!invitation && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-600/20 flex items-center justify-center mx-auto mb-6">
              <QrCode className="w-12 h-12 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-300 mb-2">
              Search for Your Invitation
            </h3>
            <p className="text-slate-400">
              Enter your phone number or invitation code to get started
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}