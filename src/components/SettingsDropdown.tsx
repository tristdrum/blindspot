import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { Settings, LogOut, Mail, MailCheck, Trash2, Bell } from 'lucide-react';
import Dropdown from './Dropdown';
import { DeleteAccountModal } from './DeleteAccountModal';
import { signOut, deleteAccount, resendVerificationEmail } from '../lib/auth';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';

interface SettingsDropdownProps {
  user: User | null;
}

export default function SettingsDropdown({ user }: SettingsDropdownProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast.error('failed to sign out');
    } else {
      navigate('/truth');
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
    <button className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors">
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
              className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center space-x-3 text-gray-900 dark:text-gray-100"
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
          
          <Link
            to="/settings"
            className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center space-x-3 text-gray-900 dark:text-gray-100 block"
          >
            <Bell className="w-4 h-4" />
            <span>notification settings</span>
          </Link>
          
          <button
            onClick={() => setShowDeleteModal(true)}
            className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center space-x-3 text-red-600 dark:text-red-400"
          >
            <Trash2 className="w-4 h-4" />
            <span>delete account</span>
          </button>
          
          <button
            onClick={handleSignOut}
            className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center space-x-3 text-gray-900 dark:text-gray-100"
          >
            <LogOut className="w-4 h-4" />
            <span>sign out</span>
          </button>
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