import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { copyToClipboard } from '../lib/sharing';
import toast from 'react-hot-toast';

interface CopyButtonProps {
  textToCopy: string;
  label?: string;
  toastMessage?: string;
  title?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  textToCopy,
  label = 'copy',
  toastMessage,
  title
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const success = await copyToClipboard(textToCopy);
    
    if (success) {
      setCopied(true);
      if (toastMessage) {
        toast.success(toastMessage, { duration: 2000 });
      }
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('failed to copy');
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="btn-secondary flex items-center justify-center space-x-2 h-12"
      title={title}
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      <span>{copied ? 'done' : label}</span>
    </button>
  );
};