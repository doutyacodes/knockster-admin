// app/(dashboard)/guest-access/page.js
'use client';

import { useState } from 'react';

import { motion } from 'framer-motion';
import {
  Search,
  QrCode,
  Download,
  Calendar,
  Clock,
  User,
  Building2,
  MapPin,
  Phone,
  Mail,
  AlertCircle,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import QRCodeLib from 'qrcode';

export default function GuestAccessPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [invitation, setInvitation] = useState(null);
  const [qrCodeURL, setQrCodeURL] = useState('');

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
        await generateQRCode(data.invitation);
      } else {
        toast.error(data.error || 'No invitation found');
        setInvitation(null);
        setQrCodeURL('');
      }
    } catch (error) {
      toast.error('Failed to search invitation');
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = async (invitationData) => {
    try {
      const qrData = JSON.stringify({
        invitation_code: invitationData.invitation_code,
        guest_name: invitationData.guest_name,
        entity_id: invitationData.entity_id,
      });

      const qrURL = await QRCodeLib.toDataURL(qrData, {
        width: 400,
        margin: 2,
        color: {
          dark: '#1e293b',
          light: '#f1f5f9',
        },
      });

      setQrCodeURL(qrURL);
    } catch (error) {
      toast.error('Failed to generate QR code');
    }
  };

  const downloadQR = () => {
    if (!qrCodeURL) return;

    const link = document.createElement('a');
    link.download = `invitation-${invitation.invitation_code}.png`;
    link.href = qrCodeURL;
    link.click();
    toast.success('QR code downloaded');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE':
        return 'text-green-400 bg-green-500/20';
      case 'COMPLETED':
        return 'text-blue-400 bg-blue-500/20';
      case 'PENDING':
        return 'text-orange-400 bg-orange-500/20';
      case 'CANCELLED':
        return 'text-red-400 bg-red-500/20';
      default:
        return 'text-slate-400 bg-slate-500/20';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'ACTIVE':
        return <CheckCircle className="w-5 h-5" />;
      case 'COMPLETED':
        return <CheckCircle className="w-5 h-5" />;
      case 'PENDING':
        return <Clock className="w-5 h-5" />;
      case 'CANCELLED':
        return <XCircle className="w-5 h-5" />;
      default:
        return <AlertCircle className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-purple-500/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-blue-500/10 to-transparent rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-12">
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
            Enter your phone number or invitation code to view your QR code and visit details
          </p>
        </motion.div>

        {/* Search Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-2xl mx-auto mb-12"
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
            className="max-w-4xl mx-auto"
          >
            <div className="glass-effect rounded-2xl p-8 border border-slate-800">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - QR Code */}
                <div className="flex flex-col items-center">
                  <div className="bg-white p-6 rounded-2xl shadow-2xl mb-6">
                    {qrCodeURL && (
                      <img
                        src={qrCodeURL}
                        alt="QR Code"
                        className="w-full h-auto"
                      />
                    )}
                  </div>

                  {/* Invitation Code */}
                  <div className="w-full p-4 bg-purple-500/10 rounded-xl border border-purple-500/20 mb-4">
                    <p className="text-xs text-purple-400 mb-1 text-center">
                      Invitation Code
                    </p>
                    <p className="text-2xl font-mono font-bold text-purple-300 text-center tracking-wider">
                      {invitation.invitation_code}
                    </p>
                  </div>

                  {/* Download Button */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={downloadQR}
                    className="w-full py-3 bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 rounded-xl text-white font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5" />
                    <span>Download QR Code</span>
                  </motion.button>

                  {/* Status Badge */}
                  <div className="mt-4 w-full">
                    <div
                      className={`flex items-center justify-center gap-2 px-4 py-2 rounded-full ${getStatusColor(
                        invitation.visit_status
                      )}`}
                    >
                      {getStatusIcon(invitation.visit_status)}
                      <span className="font-semibold">
                        {invitation.visit_status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column - Details */}
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-100 mb-6">
                      Visit Details
                    </h2>

                    <div className="space-y-4">
                      {/* Guest Info */}
                      <div className="p-4 bg-slate-800/30 rounded-xl">
                        <div className="flex items-center gap-3 mb-3">
                          <User className="w-5 h-5 text-purple-400" />
                          <span className="text-sm font-semibold text-purple-400">
                            Guest Information
                          </span>
                        </div>
                        <p className="text-lg font-bold text-slate-100 mb-1">
                          {invitation.guest_name}
                        </p>
                        <p className="text-sm text-slate-400 mb-1">
                          <Phone className="w-4 h-4 inline mr-1" />
                          {invitation.guest_phone}
                        </p>
                        {invitation.guest_email && (
                          <p className="text-sm text-slate-400 mb-1">
                            <Mail className="w-4 h-4 inline mr-1" />
                            {invitation.guest_email}
                          </p>
                        )}
                        {invitation.guest_company && (
                          <p className="text-sm text-slate-400">
                            <Building2 className="w-4 h-4 inline mr-1" />
                            {invitation.guest_company}
                          </p>
                        )}
                      </div>

                      {/* Host Info */}
                      <div className="p-4 bg-slate-800/30 rounded-xl">
                        <div className="flex items-center gap-3 mb-3">
                          <User className="w-5 h-5 text-blue-400" />
                          <span className="text-sm font-semibold text-blue-400">
                            Meeting With
                          </span>
                        </div>
                        <p className="text-lg font-bold text-slate-100 mb-1">
                          {invitation.employee_name}
                        </p>
                        {invitation.employee_department && (
                          <p className="text-sm text-slate-400 mb-1">
                            {invitation.employee_department}
                          </p>
                        )}
                        <p className="text-sm text-slate-400">
                          <Phone className="w-4 h-4 inline mr-1" />
                          {invitation.employee_phone}
                        </p>
                      </div>

                      {/* Visit Schedule */}
                      <div className="p-4 bg-slate-800/30 rounded-xl">
                        <div className="flex items-center gap-3 mb-3">
                          <Calendar className="w-5 h-5 text-green-400" />
                          <span className="text-sm font-semibold text-green-400">
                            Schedule
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">Date</span>
                            <span className="text-sm font-semibold text-slate-100">
                              {new Date(
                                invitation.expected_start_time
                              ).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-400">Time</span>
                            <span className="text-sm font-semibold text-slate-100">
                              {new Date(
                                invitation.expected_start_time
                              ).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}{' '}
                              -{' '}
                              {new Date(
                                invitation.expected_end_time
                              ).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Purpose */}
                      {invitation.purpose_of_visit && (
                        <div className="p-4 bg-slate-800/30 rounded-xl">
                          <div className="flex items-center gap-3 mb-3">
                            <MapPin className="w-5 h-5 text-orange-400" />
                            <span className="text-sm font-semibold text-orange-400">
                              Purpose of Visit
                            </span>
                          </div>
                          <p className="text-sm text-slate-300">
                            {invitation.purpose_of_visit}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Important Note */}
                  <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-blue-400 mb-1">
                          Important Instructions
                        </p>
                        <ul className="text-xs text-blue-300 space-y-1">
                          <li>• Show this QR code at the security checkpoint</li>
                          <li>• Keep your phone ready for OTP verification</li>
                          <li>• Arrive within the scheduled time window</li>
                          <li>• Carry a valid ID proof</li>
                        </ul>
                      </div>
                    </div>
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
              Enter your phone number or invitation code to view your QR code
            </p>
          </motion.div>
        )}

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mt-16 text-slate-500 text-sm"
        >
          <p>© 2024 Knockster. All rights reserved.</p>
          <p className="mt-2">
            Need help? Contact support at{' '}
            <a
              href="mailto:support@knockster.com"
              className="text-purple-400 hover:text-purple-300"
            >
              support@knockster.com
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}