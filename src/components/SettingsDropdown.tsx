import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { Settings, LogOut, Mail, MailCheck, Trash2, Bell, BellOff, Key } from 'lucide-react';
import Dropdown from './Dropdown';
import { DeleteAccountModal } from './DeleteAccountModal';
import { signOut, deleteAccount, resendVerificationEmail } from '../lib/auth';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { 
  getUserPreferences, 
  updateUserPreferences
} from '../lib/email-notifications';

interface SettingsDropdownProps {
  user: User | null;
}

export default function SettingsDropdown({ user }: SettingsDropdownProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notificationTime, setNotificationTime] = useState('07:00');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const loadPreferences = useCallback(async () => {
    if (!user) return;

    try {
      const prefs = await getUserPreferences(user.id);
      if (prefs) {
        setNotificationsEnabled(prefs.email_notifications_enabled);
        setNotificationTime(prefs.notification_time.substring(0, 5)); // Remove seconds
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadPreferences();
    }
  }, [user, loadPreferences]);

  const handleToggleNotifications = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const newEnabled = !notificationsEnabled;
      await updateUserPreferences(user.id, {
        email_notifications_enabled: newEnabled,
      });
      setNotificationsEnabled(newEnabled);
      toast.success(
        newEnabled 
          ? 'notifications enabled' 
          : 'notifications disabled'
      );
    } catch (error) {
      console.error('Error updating notifications:', error);
      toast.error('failed to update notifications');
    } finally {
      setSaving(false);
    }
  };

  const handleTimeChange = async (newTime: string) => {
    if (!user) return;

    setSaving(true);
    try {
      const time24h = `${newTime}:00`; // Add seconds
      await updateUserPreferences(user.id, {
        notification_time: time24h,
      });
      setNotificationTime(newTime);
      toast.success('time updated');
    } catch (error) {
      console.error('Error updating notification time:', error);
      toast.error('failed to update time');
    } finally {
      setSaving(false);
    }
  };

  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      const time = `${hour.toString().padStart(2, '0')}:00`;
      // Format as '7 am' / '7 pm' style
      const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
      const ampm = hour < 12 ? 'am' : 'pm';
      const displayTime = `${hour12} ${ampm}`;
      options.push({ value: time, label: displayTime });
    }
    return options;
  };

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      // Don't show error toast - user might already be signed out
      // Manually clear all auth storage to force clean state
      
      // Clear all localStorage items related to Supabase
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.includes('supabase') || key.includes('sb-'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      // Clear sessionStorage
      sessionStorage.clear();
      
      // Force page reload to re-initialize auth state
      window.location.href = '/';
    } else {
      // Normal sign out successful, use navigate
      navigate('/');
    }
  };

  const handleResendVerification = async () => {
    const { error } = await resendVerificationEmail();
    if (error) {
      toast.error('failed to send verification email');
    } else {
      setVerificationSent(true);
      toast.success('verification email sent');
      // Reset the "sent" state after 3 seconds
      setTimeout(() => setVerificationSent(false), 3000);
    }
  };

  const handleDeleteAccount = async () => {
    const { error } = await deleteAccount();
    if (error) {
      toast.error('failed to delete account');
    } else {
      toast.success('account deleted');
      
      // Try to sign out normally, but handle the expected failure
      try {
        await signOut();
      } catch {
        // SignOut will fail because user no longer exists
        // Force clear the session manually
        console.log('Normal signOut failed after account deletion, clearing session manually');
        
        // Clear Supabase auth data from storage
        localStorage.removeItem('sb-' + window.location.hostname.replace(/\./g, '-') + '-auth-token');
        sessionStorage.removeItem('sb-' + window.location.hostname.replace(/\./g, '-') + '-auth-token');
        
        // Also try common Supabase storage keys
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
          if (key.includes('supabase') && key.includes('auth')) {
            localStorage.removeItem(key);
          }
        });
        
        const sessionKeys = Object.keys(sessionStorage);
        sessionKeys.forEach(key => {
          if (key.includes('supabase') && key.includes('auth')) {
            sessionStorage.removeItem(key);
          }
        });
      }
      
      // Force a page reload to ensure complete auth state reset
      window.location.href = '/';
      return;
    }
    setShowDeleteModal(false);
  };

  const trigger = (
    <button className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 link-interactive link-interactive-secondary">
      <Settings className="w-5 h-5" />
      <span className="hidden sm:inline">settings</span>
    </button>
  );

  const isEmailVerified = user?.email_confirmed_at !== null;

  return (
    <>
      <Dropdown trigger={trigger}>
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <p className="text-caption text-gray-500 dark:text-gray-400">signed in as</p>
          <p className="text-sm text-gray-900 dark:text-gray-100 truncate">{user?.email || 'No email available'}</p>
        </div>
        
        <div className="py-1">
          {!isEmailVerified && (
            <button
              onClick={handleResendVerification}
              className="w-full px-4 py-2 text-left dropdown-item flex items-center space-x-3 text-gray-900 dark:text-gray-100"
            >
              {verificationSent ? (
                <>
                  <MailCheck className="w-4 h-4 text-green-500" />
                  <span className="text-green-600 dark:text-green-400">sent</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>verify email</span>
                </>
              )}
            </button>
          )}
          
          {/* Notification toggle */}
          <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {notificationsEnabled ? (
                  <Bell className="w-4 h-4 text-gray-900 dark:text-gray-100" />
                ) : (
                  <BellOff className="w-4 h-4 text-gray-900 dark:text-gray-100" />
                )}
                <span className="text-gray-900 dark:text-gray-100">notifications</span>
              </div>
              <button
                onClick={handleToggleNotifications}
                disabled={saving}
                className={`
                  relative inline-flex h-5 w-9 items-center rounded-full transition-colors
                  ${notificationsEnabled ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-600'}
                  ${saving ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                `}
              >
                <span
                  className={`
                    inline-block h-3 w-3 transform rounded-full bg-white transition-transform
                    ${notificationsEnabled ? 'translate-x-5' : 'translate-x-1'}
                  `}
                />
              </button>
            </div>
            
            {notificationsEnabled && (
              <div className="mt-1 flex justify-end items-center">
                <span className="text-xs text-gray-600 dark:text-gray-400">thoughts mailed at </span>
                <select
                  value={notificationTime}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  disabled={saving}
                  className="text-xs bg-transparent border-none text-gray-600 dark:text-gray-400 focus:outline-none cursor-pointer"
                >
                  {generateTimeOptions().map(option => (
                    <option key={option.value} value={option.value} className="bg-white dark:bg-gray-800">
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          
          <div className="pt-2">
          <button
            onClick={() => setShowDeleteModal(true)}
            className="w-full px-4 py-2 text-left dropdown-item flex items-center space-x-3 text-red-600 dark:text-red-400"
          >
            <Trash2 className="w-4 h-4" />
            <span>delete account</span>
          </button>
          
          <button
            onClick={() => navigate('/reset-password')}
            className="w-full px-4 py-2 text-left dropdown-item flex items-center space-x-3 text-gray-900 dark:text-gray-100"
          >
            <Key className="w-4 h-4" />
            <span>change password</span>
          </button>
          
          <button
            onClick={handleSignOut}
            className="w-full px-4 py-2 text-left dropdown-item flex items-center space-x-3 text-gray-900 dark:text-gray-100"
          >
            <LogOut className="w-4 h-4" />
            <span>sign out</span>
          </button>
          </div>
        </div>
      </Dropdown>

      <DeleteAccountModal
        isOpen={showDeleteModal}
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteModal(false)}
      />
    </>
  );
}