import { PageHeader } from '../../components/shared/PageHeader';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { workloadAssignmentsApi } from '../../api/workload-assignments.api';
import { workloadsApi } from '../../api/workloads.api';
import StatusBadge from '../../components/shared/StatusBadge';
import api from '../../api/client';
import { BookOpen, ClipboardList, GraduationCap, Clock } from 'lucide-react';

const ASSIGN_TYPE_LABELS: Record<string, string> = {
  LECTURE: 'Lecture',
  TUTORIAL: 'Tutorial',
  LAB: 'Lab',
};

export default function MyWorkload() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<'planning' | 'legacy'>('planning');

  const { data: semesters } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then((r) => r.data.data),
  });
  const current = semesters?.find((s: { isCurrent: boolean }) => s.isCurrent);

  // Planning-based assignments (WorkloadAssignment)
  const { data: assignmentsData, isLoading: loadingAssignments } = useQuery({
    queryKey: ['my-assignments', user?.id, current?.id],
    queryFn: () => workloadAssignmentsApi.getByFaculty(user!.id, current?.id),
    enabled: !!user?.id,
  });

  // Legacy workload records (WorkloadRecord)
  const { data: legacyData, isLoading: loadingLegacy } = useQuery({
    queryKey: ['my-workloads', current?.id],
    queryFn: () => workloadsApi.list({ semesterId: current?.id, limit: 50 }).then((r) => r.data),
    enabled: !!current?.id,
  });

  const assignments: any[] = assignmentsData?.data ?? [];
  const legacy: any[] = legacyData ?? [];

  // Summary totals from planning assignments
  const totalLecture = assignments.filter(a => a.assignType === 'LECTURE').reduce((s, a) => s + a.totalHours, 0);
  const totalTutorial = assignments.filter(a => a.assignType === 'TUTORIAL').reduce((s, a) => s + a.totalHours, 0);
  const totalLab = assignments.filter(a => a.assignType === 'LAB').reduce((s, a) => s + a.totalHours, 0);
  const totalAll = totalLecture + totalTutorial + totalLab;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <PageHeader icon={<ClipboardList />} title={t('myWorkload')} />
        {current && (
          <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
            {current.name} — {current.academicYear}
          </span>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Lecture Hours', value: totalLecture, icon: BookOpen, color: 'text-primary-600' },
          { label: 'Tutorial Hours', value: totalTutorial, icon: GraduationCap, color: 'text-green-600' },
          { label: 'Lab Hours', value: totalLab, icon: Clock, color: 'text-orange-600' },
          { label: 'Total Hours', value: totalAll, icon: ClipboardList, color: 'text-primary-700' },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <card.icon className={`w-4 h-4 ${card.color}`} />
              <span className="text-xs text-gray-500">{card.label}</span>
            </div>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}h</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        <button
          onClick={() => setTab('planning')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'planning' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Planning-Based ({assignments.length})
        </button>
        <button
          onClick={() => setTab('legacy')}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'legacy' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Direct Assignments ({legacy.length})
        </button>
      </div>

      {/* Planning assignments table */}
      {tab === 'planning' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse border border-gray-200">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  {['Course', 'Program', 'Type', 'Groups', 'Hrs/Week', 'Total Hours', 'Status'].map((h) => (
                    <th key={h} className="px-2 py-2.5 text-center font-bold text-gray-500 uppercase text-[9px] whitespace-nowrap border-r border-gray-200">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loadingAssignments ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">{t('loading')}</td></tr>
                ) : assignments.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No planning-based assignments yet</td></tr>
                ) : assignments.map((a: any) => (
                  <tr key={a.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200 max-w-[160px] truncate">
                      <p>{a.planningRow?.course?.courseCode}</p>
                      <p>{a.planningRow?.course?.title}</p>
                    </td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{a.planningRow?.program?.code}</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        a.assignType === 'LECTURE' ? 'bg-primary-100 text-primary-700' :
                        a.assignType === 'TUTORIAL' ? 'bg-green-100 text-green-700' :
                        'bg-orange-100 text-orange-700'
                      }`}>
                        {ASSIGN_TYPE_LABELS[a.assignType] ?? a.assignType}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{a.groupsCount}</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{a.hoursPerWeek}h</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{a.totalHours}h</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">
                      <StatusBadge status={a.planningRow?.status ?? 'DRAFT'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Legacy workload records table */}
      {tab === 'legacy' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse border border-gray-200">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  {[t('course'), t('type'), t('lecture'), t('seminar'), t('lab'), t('total'), t('status')].map((h) => (
                    <th key={h} className="px-2 py-2.5 text-center font-bold text-gray-500 uppercase text-[9px] whitespace-nowrap border-r border-gray-200">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loadingLegacy ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">{t('loading')}</td></tr>
                ) : legacy.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">{t('noWorkloadAssigned')}</td></tr>
                ) : legacy.map((w: any) => (
                  <tr key={w.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200 max-w-[120px] truncate">
                      <p>{w.course?.courseCode}</p>
                      <p>{w.course?.title}</p>
                    </td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200"><StatusBadge status={w.course?.type ?? '-'} /></td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{w.lectureHours}</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{w.seminarHours}</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{w.labHours}</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">{w.totalHours}h</td>
                    <td className="px-2 py-2 text-center text-[11px] text-gray-700 whitespace-nowrap border-r border-gray-200">
                      <StatusBadge status={w.isOverloaded ? 'OVERLOADED' : w.isUnderloaded ? 'UNDERLOADED' : 'NORMAL'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
