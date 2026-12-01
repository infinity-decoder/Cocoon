/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, MapPin, Camera, ArrowLeft, Check, Trash2, Save, Building2, ChevronDown, Sun, Moon, Laptop, Plus, Briefcase } from 'lucide-react';
import { motion } from 'motion/react';
import { PREBUILT_THEMES, useTheme } from '../../../core/theme';
import { AppSettings } from '../../../core/types';
import { triggerHapticFeedback } from '../../../core/utils/haptics';
import { WorkspaceWithProfile, UpdateBusinessWorkspaceParams } from '../../../application/services/WorkspaceService';

interface ProfileTabProps {
  settings: AppSettings;
  onChangeSettings: (updates: Partial<AppSettings>) => void;
  avatar: string; // base64
  onChangeAvatar: (base64: string) => void;
  onFactoryReset?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (jsonStr: string) => void;
  activeThemeId: string;
  onSelectTheme: (id: string) => void;
  onBack?: () => void;
  themeCardBg: string;
  themeBorder: string;
  themeRadius: string;
  themePrimary: string;
  themeSecondary?: string;
  onOpenWorkspaceSelector?: () => void;
  onOpenCreateBusiness?: () => void;
  activeWorkspaceName?: string;
  isBusinessMode?: boolean;
  currentWorkspace?: WorkspaceWithProfile | null;
  onUpdateBusiness?: (workspaceId: string, params: UpdateBusinessWorkspaceParams) => Promise<any>;
}

export default function ProfileTab({
  settings,
  onChangeSettings,
  avatar,
  onChangeAvatar,
  activeThemeId,
  onSelectTheme,
  onBack,
  themeCardBg,
  themeBorder,
  themeRadius,
  themePrimary = '#E74425',
  themeSecondary = '#C67764',
  onOpenWorkspaceSelector,
  onOpenCreateBusiness,
  activeWorkspaceName,
  isBusinessMode,
  currentWorkspace,
  onUpdateBusiness
}: ProfileTabProps) {
  const { theme, themeMode, setThemeMode } = useTheme();
  const isBusinessFeatureEnabled = settings.isBusinessModeEnabled !== false;
  const effectiveBusinessMode = Boolean(
    isBusinessMode &&
    isBusinessFeatureEnabled &&
    currentWorkspace &&
    currentWorkspace.type === 'business'
  );

  const [userName, setUserName] = useState(
    settings.userName || localStorage.getItem('cocoon_username') || localStorage.getItem('finflow_username') || ''
  );
  const [userEmail, setUserEmail] = useState(
    settings.userEmail || localStorage.getItem('cocoon_user_email') || ''
  );
  const [userPhone, setUserPhone] = useState(
    settings.userPhone || localStorage.getItem('cocoon_user_phone') || ''
  );
  const [userAddress, setUserAddress] = useState(
    settings.userAddress || localStorage.getItem('cocoon_user_address') || ''
  );
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Keep personal fields synced with authoritative settings
  useEffect(() => {
    setUserName(settings.userName || localStorage.getItem('cocoon_username') || localStorage.getItem('finflow_username') || '');
    setUserEmail(settings.userEmail || localStorage.getItem('cocoon_user_email') || '');
    setUserPhone(settings.userPhone || localStorage.getItem('cocoon_user_phone') || '');
    setUserAddress(settings.userAddress || localStorage.getItem('cocoon_user_address') || '');
  }, [settings.userName, settings.userEmail, settings.userPhone, settings.userAddress]);

  // Business profile state (shown when a business workspace is active)
  const [bizName, setBizName] = useState(currentWorkspace?.name || '');
  const [bizEmail, setBizEmail] = useState(currentWorkspace?.email || '');
  const [bizPhone, setBizPhone] = useState(currentWorkspace?.phone || '');
  const [bizAddress, setBizAddress] = useState(currentWorkspace?.address || '');
  const [ownerName, setOwnerName] = useState(currentWorkspace?.profile?.ownerName || '');
  const [ownerDesignation, setOwnerDesignation] = useState(currentWorkspace?.profile?.ownerDesignation || '');
  const [bizLogoUrl, setBizLogoUrl] = useState(currentWorkspace?.profile?.logoUrl || '');
  const [isSavingBusiness, setIsSavingBusiness] = useState(false);
  const [businessError, setBusinessError] = useState('');

  useEffect(() => {
    if (currentWorkspace && currentWorkspace.type === 'business') {
      setBizName(currentWorkspace.name || '');
      setBizEmail(currentWorkspace.email || '');
      setBizPhone(currentWorkspace.phone || '');
      setBizAddress(currentWorkspace.address || '');
      setOwnerName(currentWorkspace.profile?.ownerName || '');
      setOwnerDesignation(currentWorkspace.profile?.ownerDesignation || '');
      setBizLogoUrl(currentWorkspace.profile?.logoUrl || '');
      setBusinessError('');
    }
  }, [
    currentWorkspace?.id,
    currentWorkspace?.type,
    currentWorkspace?.name,
    currentWorkspace?.email,
    currentWorkspace?.phone,
    currentWorkspace?.address,
    currentWorkspace?.profile?.ownerName,
    currentWorkspace?.profile?.ownerDesignation,
    currentWorkspace?.profile?.logoUrl
  ]);

  // Image upload base64 converter
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        onChangeAvatar(base64);
        triggerHapticFeedback();
        setSavedFeedback(true);
        setTimeout(() => setSavedFeedback(false), 2500);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveAvatar = () => {
    triggerHapticFeedback();
    onChangeAvatar('');
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleBizLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentWorkspace || !onUpdateBusiness) return;
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setBizLogoUrl(base64);
      setBusinessError('');
      try {
        await onUpdateBusiness(currentWorkspace.id, { logoUrl: base64 });
        triggerHapticFeedback();
        setSavedFeedback(true);
        setTimeout(() => setSavedFeedback(false), 2500);
      } catch (err: any) {
        setBusinessError(err?.message || 'Failed to update business logo.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBizLogo = async () => {
    if (!currentWorkspace || !onUpdateBusiness) return;
    triggerHapticFeedback();
    setBizLogoUrl('');
    setBusinessError('');
    try {
      await onUpdateBusiness(currentWorkspace.id, { logoUrl: '' });
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    } catch (err: any) {
      setBusinessError(err?.message || 'Failed to remove business logo.');
    }
  };

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    triggerHapticFeedback();
    localStorage.setItem('cocoon_username', userName);
    localStorage.setItem('finflow_username', userName);
    localStorage.setItem('cocoon_user_email', userEmail);
    localStorage.setItem('cocoon_user_phone', userPhone);
    localStorage.setItem('cocoon_user_address', userAddress);

    onChangeSettings({
      userName,
      userEmail,
      userPhone,
      userAddress
    });

    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleSaveBusinessProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentWorkspace || !onUpdateBusiness) return;
    const trimmedName = bizName.trim();
    if (!trimmedName) {
      setBusinessError('Business name is required.');
      return;
    }

    setBusinessError('');
    setIsSavingBusiness(true);
    triggerHapticFeedback();
    try {
      await onUpdateBusiness(currentWorkspace.id, {
        name: trimmedName,
        email: bizEmail.trim(),
        phone: bizPhone.trim(),
        address: bizAddress.trim(),
        ownerName: ownerName.trim(),
        ownerDesignation: ownerDesignation.trim(),
        logoUrl: bizLogoUrl
      });
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 2500);
    } catch (err: any) {
      setBusinessError(err?.message || 'Failed to save business profile.');
    } finally {
      setIsSavingBusiness(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-5 select-none text-left" style={{ color: theme.textPrimary }}>
      {/* Top Header with Back to Home button & Workspace Switcher */}
      <div className="flex items-center justify-between pb-2 border-b gap-2" style={{ borderColor: theme.borderSubtle }}>
        {onBack ? (
          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback();
              onBack();
            }}
            className="flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-2xl text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-sm border"
            style={{
              backgroundColor: theme.surfaceMuted,
              borderColor: theme.borderSubtle,
              color: theme.textPrimary
            }}
          >
            <ArrowLeft size={14} style={{ color: theme.primary }} />
            <span>Back to Home</span>
          </button>
        ) : (
          <div className="text-xs font-bold uppercase tracking-wider font-mono" style={{ color: theme.textSecondary }}>
            Profile Settings
          </div>
        )}

        {/* Workspace Switcher Button */}
        {isBusinessFeatureEnabled && onOpenWorkspaceSelector ? (
          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback();
              onOpenWorkspaceSelector();
            }}
            className="px-3 py-1.5 min-h-[44px] rounded-xl border flex items-center gap-2 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95"
            style={{
              backgroundColor: effectiveBusinessMode ? `${theme.primary}18` : theme.surfaceMuted,
              borderColor: effectiveBusinessMode ? `${theme.primary}50` : theme.borderSubtle,
              color: effectiveBusinessMode ? theme.primary : theme.textPrimary
            }}
            title="Switch Workspace Context"
          >
            {effectiveBusinessMode ? (
              <Building2 size={15} style={{ color: theme.primary }} className="shrink-0" />
            ) : (
              <User size={15} style={{ color: theme.secondary || theme.primary }} className="shrink-0" />
            )}
            <div className="flex flex-col text-left">
              <span className="text-[8px] uppercase font-mono tracking-wider opacity-70" style={{ color: theme.textSecondary }}>Workspace</span>
              <span className="max-w-[110px] truncate text-xs font-bold" style={{ color: theme.textPrimary }}>
                {activeWorkspaceName || 'Personal'}
              </span>
            </div>
            <ChevronDown size={13} style={{ color: theme.textSecondary }} className="shrink-0" />
          </button>
        ) : (
          <span className="text-[10px] font-mono uppercase tracking-widest font-bold" style={{ color: theme.textSecondary }}>
            Preferences & Profile
          </span>
        )}
      </div>

      {/* Visual Avatar / Business Logo Section */}
      <div 
        className="w-full p-6 rounded-[28px] border flex flex-col items-center gap-4 relative overflow-hidden shadow-lg transition-colors"
        style={{
          backgroundColor: theme.surfaceElevated,
          borderColor: theme.borderSubtle
        }}
      >
        <div 
          className="absolute right-[-20px] top-[-20px] w-28 h-28 rounded-full blur-2xl pointer-events-none opacity-20"
          style={{ backgroundColor: theme.primary }}
        />

        {/* Large Avatar / Business Logo container */}
        <div 
          className="relative group w-28 h-28 rounded-full overflow-hidden border-2 border-dashed shadow-xl flex items-center justify-center transition-colors"
          style={{
            borderColor: `${theme.primary}60`,
            backgroundColor: theme.surfaceMuted
          }}
        >
          {(effectiveBusinessMode ? bizLogoUrl : avatar) ? (
            <img
              src={effectiveBusinessMode ? bizLogoUrl : avatar}
              alt={effectiveBusinessMode ? 'Business Logo' : 'Profile Avatar'}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ color: theme.textSecondary }}>
              {effectiveBusinessMode ? (
                <Building2 size={46} strokeWidth={1.5} />
              ) : (
                <User size={46} strokeWidth={1.5} />
              )}
            </div>
          )}

          {/* Quick upload overlay */}
          <label 
            className="absolute inset-0 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer text-[10px] font-bold"
            style={{ backgroundColor: theme.overlay, color: '#FFFFFF' }}
          >
            <Camera size={20} className="mb-1" style={{ color: theme.primary }} />
            {effectiveBusinessMode ? 'Change Logo' : 'Change Photo'}
            <input
              type="file"
              accept="image/*"
              onChange={effectiveBusinessMode ? handleBizLogoChange : handleAvatarChange}
              className="hidden"
            />
          </label>
        </div>

        {/* Avatar / Logo Action Controls */}
        <div className="flex items-center gap-2">
          <label 
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-sm border"
            style={{
              backgroundColor: `${theme.primary}18`,
              borderColor: `${theme.primary}40`,
              color: theme.primary
            }}
          >
            <Camera size={14} style={{ color: theme.primary }} />
            <span>{effectiveBusinessMode ? 'Update Logo' : 'Update Photo'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={effectiveBusinessMode ? handleBizLogoChange : handleAvatarChange}
              className="hidden"
            />
          </label>

          {(effectiveBusinessMode ? bizLogoUrl : avatar) && (
            <button
              type="button"
              onClick={effectiveBusinessMode ? handleRemoveBizLogo : handleRemoveAvatar}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-sm border"
              style={{
                backgroundColor: theme.dangerBg,
                borderColor: `${theme.danger}40`,
                color: theme.danger
              }}
              title={effectiveBusinessMode ? 'Remove business logo' : 'Remove profile picture'}
            >
              <Trash2 size={13} />
              <span>Remove</span>
            </button>
          )}
        </div>

        <div className="text-center">
          <h2 className="text-base font-bold tracking-tight" style={{ color: theme.textPrimary }}>
            {effectiveBusinessMode
              ? (bizName || currentWorkspace?.name || 'Business Profile')
              : (userName || 'User Profile')}
          </h2>
          <span className="text-[10px] font-mono uppercase tracking-widest mt-0.5 block" style={{ color: theme.textSecondary }}>
            {effectiveBusinessMode
              ? `${currentWorkspace?.profile?.businessType || 'Business'} · ${ownerDesignation ? `${ownerDesignation} · ` : ''}Workspace Account`
              : 'Offline Encrypted Account'}
          </span>
        </div>
      </div>

      {/* USER OR BUSINESS DETAILS EDITING FORM */}
      <div 
        className={`p-5 border flex flex-col gap-4 shadow-md ${themeRadius} text-left transition-colors`} 
        style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
      >
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: theme.borderSubtle }}>
          <div className="flex items-center gap-2.5">
            <div 
              className="p-2 rounded-xl border"
              style={{
                backgroundColor: `${theme.primary}15`,
                borderColor: `${theme.primary}30`,
                color: theme.primary
              }}
            >
              {effectiveBusinessMode ? <Building2 size={16} /> : <User size={16} />}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold" style={{ color: theme.textPrimary }}>
                {effectiveBusinessMode ? 'Business Profile' : 'Personal Information'}
              </span>
              <span className="text-[10px]" style={{ color: theme.textSecondary }}>
                {effectiveBusinessMode
                  ? 'Business contact & authorized representative'
                  : 'Username, contact & address details'}
              </span>
            </div>
          </div>

          {savedFeedback && (
            <span 
              className="text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 animate-fade-in border"
              style={{
                backgroundColor: theme.successBg,
                borderColor: `${theme.success}50`,
                color: theme.success
              }}
            >
              <Check size={12} strokeWidth={3} /> Saved
            </span>
          )}
        </div>

        {effectiveBusinessMode ? (
          <form onSubmit={handleSaveBusinessProfile} className="flex flex-col gap-3.5">
            {businessError && (
              <div
                className="p-2.5 rounded-xl border text-xs font-medium"
                style={{
                  backgroundColor: theme.dangerBg,
                  borderColor: `${theme.danger}40`,
                  color: theme.danger
                }}
              >
                {businessError}
              </div>
            )}

            {/* Business Name */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <Building2 size={12} style={{ color: theme.primary }} /> Business Name
              </label>
              <input
                type="text"
                value={bizName}
                onChange={(e) => {
                  setBizName(e.target.value);
                  if (businessError) setBusinessError('');
                }}
                placeholder="e.g. Horizon Retail Traders"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Business Email */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <Mail size={12} style={{ color: theme.primary }} /> Business Email
              </label>
              <input
                type="email"
                value={bizEmail}
                onChange={(e) => setBizEmail(e.target.value)}
                placeholder="e.g. accounts@business.com"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Business Mobile */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <Phone size={12} style={{ color: theme.primary }} /> Business Mobile
              </label>
              <input
                type="tel"
                value={bizPhone}
                onChange={(e) => setBizPhone(e.target.value)}
                placeholder="e.g. +92 300 1234567"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Business Address */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <MapPin size={12} style={{ color: theme.primary }} /> Address
              </label>
              <input
                type="text"
                value={bizAddress}
                onChange={(e) => setBizAddress(e.target.value)}
                placeholder="e.g. Suite 12, Commercial Area, City"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* User Full Name */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <User size={12} style={{ color: theme.primary }} /> User Full Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Muhammad Ali"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Designation */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <Briefcase size={12} style={{ color: theme.primary }} /> Designation
              </label>
              <input
                type="text"
                value={ownerDesignation}
                onChange={(e) => setOwnerDesignation(e.target.value)}
                placeholder="e.g. Owner / Managing Director"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isSavingBusiness}
              className="mt-1 w-full py-2.5 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95 disabled:opacity-60"
              style={{
                backgroundColor: theme.primary,
                color: theme.textOnPrimary || '#FFFFFF'
              }}
            >
              <Save size={14} />
              <span>{isSavingBusiness ? 'Saving Business Profile...' : 'Save Business Profile'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-3.5">
            {/* Username Field */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <User size={12} style={{ color: theme.primary }} /> Full Name / Username
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g. John Doe"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Email Field */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <Mail size={12} style={{ color: theme.primary }} /> Email Address
              </label>
              <input
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="e.g. user@example.com"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Mobile Number Field */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <Phone size={12} style={{ color: theme.primary }} /> Mobile Number
              </label>
              <input
                type="tel"
                value={userPhone}
                onChange={(e) => setUserPhone(e.target.value)}
                placeholder="e.g. +92 300 1234567"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Physical Address Field */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                <MapPin size={12} style={{ color: theme.primary }} /> Residential / Postal Address
              </label>
              <input
                type="text"
                value={userAddress}
                onChange={(e) => setUserAddress(e.target.value)}
                placeholder="e.g. Apartment 4B, Central Avenue, City"
                className="rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors border"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.textPrimary
                }}
              />
            </div>

            {/* Save Profile Button */}
            <button
              type="submit"
              className="mt-1 w-full py-2.5 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
              style={{
                backgroundColor: theme.primary,
                color: theme.textOnPrimary || '#FFFFFF'
              }}
            >
              <Save size={14} />
              <span>Save Profile Details</span>
            </button>
          </form>
        )}
      </div>

      {/* APPEARANCE MODE SWITCHER (System | Light | Dark) */}
      <div 
        className={`p-4 border flex flex-col gap-3 shadow-md ${themeRadius} text-left transition-colors`}
        style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
      >
        <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: theme.borderSubtle }}>
          <div className="flex flex-col">
            <span className="text-xs font-bold" style={{ color: theme.textPrimary }}>Appearance Mode</span>
            <span className="text-[10px]" style={{ color: theme.textSecondary }}>Match OS setting or force light/dark</span>
          </div>
          <span 
            className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border"
            style={{
              backgroundColor: theme.surfaceMuted,
              borderColor: theme.borderSubtle,
              color: theme.primary
            }}
          >
            {themeMode}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl" style={{ backgroundColor: theme.surfaceMuted }}>
          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback();
              setThemeMode('system');
            }}
            className="py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer"
            style={{
              backgroundColor: themeMode === 'system' ? theme.surfaceElevated : 'transparent',
              color: themeMode === 'system' ? theme.primary : theme.textSecondary,
              boxShadow: themeMode === 'system' ? '0 2px 8px rgba(0,0,0,0.12)' : 'none'
            }}
          >
            <Laptop size={14} />
            <span>System</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback();
              setThemeMode('light');
            }}
            className="py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer"
            style={{
              backgroundColor: themeMode === 'light' ? theme.surfaceElevated : 'transparent',
              color: themeMode === 'light' ? theme.primary : theme.textSecondary,
              boxShadow: themeMode === 'light' ? '0 2px 8px rgba(0,0,0,0.12)' : 'none'
            }}
          >
            <Sun size={14} />
            <span>Light</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHapticFeedback();
              setThemeMode('dark');
            }}
            className="py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer"
            style={{
              backgroundColor: themeMode === 'dark' ? theme.surfaceElevated : 'transparent',
              color: themeMode === 'dark' ? theme.primary : theme.textSecondary,
              boxShadow: themeMode === 'dark' ? '0 2px 8px rgba(0,0,0,0.12)' : 'none'
            }}
          >
            <Moon size={14} />
            <span>Dark</span>
          </button>
        </div>
      </div>

      {/* DYNAMIC ACCENT / PRE-BUILT THEMES GRID */}
      <div className="flex flex-col gap-2.5">
        <div className="flex justify-between items-center px-1">
          <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: theme.textSecondary }}>
            Color Palettes & Signatures
          </span>
          <span className="text-[10px] font-mono font-bold" style={{ color: theme.primary }}>
            {PREBUILT_THEMES.length} Available
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {PREBUILT_THEMES.map(t => {
            const isSelected = activeThemeId === t.id;
            return (
              <motion.button
                key={t.id}
                whileTap={{ scale: 0.93 }}
                onClick={() => {
                  onSelectTheme(t.id);
                  triggerHapticFeedback();
                }}
                className={`relative p-2 h-22 flex flex-col items-center justify-between border rounded-xl cursor-pointer transition-all ${
                  isSelected ? 'border-transparent shadow-xl scale-[1.02]' : 'hover:opacity-90'
                }`}
                style={
                  isSelected 
                    ? { outline: `2px solid ${t.primary}`, boxShadow: `0 0 16px ${t.primary}50`, backgroundColor: `${t.primary}15` } 
                    : { borderColor: theme.borderSubtle, backgroundColor: theme.surfaceMuted }
                }
              >
                {/* Background swatch preview inside card */}
                <div 
                  className="w-full h-8 rounded-lg border flex items-center justify-center relative overflow-hidden"
                  style={{ backgroundColor: t.background, borderColor: t.borderSubtle || 'rgba(128,128,128,0.2)' }}
                >
                  <div 
                    className="w-5 h-4 rounded-sm border flex items-center justify-center" 
                    style={{ backgroundColor: t.cardBg, borderColor: t.borderSubtle || 'rgba(128,128,128,0.3)' }}
                  >
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: t.primary }} />
                  </div>
                </div>

                <span 
                  className="text-[9px] font-bold tracking-tight text-center truncate w-full mt-1"
                  style={{ color: isSelected ? theme.primary : theme.textPrimary }}
                >
                  {t.name.replace('Cocoon ', '')}
                </span>

                {isSelected && (
                  <div 
                    className="absolute top-1 right-1 rounded-full p-0.5 text-white shadow-sm"
                    style={{ backgroundColor: t.primary }}
                  >
                    <Check size={8} strokeWidth={4} />
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* BUSINESS WORKSPACE & ADD BUSINESS FEATURE */}
      {isBusinessFeatureEnabled && (
        <div 
          className={`p-4 border flex flex-col gap-3.5 shadow-md ${themeRadius} transition-colors text-left`}
          style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div 
                className="p-2 rounded-xl border"
                style={{
                  backgroundColor: `${theme.primary}18`,
                  borderColor: `${theme.primary}35`,
                  color: theme.primary
                }}
              >
                <Building2 size={18} />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold" style={{ color: theme.textPrimary }}>
                  Business Mode
                </span>
                <span className="text-[10px]" style={{ color: theme.textSecondary }}>
                  Current: <strong style={{ color: theme.primary }}>{activeWorkspaceName || 'Personal Workspace'}</strong>
                </span>
              </div>
            </div>

            <span 
              className="px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider"
              style={{
                backgroundColor: `${theme.primary}15`,
                borderColor: `${theme.primary}30`,
                color: theme.primary
              }}
            >
              Active
            </span>
          </div>

          <p className="text-[11px] leading-relaxed" style={{ color: theme.textSecondary }}>
            Manage multiple businesses, parties, purchases, sales, and automated ledgers under separate workspaces.
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                triggerHapticFeedback();
                if (onOpenCreateBusiness) {
                  onOpenCreateBusiness();
                } else if (onOpenWorkspaceSelector) {
                  onOpenWorkspaceSelector();
                }
              }}
              className="py-2.5 px-3 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-sm"
              style={{
                backgroundColor: theme.primary,
                borderColor: theme.primary,
                color: '#FFFFFF'
              }}
            >
              <Plus size={15} />
              <span>Add Business</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHapticFeedback();
                onOpenWorkspaceSelector?.();
              }}
              className="py-2.5 px-3 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-sm"
              style={{
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.borderSubtle,
                color: theme.textPrimary
              }}
            >
              <Building2 size={14} style={{ color: theme.primary }} />
              <span>Switch Workspace</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

