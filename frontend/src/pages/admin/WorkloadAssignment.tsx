import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Search, X, Pencil, Trash2, Loader2, AlertTriangle, Tag, Download, ChevronDown, Eye, Plus, ClipboardList } from 'lucide-react';
import { PageHeader, FormHeader } from '../../components/shared/PageHeader';
import api from '../../api/client';
import { workloadsApi } from '../../api/workloads.api';
import StatusBadge from '../../components/shared/StatusBadge';
import { useAuthStore } from '../../store/authStore';
import * as XLSX from 'xlsx';
import { CustomDropdown } from '../../components/shared/CustomDropdown';

const schema = z.object({
  facultyId: z.string().min(1),
  courseId: z.string().min(1),
  semesterId: z.string().min(1),

  teachingLanguage: z.string().optional(),
  yearOfStudy: z.array(z.number()).min(1),
  semesterNumbers: z.array(z.number()).max(2, 'You can select at most 2 semesters'),
  program: z.array(z.string()).min(1),
  courseCode: z.string().min(1),
  courseTitle: z.string().min(1),
  courseType: z.enum(['optional', 'Requires', 'Both']).optional(),
  weekCount: z.coerce.number().min(0),
  courseECTS: z.coerce.number().min(0),
  semesterECTS: z.coerce.number().min(0),
  responsibleDepartment: z.string().min(1),
  confirmedByResDept: z.boolean().default(false),
  studentCount: z.coerce.number().min(0),
  lectureGroup: z.coerce.number().min(0),
  tutorialGroup: z.coerce.number().min(0),
  totalSmallGroup: z.coerce.number().min(0),
  school: z.string().optional(),

  lectureHours: z.coerce.number().min(0),
  seminarHours: z.coerce.number().min(0),
  labHours: z.coerce.number().min(0),
  totalCoveredTutorialHours: z.coerce.number().min(0),
  totalCoveredLectureHours: z.coerce.number().min(0),
  totalCoveredLabHours: z.coerce.number().min(0),
  uncoveredHours: z.coerce.number(),
  lecturesAndTutorialsNo: z.coerce.number().int().min(0),
});

type FormData = z.infer<typeof schema>;

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

// ─── Group Code selector component ───────────────────────────────────────────
interface GroupCodeSelectorProps {
  allCodes: string[];
  selected: string[];
  conflicts: { groupCode: string; faculty: { firstName: string; lastName: string } }[];
  onChange: (codes: string[]) => void;
}

function GroupCodeSelector({ allCodes, selected, conflicts, onChange }: GroupCodeSelectorProps) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    return term ? allCodes.filter((c) => c.toLowerCase().includes(term)) : allCodes;
  }, [allCodes, search]);

  const conflictMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const c of conflicts) m[c.groupCode] = `${c.faculty.firstName} ${c.faculty.lastName}`;
    return m;
  }, [conflicts]);

  function toggle(code: string) {
    if (selected.includes(code)) {
      onChange(selected.filter((c) => c !== code));
    } else {
      onChange([...selected, code]);
    }
  }

  return (
    <div ref={ref} className="relative">
      {/* Selected chips */}
      <div
        onClick={() => setOpen(true)}
        className="input min-h-[28px] h-7 flex flex-wrap gap-1 items-center cursor-text py-0.5 px-2"
      >
        {selected.length === 0 && (
          <span className="text-gray-400 text-[11px]">Select…</span>
        )}
        {selected.map((code) => {
          const hasConflict = Boolean(conflictMap[code]);
          return (
            <span
              key={code}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                hasConflict
                  ? 'bg-red-100 text-red-700 border border-red-300'
                  : 'bg-primary-100 text-primary-700'
              }`}
            >
              {code}
              {hasConflict && <AlertTriangle className="w-3 h-3" />}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); toggle(code); }}
                className="hover:text-red-600 ml-0.5"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          );
        })}
      </div>

      {/* Conflict warnings */}
      {conflicts.filter((c) => selected.includes(c.groupCode)).map((c) => (
        <p key={c.groupCode} className="text-xs text-red-600 mt-0.5 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3 flex-shrink-0" />
          <span><strong>{c.groupCode}</strong> already assigned to {c.faculty.firstName} {c.faculty.lastName}</span>
        </p>
      ))}

      {/* Dropdown */}
      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-2 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search codes…"
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
          </div>
          <div className="max-h-44 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-sm text-gray-400">No codes found</p>
            ) : (
              filtered.map((code) => {
                const isSelected = selected.includes(code);
                const conflict = conflictMap[code];
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggle(code)}
                    className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between gap-2 hover:bg-gray-50 ${
                      isSelected ? 'bg-primary-50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'bg-primary-600 border-primary-600' : 'border-gray-300'
                      }`}>
                        {isSelected && <span className="text-white text-[10px] font-bold">✓</span>}
                      </div>
                      <span className="font-medium">{code}</span>
                    </div>
                    {conflict && (
                      <span className="text-[10px] text-red-500 flex items-center gap-0.5">
                        <AlertTriangle className="w-3 h-3" />
                        {conflict}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function WorkloadAssignment() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isHead = user?.role === 'DEPARTMENT_HEAD';

  const [search, setSearch] = useState('');
  // Department filter removed per user request — show all faculty always
  const [facultySearch, setFacultySearch] = useState('');
  const [showFacultyDropdown, setShowFacultyDropdown] = useState(false);
  const facultyRef = useRef<HTMLDivElement>(null);

  // Group codes state
  const [selectedGroupCodes, setSelectedGroupCodes] = useState<string[]>([]);

  // Selected course state for hour limits
  const [selectedCourse, setSelectedCourse] = useState<{
    weeklyLectureHours: number;
    weeklyTutorialHours: number;
    weeklyLabHours: number;
  } | null>(null);

  // Edit mode state — when set, the left panel is in edit mode
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBanner, setEditBanner] = useState('');
  const [activeTab, setActiveTab] = useState<'view' | 'recent'>('view');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // View Workload filters
  const [viewSearch, setViewSearch] = useState('');
  const [viewFilterProgram, setViewFilterProgram] = useState('');
  const [viewFilterSemesterId, setViewFilterSemesterId] = useState('');
  const [viewFilterCourseType, setViewFilterCourseType] = useState('');
  const [viewFilterStatus, setViewFilterStatus] = useState('');

  // Recent Assignments filters
  const [recentFilterAssignedBy, setRecentFilterAssignedBy] = useState('');
  const [recentFilterDate, setRecentFilterDate] = useState('');

  // View Table modal
  const [showViewTableModal, setShowViewTableModal] = useState(false);

  // Inline editing state
  const [inlineEdit, setInlineEdit] = useState<{ id: string; field: string; value: string } | null>(null);
  // Live preview of formula fields while the user is typing (before save)
  const [previewRow, setPreviewRow] = useState<{ id: string; vals: Record<string, any> } | null>(null);

  // Multi-select / bulk-delete state
  const [showCheckboxes, setShowCheckboxes] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkPending, setBulkPending] = useState(false);

  // ── Conflict check (debounced) ──
  const [conflictSemesterId, setConflictSemesterId] = useState('');
  const { data: groupCodeConflicts = [] } = useQuery({
    queryKey: ['group-code-conflicts', conflictSemesterId, selectedGroupCodes, editingId],
    queryFn: () =>
      workloadsApi.checkGroupCodeConflicts(
        conflictSemesterId,
        selectedGroupCodes,
        editingId ?? undefined,
      ),
    enabled: !!conflictSemesterId && selectedGroupCodes.length > 0,
    staleTime: 5_000,
  });

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (facultyRef.current && !facultyRef.current.contains(e.target as Node)) {
        setShowFacultyDropdown(false);
      }
      // Close custom multi-select dropdowns
      const yosDropdown = document.getElementById('year-of-study-dropdown');
      const semDropdown = document.getElementById('semester-numbers-dropdown');
      const progDropdown = document.getElementById('program-dropdown');
      const target = e.target as Node;
      if (yosDropdown && !yosDropdown.contains(target) && !(target as Element)?.closest?.('[data-dropdown="year-of-study"]')) {
        yosDropdown.classList.add('hidden');
      }
      if (semDropdown && !semDropdown.contains(target) && !(target as Element)?.closest?.('[data-dropdown="semester-numbers"]')) {
        semDropdown.classList.add('hidden');
      }
      if (progDropdown && !progDropdown.contains(target) && !(target as Element)?.closest?.('[data-dropdown="program"]')) {
        progDropdown.classList.add('hidden');
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const { data: users } = useQuery({
    queryKey: ['users-faculty'],
    queryFn: () => api.get('/users', { params: { limit: 200 } }).then((r) => r.data.data),
  });

  const { data: allCourses } = useQuery({
    queryKey: ['courses-all'],
    queryFn: () => api.get('/courses', { params: { limit: 200 } }).then((r) => r.data.data),
  });


  const { data: semesters } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then((r) => r.data.data),
  });

  const { data: allPrograms } = useQuery({
    queryKey: ['programs-list'],
    queryFn: () => api.get('/programs', { params: { limit: 200 } }).then((r) => r.data.data),
    staleTime: 60_000,
  });

  const { data: workloads } = useQuery({
    queryKey: ['workloads-all'],
    queryFn: () => workloadsApi.list({ limit: 100 }).then((r) => r.data),
    refetchInterval: 30_000,
  });

  const { data: availableGroupCodes = [] } = useQuery({
    queryKey: ['group-codes'],
    queryFn: workloadsApi.getGroupCodes,
    staleTime: 60_000,
  });

  const facultyList = useMemo(() => {
    if (!users) return [];
    return users;
  }, [users]);

  const filteredFacultyOptions = useMemo(() => {
    const term = facultySearch.toLowerCase().trim();
    if (!term) return facultyList;
    return facultyList.filter((u: { firstName: string; lastName: string; employeeId?: string }) =>
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(term) ||
      (u.employeeId ?? '').toLowerCase().includes(term)
    );
  }, [facultyList, facultySearch]);

  // Recent tab filtered workloads
  const recentFilteredWorkloads = useMemo(() => {
    if (!workloads) return [];
    let result = [...workloads];

    if (search.trim()) {
      const term = search.toLowerCase().trim();
      result = result.filter((w: any) => {
        const facultyName = `${w.faculty?.firstName || ''} ${w.faculty?.lastName || ''}`.toLowerCase();
        return facultyName.includes(term);
      });
    }

    if (recentFilterAssignedBy) {
      result = result.filter((w: any) => w.assignedBy?.role === recentFilterAssignedBy);
    }

    if (recentFilterDate) {
      const filterDate = new Date(recentFilterDate).toDateString();
      result = result.filter((w: any) => {
        if (!w.assignedAt) return false;
        return new Date(w.assignedAt).toDateString() === filterDate;
      });
    }

    return result;
  }, [workloads, search, recentFilterAssignedBy, recentFilterDate]);

  // View tab filtered workloads with advanced filters
  const viewFilteredWorkloads = useMemo(() => {
    if (!workloads) return [];
    let result = [...workloads];

    if (viewSearch.trim()) {
      const term = viewSearch.toLowerCase().trim();
      result = result.filter((w: any) => {
        const facultyName = `${w.faculty?.firstName || ''} ${w.faculty?.lastName || ''}`.toLowerCase();
        const courseName = `${w.course?.courseCode || ''} ${w.course?.title || ''}`.toLowerCase();
        const program = (w.program || '').toLowerCase();
        const groupNums = (w.groupNumbers || '').toLowerCase();
        return facultyName.includes(term) || courseName.includes(term) || program.includes(term) || groupNums.includes(term);
      });
    }

    if (viewFilterProgram) {
      result = result.filter((w: any) => w.program?.split(',').map((p: string) => p.trim()).includes(viewFilterProgram));
    }
    if (viewFilterSemesterId) {
      result = result.filter((w: any) => w.semesterId === viewFilterSemesterId);
    }
    if (viewFilterCourseType) {
      result = result.filter((w: any) => w.courseType === viewFilterCourseType);
    }
    if (viewFilterStatus) {
      if (viewFilterStatus === 'OVERLOADED') result = result.filter((w: any) => w.isOverloaded);
      else if (viewFilterStatus === 'UNDERLOADED') result = result.filter((w: any) => w.isUnderloaded);
      else if (viewFilterStatus === 'NORMAL') result = result.filter((w: any) => !w.isOverloaded && !w.isUnderloaded);
    }

    return result;
  }, [workloads, viewSearch, viewFilterProgram, viewFilterSemesterId, viewFilterCourseType, viewFilterStatus]);

  // Excel download
  function downloadExcel() {
    if (!viewFilteredWorkloads.length) {
      toast.error('No data to download');
      return;
    }
    const rows = viewFilteredWorkloads.map((w: any) => ({
      'Language of Instruction': w.teachingLanguage?.replace('_', '-') || '',
      'Year of study': (w.yearOfStudy || []).join(', '),
      'Semester': (w.semesterNumbers || []).map((s: number) => `Semester ${s}`).join(', '),
      'Program': w.program || '',
      'Course code': w.course?.courseCode || '',
      'Course title': w.course?.title || '',
      'Course Type': COURSE_TYPE_LABEL[w.courseType || ''] || w.courseType || '',
      'Course duration': w.weekCount ? `${w.weekCount} week` : '',
      'Course ECTS': w.courseECTS || '',
      'Semester ECTS': w.semesterECTS || '',
      'Responsible Department': w.responsibleDepartment || '',
      'Course Duration': w.school || '',
      'Confirmed to make schedule by res. dept': w.confirmedByResDept ? 'True' : 'False',
      'Number of students': w.studentCount || '',
      'Groups numbers': w.groupNumbers || '',
      'Total number of groups': w.totalNumberOfGroups || '',
      'Lecture groups': w.lectureGroup || '',
      'Tutorial Groups': w.tutorialGroup || '',
      'Total Small Groups': (w as any).totalSmallGroup || '',
      'Lecture hours': w.lectureHours || 0,
      'Tutorial hours': w.seminarHours || 0,
      'lab hours': w.labHours || 0,
      'Total covered tutorial hours per week': w.totalCoveredTutorialHours || 0,
      'Total covered lecture hours per week': w.totalCoveredLectureHours || 0,
      'Total covered lab hours per week': (w as any).totalCoveredLabHours || 0,
      'uncovered hours': w.uncoveredHours || 0,
      'Lectures and tutorials nº': w.lecturesAndTutorialsNo || 0,
      'Academic Staff': `${w.faculty?.firstName || ''} ${w.faculty?.lastName || ''}`,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Workloads');
    XLSX.writeFile(wb, `workloads_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Excel downloaded');
  }

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      teachingLanguage: undefined,
      yearOfStudy: [],
      semesterNumbers: [],
      program: [],
      courseCode: '',
      courseTitle: '',
      courseType: undefined,
      weekCount: 16,
      courseECTS: 0,
      semesterECTS: 0,
      responsibleDepartment: '',
      confirmedByResDept: false,
      lectureGroup: 0,
      tutorialGroup: 0,
      totalSmallGroup: 0,
      school: '',
      studentCount: 0,
      lectureHours: 0, seminarHours: 0, labHours: 0,
      totalCoveredTutorialHours: 0,
      totalCoveredLectureHours: 0,
      totalCoveredLabHours: 0,
      uncoveredHours: 0,
      lecturesAndTutorialsNo: 0,
    },
  });

  const values = watch();
  const totalHours =
    Number(values.lectureHours) + Number(values.seminarHours) + Number(values.labHours);

  // Keep conflict check in sync with selected semester
  useEffect(() => {
    if (values.semesterId) setConflictSemesterId(values.semesterId);
  }, [values.semesterId]);



  // ── Course assignments summary (when course + semester selected) ──
  const selectedCourseId = watch('courseId');
  const selectedSemesterId = watch('semesterId');

  // Semester ECTS sum per program block (matches Excel =SUM(I5:I9))
  const semesterEctsSum = useMemo(() => {
    if (!workloads || !selectedSemesterId || !values.program?.length) return 0;
    const currentProgram = values.program.join(', ');
    return workloads
      .filter((w: any) => w.semesterId === selectedSemesterId && w.program === currentProgram)
      .reduce((sum: number, w: any) => sum + (w.courseECTS || 0), 0);
  }, [workloads, selectedSemesterId, values.program]);

  const { data: courseAssignments } = useQuery({
    queryKey: ['course-assignments', selectedCourseId, selectedSemesterId],
    queryFn: () =>
      workloadsApi.getCourseAssignments(selectedCourseId!, selectedSemesterId!),
    enabled: !!selectedCourseId && !!selectedSemesterId,
    staleTime: 5_000,
  });

  // Watch group counts for required hour calculations
  const lectureGroupVal = watch('lectureGroup');
  const tutorialGroupVal = watch('tutorialGroup');

  // Auto-fill hours from catalog × groups whenever course or group counts change
  // Excel: S=catalog×N(cohorts)  T=catalog×O(smallGroups)  U=catalog×O
  useEffect(() => {
    if (selectedCourse) {
      const o = tutorialGroupVal || 0;  // Small Groups (O) — tutorial/lab × small groups
      // Lecture: professor teaches all cohorts together → no multiplication
      setValue('lectureHours', (selectedCourse.weeklyLectureHours || 0), { shouldValidate: false });
      // Tutorial & Lab: professor teaches each small group separately → multiply
      setValue('seminarHours', (selectedCourse.weeklyTutorialHours || 0) * o, { shouldValidate: false });
      setValue('labHours',     (selectedCourse.weeklyLabHours     || 0) * o, { shouldValidate: false });
    }
  }, [selectedCourse, lectureGroupVal, tutorialGroupVal, setValue]);

  // Keep lecturesAndTutorialsNo = entered lecture + tutorial + lab (not catalog cap)
  useEffect(() => {
    setValue('lecturesAndTutorialsNo', Math.round(totalHours * 10) / 10, { shouldValidate: false });
  }, [totalHours, setValue]);

  // Sync covered fields and compute uncovered using client-side required (form groups × catalog)
  useEffect(() => {
    if (selectedCourse && courseAssignments) {
      const cov = courseAssignments.covered;
      setValue('totalCoveredLectureHours', cov.lecture, { shouldValidate: false });
      setValue('totalCoveredTutorialHours', cov.tutorial, { shouldValidate: false });
      setValue('totalCoveredLabHours', cov.lab, { shouldValidate: false });
      // Required = catalog × current form group values (not server planningRow defaults)
      const o = Number(tutorialGroupVal) || 0;
      const clientRequired =
        (selectedCourse.weeklyLectureHours || 0)
        + (selectedCourse.weeklyTutorialHours || 0) * o
        + (selectedCourse.weeklyLabHours     || 0) * o;
      setValue('uncoveredHours', cov.total - clientRequired, { shouldValidate: false });
    }
  }, [selectedCourse, courseAssignments, lectureGroupVal, tutorialGroupVal, setValue]);

  function resetForm() {
    reset({
      facultyId: '', courseId: '', semesterId: '',
      teachingLanguage: undefined,
      yearOfStudy: [],
      semesterNumbers: [],
      program: [],
      courseCode: '',
      courseTitle: '',
      courseType: undefined,
      weekCount: 16,
      courseECTS: 0,
      semesterECTS: 0,
      responsibleDepartment: '',
      confirmedByResDept: false,
      lectureGroup: 0,
      tutorialGroup: 0,
      totalSmallGroup: 0,
      school: '',
      lectureHours: 0, seminarHours: 0, labHours: 0,
      totalCoveredTutorialHours: 0,
      totalCoveredLectureHours: 0,
      totalCoveredLabHours: 0,
      uncoveredHours: 0,
      lecturesAndTutorialsNo: 0,
    });
    setFacultySearch('');
    setSelectedGroupCodes([]);
    setSelectedCourse(null);
    setEditingId(null);
    setEditBanner('');
    setConflictSemesterId('');
    // Department filter removed — no action needed
  }

  const assign = useMutation({
    mutationFn: (data: FormData) =>
      workloadsApi.create({ ...data, groupCodes: selectedGroupCodes, program: data.program.join(', ') }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workloads-all'] });
      resetForm();
      setShowCreateForm(false);
      setActiveTab('view');
      toast.success(t('workloadAssigned'));
    },
    onError: (err: unknown) => {
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      const msg = e?.response?.data?.message ?? t('failedToAssign');
      toast.error(msg, { duration: 5000 });
    },
  });

  const updateWorkload = useMutation({
    mutationFn: (data: FormData) =>
      workloadsApi.update(editingId!, { ...data, groupCodes: selectedGroupCodes, program: data.program.join(', ') }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workloads-all'] });
      resetForm();
      setActiveTab('view');
      toast.success(t('workloadAssigned'));
    },
    onError: (err: unknown) => {
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      const msg = e?.response?.data?.message ?? t('failedToAssign');
      toast.error(msg, { duration: 5000 });
    },
  });

  // ── Inline-edit: patch a single row and auto-compute formula fields ──────────
  const quickPatch = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Record<string, unknown> }) =>
      workloadsApi.update(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workloads-all'] }),
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to save'),
  });

  const NUMERIC_FIELDS = new Set([
    'lectureGroup','tutorialGroup','studentCount','weekCount','semesterECTS',
    'totalCoveredLectureHours','totalCoveredTutorialHours','totalCoveredLabHours','totalNumberOfGroups',
    'lectureHours','seminarHours','labHours','uncoveredHours','lecturesAndTutorialsNo',
  ]);

  function computeFormulaFields(field: string, rawVal: any, row: any): Record<string, unknown> {
    const val = NUMERIC_FIELDS.has(field) ? Number(rawVal) : rawVal;
    const patch: Record<string, unknown> = { [field]: val };
    const courses = allCourses as any[] | undefined;

    // Course title change → cascade to code, ECTS, dept, all hour formulas
    if (field === 'courseTitle') {
      const course = courses?.find((c: any) => c.title === rawVal);
      if (course) {
        patch.courseId = course.id;
        patch.courseECTS = course.ectsCredits ?? 0;
        patch.responsibleDepartment = course.department?.name ?? '';
        const lecH = (course.weeklyLectureHours ?? 0);
        const tutH = (course.weeklyTutorialHours ?? 0) * (row.tutorialGroup ?? 0);
        const labH = (course.weeklyLabHours ?? 0) * (row.tutorialGroup ?? 0);
        patch.lectureHours = lecH; patch.seminarHours = tutH; patch.labHours = labH;
        const latNo = lecH + tutH + labH;
        patch.lecturesAndTutorialsNo = latNo;
        patch.uncoveredHours = ((row.totalCoveredLectureHours ?? 0) + (row.totalCoveredTutorialHours ?? 0) + (row.totalCoveredLabHours ?? 0)) - latNo;
      }
      return patch;
    }

    const course = courses?.find((c: any) => c.id === row.courseId || c.courseCode === row.course?.courseCode);
    const tutGroup = field === 'tutorialGroup' ? Number(val) : (row.tutorialGroup ?? 0);
    const covLec   = field === 'totalCoveredLectureHours'  ? Number(val) : (row.totalCoveredLectureHours  ?? 0);
    const covTut   = field === 'totalCoveredTutorialHours' ? Number(val) : (row.totalCoveredTutorialHours ?? 0);
    const covLab   = field === 'totalCoveredLabHours'      ? Number(val) : (row.totalCoveredLabHours      ?? 0);

    let lecH = row.lectureHours ?? 0;
    let tutH = row.seminarHours ?? 0;
    let labH = row.labHours ?? 0;

    if (field === 'lectureGroup' && course) { lecH = (course.weeklyLectureHours ?? 0); patch.lectureHours = lecH; }
    if (field === 'tutorialGroup' && course) {
      tutH = (course.weeklyTutorialHours ?? 0) * tutGroup; labH = (course.weeklyLabHours ?? 0) * tutGroup;
      patch.seminarHours = tutH; patch.labHours = labH;
    }

    // Direct edits to hour fields → recompute Lec+Tut+Lab # and Uncovered
    if (field === 'lectureHours') lecH = Number(val);
    if (field === 'seminarHours') tutH = Number(val);
    if (field === 'labHours')     labH = Number(val);

    if (['lectureGroup','tutorialGroup','lectureHours','seminarHours','labHours'].includes(field)) {
      const latNo = lecH + tutH + labH;
      patch.lecturesAndTutorialsNo = latNo;
      patch.uncoveredHours = (covLec + covTut + covLab) - latNo;
    }

    // Direct edit to Lec+Tut+Lab # → recompute Uncovered
    if (field === 'lecturesAndTutorialsNo') {
      patch.uncoveredHours = (covLec + covTut + covLab) - Number(val);
    }

    // Direct edits to covered hours → recompute Uncovered
    if (['totalCoveredLectureHours','totalCoveredTutorialHours','totalCoveredLabHours'].includes(field)) {
      patch.uncoveredHours = (covLec + covTut + covLab) - (row.lecturesAndTutorialsNo ?? 0);
    }
    return patch;
  }

  function saveInlineEdit() {
    if (!inlineEdit) return;
    const { id, field, value } = inlineEdit;
    const row = (workloads as any[] | undefined)?.find((w: any) => w.id === id);
    setPreviewRow(null);
    setInlineEdit(null);
    if (!row) return;
    if (value === String(row[field] ?? '')) return; // no change
    const patch = computeFormulaFields(field, value, row);
    quickPatch.mutate({ id, patch });
  }

  function cancelInlineEdit() {
    setPreviewRow(null);
    setInlineEdit(null);
  }

  function openEdit(w: {
    id: string;
    facultyId: string;
    courseId: string;
    semesterId: string;
    lectureHours: number; seminarHours: number; labHours: number;
    groupCodes?: string[];
    faculty: { firstName: string; lastName: string };
    course: { courseCode: string; title: string };
    semester?: { name: string };
    teachingLanguage?: string | null;
    yearOfStudy?: number[] | null;
    semesterNumbers?: number[] | null;
    program?: string | null;
    courseType?: string | null;
    weekCount?: number | null;
    courseECTS?: number | null;
    semesterECTS?: number | null;
    responsibleDepartment?: string | null;
    confirmedByResDept?: boolean | null;
    studentCount?: number | null;
    groupNumbers?: string | null;
    totalNumberOfGroups?: number | null;
    lectureGroup?: number | null;
    tutorialGroup?: number | null;
    totalCoveredTutorialHours?: number | null;
    totalCoveredLectureHours?: number | null;
    uncoveredHours?: number | null;
    lecturesAndTutorialsNo?: number | null;
  }) {
    setShowCreateForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setEditingId(w.id);
    setEditBanner(`${w.faculty.firstName} ${w.faculty.lastName} — ${w.course.courseCode} ${w.course.title}`);

    const facultyUser = (users as { id: string; departmentId?: string }[] | undefined)?.find(
      (u) => u.id === w.facultyId
    );
    if (facultyUser?.departmentId) {
      // Department filter removed — no action needed
    }

    setValue('facultyId', w.facultyId, { shouldValidate: false });
    setValue('courseId', w.courseId, { shouldValidate: false });
    setValue('semesterId', w.semesterId, { shouldValidate: false });
    setValue('lectureHours', w.lectureHours, { shouldValidate: false });
    setValue('seminarHours', w.seminarHours, { shouldValidate: false });
    setValue('labHours', w.labHours, { shouldValidate: false });

    // New fields with fallbacks
    setValue('teachingLanguage', w.teachingLanguage ?? undefined, { shouldValidate: false });
    setValue('yearOfStudy', w.yearOfStudy ?? [], { shouldValidate: false });
    setValue('semesterNumbers', w.semesterNumbers ?? [], { shouldValidate: false });
    setValue('program', w.program ? w.program.split(',').map(p => p.trim()).filter(Boolean) : [], { shouldValidate: false });
    setValue('courseCode', w.course.courseCode ?? '', { shouldValidate: false });
    setValue('courseTitle', w.course.title ?? '', { shouldValidate: false });
    setValue('courseType', (w.courseType as 'optional' | 'Requires' | undefined) ?? undefined, { shouldValidate: false });
    setValue('weekCount', w.weekCount ?? 16, { shouldValidate: false });
    setValue('courseECTS', w.courseECTS ?? 0, { shouldValidate: false });
    setValue('semesterECTS', w.semesterECTS ?? 0, { shouldValidate: false });
    setValue('responsibleDepartment', w.responsibleDepartment ?? '', { shouldValidate: false });
    setValue('confirmedByResDept', w.confirmedByResDept ?? false, { shouldValidate: false });
    setValue('school', (w as any).school ?? '', { shouldValidate: false });
    setValue('lectureGroup', w.lectureGroup ?? 0, { shouldValidate: false });
    setValue('tutorialGroup', w.tutorialGroup ?? 0, { shouldValidate: false });
    setValue('totalSmallGroup', (w as any).totalSmallGroup ?? 0, { shouldValidate: false });
    setValue('studentCount', w.studentCount ?? 0, { shouldValidate: false });
    setValue('totalCoveredTutorialHours', w.totalCoveredTutorialHours ?? 0, { shouldValidate: false });
    setValue('totalCoveredLectureHours', w.totalCoveredLectureHours ?? 0, { shouldValidate: false });
    setValue('totalCoveredLabHours', (w as any).totalCoveredLabHours ?? 0, { shouldValidate: false });
    setValue('uncoveredHours', w.uncoveredHours ?? 0, { shouldValidate: false });
    setValue('lecturesAndTutorialsNo', w.lecturesAndTutorialsNo ?? 0, { shouldValidate: false });

    setFacultySearch(`${w.faculty.firstName} ${w.faculty.lastName}`);
    setSelectedGroupCodes(w.groupCodes ?? []);

    const editedCourse = (allCourses as any[] | undefined)?.find((c: any) => c.id === w.courseId);
    if (editedCourse) {
      setSelectedCourse({
        weeklyLectureHours: editedCourse.weeklyLectureHours ?? 0,
        weeklyTutorialHours: editedCourse.weeklyTutorialHours ?? 0,
        weeklyLabHours: editedCourse.weeklyLabHours ?? 0,
      });
    }

    setConflictSemesterId(w.semesterId);
  }

  function enterSelectMode(id: string) {
    setShowCheckboxes(true);
    setSelectedIds(new Set([id]));
  }
  function cancelSelectMode() {
    setShowCheckboxes(false);
    setSelectedIds(new Set());
  }
  function toggleSelect(id: string) {
    setSelectedIds((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  }
  function toggleSelectAll(rows: any[]) {
    const ids = rows.map((r) => r.id);
    const allSelected = ids.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        ids.forEach((id) => next.delete(id));
      } else {
        ids.forEach((id) => next.add(id));
      }
      return next;
    });
  }
  function handleBulkDelete() {
    if (!window.confirm(`Delete ${selectedIds.size} workload assignment(s)? This cannot be undone.`)) return;
    setBulkPending(true);
    const count = selectedIds.size;
    Promise.all(Array.from(selectedIds).map((id) => {
      if (editingId === id) resetForm();
      return workloadsApi.delete(id);
    }))
      .then(() => { qc.invalidateQueries({ queryKey: ['workloads-all'] }); toast.success(`${count} assignments deleted`); cancelSelectMode(); })
      .catch((err: any) => toast.error(err?.response?.data?.message || 'Failed to delete'))
      .finally(() => setBulkPending(false));
  }

  function onSubmit(data: FormData) {
    if (editingId) {
      updateWorkload.mutate(data);
    } else {
      assign.mutate(data);
    }
  }

  const COURSE_TYPE_LABEL: Record<string, string> = { optional: 'Optional', Requires: 'Required', Both: 'Both' };

  const isPending = assign.isPending || updateWorkload.isPending;

  // ── Reusable workload form JSX ───────────────────────────────────────────────
  const workloadForm = (
    <div className="card">
      <FormHeader
        title={editingId ? `${t('edit')} Workload` : 'Create New Workload'}
        subtitle={editingId ? editBanner : 'Select course, groups and assign faculty'}
        onClose={editingId ? resetForm : undefined}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* ── Ultra-compact single-card form ── */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-5">

          {/* Row 1: Language + Year + Semester + Program + Course Type + Course Title */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Language <span className="text-red-400">*</span></label>
              <CustomDropdown
                value={watch('teachingLanguage') || ''}
                options={[
                  { value: 'UZB', label: 'UZB' },
                  { value: 'UZB_ENG', label: 'UZB-ENG' },
                  { value: 'RUS_ENG', label: 'RUS-ENG' },
                ]}
                onChange={(val) => setValue('teachingLanguage', val || undefined, { shouldValidate: true })}
                placeholder="Select"
                className="mt-[1px]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Year of Study <span className="text-red-400">*</span></label>
              <div className="relative">
                <button type="button" data-dropdown="year-of-study" onClick={() => { const el = document.getElementById('year-of-study-dropdown'); if (el) el.classList.toggle('hidden'); }} className="input w-full text-left flex items-center justify-between py-1 text-[11px] h-7 mt-[1px]">
                  <span className={watch('yearOfStudy')?.length ? 'text-gray-900' : 'text-gray-400'}>{watch('yearOfStudy')?.length ? watch('yearOfStudy').sort((a: number, b: number) => a - b).join(', ') : 'Select'}</span>
                  <ChevronDown className="w-2.5 h-2.5 text-gray-400" />
                </button>
                <div id="year-of-study-dropdown" className="hidden absolute z-20 mt-0.5 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                  {[1,2,3,4].map((year) => {
                    const selected = (watch('yearOfStudy') || []).includes(year);
                    return (<label key={year} className="flex items-center gap-1.5 px-2 py-1 hover:bg-gray-50 cursor-pointer">
                      <input type="checkbox" checked={selected} onChange={() => { const current = watch('yearOfStudy') || []; setValue('yearOfStudy', current.includes(year) ? current.filter((y: number) => y !== year) : [...current, year], { shouldValidate: true }); }} className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                      <span className="text-[11px]">{year}</span>
                    </label>);
                  })}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Semester <span className="text-red-400">*</span></label>
              <CustomDropdown
                value={watch('semesterId') || ''}
                options={(semesters ?? []).map((s: { id: string; name: string }) => ({ value: s.id, label: s.name }))}
                onChange={(val) => setValue('semesterId', val, { shouldValidate: true })}
                placeholder="Select"
                className="mt-[1px]"
              />
              {errors.semesterId && <p className="text-red-500 text-[9px] mt-0 leading-none">{t('selectSemester')}</p>}
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Program <span className="text-red-400">*</span></label>
              <div className="relative">
                <button type="button" data-dropdown="program" onClick={() => { const el = document.getElementById('program-dropdown'); if (el) el.classList.toggle('hidden'); }} className="input w-full text-left flex items-center justify-between py-1 text-[11px] h-7 mt-[1px]">
                  <span className={watch('program')?.length ? 'text-gray-900 truncate' : 'text-gray-400'}>
                    {(() => {
                      const sel = watch('program') || [];
                      if (!sel.length) return 'Select';
                      if (sel.length === 9) return 'All Programs';
                      if (sel.length > 2) return `${sel.length} programs selected`;
                      return sel.join(', ');
                    })()}
                  </span>
                  <ChevronDown className="w-2.5 h-2.5 text-gray-400" />
                </button>
                <div id="program-dropdown" className="hidden absolute z-20 mt-0.5 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                  {(() => {
                    const programNames = (allPrograms ?? []).map((p: any) => p.name).sort();
                    const current = watch('program') || [];
                    const allSelected = programNames.length > 0 && programNames.every((p: string) => current.includes(p));
                    return (<>
                      <label className="flex items-center gap-1.5 px-2 py-1 hover:bg-primary-50 cursor-pointer border-b border-gray-100">
                        <input type="checkbox" checked={allSelected} onChange={() => setValue('program', allSelected ? [] : [...programNames], { shouldValidate: true })} className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                        <span className="text-[11px] font-semibold text-primary-700">Choose All</span>
                      </label>
                      {programNames.map((prog: string) => {
                        const selected = current.includes(prog);
                        return (<label key={prog} className="flex items-center gap-1.5 px-2 py-1 hover:bg-gray-50 cursor-pointer">
                          <input type="checkbox" checked={selected} onChange={() => { const c = watch('program') || []; setValue('program', selected ? c.filter((p: string) => p !== prog) : [...c, prog], { shouldValidate: true }); }} className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                          <span className="text-[11px]">{prog}</span>
                        </label>);
                      })}
                    </>);
                  })()}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Course Code <span className="text-red-400">*</span></label>
              <CustomDropdown
                value={watch('courseCode') || ''}
                options={(allCourses || []).map((c: { id: string; courseCode: string }) => ({ value: c.courseCode, label: c.courseCode }))}
                onChange={(val) => {
                  const code = val;
                  const course = (allCourses || []).find((c: { courseCode: string; title: string; id: string; ectsCredits?: number; department?: { name?: string }; weeklyLectureHours?: number; weeklyTutorialHours?: number; weeklyLabHours?: number }) => c.courseCode === code);
                  setValue('courseCode', code, { shouldValidate: true });
                  setValue('courseTitle', course?.title || '', { shouldValidate: true });
                  setValue('courseId', course?.id || '', { shouldValidate: true });
                  if (course) {
                    const c = course as any;
                    setSelectedCourse({ weeklyLectureHours: c.weeklyLectureHours ?? 0, weeklyTutorialHours: c.weeklyTutorialHours ?? 0, weeklyLabHours: c.weeklyLabHours ?? 0 });
                    setValue('courseECTS', c.ectsCredits ?? 0, { shouldValidate: false });
                    setValue('responsibleDepartment', c.department?.name ?? '', { shouldValidate: false });
                    const n = values.lectureGroup || 1;
                    const o = values.tutorialGroup || 1;
                    setValue('lectureHours', (c.weeklyLectureHours ?? 0) * n, { shouldValidate: false });
                    setValue('seminarHours', (c.weeklyTutorialHours ?? 0) * o, { shouldValidate: false });
                    setValue('labHours', (c.weeklyLabHours ?? 0) * o, { shouldValidate: false });
                  } else {
                    setSelectedCourse(null);
                    setValue('courseECTS', 0, { shouldValidate: false });
                    setValue('responsibleDepartment', '', { shouldValidate: false });
                  }
                }}
                placeholder="Select"
                className="mt-[1px]"
              />
              <input type="hidden" {...register('courseId')} />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Course Title</label>
              <div className="bg-gray-100 text-gray-600 text-[11px] flex items-center h-7 px-2 rounded-md border border-gray-200 mt-[1px] truncate">{watch('courseTitle') || <span className="text-gray-400">Auto-filled</span>}</div>
            </div>
          </div>

          {/* Row 2: Course Type + Course ECTS + Semester ECTS + Responsible Department + Confirmed by res. dept. + Number of students */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-2 gap-y-5">
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Course Type</label>
              <CustomDropdown
                value={watch('courseType') || ''}
                options={[
                  { value: 'optional', label: 'Optional' },
                  { value: 'Requires', label: 'Required' },
                  { value: 'Both', label: 'Both' },
                ]}
                onChange={(val) => setValue('courseType', val ? val as 'optional' | 'Requires' | 'Both' : undefined, { shouldValidate: true })}
                placeholder="Select"
                className="mt-[1px]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Course Duration</label>
              <CustomDropdown
                value={watch('school') || ''}
                options={[
                  { value: '4 weeks', label: '4 weeks' },
                  { value: '8 weeks', label: '8 weeks' },
                  { value: '12 weeks', label: '12 weeks' },
                  { value: '16 weeks', label: '16 weeks' },
                ]}
                onChange={(val) => setValue('school', val || undefined, { shouldValidate: true })}
                placeholder="Select"
                className="mt-[1px]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Course ECTS <span className="text-red-400">*</span></label>
              <div className="bg-gray-100 text-gray-600 text-[11px] flex items-center h-7 px-2 rounded-md border border-gray-200 mt-[1px]">{watch('courseECTS') ?? <span className="text-gray-400">Auto</span>}</div>
              <input type="hidden" {...register('courseECTS')} />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Semester ECTS <span className="text-red-400">*</span></label>
              <input type="number" step="0.1" min="0" {...register('semesterECTS')} className="input py-1 text-[11px] h-7 mt-[1px]" placeholder="0" />
              {semesterEctsSum > 0 && (<p className="text-[8px] text-gray-400 mt-0 leading-none">Block: <strong>{semesterEctsSum.toFixed(1)}</strong></p>)}
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Responsible Department <span className="text-red-400">*</span></label>
              <div className="bg-gray-100 text-gray-600 text-[11px] flex items-center h-7 px-2 rounded-md border border-gray-200 mt-[1px] truncate">{watch('responsibleDepartment') || <span className="text-gray-400">Auto</span>}</div>
              <input type="hidden" {...register('responsibleDepartment')} />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Confirmed by res. dept.</label>
              <CustomDropdown
                value={watch('confirmedByResDept') ? 'true' : 'false'}
                options={[
                  { value: 'false', label: 'FALSE' },
                  { value: 'true', label: 'TRUE' },
                ]}
                onChange={(val) => setValue('confirmedByResDept', val === 'true', { shouldValidate: false })}
                className="mt-[1px]"
              />
              <input type="hidden" {...register('confirmedByResDept')} />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Number of students</label>
              <input type="number" min="0" {...register('studentCount')} className="input py-1 text-[11px] h-7 mt-[1px]" placeholder="0" />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Cohorts <span className="text-red-400">*</span></label>
              <input type="number" min="0" {...register('lectureGroup')} className="input py-1 text-[11px] h-7 mt-[1px]" placeholder="0" />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Small Groups <span className="text-red-400">*</span></label>
              <input type="number" min="0" {...register('tutorialGroup')} className="input py-1 text-[11px] h-7 mt-[1px]" placeholder="0" />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Total Small Groups</label>
              <input type="number" min="0" {...register('totalSmallGroup')} className="input py-1 text-[11px] h-7 mt-[1px]" placeholder="0" />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none flex items-center gap-1">
                <Tag className="w-2.5 h-2.5 text-gray-400" />
                Groups-Joint Groups
              </label>
              <GroupCodeSelector allCodes={availableGroupCodes} selected={selectedGroupCodes} conflicts={groupCodeConflicts} onChange={setSelectedGroupCodes} />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-500 mb-0 leading-none">Academic Staff <span className="text-red-400">*</span></label>
              <input type="hidden" {...register('facultyId')} />
              <div ref={facultyRef} className="relative">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
                  <input type="text" value={facultySearch} onChange={(e) => { setFacultySearch(e.target.value); setShowFacultyDropdown(true); if (!e.target.value) setValue('facultyId', ''); }} onFocus={() => setShowFacultyDropdown(true)} placeholder="Select staff" className="input pl-6 pr-5 py-1 text-[11px] h-7 mt-[1px]" autoComplete="off" />
                  {facultySearch && (<button type="button" onClick={() => { setFacultySearch(''); setValue('facultyId', ''); }} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-2.5 h-2.5" /></button>)}
                </div>
                {showFacultyDropdown && (
                  <div className="absolute z-20 mt-0.5 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                    {filteredFacultyOptions.length === 0 ? (<p className="px-2 py-1.5 text-[11px] text-gray-400">No professors found</p>) : (
                      filteredFacultyOptions.map((u: { id: string; firstName: string; lastName: string; employeeId?: string }) => (
                        <button key={u.id} type="button" onMouseDown={() => { setValue('facultyId', u.id, { shouldValidate: true }); setFacultySearch(`${u.firstName} ${u.lastName}`); setShowFacultyDropdown(false); }} className="w-full text-left px-2 py-1 text-[11px] hover:bg-primary-50 hover:text-primary-700 flex items-center justify-between gap-1">
                          <span className="font-medium">{u.firstName} {u.lastName}</span>
                          {u.employeeId && <span className="text-[9px] text-gray-400 font-mono">{u.employeeId}</span>}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
              {errors.facultyId && <p className="text-red-500 text-[9px] mt-0 leading-none">{t('selectFaculty')}</p>}
            </div>
          </div>
        </div>

        {/* ── Course Offering Summary ── */}
        {selectedCourse && courseAssignments && (
          <div className="bg-blue-50/60 rounded-xl p-2.5 border border-blue-100">
            <div className="grid grid-cols-4 gap-2 mb-2">
              <div className="bg-white rounded-md px-2 py-1 border border-blue-100">
                <p className="text-[9px] text-gray-400 text-center">Req. Lecture</p>
                <p className="text-[11px] font-bold text-center text-gray-800">{selectedCourse.weeklyLectureHours}h = <span className="text-blue-600">{courseAssignments.required.lecture}h</span></p>
              </div>
              <div className="bg-white rounded-md px-2 py-1 border border-blue-100">
                <p className="text-[9px] text-gray-400 text-center">Req. Tutorial</p>
                <p className="text-[11px] font-bold text-center text-gray-800">{selectedCourse.weeklyTutorialHours}h × {tutorialGroupVal || 0} = <span className="text-blue-600">{courseAssignments.required.tutorial}h</span></p>
              </div>
              <div className="bg-white rounded-md px-2 py-1 border border-blue-100">
                <p className="text-[9px] text-gray-400 text-center">Req. Lab</p>
                <p className="text-[11px] font-bold text-center text-gray-800">{selectedCourse.weeklyLabHours}h × {tutorialGroupVal || 0} = <span className="text-blue-600">{courseAssignments.required.lab}h</span></p>
              </div>
              <div className="bg-white rounded-md px-2 py-1 border border-blue-100">
                <p className="text-[9px] text-gray-400 text-center">Total Req.</p>
                <p className="text-[11px] font-bold text-center text-blue-700">{courseAssignments.required.total}h</p>
              </div>
            </div>
            <div className="mb-1.5">
              <div className="flex items-center justify-between text-[10px] mb-0.5">
                <span className="text-gray-500">Covered: <strong>{courseAssignments.covered.total}h</strong> / {courseAssignments.required.total}h req.</span>
                <span className={`font-semibold ${courseAssignments.uncovered.total < 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {courseAssignments.required.total > 0 ? Math.round((courseAssignments.covered.total / courseAssignments.required.total) * 100) : 0}% covered
                  {courseAssignments.uncovered.total < 0 && ` · ${Math.abs(courseAssignments.uncovered.total)}h uncovered`}
                  {courseAssignments.uncovered.total > 0 && ` · ${courseAssignments.uncovered.total}h over`}
                </span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${courseAssignments.uncovered.total < 0 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{ width: `${Math.min(100, courseAssignments.required.total > 0 ? (courseAssignments.covered.total / courseAssignments.required.total) * 100 : 0)}%` }} />
              </div>
            </div>
            {courseAssignments.assignments.length > 0 && (
              <div className="flex flex-wrap gap-1">
                <span className="text-[10px] font-medium text-gray-500">Assigned:</span>
                {courseAssignments.assignments.map((a: any) => (
                  <span key={a.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-gray-200 text-[10px] text-gray-600">
                    <span className="font-medium">{a.faculty?.firstName} {a.faculty?.lastName}</span>
                    <span className="text-gray-400">·</span>
                    <span>{(a.lectureHours || 0) + (a.seminarHours || 0) + (a.labHours || 0)}h</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Hours row: 7 fields ── */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-5">
          {selectedCourse && (
            <div className="flex items-center gap-3 px-2 py-1 bg-blue-50 border border-blue-200 rounded-md text-[10px] text-blue-700">
              <span className="font-medium">Catalog (per group):</span>
              <span>Lecture: <strong>{selectedCourse.weeklyLectureHours}h</strong></span>
              <span>Tutorial: <strong>{selectedCourse.weeklyTutorialHours}h</strong></span>
              <span>Lab: <strong>{selectedCourse.weeklyLabHours}h</strong></span>
            </div>
          )}
          {(() => {
            // Required = catalog × current form group values (NOT server planningRow defaults)
            const n = Number(lectureGroupVal) || 0;
            const o = Number(tutorialGroupVal) || 0;
            const clientRequired = selectedCourse
              ? (selectedCourse.weeklyLectureHours || 0) * n
              + (selectedCourse.weeklyTutorialHours || 0) * o
              + (selectedCourse.weeklyLabHours     || 0) * o
              : 0;
            const coveredTotal = courseAssignments?.covered.total ?? 0;
            const uncoveredClient = coveredTotal - clientRequired;
            return (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <div>
                  <label className="block text-[9px] font-medium text-gray-400 mb-0 text-center">Lecture</label>
                  <input type="number" step="0.5" min="0" {...register('lectureHours')}
                    className="input text-center text-[11px] py-1 h-7" placeholder="0" />
                </div>
                <div>
                  <label className="block text-[9px] font-medium text-gray-400 mb-0 text-center">Tutorial</label>
                  <input type="number" step="0.5" min="0" {...register('seminarHours')}
                    className="input text-center text-[11px] py-1 h-7" placeholder="0" />
                </div>
                <div>
                  <label className="block text-[9px] font-medium text-gray-400 mb-0 text-center">Lab</label>
                  <input type="number" step="0.5" min="0" {...register('labHours')}
                    className="input text-center text-[11px] py-1 h-7" placeholder="0" />
                </div>
                <div>
                  <label className="block text-[8px] font-medium text-gray-400 mb-0 text-center leading-tight">Total covered hrs/week</label>
                  <div className="bg-gray-100 text-center text-[11px] py-1 h-7 flex items-center justify-center rounded-md border border-gray-200 font-medium text-gray-700">{coveredTotal}</div>
                  <input type="hidden" {...register('totalCoveredLectureHours')} />
                  <input type="hidden" {...register('totalCoveredTutorialHours')} />
                  <input type="hidden" {...register('totalCoveredLabHours')} />
                </div>
                <div>
                  <label className="block text-[8px] font-medium text-gray-400 mb-0 text-center">Uncovered</label>
                  <div className={`bg-gray-100 text-center text-[11px] py-1 h-7 flex items-center justify-center rounded-md border border-gray-200 font-medium ${uncoveredClient < 0 ? 'text-red-600' : uncoveredClient > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                    {uncoveredClient}
                  </div>
                  <input type="hidden" {...register('uncoveredHours')} />
                </div>
                <div>
                  <label className="block text-[8px] font-medium text-gray-400 mb-0 text-center leading-tight">Lectures & tutorials nº</label>
                  <div className="bg-gray-100 text-center text-[11px] py-1 h-7 flex items-center justify-center rounded-md border border-gray-200 font-medium text-gray-700">{totalHours}</div>
                  <input type="hidden" {...register('lecturesAndTutorialsNo')} />
                </div>
              </div>
            );
          })()}
          <div className={`rounded-md px-3 py-1.5 text-[11px] font-medium flex items-center justify-between ${
            totalHours > 40 ? 'bg-red-50 text-red-700 border border-red-200' :
            totalHours < 12 ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
            'bg-green-50 text-green-700 border border-green-200'
          }`}>
            <span>{t('totalHoursWeek', { hours: totalHours.toFixed(1) })}</span>
            <span className="text-[10px]">
              {totalHours > 40 && t('overloadWarning')}
              {totalHours < 12 && totalHours > 0 && t('underloadedHint')}
              {totalHours >= 12 && totalHours <= 40 && 'Normal load'}
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 pt-0.5">
          {editingId && (<button type="button" onClick={resetForm} className="btn-secondary flex-1 py-1.5 text-[11px]">{t('cancel')}</button>)}
          <button type="submit" disabled={isPending} className={`btn-primary flex items-center justify-center gap-1 py-1.5 text-[11px] ${editingId ? 'flex-1' : 'w-full'}`}>
            {isPending && <Loader2 className="w-3 h-3 animate-spin" />}
            {editingId ? t('save') : t('assignWorkloadBtn')}
          </button>
        </div>
      </form>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader icon={<ClipboardList />} title="Workload Assignment" />

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('view')}
          className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
            activeTab === 'view'
              ? 'border-primary-600 text-primary-700 bg-primary-50 rounded-t-lg'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          Create and View Workload
        </button>
        <button
          onClick={() => setActiveTab('recent')}
          className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
            activeTab === 'recent'
              ? 'border-primary-600 text-primary-700 bg-primary-50 rounded-t-lg'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          Recent Assignments
        </button>
      </div>

      {activeTab === 'view' && (
        <div className="space-y-4">
          {/* Filters Toolbar */}
          <div className="card p-4">
            <div className="flex flex-col lg:flex-row lg:items-end gap-3">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="label text-xs mb-1">Search</label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="text"
                      value={viewSearch}
                      onChange={(e) => setViewSearch(e.target.value)}
                      placeholder="Faculty, course, program…"
                      className="input pl-8 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="label text-xs mb-1">Program</label>
                  <CustomDropdown
                    value={viewFilterProgram}
                    options={(allPrograms ?? []).map((p: any) => ({ value: p.name, label: p.name }))}
                    onChange={(val) => setViewFilterProgram(val)}
                    placeholder="All Programs"
                    className="w-full"
                    size="md"
                    noCustom
                  />
                </div>
                <div>
                  <label className="label text-xs mb-1">Academic Semester</label>
                  <CustomDropdown
                    value={viewFilterSemesterId}
                    options={(semesters ?? []).map((s: { id: string; name: string }) => ({ value: s.id, label: s.name }))}
                    onChange={(val) => setViewFilterSemesterId(val)}
                    placeholder="All Semesters"
                    className="w-full"
                    size="md"
                    noCustom
                  />
                </div>
                <div>
                  <label className="label text-xs mb-1">Course Type</label>
                  <CustomDropdown
                    value={viewFilterCourseType}
                    options={[
                      { value: 'optional', label: 'Optional' },
                      { value: 'Requires', label: 'Required' },
                    ]}
                    onChange={(val) => setViewFilterCourseType(val)}
                    placeholder="All Types"
                    className="w-full"
                    size="md"
                    noCustom
                  />
                </div>
                <div>
                  <label className="label text-xs mb-1">Status</label>
                  <CustomDropdown
                    value={viewFilterStatus}
                    options={[
                      { value: 'NORMAL', label: 'Normal' },
                      { value: 'OVERLOADED', label: 'Overloaded' },
                      { value: 'UNDERLOADED', label: 'Underloaded' },
                    ]}
                    onChange={(val) => setViewFilterStatus(val)}
                    placeholder="All Status"
                    className="w-full"
                    size="md"
                    noCustom
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {(viewSearch || viewFilterProgram || viewFilterSemesterId || viewFilterCourseType || viewFilterStatus) && (
                  <button
                    onClick={() => {
                      setViewSearch('');
                      setViewFilterProgram('');
                      setViewFilterSemesterId('');
                      setViewFilterCourseType('');
                      setViewFilterStatus('');
                    }}
                    className="text-xs text-gray-400 hover:text-gray-600 underline whitespace-nowrap"
                  >
                    Clear filters
                  </button>
                )}
                <button
                  onClick={() => setShowViewTableModal(true)}
                  className="px-3 py-2 text-sm font-medium text-primary-700 bg-primary-50 border border-primary-200 hover:bg-primary-100 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 text-primary-600" />
                  View Table
                </button>
                <button
                  onClick={downloadExcel}
                  className="px-3 py-2 text-sm font-medium text-primary-700 bg-primary-50 border border-primary-200 hover:bg-primary-100 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-primary-600" />
                  Excel
                </button>
                <button
                  onClick={() => setShowCreateForm((v) => !v)}
                  className={`px-3 py-2 text-sm font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${showCreateForm ? 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200' : 'bg-primary-600 text-white hover:bg-primary-700 border border-primary-600'}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showCreateForm ? 'Hide Form' : 'Create Workload'}
                </button>
              </div>
            </div>
          </div>

          {!showCreateForm && (
          <>
          {/* Results count */}
          <div className="flex items-center justify-between px-1">
            <p className="text-sm text-gray-500">
              Showing <span className="font-medium text-gray-900">{viewFilteredWorkloads.length}</span> of <span className="font-medium text-gray-900">{workloads?.length || 0}</span> workloads
            </p>
          </div>

          {/* Bulk delete bar */}
          {showCheckboxes && (
            <div className="flex items-center gap-3 px-3 py-2 bg-primary-50 border border-primary-200 rounded-lg mb-2">
              <span className="text-sm font-medium text-primary-700">
                {selectedIds.size > 0 ? `${selectedIds.size} selected` : 'Select assignments to delete'}
              </span>
              <div className="flex items-center gap-2 ml-auto">
                <button onClick={handleBulkDelete} disabled={selectedIds.size === 0 || bulkPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50">
                  <Trash2 className="w-3.5 h-3.5" /> Delete {selectedIds.size > 0 ? selectedIds.size : ''}
                </button>
                <button onClick={cancelSelectMode}
                  className="flex items-center gap-1 px-2 py-1.5 text-xs text-gray-500 hover:text-gray-700">
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              </div>
            </div>
          )}

          {/* Full Data Table */}
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[1600px] border-collapse border border-gray-200">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr className="divide-x divide-gray-200">
                    {showCheckboxes && (
                      <th className="px-1 py-3 w-6">
                        <input
                          type="checkbox"
                          checked={viewFilteredWorkloads.length > 0 && viewFilteredWorkloads.every((w: any) => selectedIds.has(w.id))}
                          onChange={() => toggleSelectAll(viewFilteredWorkloads)}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                      </th>
                    )}
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Language of Instruction</th>
                    {!isHead && <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Year of study</th>}
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Semester</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Program</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Course code</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Course title</th>
                    {!isHead && <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Course Type</th>}
                    {!isHead && <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Course Duration</th>}
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Course ECTS</th>
                    {!isHead && <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Semester ECTS</th>}
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Responsible Department</th>
                    {!isHead && <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Confirmed by res. dept.</th>}
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Number of students</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Cohorts</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Small Groups</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Total Small Groups</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Groups-Joint Groups</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Lecture hours</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Tutorial hours</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Lab hours</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Total covered hrs/week</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Uncovered hours</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Lectures & tutorials nº</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Academic Staff</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Status</th>
                    <th className="px-1 py-3 h-40 text-center font-bold text-gray-500 uppercase text-[9px] [writing-mode:vertical-rl] [transform:rotate(180deg)] whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {viewFilteredWorkloads.length === 0 ? (
                    <tr>
                      <td colSpan={isHead ? 21 : 26} className="px-4 py-8 text-center text-gray-400">
                        No workloads found. Try adjusting filters.
                      </td>
                    </tr>
                  ) : (
                    viewFilteredWorkloads.map((w: any) => {
                      const ie = inlineEdit;
                      const ed = (f: string) => ie?.id === w.id && ie?.field === f;
                      const startEd = (f: string, v: any) => setInlineEdit({ id: w.id, field: f, value: String(v ?? '') });
                      // live preview value: while typing, formula cells show computed result
                      const pv = (f: string, raw: any) =>
                        previewRow?.id === w.id && previewRow?.vals?.[f] !== undefined ? previewRow.vals[f] : raw;
                      const triggerPreview = (field: string, val: string) => {
                        const row = (workloads as any[])?.find((r: any) => r.id === w.id);
                        if (row) setPreviewRow({ id: w.id, vals: { ...row, ...computeFormulaFields(field, val, row) } });
                      };
                      const numInput = (f: string, _v: any) => (
                        <input autoFocus type="number" min="0" value={ie!.value}
                          onChange={e => { setInlineEdit({ ...ie!, value: e.target.value }); triggerPreview(f, e.target.value); }}
                          onBlur={saveInlineEdit}
                          onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(); if (e.key === 'Escape') cancelInlineEdit(); }}
                          className="w-full text-center bg-blue-50 border-b-2 border-blue-500 px-1 py-2 text-[11px] outline-none" />
                      );
                      const txtInput = (f: string) => (
                        <input autoFocus type="text" value={ie!.value}
                          onChange={e => { setInlineEdit({ ...ie!, value: e.target.value }); triggerPreview(f, e.target.value); }}
                          onBlur={saveInlineEdit}
                          onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(); if (e.key === 'Escape') cancelInlineEdit(); }}
                          className="w-full text-center bg-blue-50 border-b-2 border-blue-500 px-1 py-2 text-[11px] outline-none" />
                      );
                      const cell = (f: string, display: any, v: any, isNum = true) => (
                        <td className="p-0 text-center text-[11px] cursor-cell select-none group" onClick={() => !ed(f) && startEd(f, v)}>
                          {ed(f) ? (isNum ? numInput(f, v) : txtInput(f))
                            : <span className="block px-2 py-2.5 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{pv(f, display) ?? '-'}</span>}
                        </td>
                      );
                      const selCell = (f: string, display: any, opts: {v:string;l:string}[], saveVal?: (v:string)=>Record<string,unknown>) => (
                        <td className="p-0 text-center text-[11px] cursor-cell select-none group" onClick={() => !ed(f) && startEd(f, display)}>
                          {ed(f)
                            ? <select autoFocus value={ie!.value}
                                onChange={e => { const v=e.target.value; quickPatch.mutate({id:w.id, patch: saveVal ? saveVal(v) : {[f]:v}}); setInlineEdit(null); }}
                                onBlur={() => setInlineEdit(null)}
                                className="w-full bg-blue-50 border-b-2 border-blue-500 px-1 py-2 text-[11px] outline-none">
                                {opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                              </select>
                            : <span className="block px-2 py-2.5 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{display ?? '-'}</span>}
                        </td>
                      );
                      const formula = (val: any, title: string, red = false) => (
                        <td className="px-2 py-2.5 text-center whitespace-nowrap text-[11px] bg-white cursor-default" title={title}>
                          <span className={red && Number(val) < 0 ? 'text-red-600 font-medium' : 'text-gray-700'}>{val ?? 0}</span>
                        </td>
                      );
                      return (
                      <tr key={w.id} className={`divide-x divide-gray-200 border-b border-gray-200 ${showCheckboxes && selectedIds.has(w.id) ? 'bg-primary-100' : ''}`}>
                        {showCheckboxes && (
                          <td className="px-2 py-2.5 text-center">
                            <input type="checkbox" checked={selectedIds.has(w.id)} onChange={() => toggleSelect(w.id)}
                              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                          </td>
                        )}
                        {/* Language */}
                        {selCell('teachingLanguage', w.teachingLanguage?.replace('_','-') || '-',
                          [{v:'UZB',l:'UZB'},{v:'UZB_ENG',l:'UZB-ENG'},{v:'RUS_ENG',l:'RUS-ENG'}])}
                        {/* Year of Study — admin only */}
                        {!isHead && cell('yearOfStudy', (w.yearOfStudy||[]).join(', '), (w.yearOfStudy||[]).join(', '), false)}
                        {/* Semester */}
                        <td className="px-2 py-2.5 text-center text-gray-600 whitespace-nowrap text-[11px]">{(w.semesterNumbers||[]).map((s:number)=>`Sem.${s}`).join(', ') || '-'}</td>
                        {/* Program */}
                        {cell('program', w.program||'-', w.program||'', false)}
                        {/* Course Code — formula */}
                        {formula(w.course?.courseCode || '-', 'Auto-filled from Course Title')}
                        {/* Course Title — triggers formulas */}
                        <td className="p-0 text-center text-[11px] cursor-cell select-none group" onClick={() => !ed('courseTitle') && startEd('courseTitle', w.course?.title)}>
                          {ed('courseTitle')
                            ? <select autoFocus value={ie!.value}
                                onChange={e => { const v=e.target.value; quickPatch.mutate({id:w.id, patch: computeFormulaFields('courseTitle',v,w)}); setInlineEdit(null); }}
                                onBlur={() => setInlineEdit(null)}
                                className="w-full bg-blue-50 border-b-2 border-blue-500 px-1 py-2 text-[11px] outline-none">
                                {(allCourses as any[]||[]).map((c:any)=><option key={c.id} value={c.title}>{c.title}</option>)}
                              </select>
                            : <span className="block px-2 py-2.5 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{w.course?.title||'-'}</span>}
                        </td>
                        {/* Course Type — admin only */}
                        {!isHead && selCell('courseType', COURSE_TYPE_LABEL[w.courseType||''] || w.courseType || '-',
                          [{v:'optional',l:'Optional'},{v:'Requires',l:'Required'},{v:'Both',l:'Both'}])}
                        {/* Course Duration — admin only */}
                        {!isHead && cell('weekCount', w.weekCount ? `${w.weekCount}w` : '-', w.weekCount ?? 0)}
                        {/* Course ECTS — formula */}
                        {formula(w.courseECTS || '-', 'Auto-filled from Course Title')}
                        {/* Semester ECTS — admin only */}
                        {!isHead && cell('semesterECTS', w.semesterECTS || '-', w.semesterECTS ?? 0)}
                        {/* Responsible Dept — formula */}
                        {formula(w.responsibleDepartment || '-', 'Auto-filled from Course Title')}
                        {/* Confirmed by res. dept. — admin only */}
                        {!isHead && selCell('confirmedByResDept', w.confirmedByResDept ? 'TRUE' : 'FALSE',
                          [{v:'false',l:'FALSE'},{v:'true',l:'TRUE'}],
                          v => ({confirmedByResDept: v==='true'}))}
                        {/* Number of students */}
                        {cell('studentCount', w.studentCount ?? '-', w.studentCount ?? 0)}
                        {/* Cohorts */}
                        {cell('lectureGroup', w.lectureGroup ?? '-', w.lectureGroup ?? 0)}
                        {/* Small Groups */}
                        {cell('tutorialGroup', w.tutorialGroup ?? '-', w.tutorialGroup ?? 0)}
                        {/* Total Small Groups */}
                        {cell('totalSmallGroup', (w as any).totalSmallGroup ?? '-', (w as any).totalSmallGroup ?? 0)}
                        {/* Groups-Joint Groups */}
                        {cell('groupCodes', (w.groupCodes ?? []).join(', ')||'-', (w.groupCodes ?? []).join(', ')||'', false)}
                        {/* Lecture / Tutorial / Lab hours */}
                        {cell('lectureHours', w.lectureHours ?? 0, w.lectureHours ?? 0)}
                        {cell('seminarHours', w.seminarHours ?? 0, w.seminarHours ?? 0)}
                        {cell('labHours', w.labHours ?? 0, w.labHours ?? 0)}
                        {/* Total covered hrs/week */}
                        {cell('totalCoveredLectureHours', ((w.totalCoveredLectureHours ?? 0) + (w.totalCoveredTutorialHours ?? 0) + ((w as any).totalCoveredLabHours ?? 0)), ((w.totalCoveredLectureHours ?? 0) + (w.totalCoveredTutorialHours ?? 0) + ((w as any).totalCoveredLabHours ?? 0)))}
                        {cell('uncoveredHours', w.uncoveredHours ?? 0, w.uncoveredHours ?? 0)}
                        {cell('lecturesAndTutorialsNo', w.lecturesAndTutorialsNo ?? 0, w.lecturesAndTutorialsNo ?? 0)}
                        {/* Academic Staff */}
                        <td className="p-0 text-center text-[11px] cursor-cell select-none group" onClick={() => !ed('facultyId') && startEd('facultyId', w.facultyId)}>
                          {ed('facultyId')
                            ? <select autoFocus value={ie!.value}
                                onChange={e => { quickPatch.mutate({id:w.id, patch:{facultyId:e.target.value}}); setInlineEdit(null); }}
                                onBlur={() => setInlineEdit(null)}
                                className="w-full bg-blue-50 border-b-2 border-blue-500 px-1 py-2 text-[11px] outline-none">
                                {(users as any[]||[]).map((u:any)=><option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}
                              </select>
                            : <span className="block px-2 py-2.5 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{w.faculty?.firstName} {w.faculty?.lastName}</span>}
                        </td>
                        <td className="px-2 py-2.5 text-center whitespace-nowrap">
                          <StatusBadge status={w.isOverloaded ? 'OVERLOADED' : w.isUnderloaded ? 'UNDERLOADED' : 'NORMAL'} />
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          {(!isHead || w.faculty?.departmentId === user?.departmentId) && (
                            <button onClick={() => enterSelectMode(w.id)} title="Delete"
                              className="flex items-center justify-center w-8 h-8 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-colors mx-auto">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </>
          )}
        </div>
      )}

      {/* ── Create Workload form inside View tab ── */}
      {activeTab === 'view' && showCreateForm && (
        <div className="mt-4">
          {workloadForm}
        </div>
      )}

      {/* ── Fullscreen View Table Modal ── */}
      {showViewTableModal && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
            <h2 className="text-sm font-bold text-gray-800">Workload Table View</h2>
            <div className="flex items-center gap-3">
              <p className="text-xs text-gray-500">
                {viewFilteredWorkloads.length} record{viewFilteredWorkloads.length !== 1 ? 's' : ''}
              </p>
              <button
                onClick={() => setShowViewTableModal(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4">
            <table className="w-full text-sm min-w-[2400px] border-collapse border border-gray-200">
              <thead className="bg-gray-100 border-b border-gray-200">
                <tr className="divide-x divide-gray-200">
                  {showCheckboxes && (
                    <th className="px-2 py-2.5 w-8">
                      <input
                        type="checkbox"
                        checked={viewFilteredWorkloads.length > 0 && viewFilteredWorkloads.every((w: any) => selectedIds.has(w.id))}
                        onChange={() => toggleSelectAll(viewFilteredWorkloads)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </th>
                  )}
                  {[
                    <>Language<br/>of Instruction</>,
                    ...(!isHead ? [<>Year<br/>of study</>] : []),
                    'Semester', 'Program',
                    <>Course<br/>code</>, <>Course<br/>title</>,
                    ...(!isHead ? [<>Course<br/>Type</>, <>Course<br/>Duration</>] : []),
                    <>Course<br/>ECTS</>,
                    ...(!isHead ? [<>Semester<br/>ECTS</>] : []),
                    <>Responsible<br/>Department</>,
                    ...(!isHead ? [<>Confirmed by<br/>res. dept.</>] : []),
                    <>Number of<br/>students</>,
                    'Cohorts', <>Small<br/>Groups</>, <>Total Small<br/>Groups</>, <>Groups-Joint<br/>Groups</>,
                    <>Lecture<br/>hours</>, <>Tutorial<br/>hours</>, <>Lab<br/>hours</>,
                    <>Total covered<br/>hrs/week</>,
                    <>Uncovered<br/>hours</>, <>Lectures &<br/>tutorials nº</>, <>Academic<br/>Staff</>, 'Status', 'Actions',
                  ].map((h, i) => (
                    <th key={i} className="px-2 py-2.5 text-center font-bold text-gray-600 uppercase text-[10px] leading-tight border-r border-gray-200 last:border-r-0">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {viewFilteredWorkloads.length === 0 ? (
                  <tr>
                    <td colSpan={isHead ? 21 : 26} className="px-4 py-8 text-center text-gray-400">
                      No workloads found.
                    </td>
                  </tr>
                ) : (
                  viewFilteredWorkloads.map((w: any) => {
                    const ie = inlineEdit;
                    const ed = (f: string) => ie?.id === w.id && ie?.field === f;
                    const startEd = (f: string, v: any) => setInlineEdit({ id: w.id, field: f, value: String(v ?? '') });
                    const br = 'border-r border-gray-200';
                    const pv = (f: string, raw: any) =>
                      previewRow?.id === w.id && previewRow?.vals?.[f] !== undefined ? previewRow.vals[f] : raw;
                    const triggerPreview = (field: string, val: string) => {
                      const row = (workloads as any[])?.find((r: any) => r.id === w.id);
                      if (row) setPreviewRow({ id: w.id, vals: { ...row, ...computeFormulaFields(field, val, row) } });
                    };
                    const numInput = (f: string) => (
                      <input autoFocus type="number" min="0" value={ie!.value}
                        onChange={e => { setInlineEdit({ ...ie!, value: e.target.value }); triggerPreview(f, e.target.value); }}
                        onBlur={saveInlineEdit}
                        onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(); if (e.key === 'Escape') cancelInlineEdit(); }}
                        className="w-full text-center bg-blue-50 border-b-2 border-blue-500 px-1 py-1.5 text-[11px] outline-none" />
                    );
                    const txtInput = (f: string) => (
                      <input autoFocus type="text" value={ie!.value}
                        onChange={e => { setInlineEdit({ ...ie!, value: e.target.value }); triggerPreview(f, e.target.value); }}
                        onBlur={saveInlineEdit}
                        onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(); if (e.key === 'Escape') cancelInlineEdit(); }}
                        className="w-full text-center bg-blue-50 border-b-2 border-blue-500 px-1 py-1.5 text-[11px] outline-none" />
                    );
                    const cell = (f: string, display: any, v: any, isNum = true) => (
                      <td className={`p-0 text-center text-[11px] cursor-cell select-none group ${br}`} onClick={() => !ed(f) && startEd(f, v)}>
                        {ed(f) ? (isNum ? numInput(f) : txtInput(f))
                          : <span className="block px-2 py-2 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{pv(f, display) ?? '-'}</span>}
                      </td>
                    );
                    const selCell = (f: string, display: any, opts: {v:string;l:string}[], saveVal?: (v:string)=>Record<string,unknown>) => (
                      <td className={`p-0 text-center text-[11px] cursor-cell select-none group ${br}`} onClick={() => !ed(f) && startEd(f, display)}>
                        {ed(f)
                          ? <select autoFocus value={ie!.value}
                              onChange={e => { const v=e.target.value; quickPatch.mutate({id:w.id, patch: saveVal ? saveVal(v) : {[f]:v}}); setInlineEdit(null); }}
                              onBlur={() => setInlineEdit(null)}
                              className="w-full bg-blue-50 border-b-2 border-blue-500 px-1 py-1.5 text-[11px] outline-none">
                              {opts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                            </select>
                          : <span className="block px-2 py-2 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{display ?? '-'}</span>}
                      </td>
                    );
                    const formula = (val: any, title: string, red = false) => (
                      <td className={`px-2 py-2 text-center whitespace-nowrap text-[11px] bg-white cursor-default ${br}`} title={title}>
                        <span className={red && Number(val) < 0 ? 'text-red-600 font-medium' : 'text-gray-700'}>{val ?? 0}</span>
                      </td>
                    );
                    return (
                    <tr key={w.id} className={`border-b border-gray-200 divide-x divide-gray-200 ${showCheckboxes && selectedIds.has(w.id) ? 'bg-primary-100' : ''}`}>
                      {showCheckboxes && (
                        <td className={`px-2 py-2 text-center ${br}`}>
                          <input type="checkbox" checked={selectedIds.has(w.id)} onChange={() => toggleSelect(w.id)}
                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                        </td>
                      )}
                      {selCell('teachingLanguage', w.teachingLanguage?.replace('_','-')||'-',
                        [{v:'UZB',l:'UZB'},{v:'UZB_ENG',l:'UZB-ENG'},{v:'RUS_ENG',l:'RUS-ENG'}])}
                      {!isHead && cell('yearOfStudy', (w.yearOfStudy||[]).join(', '), (w.yearOfStudy||[]).join(', '), false)}
                      <td className={`px-2 py-2 text-center text-gray-600 whitespace-nowrap text-[11px] ${br}`}>{(w.semesterNumbers||[]).map((s:number)=>`Sem.${s}`).join(', ')||'-'}</td>
                      {cell('program', w.program||'-', w.program||'', false)}
                      {formula(w.course?.courseCode||'-', 'Auto-filled from Course Title')}
                      <td className={`p-0 text-center text-[11px] cursor-cell select-none group ${br}`} onClick={() => !ed('courseTitle') && startEd('courseTitle', w.course?.title)}>
                        {ed('courseTitle')
                          ? <select autoFocus value={ie!.value}
                              onChange={e => { const v=e.target.value; quickPatch.mutate({id:w.id, patch: computeFormulaFields('courseTitle',v,w)}); setInlineEdit(null); }}
                              onBlur={() => setInlineEdit(null)}
                              className="w-full bg-blue-50 border-b-2 border-blue-500 px-1 py-1.5 text-[11px] outline-none">
                              {(allCourses as any[]||[]).map((c:any)=><option key={c.id} value={c.title}>{c.title}</option>)}
                            </select>
                          : <span className="block px-2 py-2 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{w.course?.title||'-'}</span>}
                      </td>
                      {!isHead && selCell('courseType', COURSE_TYPE_LABEL[w.courseType||''] || w.courseType || '-', [{v:'optional',l:'Optional'},{v:'Requires',l:'Required'},{v:'Both',l:'Both'}])}
                      {!isHead && cell('weekCount', w.weekCount ? `${w.weekCount}w` : '-', w.weekCount ?? 0)}
                      {formula(w.courseECTS||'-', 'Auto-filled from Course Title')}
                      {!isHead && cell('semesterECTS', w.semesterECTS||'-', w.semesterECTS??0)}
                      {formula(w.responsibleDepartment||'-', 'Auto-filled from Course Title')}
                      {!isHead && selCell('confirmedByResDept', w.confirmedByResDept ? 'TRUE' : 'FALSE',
                        [{v:'false',l:'FALSE'},{v:'true',l:'TRUE'}], v => ({confirmedByResDept: v==='true'}))}
                      {cell('studentCount', w.studentCount??'-', w.studentCount??0)}
                      {cell('lectureGroup', w.lectureGroup??'-', w.lectureGroup??0)}
                      {cell('tutorialGroup', w.tutorialGroup??'-', w.tutorialGroup??0)}
                      {cell('totalSmallGroup', (w as any).totalSmallGroup??'-', (w as any).totalSmallGroup??0)}
                      {cell('groupNumbers', w.groupNumbers||'-', w.groupNumbers||'', false)}
                      {cell('lectureHours', w.lectureHours??0, w.lectureHours??0)}
                      {cell('seminarHours', w.seminarHours??0, w.seminarHours??0)}
                      {cell('labHours', w.labHours??0, w.labHours??0)}
                      {cell('totalCoveredLectureHours', ((w.totalCoveredLectureHours??0) + (w.totalCoveredTutorialHours??0) + ((w as any).totalCoveredLabHours??0)), ((w.totalCoveredLectureHours??0) + (w.totalCoveredTutorialHours??0) + ((w as any).totalCoveredLabHours??0)))}
                      {cell('uncoveredHours', w.uncoveredHours??0, w.uncoveredHours??0)}
                      {cell('lecturesAndTutorialsNo', w.lecturesAndTutorialsNo??0, w.lecturesAndTutorialsNo??0)}
                      <td className={`p-0 text-center text-[11px] cursor-cell select-none group ${br}`} onClick={() => !ed('facultyId') && startEd('facultyId', w.facultyId)}>
                        {ed('facultyId')
                          ? <select autoFocus value={ie!.value}
                              onChange={e => { quickPatch.mutate({id:w.id, patch:{facultyId:e.target.value}}); setInlineEdit(null); }}
                              onBlur={() => setInlineEdit(null)}
                              className="w-full bg-blue-50 border-b-2 border-blue-500 px-1 py-1.5 text-[11px] outline-none">
                              {(users as any[]||[]).map((u:any)=><option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}
                            </select>
                          : <span className="block px-2 py-2 text-gray-700 group-hover:bg-blue-50/60 transition-colors">{w.faculty?.firstName} {w.faculty?.lastName}</span>}
                      </td>
                      <td className={`px-2 py-2 text-center whitespace-nowrap ${br}`}>
                        <StatusBadge status={w.isOverloaded ? 'OVERLOADED' : w.isUnderloaded ? 'UNDERLOADED' : 'NORMAL'} />
                      </td>
                      <td className="px-2 py-2 text-center">
                        {(!isHead || w.faculty?.departmentId === user?.departmentId) && (
                          <button onClick={() => enterSelectMode(w.id)} title="Delete"
                            className="flex items-center justify-center w-7 h-7 rounded border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-colors mx-auto">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Recent Assignments ── */}
      {activeTab === 'recent' && (
      <div className="space-y-4">
        {/* Filters */}
        <div className="card p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search academic staff..."
                className="input pl-8 text-sm"
              />
            </div>
            <div>
              <CustomDropdown
                value={recentFilterAssignedBy}
                options={[
                  { value: 'ADMIN', label: 'Admin' },
                  { value: 'DEPARTMENT_HEAD', label: 'Department Head' },
                ]}
                onChange={(val) => setRecentFilterAssignedBy(val)}
                placeholder="All Assigned By"
                className="w-full"
              />
            </div>
            <div>
              <input
                type="date"
                value={recentFilterDate}
                onChange={(e) => setRecentFilterDate(e.target.value)}
                className="input text-sm"
                placeholder="Filter by date"
              />
            </div>
          </div>
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between px-1">
          <p className="text-sm text-gray-500">
            Showing <span className="font-medium text-gray-900">{recentFilteredWorkloads.length}</span> of <span className="font-medium text-gray-900">{workloads?.length || 0}</span> records
          </p>
          <button
            onClick={() => { setSearch(''); setRecentFilterAssignedBy(''); setRecentFilterDate(''); }}
            className="text-xs text-gray-500 hover:text-primary-600 underline"
          >
            Reset filters
          </button>
        </div>

        {/* Table */}
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {showCheckboxes && (
                    <th className="px-3 py-3 w-8">
                      <input
                        type="checkbox"
                        checked={recentFilteredWorkloads.length > 0 && recentFilteredWorkloads.every((w: any) => selectedIds.has(w.id))}
                        onChange={() => toggleSelectAll(recentFilteredWorkloads)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </th>
                  )}
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Faculty</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Course</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Semester</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Hours</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Status</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Date</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">All Assigned By</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Edited By</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-500 uppercase whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentFilteredWorkloads.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-gray-400">
                      No assignments found.
                    </td>
                  </tr>
                ) : (
                  recentFilteredWorkloads.map((w: any) => (
                    <tr key={w.id} className={`hover:bg-gray-50 transition-colors ${(showCheckboxes && selectedIds.has(w.id)) || editingId === w.id ? 'bg-primary-100' : ''}`}>
                      {showCheckboxes && (
                        <td className="px-3 py-3 text-center">
                          <input type="checkbox" checked={selectedIds.has(w.id)} onChange={() => toggleSelect(w.id)}
                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                        </td>
                      )}
                      <td className="px-3 py-3 text-center font-medium text-gray-900 whitespace-nowrap">{w.faculty?.firstName} {w.faculty?.lastName}</td>
                      <td className="px-3 py-3 text-center text-gray-600 whitespace-nowrap">{w.course?.courseCode} — {w.course?.title}</td>
                      <td className="px-3 py-3 text-center text-gray-600 whitespace-nowrap">{w.semester?.name || '-'}</td>
                      <td className="px-3 py-3 text-center text-gray-900 font-medium whitespace-nowrap">{w.totalHours}h</td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <StatusBadge status={w.isOverloaded ? 'OVERLOADED' : w.isUnderloaded ? 'UNDERLOADED' : 'NORMAL'} />
                      </td>
                      <td className="px-3 py-3 text-center text-gray-500 text-xs whitespace-nowrap">{formatDate(w.assignedAt)}</td>
                      <td className="px-3 py-3 text-center text-gray-500 text-xs whitespace-nowrap">
                        {w.assignedBy ? `${w.assignedBy.role === 'ADMIN' ? 'Admin' : 'Head'}: ${w.assignedBy.firstName} ${w.assignedBy.lastName}` : '-'}
                      </td>
                      <td className="px-3 py-3 text-center text-gray-500 text-xs whitespace-nowrap">
                        {w.WorkloadEditHistory && Array.isArray(w.WorkloadEditHistory) && w.WorkloadEditHistory.length > 0 ? (
                          <div className="flex flex-col gap-0.5">
                            {w.WorkloadEditHistory.map((entry: any, idx: number) => (
                              <span key={idx}>
                                {entry.editedByRole === 'ADMIN' ? 'Admin' : 'Head'} — {new Date(entry.editedAt).toLocaleString('en-GB', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </span>
                            ))}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {(!isHead || w.faculty?.departmentId === user?.departmentId) && (
                            <>
                              <button
                                onClick={() => { openEdit(w); }}
                                title={t('edit')}
                                className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-colors ${
                                  editingId === w.id
                                    ? 'border-blue-300 text-blue-700 bg-blue-100'
                                    : 'border-blue-200 text-blue-600 bg-blue-50 hover:bg-blue-100'
                                }`}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => enterSelectMode(w.id)}
                                title={t('delete')}
                                className="flex items-center justify-center w-8 h-8 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
