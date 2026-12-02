import React, { useEffect, useRef, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  Upload,
  Download,
  X,
  Pencil,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { LecturerProfile, StudentProfile } from '../../lib/types';

interface MembersResponse {
  students: (StudentProfile & { mustChangePassword?: boolean })[];
  lecturers: (LecturerProfile & { mustChangePassword?: boolean })[];
}

interface CsvDryRunResponse {
  dryRun: true;
  validCount: number;
  duplicates: string[];
  incompleteRows: string[];
  preview: Array<{
    registrationNumber: string;
    fullName: string;
    program: string;
    yearOfStudy: string;
    classGroup: string;
  }>;
}

interface CsvImportCommitResponse {
  importedCount: number;
  duplicates: string[];
  incompleteRows: string[];
}

type Tab = 'students' | 'lecturers' | 'csv';

function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="font-display font-bold text-base text-[#0B2241]">{title}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B2241]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full border border-[#E2E8F0] rounded-lg px-3 py-2 text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none bg-white';

export default function MembersPage() {
  const [tab, setTab] = useState<Tab>('students');
  const [students, setStudents] = useState<(StudentProfile & { mustChangePassword?: boolean })[]>([]);
  const [lecturers, setLecturers] = useState<(LecturerProfile & { mustChangePassword?: boolean })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Student modal state
  const [stuModal, setStuModal] = useState(false);
  const [editStu, setEditStu] = useState<StudentProfile | null>(null);
  const [stuForm, setStuForm] = useState({
    registrationNumber: '',
    fullName: '',
    program: 'Bachelor of Pharmacy',
    yearOfStudy: 'Year 1',
    classGroup: 'Year 1',
    email: '',
    phone: '',
    membershipVerified: true,
    subscriptionStatus: 'unpaid' as 'paid' | 'unpaid',
    accountStatus: 'active' as 'active' | 'suspended',
  });
  const [savingStu, setSavingStu] = useState(false);

  // Lecturer modal state
  const [lecModal, setLecModal] = useState(false);
  const [editLec, setEditLec] = useState<LecturerProfile | null>(null);
  const [lecForm, setLecForm] = useState({
    lecturerId: '',
    fullName: '',
    title: 'Lecturer',
    department: 'School of Pharmacy',
    email: '',
    phone: '',
    accountStatus: 'active' as 'active' | 'suspended',
  });
  const [savingLec, setSavingLec] = useState(false);

  // CSV state
  const fileRef = useRef<HTMLInputElement>(null);
  const [csvText, setCsvText] = useState('');
  const [csvDefaultYear, setCsvDefaultYear] = useState('Year 1');
  const [dryRun, setDryRun] = useState<CsvDryRunResponse | null>(null);
  const [csvResult, setCsvResult] = useState<CsvImportCommitResponse | null>(null);
  const [csvLoading, setCsvLoading] = useState(false);

  const loadMembers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<MembersResponse>('/admin/members');
      setStudents(res.students || []);
      setLecturers(res.lecturers || []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load members.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const openNewStudent = () => {
    setEditStu(null);
    setStuForm({
      registrationNumber: '',
      fullName: '',
      program: 'Bachelor of Pharmacy',
      yearOfStudy: 'Year 1',
      classGroup: 'Year 1',
      email: '',
      phone: '',
      membershipVerified: true,
      subscriptionStatus: 'unpaid',
      accountStatus: 'active',
    });
    setStuModal(true);
  };

  const openEditStudent = (s: StudentProfile) => {
    setEditStu(s);
    setStuForm({
      registrationNumber: s.registrationNumber,
      fullName: s.fullName,
      program: s.program,
      yearOfStudy: s.yearOfStudy,
      classGroup: s.classGroup,
      email: s.email || '',
      phone: s.phone || '',
      membershipVerified: s.membershipVerified,
      subscriptionStatus: s.subscriptionStatus,
      accountStatus: s.accountStatus,
    });
    setStuModal(true);
  };

  const saveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStu(true);
    setError(null);
    try {
      if (editStu) {
        await apiRequest(`/admin/members/students/${editStu.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: stuForm.fullName,
            program: stuForm.program,
            yearOfStudy: stuForm.yearOfStudy,
            classGroup: stuForm.classGroup,
            membershipVerified: stuForm.membershipVerified,
            subscriptionStatus: stuForm.subscriptionStatus,
            accountStatus: stuForm.accountStatus,
          }),
        });
      } else {
        await apiRequest('/admin/members/students', {
          method: 'POST',
          body: JSON.stringify(stuForm),
        });
      }
      setStuModal(false);
      await loadMembers();
    } catch (err) {
      setError((err as Error).message || 'Failed to save student.');
    } finally {
      setSavingStu(false);
    }
  };

  const openNewLecturer = () => {
    setEditLec(null);
    setLecForm({
      lecturerId: '',
      fullName: '',
      title: 'Lecturer',
      department: 'School of Pharmacy',
      email: '',
      phone: '',
      accountStatus: 'active',
    });
    setLecModal(true);
  };

  const openEditLecturer = (l: LecturerProfile) => {
    setEditLec(l);
    setLecForm({
      lecturerId: l.lecturerId,
      fullName: l.fullName,
      title: l.title,
      department: l.department,
      email: l.email || '',
      phone: l.phone || '',
      accountStatus: l.accountStatus,
    });
    setLecModal(true);
  };

  const saveLecturer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLec(true);
    setError(null);
    try {
      if (editLec) {
        await apiRequest(`/admin/members/lecturers/${editLec.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: lecForm.fullName,
            title: lecForm.title,
            department: lecForm.department,
            accountStatus: lecForm.accountStatus,
          }),
        });
      } else {
        await apiRequest('/admin/members/lecturers', {
          method: 'POST',
          body: JSON.stringify(lecForm),
        });
      }
      setLecModal(false);
      await loadMembers();
    } catch (err) {
      setError((err as Error).message || 'Failed to save lecturer.');
    } finally {
      setSavingLec(false);
    }
  };

  const downloadTemplate = () => {
    const sampleReg =
      csvDefaultYear === 'Year 1'
        ? '26/08/BPH/UG/0051'
        : csvDefaultYear === 'Year 2'
        ? '25/08/BPH/U/0006'
        : csvDefaultYear === 'Year 3'
        ? '24/08/BPH/U/0012'
        : csvDefaultYear === 'Year 4'
        ? '23/08/BPH/U/0018'
        : '22/08/BPH/U/0009';
    const csv =
      'registrationNumber,fullName,program,yearOfStudy,classGroup,email,phone,membershipVerified,subscriptionStatus\n' +
      `${sampleReg},Sample Pharmacy Student,Bachelor of Pharmacy,${csvDefaultYear},${csvDefaultYear},student@example.edu,+256700000000,true,paid\n`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `supsa-${csvDefaultYear.toLowerCase().replace(/\s+/g, '-')}-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setDryRun(null);
    setCsvResult(null);
  };

  const runCsvDryRun = async () => {
    if (!csvText.trim()) return;
    setCsvLoading(true);
    setError(null);
    try {
      const res = await apiRequest<CsvDryRunResponse>('/admin/members/import-csv', {
        method: 'POST',
        body: JSON.stringify({
          csvText,
          dryRun: true,
          defaultYearOfStudy: csvDefaultYear,
        }),
      });
      setDryRun(res);
      setCsvResult(null);
    } catch (err) {
      setError((err as Error).message || 'CSV dry run failed.');
    } finally {
      setCsvLoading(false);
    }
  };

  const commitCsvImport = async () => {
    if (!csvText.trim()) return;
    setCsvLoading(true);
    setError(null);
    try {
      const res = await apiRequest<CsvImportCommitResponse>('/admin/members/import-csv', {
        method: 'POST',
        body: JSON.stringify({
          csvText,
          dryRun: false,
          defaultYearOfStudy: csvDefaultYear,
        }),
      });
      setCsvResult(res);
      setDryRun(null);
      setCsvText('');
      if (fileRef.current) fileRef.current.value = '';
      await loadMembers();
    } catch (err) {
      setError((err as Error).message || 'CSV import failed.');
    } finally {
      setCsvLoading(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filteredStudents = students.filter(
    (s) =>
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.registrationNumber.toLowerCase().includes(q) ||
      s.yearOfStudy.toLowerCase().includes(q)
  );
  const filteredLecturers = lecturers.filter(
    (l) =>
      !q ||
      l.fullName.toLowerCase().includes(q) ||
      l.lecturerId.toLowerCase().includes(q) ||
      l.department.toLowerCase().includes(q)
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">
          Membership & Provisioning
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Provision verified pharmacy students, authorize lecturers, and bulk-import student cohorts via CSV.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex gap-1.5 p-1 bg-white border border-[#E2E8F0] rounded-xl w-fit">
        {(
          [
            { key: 'students', label: `Students (${students.length})`, icon: Users },
            { key: 'lecturers', label: `Lecturers (${lecturers.length})`, icon: Users },
            { key: 'csv', label: 'CSV Bulk Import', icon: Upload },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                tab === t.key
                  ? 'bg-[#0B2241] text-white'
                  : 'text-slate-600 hover:bg-[#F1F5F9]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student name, reg no, or year..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <button
              onClick={openNewStudent}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold transition"
            >
              <Plus className="w-4 h-4" /> Provision Student
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-400">Loading students...</div>
            ) : (
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 text-left">Reg Number</th>
                    <th className="px-4 py-3 text-left">Full Name</th>
                    <th className="px-4 py-3 text-left">Year / Group</th>
                    <th className="px-4 py-3 text-left">Verified</th>
                    <th className="px-4 py-3 text-left">Subscription</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No students found.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-mono text-xs text-[#0284C7] font-semibold">
                          {s.registrationNumber}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#0B2241]">{s.fullName}</td>
                        <td className="px-4 py-3 text-slate-600">{s.yearOfStudy}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              s.membershipVerified
                                ? 'bg-emerald-50 text-[#16A34A]'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {s.membershipVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                              s.subscriptionStatus === 'paid'
                                ? 'bg-[#F0F9FF] text-[#0284C7]'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {s.subscriptionStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                              s.accountStatus === 'active'
                                ? 'bg-emerald-50 text-[#16A34A]'
                                : 'bg-red-50 text-[#C81E2B]'
                            }`}
                          >
                            {s.accountStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => openEditStudent(s)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF] hover:bg-[#F0F9FF]"
                            title="Edit Student"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'lecturers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search lecturer name or staff ID..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <button
              onClick={openNewLecturer}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold transition"
            >
              <Plus className="w-4 h-4" /> Authorize Lecturer
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left">Staff ID</th>
                  <th className="px-4 py-3 text-left">Full Name</th>
                  <th className="px-4 py-3 text-left">Title</th>
                  <th className="px-4 py-3 text-left">Department</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredLecturers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No lecturers provisioned yet.
                    </td>
                  </tr>
                ) : (
                  filteredLecturers.map((l) => (
                    <tr key={l.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono text-xs text-[#0284C7] font-semibold">
                        {l.lecturerId}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#0B2241]">{l.fullName}</td>
                      <td className="px-4 py-3 text-slate-600">{l.title}</td>
                      <td className="px-4 py-3 text-slate-600">{l.department}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                            l.accountStatus === 'active'
                              ? 'bg-emerald-50 text-[#16A34A]'
                              : 'bg-red-50 text-[#C81E2B]'
                          }`}
                        >
                          {l.accountStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => openEditLecturer(l)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF] hover:bg-[#F0F9FF]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'csv' && (
        <div className="max-w-3xl space-y-5">
          <div className="bg-[#F0F9FF] border border-[#E0F2FE] rounded-2xl p-5 text-sm text-[#0B2241] space-y-2">
            <p className="font-display font-bold">Bulk Student CSV Provisioning</p>
            <p className="text-xs text-slate-600">
              Each imported student receives a pre-provisioned account whose temporary initial password is their registration number. On first login, they confirm their identity and set a personal password.
            </p>
            <button
              onClick={downloadTemplate}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0B2241] hover:bg-[#F1F5F9]"
            >
              <Download className="w-3.5 h-3.5 text-[#00AEEF]" /> Download CSV Template
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5">
                  Default Year of Study for This CSV (5-Year BPharm)
                </label>
                <select
                  value={csvDefaultYear}
                  onChange={(e) => {
                    setCsvDefaultYear(e.target.value);
                    setDryRun(null);
                  }}
                  className={inputCls}
                >
                  <option value="Year 1">Year 1 (e.g. 26/08/BPH/UG/0051)</option>
                  <option value="Year 2">Year 2 (e.g. 25/08/BPH/U/0006)</option>
                  <option value="Year 3">Year 3</option>
                  <option value="Year 4">Year 4</option>
                  <option value="Year 5">Year 5</option>
                </select>
              </div>
              <p className="text-xs text-slate-500">
                Required columns: <span className="font-mono text-[#0B2241]">registrationNumber</span>,{' '}
                <span className="font-mono text-[#0B2241]">fullName</span>. Optional:{' '}
                <span className="font-mono">program, yearOfStudy, classGroup, email, phone, membershipVerified, subscriptionStatus</span>. Rows without a year automatically use the selected default year.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5">
                Upload CSV File or Paste CSV Rows
              </label>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFilePick}
                className="block w-full text-xs text-slate-600 mb-3 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#0B2241] file:text-white file:font-semibold"
              />
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value);
                  setDryRun(null);
                }}
                placeholder="registrationNumber,fullName,program,yearOfStudy,classGroup,email,phone,membershipVerified,subscriptionStatus"
                className={`${inputCls} font-mono text-xs`}
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={runCsvDryRun}
                disabled={!csvText.trim() || csvLoading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold"
              >
                <Upload className="w-4 h-4" />
                {csvLoading ? 'Validating...' : 'Preview & Validate (Dry Run)'}
              </button>

              {dryRun && dryRun.validCount > 0 && (
                <button
                  onClick={commitCsvImport}
                  disabled={csvLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm Import ({dryRun.validCount} Students)
                </button>
              )}
            </div>
          </div>

          {dryRun && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-emerald-50 p-3">
                  <p className="font-mono font-bold text-xl text-[#16A34A]">{dryRun.validCount}</p>
                  <p className="text-xs text-slate-600">Valid Rows</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <p className="font-mono font-bold text-xl text-amber-700">
                    {dryRun.duplicates.length}
                  </p>
                  <p className="text-xs text-slate-600">Duplicates Skipped</p>
                </div>
                <div className="rounded-xl bg-red-50 p-3">
                  <p className="font-mono font-bold text-xl text-[#C81E2B]">
                    {dryRun.incompleteRows.length}
                  </p>
                  <p className="text-xs text-slate-600">Incomplete Rows</p>
                </div>
              </div>

              {dryRun.preview.length > 0 && (
                <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#F1F5F9] text-slate-600 uppercase">
                        <th className="px-3 py-2 text-left">Reg No</th>
                        <th className="px-3 py-2 text-left">Full Name</th>
                        <th className="px-3 py-2 text-left">Program</th>
                        <th className="px-3 py-2 text-left">Year</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {dryRun.preview.map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-mono">{row.registrationNumber}</td>
                          <td className="px-3 py-2">{row.fullName}</td>
                          <td className="px-3 py-2">{row.program}</td>
                          <td className="px-3 py-2">{row.yearOfStudy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {csvResult && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-[#16A34A] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                Successfully imported {csvResult.importedCount} students ({csvResult.duplicates.length} duplicates skipped, {csvResult.incompleteRows.length} incomplete skipped).
              </span>
            </div>
          )}
        </div>
      )}

      {/* Student Modal */}
      <Modal
        open={stuModal}
        onClose={() => setStuModal(false)}
        title={editStu ? 'Update Student Record' : 'Provision Student Account'}
      >
        <form onSubmit={saveStudent} className="space-y-3.5">
          {!editStu && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Registration Number *
              </label>
              <input
                required
                value={stuForm.registrationNumber}
                onChange={(e) => setStuForm((f) => ({ ...f, registrationNumber: e.target.value }))}
                placeholder="e.g. 26/08/BPH/UG/0051 or 25/08/BPH/U/0006"
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
            <input
              required
              value={stuForm.fullName}
              onChange={(e) => setStuForm((f) => ({ ...f, fullName: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Year of Study</label>
              <select
                value={stuForm.yearOfStudy}
                onChange={(e) =>
                  setStuForm((f) => ({ ...f, yearOfStudy: e.target.value, classGroup: e.target.value }))
                }
                className={inputCls}
              >
                <option value="Year 1">Year 1</option>
                <option value="Year 2">Year 2</option>
                <option value="Year 3">Year 3</option>
                <option value="Year 4">Year 4</option>
                <option value="Year 5">Year 5</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subscription</label>
              <select
                value={stuForm.subscriptionStatus}
                onChange={(e) =>
                  setStuForm((f) => ({
                    ...f,
                    subscriptionStatus: e.target.value as 'paid' | 'unpaid',
                  }))
                }
                className={inputCls}
              >
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Program</label>
            <input
              value={stuForm.program}
              onChange={(e) => setStuForm((f) => ({ ...f, program: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
              <input
                type="email"
                value={stuForm.email}
                onChange={(e) => setStuForm((f) => ({ ...f, email: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input
                value={stuForm.phone}
                onChange={(e) => setStuForm((f) => ({ ...f, phone: e.target.value }))}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2241] cursor-pointer">
              <input
                type="checkbox"
                checked={stuForm.membershipVerified}
                onChange={(e) =>
                  setStuForm((f) => ({ ...f, membershipVerified: e.target.checked }))
                }
              />
              Membership Verified (Voting Eligible)
            </label>
            {editStu && (
              <select
                value={stuForm.accountStatus}
                onChange={(e) =>
                  setStuForm((f) => ({
                    ...f,
                    accountStatus: e.target.value as 'active' | 'suspended',
                  }))
                }
                className="border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setStuModal(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-[#F1F5F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingStu}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-50"
            >
              {savingStu ? 'Saving...' : editStu ? 'Save Changes' : 'Provision Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Lecturer Modal */}
      <Modal
        open={lecModal}
        onClose={() => setLecModal(false)}
        title={editLec ? 'Update Lecturer Account' : 'Authorize Lecturer Account'}
      >
        <form onSubmit={saveLecturer} className="space-y-3.5">
          {!editLec && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Lecturer / Staff ID *
              </label>
              <input
                required
                value={lecForm.lecturerId}
                onChange={(e) => setLecForm((f) => ({ ...f, lecturerId: e.target.value }))}
                placeholder="e.g. SUPSA-LEC-001"
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
            <input
              required
              value={lecForm.fullName}
              onChange={(e) => setLecForm((f) => ({ ...f, fullName: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Title</label>
              <input
                value={lecForm.title}
                onChange={(e) => setLecForm((f) => ({ ...f, title: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Department</label>
              <input
                value={lecForm.department}
                onChange={(e) => setLecForm((f) => ({ ...f, department: e.target.value }))}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setLecModal(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-[#F1F5F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingLec}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-50"
            >
              {savingLec ? 'Saving...' : editLec ? 'Save Changes' : 'Authorize Lecturer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
