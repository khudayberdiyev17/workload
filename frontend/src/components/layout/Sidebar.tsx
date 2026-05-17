import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  FileText,
  CalendarDays,
  CalendarCheck,
  CalendarRange,
  Building2,
  Send,
  Inbox,
  X,
  GraduationCap,
  UserPlus,
  DoorOpen,
  Users2,
  ClipboardCheck,
  FileCheck,
  ChevronDown,
  BarChart2,
  Folder,
  BookMarked,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: Props) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  const facultyPaths = ['/admin/faculty', '/admin/cqi-review', '/admin/fpi', '/admin/course-portfolio'];
  const workloadPaths = [
    '/admin/workloads', '/admin/departments', '/admin/catalog',
    '/admin/programs', '/admin/curriculum', '/admin/student-cohorts', '/admin/rooms', '/admin/requests',
  ];
  const academicPaths = ['/admin/semesters', '/admin/calendar'];

  const facultyActive = facultyPaths.some((p) => location.pathname.startsWith(p));
  const workloadActive = workloadPaths.some((p) => location.pathname.startsWith(p));
  const academicActive = academicPaths.some((p) => location.pathname.startsWith(p));

  const [facultyOpen, setFacultyOpen] = useState(facultyActive);
  const [workloadOpen, setWorkloadOpen] = useState(workloadActive);
  const [academicOpen, setAcademicOpen] = useState(academicActive);

  const headNav = [
    { to: '/head/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { to: '/head/workloads', label: 'Workload', icon: ClipboardList },
    { to: '/head/planning', label: 'Semester Planning', icon: CalendarDays },
    { to: '/head/vacancy', label: 'Load Stat - Forecast', icon: UserPlus },
    { to: '/head/requests', label: t('requests'), icon: Inbox },
  ];

  const [headAcademicOpen, setHeadAcademicOpen] = useState(
    location.pathname.startsWith('/head/planning') || location.pathname.startsWith('/head/calendar')
  );

  const facultyNav = [
    { to: '/faculty/dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { to: '/faculty/workload', label: t('myWorkload'), icon: ClipboardList },
    { to: '/faculty/cqi', label: 'CQI Reports', icon: FileCheck },
    { to: '/faculty/requests/new', label: t('newRequest'), icon: Send },
    { to: '/faculty/requests', label: t('myRequests'), icon: Inbox },
  ];

  const isAdmin = user?.role === 'ADMIN';

  const linkClass = (active: boolean) =>
    `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      active
        ? 'bg-primary-50 text-primary-700'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`;

  const subLinkClass = (active: boolean) =>
    `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
      active
        ? 'bg-primary-50 text-primary-700 font-medium'
        : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
    }`;

  const sidebarClass = [
    'flex flex-col h-full bg-white border-r border-gray-200 w-64 flex-shrink-0',
    'fixed inset-y-0 left-0 z-30',
    'transition-transform duration-300 ease-in-out',
    isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
    'lg:static lg:translate-x-0 lg:shadow-none lg:z-auto',
  ].join(' ');

  const brand = (
    <div className="h-14 px-4 border-b border-primary-800 flex items-center justify-between flex-shrink-0 bg-primary-900">
      <div className="flex items-center gap-3">
        <div className="bg-white rounded-xl p-1.5 flex-shrink-0 shadow-sm">
          <img src="/npuu-logo.png" alt="NPUU Logo" className="w-8 h-8 object-contain" />
        </div>
        <div>
          <p className="text-sm font-bold text-white leading-none tracking-wide">NPUU</p>
          <p className="text-[11px] text-white/80 leading-tight mt-0.5">Workload System</p>
        </div>
      </div>
      <button
        onClick={onClose}
        className="lg:hidden p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );

  const userFooter = (
    <div className="border-t border-gray-200 p-3 flex-shrink-0">
      <div className="flex items-center gap-2.5 px-2 py-1.5">
        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-bold text-primary-700 uppercase">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-gray-900 truncate leading-tight">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-[11px] text-gray-400 truncate">{user?.department?.name}</p>
        </div>
      </div>
    </div>
  );

  if (isAdmin) {
    return (
      <aside className={sidebarClass}>
        {brand}

        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          {/* 1. Dashboard */}
          <NavLink to="/admin/dashboard" onClick={onClose} className={({ isActive }) => linkClass(isActive)}>
            <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
            Dashboard
          </NavLink>

          {/* 2. Academic Schedule */}
          <div>
            <button
              onClick={() => setAcademicOpen((o) => !o)}
              className={`${linkClass(academicActive)} w-full`}
            >
              <CalendarDays className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">Academic Schedule</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${academicOpen ? 'rotate-180' : ''}`} />
            </button>
            {academicOpen && (
              <div className="ml-4 mt-0.5 space-y-0.5 border-l border-gray-200 pl-3">
                <NavLink to="/admin/semesters" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <CalendarCheck className="w-3.5 h-3.5 flex-shrink-0" /> Semester
                </NavLink>
                <NavLink to="/admin/calendar" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <CalendarRange className="w-3.5 h-3.5 flex-shrink-0" /> Calendar
                </NavLink>
              </div>
            )}
          </div>

          {/* 3. Faculty Management accordion */}
          <div>
            <button
              onClick={() => setFacultyOpen((o) => !o)}
              className={`${linkClass(facultyActive)} w-full`}
            >
              <Users className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">Faculty Management</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${facultyOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {facultyOpen && (
              <div className="ml-4 mt-0.5 space-y-0.5 border-l border-gray-200 pl-3">
                <NavLink to="/admin/faculty" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <Users className="w-3.5 h-3.5 flex-shrink-0" /> Academic Staff
                </NavLink>
                <NavLink to="/admin/cqi-review" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <ClipboardCheck className="w-3.5 h-3.5 flex-shrink-0" /> CQI Review
                </NavLink>
                <NavLink to="/admin/fpi" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <FileText className="w-3.5 h-3.5 flex-shrink-0" /> FPI
                </NavLink>
                <NavLink to="/admin/course-portfolio" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <Folder className="w-3.5 h-3.5 flex-shrink-0" /> Course Portfolio
                </NavLink>
              </div>
            )}
          </div>

          {/* 4. Workload accordion */}
          <div>
            <button
              onClick={() => setWorkloadOpen((o) => !o)}
              className={`${linkClass(workloadActive)} w-full`}
            >
              <ClipboardList className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">Workload</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${workloadOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {workloadOpen && (
              <div className="ml-4 mt-0.5 space-y-0.5 border-l border-gray-200 pl-3">
                <NavLink to="/admin/workloads" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <Users className="w-3.5 h-3.5 flex-shrink-0" /> Assign Workload
                </NavLink>
                <NavLink to="/admin/departments" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <Building2 className="w-3.5 h-3.5 flex-shrink-0" /> Schools
                </NavLink>
                <NavLink to="/admin/catalog" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <BookOpen className="w-3.5 h-3.5 flex-shrink-0" /> Course Catalog
                </NavLink>
                <NavLink to="/admin/programs" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <GraduationCap className="w-3.5 h-3.5 flex-shrink-0" /> Programs
                </NavLink>
                <NavLink to="/admin/curriculum" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <BookMarked className="w-3.5 h-3.5 flex-shrink-0" /> Curriculum
                </NavLink>
                <NavLink to="/admin/student-cohorts" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <Users2 className="w-3.5 h-3.5 flex-shrink-0" /> Student Cohorts
                </NavLink>
                <NavLink to="/admin/rooms" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <DoorOpen className="w-3.5 h-3.5 flex-shrink-0" /> Rooms
                </NavLink>
                <NavLink to="/admin/requests" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <Inbox className="w-3.5 h-3.5 flex-shrink-0" /> Request
                </NavLink>
              </div>
            )}
          </div>

          {/* 5. Load Stat - Forecast */}
          <NavLink to="/admin/vacancy" onClick={onClose} className={({ isActive }) => linkClass(isActive)}>
            <BarChart2 className="w-4 h-4 flex-shrink-0" />
            Load Stat - Forecast
          </NavLink>

          {/* 6. Report */}
          <NavLink to="/admin/reports" onClick={onClose} className={({ isActive }) => linkClass(isActive)}>
            <FileText className="w-4 h-4 flex-shrink-0" />
            Report
          </NavLink>
        </nav>

        {userFooter}
      </aside>
    );
  }

  // Department Head & Faculty navigation
  const navItems = user?.role === 'DEPARTMENT_HEAD' ? headNav : facultyNav;

  if (user?.role === 'DEPARTMENT_HEAD') {
    return (
      <aside className={sidebarClass}>
        {brand}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          <NavLink to="/head/dashboard" onClick={onClose} className={({ isActive }) => linkClass(isActive)}>
            <LayoutDashboard className="w-4 h-4 flex-shrink-0" /> {t('dashboard')}
          </NavLink>
          <NavLink to="/head/workloads" onClick={onClose} className={({ isActive }) => linkClass(isActive)}>
            <ClipboardList className="w-4 h-4 flex-shrink-0" /> Workload
          </NavLink>
          {/* Academic Schedule accordion */}
          <div>
            <button
              onClick={() => setHeadAcademicOpen((o) => !o)}
              className={`${linkClass(location.pathname.startsWith('/head/planning') || location.pathname.startsWith('/head/calendar'))} w-full`}
            >
              <CalendarDays className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">Academic Schedule</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${headAcademicOpen ? 'rotate-180' : ''}`} />
            </button>
            {headAcademicOpen && (
              <div className="ml-4 mt-0.5 space-y-0.5 border-l border-gray-200 pl-3">
                <NavLink to="/head/planning" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <CalendarCheck className="w-3.5 h-3.5 flex-shrink-0" /> Semester
                </NavLink>
                <NavLink to="/head/calendar" onClick={onClose} className={({ isActive }) => subLinkClass(isActive)}>
                  <CalendarRange className="w-3.5 h-3.5 flex-shrink-0" /> Calendar
                </NavLink>
              </div>
            )}
          </div>
          <NavLink to="/head/vacancy" onClick={onClose} className={({ isActive }) => linkClass(isActive)}>
            <UserPlus className="w-4 h-4 flex-shrink-0" /> Vacancy Forecast
          </NavLink>
          <NavLink to="/head/requests" onClick={onClose} className={({ isActive }) => linkClass(isActive)}>
            <Inbox className="w-4 h-4 flex-shrink-0" /> {t('requests')}
          </NavLink>
        </nav>
        {userFooter}
      </aside>
    );
  }

  return (
    <aside className={sidebarClass}>
      {brand}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) => linkClass(isActive)}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>
      {userFooter}
    </aside>
  );
}
