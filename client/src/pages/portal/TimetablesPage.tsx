import React, { useEffect, useState } from 'react';
import { Calendar, Download, Upload, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type { TimetableItem } from '../../lib/types';

export default function TimetablesPage() {
  const { user } = useAuth();
  const [timetables, setTimetables] = useState<TimetableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [semester, setSemester] = useState('Semester 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [classGroup, setClassGroup] = useState('Year 1');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const canUpload =
    user?.role === 'super_admin' ||
    user?.role === 'lecturer' ||
    Boolean(user?.permissions?.includes('manage_timetables'));

  const fetchTimetables = () => {
    setLoading(true);
    apiRequest<TimetableItem[]>('/portal/timetables')
      .then((res) => setTimetables(Array.isArray(res) ? res : []))
      .catch((err) => setError((err as Error).message || 'Failed to load timetables.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTimetables();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadFeedback(null);
    if (!fileUrl.trim()) {
      setUploadFeedback({ type: 'error', text: 'Please upload or provide a file URL first.' });
      return;
    }

    setUploading(true);
    try {
      await apiRequest('/portal/timetables', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description: description || `${classGroup} ${semester} timetable`,
          academicYear,
          semester,
          classGroup,
          fileUrl,
          fileName: fileName || 'timetable.pdf',
        }),
      });
      setUploadFeedback({ type: 'success', text: 'Timetable published successfully.' });
      setTitle('');
      setDescription('');
      setFileUrl('');
      setFileName('');
      fetchTimetables();
    } catch (err) {
      setUploadFeedback({
        type: 'error',
        text: (err as Error).message || 'Failed to publish timetable.',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">Academic Timetables</h1>
        <p className="text-sm text-slate-600 mt-1">
          View and download approved Pharmacy lecture and practical schedules.
        </p>
      </div>

      {canUpload && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
          <h2 className="font-display font-bold text-base text-[#0B2241] mb-4 flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#00AEEF]" /> Publish Timetable (Lecturers & Executive)
          </h2>
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. BPharm Year 2 Semester 1 Timetable"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Class Group
              </label>
              <input
                value={classGroup}
                onChange={(e) => setClassGroup(e.target.value)}
                required
                placeholder="e.g. Year 2"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Semester
              </label>
              <input
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Academic Year
              </label>
              <input
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Description
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                placeholder="Brief notes on lecture rooms, lab sessions, or effective date"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <MediaUploadInput
                label="Timetable File (PDF or Image)"
                value={fileUrl}
                onChange={(url, name) => {
                  setFileUrl(url);
                  if (name) setFileName(name);
                }}
                folder="/supsa/timetables"
                accept="application/pdf,image/*"
              />
            </div>

            {uploadFeedback && (
              <div
                className={`md:col-span-2 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium ${
                  uploadFeedback.type === 'success'
                    ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                    : 'bg-red-50 text-[#C81E2B] border border-red-200'
                }`}
              >
                {uploadFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{uploadFeedback.text}</span>
              </div>
            )}

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 transition"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? 'Publishing...' : 'Publish Timetable'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-2xl p-5 h-40 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-[#C81E2B] rounded-xl p-4 text-sm">
          {error}
        </div>
      ) : timetables.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-14 text-center">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No published timetables available yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {timetables.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-[#F0F9FF] rounded-xl text-[#00AEEF] shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-[#0B2241] text-sm line-clamp-2">
                    {t.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.classGroup} · {t.semester} · {t.academicYear}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 line-clamp-2 flex-1">{t.description}</p>
              <div className="text-[11px] font-mono text-slate-400">
                Uploaded by {t.uploadedByName} · {new Date(t.updatedAt).toLocaleDateString()}
              </div>
              <a
                href={t.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-xl border border-[#00AEEF] text-[#0284C7] hover:bg-[#00AEEF] hover:text-white transition py-2 text-xs font-semibold"
              >
                <Download className="w-4 h-4" /> View / Download ({t.fileName})
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
