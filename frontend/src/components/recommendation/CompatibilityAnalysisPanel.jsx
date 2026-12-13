import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import recommendationService from '../../services/recommendationService';
import SkillRadarChart from './SkillRadarChart';

const STATUS_BADGE = {
  MATCHED: 'bg-emerald-100 text-emerald-800',
  PARTIAL_MATCH: 'bg-orange-100 text-orange-800',
  NOT_MATCHED: 'bg-rose-100 text-rose-800',
  UNKNOWN: 'bg-slate-100 text-slate-700',
};

const STATUS_LABEL = {
  MATCHED: 'Matched',
  PARTIAL_MATCH: 'Partial Match',
  NOT_MATCHED: 'Not Matched',
  UNKNOWN: 'Unknown',
};

const CompatibilityAnalysisPanel = ({ jobId, jobPost }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    recommendationService
      .analyzeCompatibility({ jobId, jobPost })
      .then((data) => {
        if (!cancelled) setAnalysis(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.message || 'Unable to analyze profile compatibility.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [jobId]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-orange-500" />
          Profile – JD Compatibility Analysis
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Automatic skill match and compatibility evaluation based on your profile.
        </p>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
          <span>Analyzing compatibility with your profile...</span>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Analysis Result */}
      {analysis && !loading && (
        <div className="space-y-6">
          {/* 8.1 Overall Score */}
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Overall Compatibility
                </span>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="text-3xl font-extrabold text-[#1E293B]">
                    {analysis.overallScore}%
                  </span>
                  <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-orange-100 text-orange-700">
                    {analysis.compatibilityLabel || analysis.compatibilityLevel}
                  </span>
                </div>
              </div>
              <div className="text-sm text-slate-600">
                Technical Skill Score: <strong className="text-[#1E293B]">{analysis.skillScore}%</strong>
              </div>
            </div>

            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-orange-500 transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, analysis.overallScore))}%` }}
              />
            </div>

            {analysis.categories?.[0]?.explanation && (
              <p className="text-xs text-slate-600 mt-3">{analysis.categories[0].explanation}</p>
            )}
          </div>

          {/* 8.2 Skill Compatibility Map & 8.3 Skill Ranking */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="p-4 border border-slate-200 rounded-xl">
              <h3 className="text-sm font-bold text-[#1E293B] mb-2">Skill Compatibility Map</h3>
              <SkillRadarChart skills={analysis.skills || []} />
            </div>

            <div className="p-4 border border-slate-200 rounded-xl">
              <h3 className="text-sm font-bold text-[#1E293B] mb-3">Skill Ranking</h3>
              {(!analysis.skills || analysis.skills.length === 0) ? (
                <p className="text-sm text-slate-500">No required skills listed in this job post.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {analysis.skills.map((skill) => (
                    <div key={skill.name} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-[#1E293B] text-xs font-bold flex items-center justify-center shrink-0">
                          {skill.rank}
                        </span>
                        <span className="font-medium text-[#1E293B] truncate">{skill.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-[#1E293B]">
                          {skill.score === null ? 'N/A' : `${skill.score}%`}
                        </span>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${STATUS_BADGE[skill.status] || STATUS_BADGE.UNKNOWN}`}>
                          {STATUS_LABEL[skill.status] || skill.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 8.4 Strengths & Missing Skills */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 border border-emerald-200 bg-emerald-50/40 rounded-xl">
              <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Your Strengths
              </h3>
              {analysis.strengths?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {analysis.strengths.map((s) => (
                    <span key={s} className="px-2.5 py-1 text-xs font-medium bg-emerald-100 text-emerald-800 rounded-md">
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No strong skill matches identified yet.</p>
              )}
            </div>

            <div className="p-4 border border-orange-200 bg-orange-50/40 rounded-xl">
              <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-orange-500" />
                Skills to Improve
              </h3>
              {analysis.missingSkills?.length > 0 ? (
                <div className="flex flex-wrap gap-2 mb-3">
                  {analysis.missingSkills.map((s) => (
                    <span key={s} className="px-2.5 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded-md">
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 mb-2">All listed skills are covered!</p>
              )}
              {analysis.recommendations?.length > 0 && (
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                  {analysis.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default CompatibilityAnalysisPanel;
