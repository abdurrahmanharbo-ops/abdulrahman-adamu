import { Activity, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface SemesterTrendPoint {
  classId: string;
  label: string;
  shortLabel: string;
  session: string;
  coursesCount: number;
  totalCredits: number;
  earnedCredits: number;
  totalQualityPoints: number;
  formattedGpa: string;
  standing: string;
  isCurrentClass: boolean;
}

interface GpaTrendChartProps {
  studentName: string;
  semesters: SemesterTrendPoint[];
  cumulativeCgpa: string;
}

interface ChartDatum {
  shortLabel: string;
  label: string;
  session: string;
  semesterGpa: number;
  runningCgpa: number;
  cgpaDelta: number;
  totalCredits: number;
  earnedCredits: number;
  coursesCount: number;
  standing: string;
}

const TARGET_GRADUATION_CREDITS = 120;

export function GpaTrendChart({
  studentName,
  semesters,
  cumulativeCgpa,
}: GpaTrendChartProps) {
  const [chartMode, setChartMode] = useState<'cgpa-line' | 'gpa' | 'credits'>('cgpa-line');

  // Compute running CGPA step-by-step across chronological semesters
  let runningPoints = 0;
  let runningUnits = 0;
  let prevRunningCgpa: number | null = null;

  const data: ChartDatum[] = semesters.map((sem) => {
    runningPoints += sem.totalQualityPoints;
    runningUnits += sem.totalCredits;
    const runningCgpa = runningUnits > 0 ? Number((runningPoints / runningUnits).toFixed(2)) : 0;
    const cgpaDelta =
      prevRunningCgpa === null ? 0 : Number((runningCgpa - prevRunningCgpa).toFixed(2));
    prevRunningCgpa = runningCgpa;

    return {
      shortLabel: sem.shortLabel,
      label: sem.label,
      session: sem.session,
      semesterGpa: Number(sem.formattedGpa),
      runningCgpa,
      cgpaDelta,
      totalCredits: sem.totalCredits,
      earnedCredits: sem.earnedCredits,
      coursesCount: sem.coursesCount,
      standing: sem.standing,
    };
  });

  if (data.length === 0) {
    return (
      <section
        aria-label="Visual Academic Progress Tracking"
        className="no-print rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Activity className="h-4 w-4 text-blue-700" />
          <span>Visual Progress Tracking · CGPA Trend Over Semesters</span>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          No recorded examination results yet for {studentName}. Once scores are published by lecturers, your semester-by-semester CGPA line chart and credit completion tracker will appear here automatically.
        </p>
      </section>
    );
  }

  const firstCgpa = data[0].runningCgpa;
  const latestCgpa = data[data.length - 1].runningCgpa;
  const overallCgpaDelta = Number((latestCgpa - firstCgpa).toFixed(2));
  const bestSemester = data.reduce(
    (best, cur) => (cur.semesterGpa > best.semesterGpa ? cur : best),
    data[0]
  );
  const totalEarnedCredits = data.reduce((sum, item) => sum + item.earnedCredits, 0);
  const degreeCompletionPct = Math.min(
    100,
    Math.round((totalEarnedCredits / TARGET_GRADUATION_CREDITS) * 100)
  );

  return (
    <section
      aria-label="Visual Academic Progress Tracking"
      className="no-print rounded-xl border border-slate-200 bg-white p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
            <Activity className="h-3.5 w-3.5" />
            <span>Visual Progress Tracking</span>
          </div>
          <h3 className="mt-1 font-sans text-base font-semibold text-slate-950">
            CGPA Trend Over Semesters & Credit Completion
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span>
              Semesters Recorded:{' '}
              <strong className="font-mono text-slate-900 tabular-nums">{data.length}</strong>
            </span>
            <span>
              Peak Term:{' '}
              <strong className="font-mono text-emerald-800 tabular-nums">
                {bestSemester.shortLabel} ({bestSemester.semesterGpa.toFixed(2)})
              </strong>
            </span>
            {data.length > 1 && (
              <span className="inline-flex items-center gap-1 font-medium">
                {overallCgpaDelta >= 0 ? (
                  <>
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-700" />
                    <span className="font-mono text-emerald-800 tabular-nums">
                      +{overallCgpaDelta.toFixed(2)} CGPA since {data[0].shortLabel}
                    </span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-3.5 w-3.5 text-amber-700" />
                    <span className="font-mono text-amber-800 tabular-nums">
                      {overallCgpaDelta.toFixed(2)} CGPA since {data[0].shortLabel}
                    </span>
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setChartMode('cgpa-line')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              chartMode === 'cgpa-line'
                ? 'bg-slate-950 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            CGPA Line Trend
          </button>
          <button
            type="button"
            onClick={() => setChartMode('gpa')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              chartMode === 'gpa'
                ? 'bg-emerald-800 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semester GPA Area
          </button>
          <button
            type="button"
            onClick={() => setChartMode('credits')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              chartMode === 'credits'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Credit Units Load
          </button>
        </div>
      </div>

      {/* Degree Credit & CGPA Milestone Progress Bar */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-12 md:items-center">
        <div className="md:col-span-5 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">
              Graduation Credit Progress ({totalEarnedCredits} / {TARGET_GRADUATION_CREDITS} Units)
            </span>
            <span className="font-mono font-semibold text-emerald-800 tabular-nums">
              {degreeCompletionPct}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-blue-600"
              style={{ width: `${degreeCompletionPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-3 md:col-span-7 md:border-t-0 md:border-l md:pl-5 md:pt-0 text-xs">
          {data.map((pt, idx) => (
            <div key={`${pt.shortLabel}-${idx}`} className="min-w-[84px]">
              <div className="text-[11px] text-slate-500">{pt.shortLabel}</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                  {pt.runningCgpa.toFixed(2)}
                </span>
                {idx > 0 && (
                  <span
                    className={`font-mono text-[10px] font-semibold tabular-nums ${
                      pt.cgpaDelta >= 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {pt.cgpaDelta >= 0 ? `+${pt.cgpaDelta.toFixed(2)}` : pt.cgpaDelta.toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recharts Interactive Canvas */}
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'cgpa-line' ? (
            <LineChart data={data} margin={{ top: 14, right: 18, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: '#0f172a', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 5]}
                ticks={[0, 1, 2, 3, 4, 5]}
                tick={{ fill: '#0f172a', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const item = payload[0].payload as ChartDatum;
                  return (
                    <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs text-white shadow-md">
                      <div className="font-semibold text-white">{item.label}</div>
                      <div className="font-mono text-[11px] text-slate-400">{item.session}</div>
                      <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Cumulative CGPA:</span>
                          <span className="font-mono font-bold text-blue-400 tabular-nums">
                            {item.runningCgpa.toFixed(2)} / 5.00
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Semester GPA:</span>
                          <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                            {item.semesterGpa.toFixed(2)} / 5.00
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Units (Earned / Total):</span>
                          <span className="font-mono text-slate-100 tabular-nums">
                            {item.earnedCredits} / {item.totalCredits}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Standing:</span>
                          <span className="font-medium text-white">{item.standing}</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={4.5}
                stroke="#059669"
                strokeDasharray="4 4"
                label={{
                  value: 'First Class (4.50)',
                  position: 'insideTopRight',
                  fill: '#047857',
                  fontSize: 10,
                }}
              />
              <ReferenceLine
                y={3.5}
                stroke="#2563eb"
                strokeDasharray="4 4"
                label={{
                  value: '2nd Upper (3.50)',
                  position: 'insideTopRight',
                  fill: '#1d4ed8',
                  fontSize: 10,
                }}
              />
              <Line
                type="monotone"
                dataKey="runningCgpa"
                name="Cumulative CGPA"
                stroke="#2563eb"
                strokeWidth={3}
                dot={{ r: 5.5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                activeDot={{ r: 7.5, fill: '#1d4ed8' }}
              />
              <Line
                type="monotone"
                dataKey="semesterGpa"
                name="Semester GPA"
                stroke="#059669"
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={{ r: 4, fill: '#059669', stroke: '#ffffff', strokeWidth: 1.5 }}
                activeDot={{ r: 6, fill: '#047857' }}
              />
            </LineChart>
          ) : chartMode === 'gpa' ? (
            <ComposedChart data={data} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
              <defs>
                <linearGradient id="gpaAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: '#0f172a', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 5]}
                ticks={[0, 1, 2, 3, 4, 5]}
                tick={{ fill: '#0f172a', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const item = payload[0].payload as ChartDatum;
                  return (
                    <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs text-white shadow-md">
                      <div className="font-semibold text-white">{item.label}</div>
                      <div className="font-mono text-[11px] text-slate-400">{item.session}</div>
                      <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Semester GPA:</span>
                          <span className="font-mono font-bold text-emerald-400">
                            {item.semesterGpa.toFixed(2)} / 5.00
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Running CGPA:</span>
                          <span className="font-mono font-semibold text-blue-400">
                            {item.runningCgpa.toFixed(2)} / 5.00
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Units (Earned / Total):</span>
                          <span className="font-mono text-slate-100">
                            {item.earnedCredits} / {item.totalCredits}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-300">Standing:</span>
                          <span className="font-medium text-white">{item.standing}</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={4.5}
                stroke="#059669"
                strokeDasharray="4 4"
                label={{
                  value: 'First Class (4.50)',
                  position: 'insideTopRight',
                  fill: '#047857',
                  fontSize: 10,
                }}
              />
              <ReferenceLine
                y={3.5}
                stroke="#2563eb"
                strokeDasharray="4 4"
                label={{
                  value: '2nd Upper (3.50)',
                  position: 'insideTopRight',
                  fill: '#1d4ed8',
                  fontSize: 10,
                }}
              />
              <Area
                type="monotone"
                dataKey="semesterGpa"
                name="Semester GPA"
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#gpaAreaFill)"
                dot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                activeDot={{ r: 7, fill: '#047857' }}
              />
              <Line
                type="monotone"
                dataKey="runningCgpa"
                name="Running CGPA"
                stroke="#2563eb"
                strokeWidth={2.5}
                strokeDasharray="5 3"
                dot={{ r: 4, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 1.5 }}
              />
            </ComposedChart>
          ) : (
            <BarChart data={data} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const item = payload[0].payload as ChartDatum;
                  return (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
                      <div className="font-semibold text-slate-950">{item.label}</div>
                      <div className="mt-1.5 space-y-1">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-600">Attempted Units:</span>
                          <span className="font-mono font-semibold">{item.totalCredits}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-600">Earned Units:</span>
                          <span className="font-mono font-semibold text-emerald-800">
                            {item.earnedCredits}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-600">Semester GPA:</span>
                          <span className="font-mono font-semibold">{item.semesterGpa.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="totalCredits"
                name="Attempted Units"
                fill="#2563eb"
                radius={[4, 4, 0, 0]}
                barSize={28}
              />
              <Bar
                dataKey="earnedCredits"
                name="Earned Units"
                fill="#059669"
                radius={[4, 4, 0, 0]}
                barSize={28}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-5">
          {chartMode === 'cgpa-line' ? (
            <>
              <span className="inline-flex items-center gap-2">
                <span className="h-0.5 w-5 bg-blue-600" />
                <span>Cumulative CGPA Trajectory</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-0.5 w-5 border-t-2 border-dashed border-emerald-600" />
                <span>Individual Semester GPA</span>
              </span>
            </>
          ) : chartMode === 'gpa' ? (
            <>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-5 rounded-xs bg-emerald-600" />
                <span>Semester GPA</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-0.5 w-5 border-t-2 border-dashed border-blue-600" />
                <span>Running Cumulative CGPA</span>
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-4 rounded-xs bg-emerald-600" />
                <span>Earned Credit Units</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-4 rounded-xs bg-blue-600" />
                <span>Attempted Credit Units</span>
              </span>
            </>
          )}
        </div>
        <span className="font-mono font-semibold text-slate-900 tabular-nums">
          Overall CGPA: {cumulativeCgpa} / 5.00
        </span>
      </div>
    </section>
  );
}
