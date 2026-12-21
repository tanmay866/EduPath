import { useState, useEffect } from 'react';
import { API_BASE } from '../../config';
import { useNavigate } from 'react-router-dom';
import {
  LearnerShell, Card, CardHeader, CardFooterNote, Button, Field, Empty,
  InlineMessage, MicroLabel, LabelledBar, OrdinalRow, Loading,
} from '../../design';
import { DocumentHeading, ResumeUpload } from './DocumentTools';
import { ListChecks, ScanText, FileDown } from 'lucide-react';

/**
 * Spec §7 Resume & ATS — the ATS half.
 *
 * `1.5fr 1fr`, align-items start. Left: a score card split `200px 1fr` — a
 * mono label, a mono 56px figure and a 13.5px text-3 note in the left cell,
 * four labelled bars in the right. Then the fix list: a header strip counting
 * what remains beside a quiet clay "Mark all done", rows of mono clay ordinal
 * plus title and detail, and a right button showing the point value in clay
 * outline that turns green outline DONE.
 *
 * The scorer measures each of the four dimensions and names the terms that are
 * actually missing, so both come from the response rather than being invented
 * here. The buttons mark a fix as handled by you — EduPath reads your document,
 * it does not edit it — which is what the footer note says.
 */

/** Bars read green at 70 and above, clay below 40, navy in between. */
const barTone = (value) => (value >= 70 ? 'green' : value < 40 ? 'clay' : 'navy');

const VALID_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
];

const ATSAnalyzer = () => {
  const navigate = useNavigate();
  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  const [generatingReport, setGeneratingReport] = useState(false);
  // Which fixes the user has ticked off. Reset with every new analysis.
  const [applied, setApplied] = useState([]);
  const [restoring, setRestoring] = useState(true);
  // When the result on screen came from a previous visit rather than a run
  // just now — worth saying, so a stale score is not read as a fresh one.
  const [restoredAt, setRestoredAt] = useState(null);

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) { navigate('/signin'); return; }

    // The analysis used to live only in this component's state, so a refresh
    // discarded the upload, the wait and the result — and the download with
    // them, since the report is built from what the page is holding.
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/ats/latest`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json();
        if (cancelled || !res.ok || !body?.data) return;
        setResults(body.data);
        setApplied(body.data.appliedFixes || []);
        setRestoredAt(body.data.createdAt || null);
      } catch {
        // A restore that fails leaves the empty form, which is where the
        // learner would have been anyway.
      } finally {
        if (!cancelled) setRestoring(false);
      }
    })();

    return () => { cancelled = true; };
  }, [navigate]);

  const selectResume = file => {
    if (!VALID_TYPES.includes(file.type) || file.size > 10 * 1024 * 1024) {
      setResumeFile(null);
      setError('Choose a PDF, DOC or DOCX file up to 10 MB.');
      return;
    }
    setResumeFile(file);
    setError('');
  };

  const handleAnalyze = async (e) => {
    e?.preventDefault();

    if (!resumeFile || !jobDescription.trim()) {
      setError('Please upload a resume and enter job description');
      return;
    }

    setAnalyzing(true);
    setRestoredAt(null);
    setError('');
    setResults(null);
    setApplied([]);

    try {
      const token = sessionStorage.getItem('token');
      if (!token) throw new Error('Please login to use this feature');

      const formData = new FormData();
      formData.append('resume', resumeFile);
      formData.append('jobDescription', jobDescription);

      const response = await fetch(`${API_BASE}/ats/analyze`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Analysis failed');

      setResults(data.data);
      requestAnimationFrame(() => document.getElementById('ats-report')?.focus());
      setRestoredAt(null);
    } catch (err) {
      console.error('Analysis error:', err);
      setError(err.message || 'Failed to analyze resume. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    setRestoredAt(null);
    setResults(null);
    setApplied([]);
    setResumeFile(null);
    setJobDescription('');
    setError('');
  };

  const downloadReport = async () => {
    if (!results) {
      setError('No analysis results available to generate report');
      return;
    }

    setGeneratingReport(true);
    setError('');

    try {
      const token = sessionStorage.getItem('token');
      if (!token) throw new Error('Please login to download reports');

      const response = await fetch(`${API_BASE}/ats/generate-report`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysisData: results }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate report');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'ATS-Analysis-Report.pdf';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) filename = filenameMatch[1];
      }

      link.download = filename;
      document.body.appendChild(link);
      link.click();

      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
    } catch (err) {
      console.error('Report download error:', err);
      setError(err.message || 'Failed to download report. Please try again.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const score = results ? Math.round(results.score || 0) : 0;
  const scoreTone = score >= 60 ? 'var(--color-green)' : score >= 40 ? 'var(--color-amber)' : 'var(--color-clay)';

  // A dimension the scorer could not measure is left out rather than drawn at
  // zero, which would read as a failing grade for something it never checked.
  const dimensions = (results?.dimensions || []).filter((d) => typeof d.score === 'number');
  const fixes = results?.fixes || [];
  const remaining = fixes.filter((fix) => !applied.includes(fix.id));
  const pointsLeft = remaining.reduce((sum, fix) => sum + (fix.points || 0), 0);
  /**
   * Tick fixes off, and remember it.
   *
   * The checklist was page state, so it forgot what had been ticked on every
   * refresh — a checklist that does that is worse than no checkbox at all.
   * The write is fire-and-forget: the tick is already on screen, and a failed
   * save should not undo something the learner just did.
   */
  const persistApplied = (next) => {
    setApplied(next);
    const id = results?._id || results?.analysisId;
    if (!id) return;
    const token = sessionStorage.getItem('token');
    fetch(`${API_BASE}/ats/${id}/applied`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ appliedFixes: next }),
    }).catch(() => {});
  };

  const markAllDone = () => persistApplied(fixes.map((fix) => fix.id));

  return (
    <LearnerShell heading={<DocumentHeading title={'ATS check'}>
      Compare your resume with a job posting. See which details an applicant tracking system (ATS) may miss.
    </DocumentHeading>}>

      <div className="docs-ats" data-empty={!results}>
        <div id="ats-report" className="ats-report stack" tabIndex={-1}>
          <Card>
            <CardHeader
              label={
                restoredAt
                  // A score from a previous visit is not a score from just
                  // now, and reading one as the other is how someone thinks a
                  // resume they have since edited already improved.
                  ? `Match score · from ${new Date(restoredAt).toLocaleDateString('en-GB', {
                      day: '2-digit', month: 'short',
                    })}`
                  : results ? 'Match score' : 'What the check covers'
              }
              right={
                results && (
                  <Button variant="quiet" onClick={resetAnalysis}>Start over</Button>
                )
              }
            />

            {restoring && !results ? (
              // Without this the empty form paints first and the restored
              // score pops in behind it, which reads as the page changing its
              // mind about whether you have analysed anything.
              <Loading label="Loading your last analysis" />
            ) : results ? (
              <div className="stack-sm" style={{ display: 'grid', gridTemplateColumns: '200px 1fr' }}>
                <div style={{ padding: '26px 22px', borderRight: '1px solid var(--color-line)' }}>
                  <div className="docs-score" style={{ '--value': score + '%', '--tone': scoreTone }}>
                    {score}%
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--color-text-3)', margin: '10px 0 0', lineHeight: 1.5 }}>
                    {results.status || 'Analysed'}
                  </p>
                </div>

                <div style={{ padding: '26px 22px' }}>
                  {dimensions.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {dimensions.map((d) => (
                        <LabelledBar
                          key={d.key}
                          label={d.label}
                          value={d.score}
                          display={`${Math.round(d.score)}%`}
                          max={100}
                          tone={barTone(d.score)}
                        />
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize: 15, color: 'var(--color-text-2)', lineHeight: 1.6, margin: 0 }}>
                      {results.message}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <ul className="docs-guide">
                {[
                  [ScanText, 'Job match', 'See how your wording and skills compare with the posting.'],
                  [ListChecks, 'Suggested edits', 'Work through the recommendations and check off the changes you make.'],
                  [FileDown, 'Downloadable report', 'Save the results, then run a fresh check after editing your resume.'],
                ].map(([Icon, title, hint]) => (
                  <li key={title}><Icon size={20} /><div><strong>{title}</strong><p className="docs-muted">{hint}</p></div></li>
                ))}
              </ul>
            )}

            {results && (
              <div style={{ padding: '18px 22px', borderTop: '1px solid var(--color-line)', display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <Button onClick={downloadReport} loading={generatingReport} loadingLabel="Generating…">
                  Download report
                </Button>
                <Button variant="secondary" onClick={resetAnalysis}>Analyse another</Button>
              </div>
            )}
          </Card>

          {results && (
            <Card>
              <CardHeader
                label={
                  remaining.length === 0
                    ? 'Nothing outstanding'
                    : `${remaining.length} fix${remaining.length === 1 ? '' : 'es'} left`
                }
                right={
                  remaining.length > 0 && (
                    <Button variant="quietClay" onClick={markAllDone}>Mark all done</Button>
                  )
                }
              />

              {fixes.length === 0 ? (
                <Empty>
                  No specific edits were suggested. Review the wording and contact details before applying.
                </Empty>
              ) : (
                <>
                  {fixes.map((fix, i) => {
                    const done = applied.includes(fix.id);
                    return (
                      <div
                        key={fix.id}
                        style={{
                          padding: '16px 20px',
                          borderBottom: i === fixes.length - 1 ? 'none' : '1px solid var(--color-line-soft)',
                          background: done ? 'var(--color-surface-active)' : 'transparent',
                          transition: 'background-color 120ms ease',
                        }}
                      >
                        <OrdinalRow
                          ordinal={String(i + 1).padStart(2, '0')}
                          right={
                            <button
                              type="button"
                              onClick={() => !done && persistApplied([...applied, fix.id])}
                              style={{
                                flexShrink: 0,
                                fontFamily: 'var(--font-mono)',
                                fontSize: 14,
                                padding: '6px 10px',
                                borderRadius: 7,
                                background: 'transparent',
                                border: `1px solid ${done ? 'var(--color-green)' : 'var(--color-clay)'}`,
                                color: done ? 'var(--color-green)' : 'var(--color-clay)',
                                cursor: done ? 'default' : 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {done ? 'Done' : fix.points > 0 ? `+${fix.points} pts` : 'Note'}
                            </button>
                          }
                        >
                          <div
                            style={{
                              fontSize: 15.5,
                              fontWeight: 500,
                              color: done ? 'var(--color-text-4)' : 'var(--color-ink)',
                              textDecoration: done ? 'line-through' : 'none',
                            }}
                          >
                            {fix.title}
                          </div>
                          <p style={{ fontSize: 14, color: 'var(--color-text-3)', margin: '4px 0 0', lineHeight: 1.5 }}>
                            {fix.detail}
                          </p>

                          {/* The scorer quotes back the user's own sentences, so
                              the advice points at something they can find. */}
                          {fix.examples?.length > 0 && !done && (
                            <div style={{ marginTop: 10, borderLeft: '1px solid var(--color-line)', paddingLeft: 12 }}>
                              {fix.examples.map((example) => (
                                <p
                                  key={example}
                                  style={{ fontSize: 14, color: 'var(--color-text-4)', margin: '4px 0', lineHeight: 1.5 }}
                                >
                                  {example}
                                </p>
                              ))}
                            </div>
                          )}
                        </OrdinalRow>
                      </div>
                    );
                  })}

                  <CardFooterNote>
                    {pointsLeft > 0
                      ? `Worth about ${pointsLeft} points if you do all of them. These are edits to make in your own document — EduPath reads it, it does not rewrite it.`
                      : 'These are edits to make in your own document — EduPath reads it, it does not rewrite it.'}
                  </CardFooterNote>
                </>
              )}
            </Card>
          )}
        </div>

        {/* Right column — the two inputs. */}
        <Card>
          <CardHeader label={results ? "Run another check" : "Compare your documents"} />

          <form onSubmit={handleAnalyze}>
            <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <MicroLabel size={11} style={{ display: 'block', marginBottom: 8 }}>
                  1. Upload your resume
                </MicroLabel>

                <ResumeUpload file={resumeFile} onSelect={selectResume} disabled={analyzing} />

                {resumeFile && (
                  <div style={{ marginTop: 10 }}>
                    <Button variant="quietClay" disabled={analyzing} onClick={() => setResumeFile(null)}>Remove file</Button>
                  </div>
                )}
              </div>

              <Field label="2. Job description" help="Include the job title, responsibilities and required skills.">
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  aria-label="Job description" disabled={analyzing} rows={7}
                  placeholder="Paste the complete job description here"
                  style={{
                    width: '100%',
                    padding: '13px 14px',
                    fontSize: 15,
                    fontFamily: 'var(--font-sans)',
                    lineHeight: 1.55,
                    color: 'var(--color-ink)',
                    background: '#fff',
                    border: '1px solid var(--color-line-input)',
                    borderRadius: 8,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </Field>

              {error && <InlineMessage tone="error">{error}</InlineMessage>}
            </div>

            <div style={{ padding: '18px 24px', borderTop: '1px solid var(--color-line)' }}>
              <Button
                type="submit"
                fullWidth
                loading={analyzing}
                loadingLabel="Analysing…"
                disabled={restoring || !resumeFile || !jobDescription.trim()}
              >
                Analyse resume
              </Button>
            </div>
          </form>

          <CardFooterNote>The score estimates document fit. Hiring decisions depend on more than this score.</CardFooterNote>
        </Card>
      </div>
    </LearnerShell>
  );
};

export default ATSAnalyzer;
