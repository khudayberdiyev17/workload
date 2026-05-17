import { useMemo, useState, useRef } from 'react';
import { Search } from 'lucide-react';


interface DistributionItem {
  name: string;
  totalHours: number;
  maxHours: number;
  minHours: number;
  departmentId?: string;
  gender?: string | null;
  academicPosition?: string | null;
  employmentType?: string | null;
}

interface Props {
  data: DistributionItem[];
}

type StatusFilter = 'ALL' | 'OVERLOADED' | 'UNDERLOADED' | 'NORMAL';
type SortKey = 'hours-desc' | 'hours-asc' | 'name-asc';

const ACADEMIC_POSITIONS = [
  { value: 'TEACHING_ASSISTANT', label: 'Teaching Assistant' },
  { value: 'LAB_ASSISTANT', label: 'Lab Assistant' },
  { value: 'LECTURER', label: 'Lecturer' },
  { value: 'SENIOR_LECTURER', label: 'Senior Lecturer' },
  { value: 'ASSISTANT_PROFESSOR', label: 'Assistant Professor' },
  { value: 'ASSOCIATE_PROFESSOR', label: 'Associate Professor' },
  { value: 'PROFESSOR', label: 'Professor' },
  { value: 'PROFESSOR_IN_PRACTICE', label: 'Professor in Practice' },
  { value: 'VISITING_PROFESSOR', label: 'Visiting Professor' },
  { value: 'VISITING_FULLTIME_PROFESSOR', label: 'Visiting Full-time Professor' },
  { value: 'VISITING_ASSOCIATE_PROFESSOR', label: 'Visiting Associate Professor' },
  { value: 'ADJUNCT_PROFESSOR', label: 'Adjunct Professor' },
  { value: 'HEAD_OF_DEPARTMENT', label: 'Head of Department' },
  { value: 'ASSOCIATE_DEAN', label: 'Associate Dean' },
  { value: 'ASSISTANT_DEAN', label: 'Assistant Dean' },
  { value: 'DEAN', label: 'Dean' },
  { value: 'DIRECTOR', label: 'Director' },
  { value: 'ASSOCIATE_DIRECTOR', label: 'Associate Director' },
  { value: 'POSTDOC', label: 'Postdoc' },
];

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Status' },
  { value: 'OVERLOADED', label: 'Overloaded' },
  { value: 'UNDERLOADED', label: 'Underloaded' },
  { value: 'NORMAL', label: 'Normal' },
];

const SORT_OPTIONS = [
  { value: 'hours-desc', label: 'Most hours first' },
  { value: 'hours-asc', label: 'Least hours first' },
  { value: 'name-asc', label: 'A → Z' },
];

const GENDER_OPTIONS = [
  { value: 'ALL', label: 'Genders' },
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

const EMPLOYMENT_OPTIONS = [
  { value: 'ALL', label: 'Position Types' },
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'PART_TIME', label: 'Part Time' },
];

export default function WorkloadDistributionChart({ data }: Props) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('hours-desc');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [employmentFilter, setEmploymentFilter] = useState('ALL');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    let list = [...data];

    if (statusFilter !== 'ALL') {
      list = list.filter((d) => {
        if (statusFilter === 'OVERLOADED') return d.totalHours > d.maxHours;
        if (statusFilter === 'UNDERLOADED') return d.totalHours < d.minHours;
        return d.totalHours >= d.minHours && d.totalHours <= d.maxHours;
      });
    }

    if (genderFilter !== 'ALL') {
      list = list.filter((d) => d.gender === genderFilter);
    }

    if (positionFilter !== 'ALL') {
      list = list.filter((d) => d.academicPosition === positionFilter);
    }

    if (employmentFilter !== 'ALL') {
      list = list.filter((d) => d.employmentType === employmentFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((d) => d.name.toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      if (sort === 'hours-desc') return b.totalHours - a.totalHours;
      if (sort === 'hours-asc') return a.totalHours - b.totalHours;
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [data, statusFilter, genderFilter, positionFilter, employmentFilter, search, sort]);

  const globalMax = useMemo(() => {
    if (filtered.length === 0) return 40;
    const maxVal = Math.max(
      ...filtered.map((d) => d.maxHours),
      ...filtered.map((d) => d.totalHours),
    );
    return Math.ceil(maxVal * 1.1);
  }, [filtered]);

  if (data.length === 0) {
    return (
      <div className="h-40 flex items-center justify-center text-gray-400 text-sm">
        No workload data for this semester
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Toolbar: search + all filters + count */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[150px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name…"
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white w-32"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white w-36"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white w-28"
        >
          {GENDER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={employmentFilter}
          onChange={(e) => setEmploymentFilter(e.target.value)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white w-32"
        >
          {EMPLOYMENT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white w-40"
        >
          <option value="ALL">Academic Positions</option>
          {ACADEMIC_POSITIONS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
        <div className="flex items-center gap-3 ml-auto">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-primary-600 flex-shrink-0" />
            <span className="text-[10px] text-gray-500 whitespace-nowrap">Within range</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-red-500 flex-shrink-0" />
            <span className="text-[10px] text-gray-500 whitespace-nowrap">Overloaded</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-amber-400 flex-shrink-0" />
            <span className="text-[10px] text-gray-500 whitespace-nowrap">Underloaded</span>
          </div>
          <span className="text-[11px] text-gray-400 whitespace-nowrap">
            {filtered.length === data.length
              ? `${data.length} staff`
              : `${filtered.length} / ${data.length} staff`}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="h-32 flex items-center justify-center text-gray-400 text-xs">
          No staff match the current filters
        </div>
      ) : (
        <>
          {/* Scrollable chart rows */}
          <div ref={scrollRef} className="overflow-y-auto" style={{ maxHeight: '400px' }}>
            <div className="space-y-0.5 pr-1">
              {filtered.map((item, idx) => {
                const maxPct = (item.maxHours / globalMax) * 100;
                const minPct = (item.minHours / globalMax) * 100;
                const totalPct = (item.totalHours / globalMax) * 100;
                const withinMaxPct = Math.min(totalPct, maxPct);
                const overflowPct = Math.max(0, totalPct - maxPct);

                const isOverloaded = item.totalHours > item.maxHours;
                const isUnderloaded = item.totalHours > 0 && item.totalHours < item.minHours;
                const isEmpty = item.totalHours === 0;

                const barColor = isOverloaded || (!isUnderloaded && !isEmpty)
                  ? 'bg-primary-600'
                  : isUnderloaded
                  ? 'bg-amber-400'
                  : 'bg-gray-200';

                return (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center gap-2 py-1 px-1 rounded-md transition-colors hover:bg-gray-50 group"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    {/* Name */}
                    <div className="w-32 sm:w-36 flex-shrink-0">
                      <p className="text-[11px] font-medium text-gray-800 truncate leading-tight" title={item.name}>
                        {item.name}
                      </p>
                    </div>

                    {/* Bar track */}
                    <div className="flex-1 relative h-5 bg-gray-100 rounded-md overflow-visible">
                      {/* Capacity background zone */}
                      <div className="absolute inset-y-0 bg-gray-200/50 rounded-l-md" style={{ left: 0, width: `${maxPct}%` }} />

                      {/* Within-capacity bar */}
                      {withinMaxPct > 0 && (
                        <div className={`absolute inset-y-0 ${barColor} rounded-l-md transition-all duration-200`} style={{ left: 0, width: `${withinMaxPct}%` }} />
                      )}

                      {/* Overflow bar (red) */}
                      {overflowPct > 0 && (
                        <div className="absolute inset-y-0 bg-red-500 rounded-r-md transition-all duration-200" style={{ left: `${withinMaxPct}%`, width: `${overflowPct}%` }} />
                      )}

                      {/* Min threshold marker */}
                      {item.minHours > 0 && (
                        <div className="absolute inset-y-0 w-px bg-gray-500/50 z-10" style={{ left: `${minPct}%` }} title={`Min: ${item.minHours}h`} />
                      )}

                      {/* Max capacity marker (dashed) */}
                      <div className="absolute inset-y-0 border-r border-dashed border-gray-500/60 z-10" style={{ left: `${maxPct}%` }} title={`Max: ${item.maxHours}h`} />

                      {/* Hover tooltip */}
                      {hoveredIdx === idx && (
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-gray-900 text-white text-[10px] rounded-lg whitespace-nowrap z-30 shadow-xl pointer-events-none">
                          <p className="font-semibold text-[11px] mb-0.5">{item.name}</p>
                          <div className="flex gap-3 text-gray-300">
                            <span>Assigned: <span className="text-white font-medium">{item.totalHours}h</span></span>
                            <span>Range: <span className="text-white font-medium">{item.minHours}–{item.maxHours}h</span></span>
                          </div>
                          {isOverloaded && <p className="text-red-300 mt-0.5">⚠ Over by {item.totalHours - item.maxHours}h</p>}
                          {isUnderloaded && <p className="text-amber-300 mt-0.5">↓ Under by {item.minHours - item.totalHours}h</p>}
                          {isEmpty && <p className="text-gray-400 mt-0.5">No workload assigned yet</p>}
                          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
                        </div>
                      )}
                    </div>

                    {/* Hours value */}
                    <div className="w-14 flex-shrink-0 text-right">
                      <span className={`text-[11px] font-semibold tabular-nums ${
                        isOverloaded ? 'text-red-600' : isUnderloaded ? 'text-amber-600' : isEmpty ? 'text-gray-300' : 'text-gray-700'
                      }`}>
                        {item.totalHours}h
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* X-axis scale ticks */}
          <div className="flex items-center ml-[8.5rem] sm:ml-[9.5rem]">
            <div className="flex-1 relative h-4">
              {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
                <span key={pct} className="absolute top-0 text-[9px] text-gray-400 -translate-x-1/2" style={{ left: `${pct * 100}%` }}>
                  {Math.round(globalMax * pct)}h
                </span>
              ))}
            </div>
            <div className="w-14 flex-shrink-0" />
          </div>
        </>
      )}
    </div>
  );
}
