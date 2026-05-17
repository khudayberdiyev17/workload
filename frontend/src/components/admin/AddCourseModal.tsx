import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Loader2, BookOpen } from 'lucide-react';
import api from '../../api/client';
import BaseModal from '../shared/BaseModal';
import { CustomDropdown } from '../../components/shared/CustomDropdown';

const SUBJECT_BOARDS = [
  'AI & Robotics',
  'Computer Science',
  'Education',
  'Cybersecurity',
  'Design',
  'Economics',
  'Humanities and Social Sciences',
  'Internship',
  'Math',
  'Old Freshmen',
  'Physics',
  'Graduation Project/thesis',
];

const COURSE_TITLES = [
  'Deep Learning',
  'Robotics',
  'Reinforcement Learning',
  'Introduction to Robotics and Artificial Intelligence',
  'Engineering Mechanics',
  'Control Systems',
  'Electronic Devices and Circuits',
  'Robotic Product Design and Innovation',
  'Robotic Systems and Simulations',
  'Microcontrollers',
  'Computer Aided Design',
  'Embedded Systems',
  'Natural Language Processing',
  'Technical elective',
  'IT and Soft Skills',
  'Information Systems and Digital Technologies',
  'Introduction to Programming 2',
  'Introduction to Programming',
  'Algorithms & Data Structures',
  'Competitive Algorithm Programming',
  'Computer Programming 1',
  'Computer Programming 2',
  'Basic Concepts of Computer Science',
  'Data Analysis & Design',
  'Introduction to Computer Science',
  'Software Engineering',
  'Object Oriented Programming',
  'Design & Analysis of Algorithms',
  'Rapid Application Development',
  'Computer Architecture',
  'Introduction to Data Science',
  'Data Science Fundamentals',
  'Fundamentals of Databases',
  'Operating Systems',
  'Computer Networks',
  'Theory of Computation',
  'Introduction to Machine Learning',
  'Functional Programming',
  'Signals & Systems',
  'Fundamentals of Software Engineering',
  'Software Development',
  'Software Quality Engineering',
  'Software Project Management',
  'Computer Science Education',
  'Management Information Systems',
  'Introduction to Programming 1',
  'Languages & Compilers',
  'Artificial Intelligence',
  'Big Data',
  'Distributed Systems',
  'Digital Logic Design',
  'Mathematical Foundations of Machine Learning',
  'Image Processing',
  'Computer Vision',
  'Web Technologies',
  'Data Mining & Visualization',
  'System Administration & Cloud Services',
  'Cybersecurity & Digital Forensics',
  'Web Programming',
  'Mobile Programming',
  'Game Development',
  'Cloud Computing',
  'Free elective',
  'Cybercrime and Digital Forensics',
  'Computer Security',
  'Network Security',
  'Ethical Hacking and Penetration Testing',
  'Internet of Things and Cyber Security',
  'Secure Software Design and Development',
  'Computer Networks and Security',
  'Interaction Design',
  'Product Design',
  'Industrial Design',
  'Critical-creative thinking and design',
  'Introduction to Economics',
  'Microeconomics 1',
  'Introduction to Microeconomics',
  'Introduction to Macroeconomics',
  'Macroeconomics 1',
  'Microeconomics 2',
  'Macroeconomics 2',
  'Energy Environmental Economics',
  'Contemporary issues in Economics',
  'Economic and Social Statistics',
  'Econometrics',
  'International Trade',
  'Money and Banking',
  'Game Theory for Economics',
  'Circular Economy',
  'Research Methods in Economics',
  'Research project 1 (Capstone)',
  'Research project 2 (Capstone)',
  'Development Economics',
  'Behavioral Economics',
  'Economic Policy',
  'Mathematical methods for Economic analysis',
  'Time Series Analysis',
  'Introduction to Teaching and Learning',
  'Classroom Management',
  'Assessment and Evaluation in Education',
  'Curriculum Development & Instruction',
  'Educational Psychology',
  'Global Citizenship',
  'Inclusive Education and Pedagogy of Care',
  'Uzbek/Russian for Academic and Professional Purposes',
  'Pedagogical Internship 1',
  'Introduction to Teaching Math',
  'Teaching Methodology',
  'Introduction to Teaching Technology',
  'Education, Society and Culture',
  'Coding for Educators',
  'Interdisciplinary Language, Literacies and Digital Media',
  'Research Methodology',
  'Foundations of AI Literacy',
  'Pedagogical Internship 2',
  'Real-World Learning, Project, Case and Problem-based Learning',
  'Game-based Learning and Gamification for the Classroom',
  'Professional Ethics and Legal Issues in Education',
  'Reflective Practice',
  'Teaching, Technology and AI Pedagogies',
  'Professional Development and Leadership in Education',
  'Graduation Project',
  'Digital Media and Technology in Education',
  'Foundations of Research Proposal Writing',
  'Pedagogical Internship 3',
  'Pedagogical Internship 4',
  'Academic and Communication Skills',
  'General English 1',
  'General English 2',
  'Academic English',
  'Expository Writing',
  'Scientific Communication and Visualization',
  'Technical Writing and Academic Literacy',
  'Uzbekistan History in an International Context',
  'Digital Diplomacy',
  'First Principles of NewUU',
  'History of Uzbekistan',
  'History of Sciences and Industry',
  'Introduction to Social Sciences',
  'Communications Ethics',
  'Philosophy',
  'Reforms of New Uzbekistan',
  'German Language',
  'Korean Language',
  'Mathematics Education',
  'Statistical Methods',
  'Analytical Geometry',
  'Precalculus',
  'Calculus 1',
  'Calculus 2',
  'Analysis 1',
  'Analysis 2',
  'Analysis 3',
  'Analysis 4',
  'Discrete Mathematics',
  'Linear Algebra 1',
  'Probability and Statistics',
  'Optimization Theory',
  'Calculus of variations and optimization',
  'Ordinary Differential Equations and Numerical Methods',
  'Numerical Methods for Engineers',
  'Game Theory',
  'Abstract Algebra',
  'Complex Analysis',
  'Functional Analysis',
  'Real Analysis',
  'Operation Research',
  'Partial Differential Equations',
  'Topology',
  'Numerical Analysis',
  'Advanced Probability Theory and Statistics',
  'Linear Algebra 2',
  'Introduction to Number Theory and Cryptography',
  'Foundations of Geometry',
  'Introduction to Differential Geometry',
  'Combinatorial Analysis',
  'Basic Algebraic Geometry',
  'Stochastic Processes',
  'Composing Scientific Texts',
  'Financial Literacy',
  'Economics of Innovation and Technology',
  'Optimization and Game Theory',
  'Econometric Theory and Practice',
  'Machine Learning for Economists',
  'Learning & Teaching in Educational Concept',
  'Design of Learning Environments',
  'Social and Communication Psychology',
  'Computer Literacy',
  'Academic English 1',
  'Academic English 2',
  'Themes in Social Science',
  'Business Studies',
  'Mathematics',
  'Calculus',
  'Practical Statistics',
  'Statistical Methods & Applications',
  'Discrete Probability Theory',
  'Probability Models',
  'Discrete Mathematics 2',
  'Differential Equations',
  'Physics',
  'Physics II',
  'Physics Experiments 2',
  'Basics of Thermodynamics',
  'Physics 1',
  'Physics 2',
  'Engineering Thermodynamics',
  'Solid State Physics',
  'Graduation Project 1 / Internship 1',
  'Graduation Project 2 / Internship 2',
];

const SEMESTER_OPTIONS = ['Fall Semester', 'Spring Semester', 'Summer Retake'];
const DEGREE_OPTIONS = ['Undergraduate', 'Graduate'];
const PART_OF_TERM_OPTIONS = ['Part-term', 'Full term'];
const FORMAT_OPTIONS = ['Online', 'On-campus'];
const COURSE_TYPES = ['LECTURE', 'SEMINAR', 'LAB', 'BOTH'];

const schema = z.object({
  subjectBoard: z.string().min(1, 'Subject board is required'),
  title: z.string().min(1, 'Course title is required'),
  courseCode: z.string().min(1, 'Course code is required').max(20).toUpperCase(),
  prerequisites: z.string().optional(),
  weeklyLectureHours: z.number().nonnegative().default(0),
  weeklyTutorialHours: z.number().nonnegative().default(0),
  weeklyLabHours: z.number().nonnegative().default(0),
  semesterOffered: z.string().optional(),
  ectsCredits: z.number().positive().optional().or(z.literal('')),
  usCreditHours: z.number().positive().optional().or(z.literal('')),
  departmentId: z.string().min(1, 'Department is required'),
  degreeLevel: z.string().optional(),
  description: z.string().optional(),
  textbook: z.string().optional(),
  learningOutcome1: z.string().optional(),
  learningOutcome2: z.string().optional(),
  learningOutcome3: z.string().optional(),
  learningOutcome4: z.string().optional(),
  learningOutcome5: z.string().optional(),
  learningOutcome6: z.string().optional(),
  learningOutcome7: z.string().optional(),
  learningOutcome8: z.string().optional(),
  learningOutcome9: z.string().optional(),
  learningOutcome10: z.string().optional(),
  learningOutcome11: z.string().optional(),
  learningOutcome12: z.string().optional(),
  learningOutcome13: z.string().optional(),
  learningOutcome14: z.string().optional(),
  accreditationArea: z.string().optional(),
  partOfTerm: z.string().optional(),
  format: z.string().optional(),
  gradeStatus: z.string().optional(),
  maxStudents: z.number().int().positive().optional().or(z.literal('')),
  seatsAvailable: z.number().int().nonnegative().optional().or(z.literal('')),
  waitlistTotal: z.number().int().nonnegative().optional().or(z.literal('')),
  lastDayToRegister: z.string().optional(),
  lastDayToAddDrop: z.string().optional(),
  instructorInfo: z.string().optional(),
  meetingInfo: z.string().optional(),
  notes: z.string().optional(),
  type: z.enum(['LECTURE', 'SEMINAR', 'LAB', 'BOTH']).default('LECTURE'),
  creditUnits: z.number().positive('Credit units must be a positive number'),
});

type FormData = z.infer<typeof schema>;

interface AddCourseModalProps {
  onClose: () => void;
}

const inputCls = 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500';
const labelCls = 'block text-sm font-medium text-gray-700 mb-1';
const errorCls = 'text-xs text-red-500 mt-1';

export default function AddCourseModal({ onClose }: AddCourseModalProps) {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const { data: departments, isLoading: loadingDepts } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.get('/departments').then((r) => r.data.data),
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'LECTURE',
      creditUnits: 3,
      weeklyLectureHours: 0,
      weeklyTutorialHours: 0,
      weeklyLabHours: 0,
    },
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload = Object.fromEntries(
        Object.entries(data).filter(([, v]) => v !== '' && v !== undefined && v !== null)
      );
      return api.post('/courses', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['courses'] });
      toast.success(t('courseAddedSuccessfully') || 'Course added successfully');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add course');
    },
  });

  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide border-b border-gray-200 pb-2 mt-6 mb-4">
      {children}
    </h3>
  );

  return (
    <BaseModal title={t('addCourse') || 'Add Course'} onClose={onClose}>
      <form
        onSubmit={handleSubmit((data) => mutation.mutate(data))}
        className="space-y-2 max-h-[80vh] overflow-y-auto pr-1"
      >
        {/* ── 1. Basic Information ── */}
        <SectionTitle>Basic Information</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>1. Subject Board *</label>
            <CustomDropdown
              value={watch('subjectBoard') || ''}
              options={SUBJECT_BOARDS}
              onChange={(val) => setValue('subjectBoard', val, { shouldValidate: true })}
              className={inputCls}
            />
            {errors.subjectBoard && <p className={errorCls}>{errors.subjectBoard.message}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>2. Course Title *</label>
            <CustomDropdown
              value={watch('title') || ''}
              options={COURSE_TITLES}
              onChange={(val) => setValue('title', val, { shouldValidate: true })}
              className={inputCls}
            />
            {errors.title && <p className={errorCls}>{errors.title.message}</p>}
          </div>

          <div>
            <label className={labelCls}>3. Course Code *</label>
            <input {...register('courseCode')} className={inputCls} placeholder="CS101" />
            {errors.courseCode && <p className={errorCls}>{errors.courseCode.message}</p>}
          </div>

          <div>
            <label className={labelCls}>4. Prerequisite</label>
            <input {...register('prerequisites')} className={inputCls} placeholder="None" />
          </div>

          <div>
            <label className={labelCls}>5. Lecture Hours</label>
            <input {...register('weeklyLectureHours', { valueAsNumber: true })} type="number" min="0" step="0.5" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>6. Tutorial Hours</label>
            <input {...register('weeklyTutorialHours', { valueAsNumber: true })} type="number" min="0" step="0.5" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>7. Lab Hours</label>
            <input {...register('weeklyLabHours', { valueAsNumber: true })} type="number" min="0" step="0.5" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>8. Semester</label>
            <CustomDropdown
              value={watch('semesterOffered') || ''}
              options={SEMESTER_OPTIONS}
              onChange={(val) => setValue('semesterOffered', val, { shouldValidate: true })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>9. ECTS Credit</label>
            <input {...register('ectsCredits', { valueAsNumber: true })} type="number" min="0" step="0.5" className={inputCls} placeholder="6" />
          </div>

          <div>
            <label className={labelCls}>10. US Credits</label>
            <input {...register('usCreditHours', { valueAsNumber: true })} type="number" min="0" step="0.5" className={inputCls} placeholder="3" />
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>11. Department *</label>
            <CustomDropdown
              value={watch('departmentId') || ''}
              options={[...(departments ?? [])].sort((a: any, b: any) => a.name.localeCompare(b.name)).map((d: any) => ({ value: d.id, label: d.name }))}
              onChange={(val) => setValue('departmentId', val, { shouldValidate: true })}
              className={inputCls}
              disabled={loadingDepts}
            />
            {errors.departmentId && <p className={errorCls}>{errors.departmentId.message}</p>}
          </div>

          <div>
            <label className={labelCls}>12. Degree</label>
            <CustomDropdown
              value={watch('degreeLevel') || ''}
              options={DEGREE_OPTIONS}
              onChange={(val) => setValue('degreeLevel', val, { shouldValidate: true })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Course Type</label>
            <CustomDropdown
              value={watch('type') || ''}
              options={COURSE_TYPES}
              onChange={(val) => setValue('type', val as FormData['type'], { shouldValidate: true })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Credit Units</label>
            <input {...register('creditUnits', { valueAsNumber: true })} type="number" min="0" step="0.5" className={inputCls} placeholder="3" />
          </div>
        </div>

        {/* ── 2. Description & Materials ── */}
        <SectionTitle>Description & Materials</SectionTitle>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className={labelCls}>13. Description</label>
            <textarea {...register('description')} rows={3} className={`${inputCls} resize-none`} placeholder="Course description…" />
          </div>

          <div>
            <label className={labelCls}>14. Textbook</label>
            <input {...register('textbook')} className={inputCls} placeholder="Textbook title / author…" />
          </div>
        </div>

        {/* ── 3. Learning Outcomes ── */}
        <SectionTitle>Learning Outcomes</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: 14 }, (_, i) => {
            const num = i + 1;
            const fieldName = `learningOutcome${num}` as keyof FormData;
            return (
              <div key={num}>
                <label className={labelCls}>Outcome {num}</label>
                <input {...register(fieldName)} className={inputCls} placeholder={`Outcome ${num}…`} />
              </div>
            );
          })}
        </div>

        {/* ── 4. Additional Details ── */}
        <SectionTitle>Additional Details</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>16. Accreditation Subjects Area (optional)</label>
            <input {...register('accreditationArea')} className={inputCls} placeholder="e.g. ACM, ABET…" />
          </div>

          <div>
            <label className={labelCls}>17. Part-of Term</label>
            <CustomDropdown
              value={watch('partOfTerm') || ''}
              options={PART_OF_TERM_OPTIONS}
              onChange={(val) => setValue('partOfTerm', val, { shouldValidate: true })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>18. Format</label>
            <CustomDropdown
              value={watch('format') || ''}
              options={FORMAT_OPTIONS}
              onChange={(val) => setValue('format', val, { shouldValidate: true })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>19. Grade Status</label>
            <input {...register('gradeStatus')} className={inputCls} placeholder="GPA" />
          </div>

          <div>
            <label className={labelCls}>20. Maximum Enrollment (optional)</label>
            <input {...register('maxStudents', { valueAsNumber: true })} type="number" min="0" className={inputCls} placeholder="40" />
          </div>

          <div>
            <label className={labelCls}>21. Seats Available (optional)</label>
            <input {...register('seatsAvailable', { valueAsNumber: true })} type="number" min="0" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>22. Waitlist Total (optional)</label>
            <input {...register('waitlistTotal', { valueAsNumber: true })} type="number" min="0" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>23. Last Day to Register</label>
            <input {...register('lastDayToRegister')} type="date" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>24. Last Day to Add/Drop</label>
            <input {...register('lastDayToAddDrop')} type="date" className={inputCls} />
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>25. Instructor Info</label>
            <input {...register('instructorInfo')} className={inputCls} placeholder="Instructor name, email, office hours…" />
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>26. Meeting Info (optional)</label>
            <input {...register('meetingInfo')} className={inputCls} placeholder="Room, days, time…" />
          </div>

          <div className="sm:col-span-2">
            <label className={labelCls}>27. Notes (optional)</label>
            <textarea {...register('notes')} rows={2} className={`${inputCls} resize-none`} placeholder="Any additional notes…" />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 pb-2 sticky bottom-0 bg-white">
          <button type="button" onClick={onClose} className="btn-secondary">{t('cancel') || 'Cancel'}</button>
          <button type="submit" disabled={mutation.isPending} className="btn-primary flex items-center gap-2">
            {mutation.isPending && <Loader2 size={16} className="animate-spin" />}
            <BookOpen size={16} />
            {mutation.isPending ? (t('saving') || 'Saving…') : (t('save') || 'Save Course')}
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
