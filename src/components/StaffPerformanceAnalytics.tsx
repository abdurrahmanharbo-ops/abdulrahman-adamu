import { BarChart3, Download, RotateCcw, TrendingUp, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateGrade,
  ResultRecord,
  Student,
  StudentClass,
  Subject,
} from '../types/srms';

interface StaffPerformanceAnalyticsProps {
  classes: StudentClass[];
  subjects: Subject[];
  students: Student[];
  results: ResultRecord[];
  onInspectStudentResult?: (matricNo: string) => void;
}

type TrendMode = 'timeline' | 'level';
type SubjectChartMode = 'grades' | 'components';
type GradeKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

const GRADE_KEYS: GradeKey[] = ['A', 'B', 'C', 'D', 'E', 'F'];

const GRADE_COLORS: Record<GradeKey, string> = {
  A: '#047857', // Emerald 700
  B: '#2563eb', // Royal Blue 600
  C: '#0284c7', // Sky 600
  D: '#d97706', // Amber 600
  E: '#ea580c', // Orange 600
  F: '#dc2626', // Red 600
};

const GRADE_LABELS: Record<GradeKey, string> = {
  A: 'A (70–100 · Distinction)',
  B: 'B (60–69 · Credit)',
  C: 'C (50–59 · Merit)',
  D: 'D (45–49 · Pass)',
  E: 'E (40–44 · Marginal)',
  F: 'F (0–39 · Carryover)',
};

interface TrendDatum {
  key: string;
  label: string;
  sublabel: string;
  recordsCount: number;
  studentsCount: number;
  avgTotal: number;
  avgCa: number;
  avgExam: number;
  passRate: number;
  avgGpaPoints: number;
}

interface SubjectStatDatum {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  creditUnits: number;
  levelLabel: string;
  recordsCount: number;
  avgCa: number;
  avgExam: number;
  avgTotal: number;
  passRate: number;
  highestScore: number;
  lowestScore: number;
  A: number;
  B: number;
  C: number;
  D: number;
  E: number;
  F: number;
}

function formatMonthPeriod(isoDate: string): { key: string; label: string } {
  const parts = isoDate.split('-');
  if (parts.length < 2) {
    return { key: isoDate, label: isoDate };
  }
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const monthLabel = monthNames[monthIdx] ?? parts[1];
  return {
    key: `${year}-${parts[1]}`,
    label: `${monthLabel} ${year}`,
  };
}

export function StaffPerformanceAnalytics({
  classes,
  subjects,
  students,
  results,
  onInspectStudentResult,
}: StaffPerformanceAnalyticsProps) {
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');
  const [trendMode, setTrendMode] = useState<TrendMode>('timeline');
  const [subjectChartMode, setSubjectChartMode] = useState<SubjectChartMode>('grades');

  const classMap = useMemo(() => {
    const map = new Map<string, StudentClass>();
    classes.forEach((c) => map.set(c.id, c));
    return map;
  }, [classes]);

  const subjectMap = useMemo(() => {
    const map = new Map<string, Subject>();
    subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [subjects]);

  const studentMap = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const availableLevels = useMemo(() => {
    const set = new Set<string>();
    classes.forEach((c) => set.add(c.className));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [classes]);

  const subjectsWithResults = useMemo(() => {
    const ids = new Set(results.map((r) => r.subjectId));
    return subjects
      .filter((s) => ids.has(s.id))
      .sort((a, b) => a.subjectCode.localeCompare(b.subjectCode));
  }, [results, subjects]);

  const filteredResults = useMemo(() => {
    return results.filter((r) => {
      if (selectedLevel !== 'ALL') {
        const cls = classMap.get(r.classId);
        if (cls?.className !== selectedLevel) return false;
      }
      if (selectedSubjectId !== 'ALL' && r.subjectId !== selectedSubjectId) {
        return false;
      }
      return true;
    });
  }, [results, selectedLevel, selectedSubjectId, classMap]);

  // Summary Metrics for filtered dataset
  const summaryMetrics = useMemo(() => {
    if (filteredResults.length === 0) {
      return {
        totalRecords: 0,
        uniqueStudents: 0,
        uniqueSubjects: 0,
        avgTotal: 0,
        avgCa: 0,
        avgExam: 0,
        passRate: 0,
        distinctionRate: 0,
      };
    }

    let sumTotal = 0;
    let sumCa = 0;
    let sumExam = 0;
    let passed = 0;
    let distinctions = 0;
    const studentIds = new Set<string>();
    const subjectIds = new Set<string>();

    filteredResults.forEach((r) => {
      const total = r.caScore + r.examScore;
      const gradeInfo = calculateGrade(total);
      sumTotal += total;
      sumCa += r.caScore;
      sumExam += r.examScore;
      if (gradeInfo.passed) passed += 1;
      if (gradeInfo.grade === 'A') distinctions += 1;
      studentIds.add(r.studentId);
      subjectIds.add(r.subjectId);
    });

    const count = filteredResults.length;
    return {
      totalRecords: count,
      uniqueStudents: studentIds.size,
      uniqueSubjects: subjectIds.size,
      avgTotal: Number((sumTotal / count).toFixed(1)),
      avgCa: Number((sumCa / count).toFixed(1)),
      avgExam: Number((sumExam / count).toFixed(1)),
      passRate: Number(((passed / count) * 100).toFixed(1)),
      distinctionRate: Number(((distinctions / count) * 100).toFixed(1)),
    };
  }, [filteredResults]);

  // Chart 1: Student Performance Trends (Timeline or Academic Level)
  const trendData: TrendDatum[] = useMemo(() => {
    if (filteredResults.length === 0) return [];

    if (trendMode === 'timeline') {
      const buckets = new Map<
        string,
        {
          key: string;
          label: string;
          records: ResultRecord[];
          levels: Set<string>;
          studentIds: Set<string>;
        }
      >();

      filteredResults.forEach((r) => {
        const period = formatMonthPeriod(r.postedDate);
        const cls = classMap.get(r.classId);
        const existing = buckets.get(period.key) ?? {
          key: period.key,
          label: period.label,
          records: [],
          levels: new Set<string>(),
          studentIds: new Set<string>(),
        };
        existing.records.push(r);
        if (cls) existing.levels.add(cls.className);
        existing.studentIds.add(r.studentId);
        buckets.set(period.key, existing);
      });

      return Array.from(buckets.values())
        .sort((a, b) => a.key.localeCompare(b.key))
        .map((bucket) => {
          const n = bucket.records.length;
          let sumTotal = 0;
          let sumCa = 0;
          let sumExam = 0;
          let sumPoints = 0;
          let passed = 0;

          bucket.records.forEach((r) => {
            const total = r.caScore + r.examScore;
            const g = calculateGrade(total);
            sumTotal += total;
            sumCa += r.caScore;
            sumExam += r.examScore;
            sumPoints += g.point;
            if (g.passed) passed += 1;
          });

          return {
            key: bucket.key,
            label: bucket.label,
            sublabel: Array.from(bucket.levels).sort().join(', ') || 'Departmental Term',
            recordsCount: n,
            studentsCount: bucket.studentIds.size,
            avgTotal: Number((sumTotal / n).toFixed(1)),
            avgCa: Number((sumCa / n).toFixed(1)),
            avgExam: Number((sumExam / n).toFixed(1)),
            passRate: Number(((passed / n) * 100).toFixed(1)),
            avgGpaPoints: Number((sumPoints / n).toFixed(2)),
          };
        });
    }

    // Academic Level progression (100 Level -> 400 Level)
    const levelBuckets = new Map<
      string,
      {
        levelName: string;
        records: ResultRecord[];
        semesters: Set<string>;
        studentIds: Set<string>;
      }
    >();

    filteredResults.forEach((r) => {
      const cls = classMap.get(r.classId);
      const levelName = cls?.className ?? 'Unassigned';
      const existing = levelBuckets.get(levelName) ?? {
        levelName,
        records: [],
        semesters: new Set<string>(),
        studentIds: new Set<string>(),
      };
      existing.records.push(r);
      if (cls) existing.semesters.add(cls.classSemester);
      existing.studentIds.add(r.studentId);
      levelBuckets.set(levelName, existing);
    });

    return Array.from(levelBuckets.values())
      .sort((a, b) => a.levelName.localeCompare(b.levelName))
      .map((bucket) => {
        const n = bucket.records.length;
        let sumTotal = 0;
        let sumCa = 0;
        let sumExam = 0;
        let sumPoints = 0;
        let passed = 0;

        bucket.records.forEach((r) => {
          const total = r.caScore + r.examScore;
          const g = calculateGrade(total);
          sumTotal += total;
          sumCa += r.caScore;
          sumExam += r.examScore;
          sumPoints += g.point;
          if (g.passed) passed += 1;
        });

        return {
          key: bucket.levelName,
          label: bucket.levelName,
          sublabel: Array.from(bucket.semesters).join(' · ') || 'Active Cohort',
          recordsCount: n,
          studentsCount: bucket.studentIds.size,
          avgTotal: Number((sumTotal / n).toFixed(1)),
          avgCa: Number((sumCa / n).toFixed(1)),
          avgExam: Number((sumExam / n).toFixed(1)),
          passRate: Number(((passed / n) * 100).toFixed(1)),
          avgGpaPoints: Number((sumPoints / n).toFixed(2)),
        };
      });
  }, [filteredResults, trendMode, classMap]);

  // Chart 2 & Breakdown Table: Subject Grade Distributions (scoped by selectedLevel, all subjects or selected)
  const subjectStats: SubjectStatDatum[] = useMemo(() => {
    const levelScopedResults = results.filter((r) => {
      if (selectedLevel === 'ALL') return true;
      const cls = classMap.get(r.classId);
      return cls?.className === selectedLevel;
    });

    const grouped = new Map<string, ResultRecord[]>();
    levelScopedResults.forEach((r) => {
      const list = grouped.get(r.subjectId) ?? [];
      list.push(r);
      grouped.set(r.subjectId, list);
    });

    const items: SubjectStatDatum[] = [];
    grouped.forEach((recs, subjectId) => {
      const sub = subjectMap.get(subjectId);
      if (!sub) return;

      const counts: Record<GradeKey, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
      let sumCa = 0;
      let sumExam = 0;
      let sumTotal = 0;
      let passed = 0;
      let highest = 0;
      let lowest = 100;

      recs.forEach((r) => {
        const total = r.caScore + r.examScore;
        const g = calculateGrade(total);
        counts[g.grade] += 1;
        sumCa += r.caScore;
        sumExam += r.examScore;
        sumTotal += total;
        if (g.passed) passed += 1;
        if (total > highest) highest = total;
        if (total < lowest) lowest = total;
      });

      const n = recs.length;
      items.push({
        subjectId,
        subjectCode: sub.subjectCode,
        subjectName: sub.subjectName,
        creditUnits: sub.creditUnits,
        levelLabel: sub.level ?? 'Core',
        recordsCount: n,
        avgCa: Number((sumCa / n).toFixed(1)),
        avgExam: Number((sumExam / n).toFixed(1)),
        avgTotal: Number((sumTotal / n).toFixed(1)),
        passRate: Number(((passed / n) * 100).toFixed(1)),
        highestScore: highest,
        lowestScore: lowest,
        A: counts.A,
        B: counts.B,
        C: counts.C,
        D: counts.D,
        E: counts.E,
        F: counts.F,
      });
    });

    return items.sort((a, b) => a.subjectCode.localeCompare(b.subjectCode));
  }, [results, selectedLevel, classMap, subjectMap]);

  // Overall Grade Distribution Bar Data (respects both selectedLevel & selectedSubjectId)
  const overallGradeBars = useMemo(() => {
    const counts: Record<GradeKey, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    filteredResults.forEach((r) => {
      const g = calculateGrade(r.caScore + r.examScore).grade;
      counts[g] += 1;
    });

    const total = filteredResults.length;
    return GRADE_KEYS.map((grade) => ({
      grade,
      label: GRADE_LABELS[grade],
      count: counts[grade],
      pct: total > 0 ? Number(((counts[grade] / total) * 100).toFixed(1)) : 0,
      color: GRADE_COLORS[grade],
    }));
  }, [filteredResults]);

  const focusedSubject = useMemo(() => {
    if (selectedSubjectId === 'ALL') return null;
    return subjectStats.find((s) => s.subjectId === selectedSubjectId) ?? null;
  }, [selectedSubjectId, subjectStats]);

  const focusedSubjectStudentRows = useMemo(() => {
    if (selectedSubjectId === 'ALL') return [];
    return filteredResults
      .map((r) => {
        const stu = studentMap.get(r.studentId);
        const cls = classMap.get(r.classId);
        const total = r.caScore + r.examScore;
        const g = calculateGrade(total);
        return {
          id: r.id,
          matricNo: stu?.matricNo ?? '—',
          studentName: stu?.fullName ?? 'Unknown Student',
          className: cls?.className ?? '—',
          caScore: r.caScore,
          examScore: r.examScore,
          total,
          grade: g.grade,
          passed: g.passed,
          postedDate: r.postedDate,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [selectedSubjectId, filteredResults, studentMap, classMap]);

  const hasActiveFilters = selectedLevel !== 'ALL' || selectedSubjectId !== 'ALL';

  const handleResetFilters = () => {
    setSelectedLevel('ALL');
    setSelectedSubjectId('ALL');
  };

  const handleExportCsv = () => {
    if (subjectStats.length === 0) return;
    const headers = [
      'Subject Code',
      'Subject Name',
      'Level',
      'Credit Units',
      'Records',
      'Mean CA (/30)',
      'Mean Exam (/70)',
      'Mean Total (/100)',
      'Pass Rate (%)',
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
    ];
    const rows = subjectStats.map((s) => [
      s.subjectCode,
      `"${s.subjectName.replace(/"/g, '""')}"`,
      s.levelLabel,
      s.creditUnits,
      s.recordsCount,
      s.avgCa,
      s.avgExam,
      s.avgTotal,
      s.passRate,
      s.A,
      s.B,
      s.C,
      s.D,
      s.E,
      s.F,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jsumahsm-subject-performance-${selectedLevel === 'ALL' ? 'all-levels' : selectedLevel.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Student Performance Trends and Subject Grade Analytics"
      className="space-y-6"
    >
      {/* Header & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Departmental Analytics</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500">Recharts Interactive Suite</span>
            </div>
            <h2 className="mt-1 font-sans text-lg font-semibold text-slate-950">
              Student Performance Trends & Subject Grade Distributions
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Compare cohort score trajectories over time or across levels, and inspect A–F grade splits per subject.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter analytics by academic level"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
            >
              <option value="ALL">All Academic Levels</option>
              {availableLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter analytics by subject"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="max-w-[230px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
            >
              <option value="ALL">All Evaluated Subjects</option>
              {subjectsWithResults.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.subjectCode} — {sub.subjectName}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={subjectStats.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Hairline-divided Quantitative Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-4 sm:divide-x sm:divide-slate-200 sm:gap-0">
          <div className="sm:pr-4">
            <div className="text-xs text-slate-500">Evaluated Records</div>
            <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
              {summaryMetrics.totalRecords}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {summaryMetrics.uniqueStudents} students · {summaryMetrics.uniqueSubjects} subjects
            </div>
          </div>

          <div className="sm:px-4">
            <div className="text-xs text-slate-500">Mean Total Score</div>
            <div className="mt-1 font-mono text-xl font-semibold text-blue-700 tabular-nums">
              {summaryMetrics.avgTotal}
              <span className="text-xs font-normal text-slate-500"> / 100</span>
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
              CA {summaryMetrics.avgCa}/30 · Exam {summaryMetrics.avgExam}/70
            </div>
          </div>

          <div className="sm:px-4">
            <div className="text-xs text-slate-500">Cohort Pass Rate</div>
            <div className="mt-1 font-mono text-xl font-semibold text-emerald-800 tabular-nums">
              {summaryMetrics.passRate}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Threshold ≥ 40 marks
            </div>
          </div>

          <div className="sm:pl-4">
            <div className="text-xs text-slate-500">Distinction Rate (Grade A)</div>
            <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
              {summaryMetrics.distinctionRate}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Score ≥ 70 marks (5.00 pts)
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredResults.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h3 className="text-sm font-semibold text-slate-900">
            No examination results match the selected filter
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Adjust the academic level or subject selector, or record new student exam scores in the Results Manager tab.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Primary Dual Chart Grid */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* CHART 1: Student Performance Trends */}
            <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Performance Trajectory</span>
                  </div>
                  <h3 className="mt-0.5 font-sans text-base font-semibold text-slate-950">
                    Student Performance Trends
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {trendMode === 'timeline'
                      ? 'Mean total score and pass rate progression by result publication period.'
                      : 'Mean total score and pass rate comparison across 100L–400L cohorts.'}
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setTrendMode('timeline')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      trendMode === 'timeline'
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Timeline Trend
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrendMode('level')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      trendMode === 'level'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    By Level
                  </button>
                </div>
              </div>

              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={trendData}
                    margin={{ top: 14, right: 16, left: -12, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="staffScoreArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#0f172a', fontSize: 11 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 20, 40, 60, 80, 100]}
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const item = payload[0].payload as TrendDatum;
                        return (
                          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs text-white shadow-md">
                            <div className="font-semibold text-white">{item.label}</div>
                            <div className="text-[11px] text-slate-400">
                              {item.sublabel} · {item.recordsCount} records ({item.studentsCount} students)
                            </div>
                            <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
                              <div className="flex items-center justify-between gap-5">
                                <span className="text-slate-300">Mean Total Score:</span>
                                <span className="font-mono font-semibold text-blue-400 tabular-nums">
                                  {item.avgTotal} / 100
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-5">
                                <span className="text-slate-300">Mean CA / Exam:</span>
                                <span className="font-mono text-slate-100 tabular-nums">
                                  {item.avgCa}/30 + {item.avgExam}/70
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-5">
                                <span className="text-slate-300">Cohort Pass Rate:</span>
                                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                                  {item.passRate}%
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-5">
                                <span className="text-slate-300">Avg Grade Point:</span>
                                <span className="font-mono text-slate-100 tabular-nums">
                                  {item.avgGpaPoints.toFixed(2)} / 5.00
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine
                      y={70}
                      stroke="#047857"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Distinction (70)',
                        position: 'insideTopRight',
                        fill: '#047857',
                        fontSize: 10,
                      }}
                    />
                    <ReferenceLine
                      y={40}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Pass Mark (40)',
                        position: 'insideBottomRight',
                        fill: '#b91c1c',
                        fontSize: 10,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="avgTotal"
                      name="Mean Score (/100)"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      fill="url(#staffScoreArea)"
                      dot={{ r: 4.5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                      activeDot={{ r: 6.5, fill: '#1d4ed8' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="passRate"
                      name="Pass Rate (%)"
                      stroke="#059669"
                      strokeWidth={2.25}
                      strokeDasharray="5 3"
                      dot={{ r: 4, fill: '#059669', stroke: '#ffffff', strokeWidth: 1.5 }}
                      activeDot={{ r: 6, fill: '#047857' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-4 rounded-xs bg-blue-600" />
                    <span>Mean Total Score (/100)</span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-0.5 w-5 border-t-2 border-dashed border-emerald-600" />
                    <span>Cohort Pass Rate (%)</span>
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {trendData.length} {trendMode === 'timeline' ? 'periods' : 'levels'}
                </span>
              </div>
            </div>

            {/* CHART 2: Grade Distributions Across Subjects */}
            <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700">
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Subject-Level Breakdown</span>
                  </div>
                  <h3 className="mt-0.5 font-sans text-base font-semibold text-slate-950">
                    Grade Distributions Across Subjects
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {subjectChartMode === 'grades'
                      ? 'Stacked A–F grade counts by course. Click any subject bar to inspect scores.'
                      : 'Average CA (/30) and Exam (/70) scores compared across courses.'}
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setSubjectChartMode('grades')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      subjectChartMode === 'grades'
                        ? 'bg-emerald-800 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Grade Mix (A–F)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubjectChartMode('components')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      subjectChartMode === 'components'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    CA vs Exam
                  </button>
                </div>
              </div>

              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  {subjectChartMode === 'grades' ? (
                    <BarChart
                      data={subjectStats}
                      margin={{ top: 14, right: 12, left: -16, bottom: 18 }}
                      onClick={(state) => {
                        const activeLabel = state?.activeLabel;
                        if (typeof activeLabel === 'string') {
                          const clicked = subjectStats.find((s) => s.subjectCode === activeLabel);
                          if (clicked) {
                            setSelectedSubjectId((prev) =>
                              prev === clicked.subjectId ? 'ALL' : clicked.subjectId
                            );
                          }
                        }
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="subjectCode"
                        tick={{ fill: '#0f172a', fontSize: 10 }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                        interval={0}
                        angle={subjectStats.length > 8 ? -30 : 0}
                        textAnchor={subjectStats.length > 8 ? 'end' : 'middle'}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#475569', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(15, 23, 42, 0.05)' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const item = payload[0].payload as SubjectStatDatum;
                          return (
                            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs text-white shadow-md">
                              <div className="font-mono font-semibold text-white">
                                {item.subjectCode} · {item.subjectName}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {item.levelLabel} · {item.recordsCount} records · Mean {item.avgTotal}/100 ({item.passRate}% pass)
                              </div>
                              <div className="mt-2 grid grid-cols-3 gap-x-4 gap-y-1 border-t border-slate-800 pt-2 font-mono tabular-nums">
                                <span className="text-emerald-400">A: {item.A}</span>
                                <span className="text-blue-400">B: {item.B}</span>
                                <span className="text-sky-400">C: {item.C}</span>
                                <span className="text-amber-400">D: {item.D}</span>
                                <span className="text-orange-400">E: {item.E}</span>
                                <span className="text-red-400">F: {item.F}</span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      {GRADE_KEYS.map((grade) => (
                        <Bar
                          key={grade}
                          dataKey={grade}
                          name={`Grade ${grade}`}
                          stackId="grades"
                          fill={GRADE_COLORS[grade]}
                          barSize={subjectStats.length > 10 ? 18 : 26}
                          className="cursor-pointer"
                        />
                      ))}
                    </BarChart>
                  ) : (
                    <BarChart
                      data={subjectStats}
                      margin={{ top: 14, right: 12, left: -16, bottom: 18 }}
                      onClick={(state) => {
                        const activeLabel = state?.activeLabel;
                        if (typeof activeLabel === 'string') {
                          const clicked = subjectStats.find((s) => s.subjectCode === activeLabel);
                          if (clicked) {
                            setSelectedSubjectId((prev) =>
                              prev === clicked.subjectId ? 'ALL' : clicked.subjectId
                            );
                          }
                        }
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="subjectCode"
                        tick={{ fill: '#0f172a', fontSize: 10 }}
                        axisLine={{ stroke: '#cbd5e1' }}
                        tickLine={false}
                        interval={0}
                        angle={subjectStats.length > 8 ? -30 : 0}
                        textAnchor={subjectStats.length > 8 ? 'end' : 'middle'}
                      />
                      <YAxis
                        domain={[0, 100]}
                        ticks={[0, 20, 40, 60, 80, 100]}
                        tick={{ fill: '#475569', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(15, 23, 42, 0.05)' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const item = payload[0].payload as SubjectStatDatum;
                          return (
                            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs text-white shadow-md">
                              <div className="font-mono font-semibold text-white">
                                {item.subjectCode} · {item.subjectName}
                              </div>
                              <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
                                <div className="flex justify-between gap-4">
                                  <span className="text-slate-300">Mean CA (/30):</span>
                                  <span className="font-mono font-semibold text-blue-400 tabular-nums">
                                    {item.avgCa}
                                  </span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span className="text-slate-300">Mean Exam (/70):</span>
                                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                                    {item.avgExam}
                                  </span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span className="text-slate-300">Mean Total (/100):</span>
                                  <span className="font-mono font-bold text-white tabular-nums">
                                    {item.avgTotal}
                                  </span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span className="text-slate-300">Score Range:</span>
                                  <span className="font-mono text-slate-200 tabular-nums">
                                    {item.lowestScore} – {item.highestScore}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <ReferenceLine
                        y={40}
                        stroke="#dc2626"
                        strokeDasharray="4 4"
                        label={{
                          value: 'Pass (40)',
                          position: 'insideTopRight',
                          fill: '#b91c1c',
                          fontSize: 10,
                        }}
                      />
                      <Bar
                        dataKey="avgCa"
                        name="Mean CA (/30)"
                        stackId="scores"
                        fill="#2563eb"
                        barSize={subjectStats.length > 10 ? 18 : 26}
                        className="cursor-pointer"
                      />
                      <Bar
                        dataKey="avgExam"
                        name="Mean Exam (/70)"
                        stackId="scores"
                        fill="#059669"
                        radius={[4, 4, 0, 0]}
                        barSize={subjectStats.length > 10 ? 18 : 26}
                        className="cursor-pointer"
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                {subjectChartMode === 'grades' ? (
                  <div className="flex flex-wrap items-center gap-3">
                    {GRADE_KEYS.map((g) => (
                      <span key={g} className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: GRADE_COLORS[g] }}
                        />
                        <span>{g}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-3.5 rounded-xs bg-blue-600" />
                      <span>Mean CA (/30)</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-3.5 rounded-xs bg-emerald-600" />
                      <span>Mean Exam (/70)</span>
                    </span>
                  </div>
                )}
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {subjectStats.length} subjects
                </span>
              </div>
            </div>
          </div>

          {/* Secondary Row: Overall Grade Distribution Chart + Subject Performance Table / Spotlight */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Overall Grade Mix Recharts BarChart */}
            <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="font-sans text-base font-semibold text-slate-950">
                    {focusedSubject
                      ? `${focusedSubject.subjectCode} Grade Distribution`
                      : 'Department Grade Distribution'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {focusedSubject
                      ? `${focusedSubject.subjectName} · ${focusedSubject.recordsCount} records`
                      : `${selectedLevel === 'ALL' ? 'All Levels' : selectedLevel} · ${filteredResults.length} exam records`}
                  </p>
                </div>
                {focusedSubject && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectId('ALL')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 whitespace-nowrap shrink-0 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <X className="h-3 w-3" />
                    <span>Clear Focus</span>
                  </button>
                )}
              </div>

              <div className="mt-4 h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={overallGradeBars}
                    margin={{ top: 10, right: 12, left: -20, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="grade"
                      tick={{ fill: '#0f172a', fontSize: 12, fontWeight: 600 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(15, 23, 42, 0.05)' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const item = payload[0].payload as (typeof overallGradeBars)[number];
                        return (
                          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs text-white shadow-md">
                            <div className="font-semibold text-white">{item.label}</div>
                            <div className="mt-1 font-mono text-slate-200 tabular-nums">
                              {item.count} records ({item.pct}%)
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="count" name="Records" radius={[4, 4, 0, 0]} barSize={34}>
                      {overallGradeBars.map((entry) => (
                        <Cell key={entry.grade} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
                {overallGradeBars.map((item) => (
                  <div
                    key={item.grade}
                    className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5"
                  >
                    <span className="font-mono font-semibold text-slate-900">{item.grade}</span>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Subject Performance Comparison Table / Focused Subject Student Scores */}
            <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
              {focusedSubject ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="font-sans text-base font-semibold text-slate-950">
                        {focusedSubject.subjectCode} · {focusedSubject.subjectName}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{focusedSubject.levelLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Mean {focusedSubject.avgTotal}/100
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-emerald-800">
                          Pass {focusedSubject.passRate}%
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Range {focusedSubject.lowestScore}–{focusedSubject.highestScore}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSubjectId('ALL')}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
                    >
                      All Subjects Table
                    </button>
                  </div>

                  <div className="mt-4 max-h-72 overflow-x-auto overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 font-medium">Student</th>
                          <th className="py-2 font-medium">Level</th>
                          <th className="py-2 text-right font-medium">CA</th>
                          <th className="py-2 text-right font-medium">Exam</th>
                          <th className="py-2 text-right font-medium">Total</th>
                          <th className="py-2 text-right font-medium">Grade</th>
                          {onInspectStudentResult && (
                            <th className="py-2 text-right font-medium">Transcript</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {focusedSubjectStudentRows.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50">
                            <td className="py-2.5">
                              <div className="font-medium text-slate-900">{row.studentName}</div>
                              <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                                {row.matricNo}
                              </div>
                            </td>
                            <td className="py-2.5 text-slate-600">{row.className}</td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                              {row.caScore}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                              {row.examScore}
                            </td>
                            <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-950">
                              {row.total}
                            </td>
                            <td
                              className={`py-2.5 text-right font-mono font-semibold ${
                                row.passed ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {row.grade}
                            </td>
                            {onInspectStudentResult && (
                              <td className="py-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onInspectStudentResult(row.matricNo)}
                                  className="font-semibold text-blue-700 hover:underline"
                                >
                                  Inspect
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="font-sans text-base font-semibold text-slate-950">
                        Subject Performance Summary ({subjectStats.length})
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Click any row to inspect individual student scores and grade breakdown for that course.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 max-h-72 overflow-x-auto overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 font-medium">Subject</th>
                          <th className="py-2 text-right font-medium">Records</th>
                          <th className="py-2 text-right font-medium">Mean CA</th>
                          <th className="py-2 text-right font-medium">Mean Exam</th>
                          <th className="py-2 text-right font-medium">Mean Total</th>
                          <th className="py-2 text-right font-medium">Pass Rate</th>
                          <th className="py-2 text-right font-medium">A / F</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {subjectStats.map((sub) => (
                          <tr
                            key={sub.subjectId}
                            onClick={() => setSelectedSubjectId(sub.subjectId)}
                            className="cursor-pointer transition-colors hover:bg-slate-50"
                          >
                            <td className="py-2.5 pr-3">
                              <div className="font-mono font-semibold text-slate-900">
                                {sub.subjectCode}
                              </div>
                              <div className="max-w-[220px] truncate text-[11px] text-slate-500">
                                {sub.subjectName}
                              </div>
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                              {sub.recordsCount}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                              {sub.avgCa}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                              {sub.avgExam}
                            </td>
                            <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-950">
                              {sub.avgTotal}
                            </td>
                            <td
                              className={`py-2.5 text-right font-mono font-semibold tabular-nums ${
                                sub.passRate >= 70
                                  ? 'text-emerald-700'
                                  : sub.passRate >= 50
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                              }`}
                            >
                              {sub.passRate}%
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums">
                              <span className="text-emerald-700">{sub.A}</span>
                              <span className="text-slate-400"> / </span>
                              <span className={sub.F > 0 ? 'font-semibold text-red-700' : 'text-slate-500'}>
                                {sub.F}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
