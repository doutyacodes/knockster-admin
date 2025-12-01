// app/guest-qr/[code]/page.js
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  QrCode,
  Clock,
  User,
  Building2,
  Calendar,
  Shield,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Lock,
  KeyRound,
  Phone,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import QRCodeLib from 'qrcode';
import { use } from 'react';

export default function GuestQRPage({ params }) {
  const resolvedParams = use(params);
  const invitationCode = resolvedParams.code;

  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState(null);
  const [qrCodeURL, setQrCodeURL] = useState('');
  const [securityLayer, setSecurityLayer] = useState(null);
  
  // L2 OTP State
  const [otpGenerated, setOtpGenerated] = useState(false);
  const [displayOtp, setDisplayOtp] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [pollingOtp, setPollingOtp] = useState(false);
  
  // L1 Dynamic QR State
  const [countdown, setCountdown] = useState(60);
  const [qrRefreshKey, setQrRefreshKey] = useState(0);

  // Fetch invitation details
  useEffect(() => {
    fetchInvitation();
  }, [invitationCode]);

  // L1: Dynamic QR regeneration every 60 seconds
  useEffect(() => {
    if (!invitation || securityLayer !== 'L1') return;

    const interval = setInterval(() => {
      setQrRefreshKey((prev) => prev + 1);
      setCountdown(60);
      generateDynamicQR();
    }, 60000); // 60 seconds

    return () => clearInterval(interval);
  }, [invitation, securityLayer]);

  // Countdown timer for L1
  useEffect(() => {
    if (securityLayer !== 'L1') return;

    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 60));
    }, 1000);

    return () => clearInterval(timer);
  }, [securityLayer]);

  // L2: Poll for OTP generation every 3 seconds
  useEffect(() => {
    if (securityLayer !== 'L2' || otpVerified || otpGenerated) return;

    setPollingOtp(true);
    const pollInterval = setInterval(async () => {
      await checkOtpStatus();
    }, 3000); // Poll every 3 seconds

    return () => clearInterval(pollInterval);
  }, [securityLayer, otpVerified, otpGenerated]);

  const fetchInvitation = async () => {
    try {
      const res = await fetch(`/api/guest-access/search?code=${invitationCode}`);
      const data = await res.json();

      if (res.ok && data.invitation) {
        setInvitation(data.invitation);
        
        // Check if OTP is already verified
        if (data.invitation.otp_verified) {
          setOtpVerified(true);
        }
        
        // Check if OTP was generated
        if (data.invitation.otp_code && !data.invitation.otp_verified) {
          setOtpGenerated(true);
          setDisplayOtp(data.invitation.otp_code);
        }
        
        // Fetch security layer from entity layers
        const layerRes = await fetch(`/api/guest-access/security-layer?entity_id=${data.invitation.entity_id}`);
        const layerData = await layerRes.json();
        
        if (layerData.layer) {
          setSecurityLayer(layerData.layer);
          
          if (layerData.layer === 'L1') {
            generateDynamicQR();
          } else if (layerData.layer === 'L2') {
            generateStaticQR(data.invitation);
          }
        }
      } else {
        toast.error('Invitation not found');
      }
    } catch (error) {
      toast.error('Failed to load invitation');
    } finally {
      setLoading(false);
    }
  };

  const checkOtpStatus = async () => {
    try {
      const res = await fetch(`/api/guest-access/otp-status?code=${invitationCode}`);
      const data = await res.json();

      if (data.otp_generated && !otpGenerated) {
        setOtpGenerated(true);
        setDisplayOtp(data.otp_code);
        toast.success('Security has generated your OTP!', {
          icon: '🔑',
          duration: 5000,
        });
      }

      if (data.otp_verified && !otpVerified) {
        setOtpVerified(true);
        toast.success('OTP verified by security!', {
          icon: '✅',
        });
      }
    } catch (error) {
      console.error('Failed to check OTP status:', error);
    }
  };

  const generateDynamicQR = async () => {
    if (!invitation) return;

    try {
      const timestamp = Date.now();
      const qrData = JSON.stringify({
        invitation_code: invitation.invitation_code,
        guest_name: invitation.guest_name,
        entity_id: invitation.entity_id,
        timestamp: timestamp,
        type: 'L1_DYNAMIC',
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
      console.error('QR generation error:', error);
    }
  };

  const generateStaticQR = async (invitationData) => {
    try {
      const qrData = JSON.stringify({
        invitation_code: invitationData.invitation_code,
        guest_name: invitationData.guest_name,
        entity_id: invitationData.entity_id,
        type: 'L2_STATIC',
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
      console.error('QR generation error:', error);
    }
  };

  const getLayerColor = (layer) => {
    switch (layer) {
      case 'L1':
        return 'from-green-500 to-emerald-600';
      case 'L2':
        return 'from-orange-500 to-amber-600';
      case 'L3':
        return 'from-red-500 to-rose-600';
      default:
        return 'from-purple-500 to-blue-600';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-500 mx-auto mb-4"></div>
          <p className="text-slate-400 text-lg">Loading your access code...</p>
        </div>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-100 mb-2">
            Invitation Not Found
          </h2>
          <p className="text-slate-400">
            The invitation code is invalid or has been deleted.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-purple-500/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-blue-500/10 to-transparent rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center mb-4">
            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getLayerColor(securityLayer)} flex items-center justify-center shadow-lg`}>
              <QrCode className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-slate-100 mb-2">
            Your Guest Pass
          </h1>
          <p className="text-lg text-slate-400">
            {invitation.guest_name}
          </p>
        </motion.div>

        {/* Security Layer Badge */}
        {securityLayer && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center justify-center mb-6"
          >
            <div className={`flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r ${getLayerColor(securityLayer)} text-white shadow-lg`}>
              <Shield className="w-5 h-5" />
              <span className="font-bold">Security Layer {securityLayer}</span>
            </div>
          </motion.div>
        )}

        {/* L2 Flow - Waiting for Security to Scan */}
        {securityLayer === 'L2' && !otpGenerated && !otpVerified && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <div className="glass-effect rounded-2xl p-8 border border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-amber-500/10">
              <div className="text-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center mx-auto mb-6"
                >
                  <QrCode className="w-10 h-10 text-white" />
                </motion.div>
                
                <h3 className="text-2xl font-bold text-orange-300 mb-3">
                  Show QR Code to Security
                </h3>
                <p className="text-orange-400/80 mb-6 text-lg">
                  Security personnel will scan your QR code below and generate an OTP
                </p>

                <div className="flex items-center justify-center gap-2 text-orange-300">
                  <div className="animate-pulse">●</div>
                  <div className="animate-pulse delay-100">●</div>
                  <div className="animate-pulse delay-200">●</div>
                  <span className="ml-2 text-sm">Waiting for security to scan...</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* L2 OTP Display Section - After Security Scans */}
        <AnimatePresence>
          {securityLayer === 'L2' && otpGenerated && !otpVerified && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mb-6"
            >
              <div className="glass-effect rounded-2xl p-8 border border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-amber-500/10 relative overflow-hidden">
                {/* Animated sparkles */}
                <motion.div
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5]
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute top-4 right-4"
                >
                  <Sparkles className="w-6 h-6 text-orange-400" />
                </motion.div>

                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-2xl font-bold text-green-300 mb-2">
                    OTP Generated by Security!
                  </h3>
                  <p className="text-orange-400/80 mb-6">
                    Share this OTP with the security personnel
                  </p>

                  {/* Large OTP Display */}
                  <div className="bg-slate-900/80 rounded-2xl p-8 mb-6 border border-orange-500/20">
                    <p className="text-sm text-orange-400 mb-3 uppercase tracking-wider">Your OTP Code</p>
                    <motion.div
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      className="text-7xl font-mono font-bold text-orange-300 tracking-[0.3em] mb-4"
                    >
                      {displayOtp}
                    </motion.div>
                    <div className="flex items-center justify-center gap-2 text-orange-400/60 text-sm">
                      <Clock className="w-4 h-4" />
                      <span>Valid for 5 minutes</span>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="bg-orange-500/10 rounded-xl p-4 border border-orange-500/20">
                    <div className="flex items-start gap-3 text-left">
                      <Phone className="w-5 h-5 text-orange-400 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-orange-300 space-y-2">
                        <p className="font-semibold">Next Steps:</p>
                        <ul className="space-y-1 text-orange-300/80">
                          <li>• Tell this OTP to the security personnel</li>
                          <li>• Security will verify the OTP on their device</li>
                          <li>• After verification, your QR will be approved</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Waiting indicator */}
                  <div className="mt-6 flex items-center justify-center gap-2 text-orange-300">
                    <div className="animate-pulse">●</div>
                    <div className="animate-pulse delay-100">●</div>
                    <div className="animate-pulse delay-200">●</div>
                    <span className="ml-2 text-sm">Waiting for security to verify OTP...</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* L2 OTP Verified Success */}
        {securityLayer === 'L2' && otpVerified && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6"
          >
            <div className="glass-effect rounded-2xl p-6 border border-green-500/30 bg-gradient-to-br from-green-500/10 to-emerald-500/10">
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-green-300">Access Approved!</h3>
                  <p className="text-sm text-green-400/80">Security has verified your OTP. You may proceed.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Main QR Code Section */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          key={qrRefreshKey}
          className="glass-effect rounded-2xl p-8 border border-slate-800 mb-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* QR Code */}
            <div className="flex flex-col items-center">
              <div className="bg-white p-6 rounded-2xl shadow-2xl mb-4 relative">
                {qrCodeURL && (
                  <img
                    src={qrCodeURL}
                    alt="QR Code"
                    className="w-full h-auto"
                  />
                )}
                
                {/* L1 Dynamic Indicator */}
                {securityLayer === 'L1' && (
                  <div className="absolute top-2 right-2 bg-green-500 rounded-full px-3 py-1 flex items-center gap-1 shadow-lg">
                    <RefreshCw className="w-3 h-3 text-white animate-spin" />
                    <span className="text-xs font-bold text-white">LIVE</span>
                  </div>
                )}

                {/* L2 Status Indicator */}
                {securityLayer === 'L2' && otpVerified && (
                  <div className="absolute top-2 right-2 bg-green-500 rounded-full px-3 py-1 flex items-center gap-1 shadow-lg">
                    <CheckCircle className="w-3 h-3 text-white" />
                    <span className="text-xs font-bold text-white">VERIFIED</span>
                  </div>
                )}
              </div>

              {/* L1 Countdown Timer */}
              {securityLayer === 'L1' && (
                <div className="w-full p-4 bg-green-500/10 rounded-xl border border-green-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-green-400 font-semibold">
                      QR Refreshes In
                    </span>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-green-400" />
                      <span className="text-2xl font-mono font-bold text-green-300">
                        {countdown}s
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                      initial={{ width: '100%' }}
                      animate={{ width: `${(countdown / 60) * 100}%` }}
                      transition={{ duration: 1, ease: 'linear' }}
                    />
                  </div>
                </div>
              )}

              {/* Invitation Code */}
              <div className="w-full p-4 bg-purple-500/10 rounded-xl border border-purple-500/20 mt-4">
                <p className="text-xs text-purple-400 mb-1 text-center">
                  Invitation Code
                </p>
                <p className="text-2xl font-mono font-bold text-purple-300 text-center tracking-wider">
                  {invitation.invitation_code}
                </p>
              </div>
            </div>

            {/* Visit Details */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-slate-100 mb-4">
                Visit Information
              </h2>

              {/* Guest Info */}
              <div className="p-4 bg-slate-800/30 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-semibold text-purple-400 uppercase">
                    Guest Details
                  </span>
                </div>
                <p className="text-lg font-bold text-slate-100 mb-1">
                  {invitation.guest_name}
                </p>
                <p className="text-sm text-slate-400">{invitation.guest_phone}</p>
                {invitation.guest_company && (
                  <p className="text-sm text-slate-400 mt-1">
                    <Building2 className="w-3 h-3 inline mr-1" />
                    {invitation.guest_company}
                  </p>
                )}
              </div>

              {/* Host Info */}
              <div className="p-4 bg-slate-800/30 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-semibold text-blue-400 uppercase">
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
                <p className="text-sm text-slate-400">{invitation.employee_phone}</p>
              </div>

              {/* Schedule */}
              <div className="p-4 bg-slate-800/30 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-green-400" />
                  <span className="text-xs font-semibold text-green-400 uppercase">
                    Schedule
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-400">Date</span>
                    <span className="text-sm font-semibold text-slate-100">
                      {new Date(invitation.expected_start_time).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-400">Time</span>
                    <span className="text-sm font-semibold text-slate-100">
                      {new Date(invitation.expected_start_time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      -{' '}
                      {new Date(invitation.expected_end_time).toLocaleTimeString([], {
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
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-orange-400" />
                    <span className="text-xs font-semibold text-orange-400 uppercase">
                      Purpose
                    </span>
                  </div>
                  <p className="text-sm text-slate-300">
                    {invitation.purpose_of_visit}
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Instructions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-2xl p-6 border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-purple-500/10"
        >
          <div className="flex items-start gap-3">
            <CheckCircle className="w-6 h-6 text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-blue-400 mb-2">
                {securityLayer === 'L1' ? 'L1 Security Instructions' : 'L2 Security Instructions'}
              </p>
              <ul className="text-sm text-blue-300 space-y-1.5">
                {securityLayer === 'L1' ? (
                  <>
                    <li>• Show this QR code at the security checkpoint</li>
                    <li>• QR code refreshes every 60 seconds for security</li>
                    <li>• Keep this page open during your visit</li>
                    <li>• Carry a valid ID proof</li>
                  </>
                ) : (
                  <>
                    <li>• Step 1: Show QR code to security personnel</li>
                    <li>• Step 2: Security scans QR and generates OTP</li>
                    <li>• Step 3: OTP appears on this screen automatically</li>
                    <li>• Step 4: Tell the OTP to security for verification</li>
                    <li>• Step 5: After verification, you can proceed</li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}