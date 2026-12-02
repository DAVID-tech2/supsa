import React, { useRef, useState } from 'react';
import { Upload, Loader2, CheckCircle2, X } from 'lucide-react';
import {
  MAX_UPLOAD_SIZE_BYTES,
  MAX_UPLOAD_SIZE_MB,
  uploadMediaFile,
} from '../../lib/api';
import { formatFileSize } from '../../lib/bpharmTaxonomy';

interface MediaUploadInputProps {
  label: string;
  value: string;
  onChange: (url: string, fileName?: string, fileSize?: string) => void;
  folder?: string;
  accept?: string;
  placeholder?: string;
}

export const MediaUploadInput: React.FC<MediaUploadInputProps> = ({
  label,
  value,
  onChange,
  folder = '/supsa',
  accept = 'image/*',
  placeholder = 'https://... or upload a file',
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedNotice, setUploadedNotice] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadedNotice(null);
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setError(
        `File is too large (${sizeMb} MB). Maximum allowed size is ${MAX_UPLOAD_SIZE_MB} MB.`
      );
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setUploading(true);
    try {
      const res = await uploadMediaFile(file, folder);
      onChange(res.url, res.fileName, formatFileSize(file.size));
      setUploadedNotice(`Uploaded (${res.provider})`);
    } catch (err) {
      setError((err as Error).message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80">
        {label}
      </label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none"
        />
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B2241] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132F57] disabled:opacity-60 transition"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          {uploading ? 'Uploading...' : 'Upload File'}
        </button>
        {value && (
          <button
            type="button"
            title="Clear"
            onClick={() => onChange('')}
            className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-slate-500 hover:text-[#C81E2B] hover:border-[#C81E2B]/40"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {!uploadedNotice && !error && (
        <p className="text-[11px] text-slate-500">
          Maximum file size: {MAX_UPLOAD_SIZE_MB} MB.
        </p>
      )}
      {uploadedNotice && (
        <p className="inline-flex items-center gap-1 text-xs text-[#16A34A]">
          <CheckCircle2 className="w-3.5 h-3.5" /> {uploadedNotice}
        </p>
      )}
      {error && <p className="text-xs text-[#C81E2B]">{error}</p>}
    </div>
  );
};

