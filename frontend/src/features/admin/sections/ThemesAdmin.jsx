import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import StaffHead from '../components/StaffHead'
import ThemedSelect from '../components/ThemedSelect'
import { SEASONS, getSeason } from '@/shared/data/seasons'
import { defaultConfig, getConfig, hasErrors, publishConfig, resolveSeason, unpublishConfig, validateSchedule } from '@/shared/utils/seasonConfig'
import { useToast } from '@/shared/context/ToastContext'
import { useSeason } from '@/shared/context/SeasonContext'

const OPTIONS = SEASONS.map((s) => ({ id: s.id, label: `${s.emoji} ${s.label}` }))

const describe = (c) => (c.mode === 'manual' ? getSeason(c.manual).label : 'by the calendar')
const windowText = (r) => `${getSeason(r.season).label} ${r.start} to ${r.end}`
/** What to write in Activity: the old and the new value of everything that is different. */
function changes(old, next) {
  const before = old.schedule.map(windowText), after = next.schedule.map(windowText)
  const gone = before.filter((w) => !after.includes(w)), added = after.filter((w) => !before.includes(w))
  return [
    ['Theme', describe(old), describe(next)],
    ['Theme calendar', gone.join(', ') || 'nothing', added.join(', ') || 'nothing'],
    ['Theme on other days', getSeason(old.fallback).label, getSeason(next.fallback).label],
  ].filter(([, a, b]) => a !== b).map(([what, a, b]) => `${what} ${a.slice(0, 220)} → ${b.slice(0, 220)}`)
}

function Swatch({ s }) {
  return <span className="theme-swatch" aria-hidden="true">{s.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>
}

/** Admin > Themes: the admin decides the site theme (one fixed theme, or a calendar schedule). Visitors cannot change it. */
export default function ThemesAdmin({ log }) {
  const uid = useId()
  const { show } = useToast()
  const { live, previewing, preview } = useSeason()
  const [cfg, setCfg] = useState(getConfig)
  const [picked, setPicked] = useState(cfg.manual)
  const [rows, setRows] = useState(cfg.schedule)
  const [fallback, setFallback] = useState(cfg.fallback)
  const [errs, setErrs] = useState(() => rows.map(() => ({})))
  const [mode, setMode] = useState(cfg.mode)
  useEffect(() => { setCfg(getConfig()) }, [live])

  const commit = async (next, message) => {
    try { await publishConfig(next) } catch (e) { show({ message: e.message }); return }
    changes(cfg, next).forEach(log); preview(null); setCfg(next); show({ message })
  }
  const liveNow = resolveSeason(cfg, new Date())
  const applyManual = () => commit({ ...cfg, mode: 'manual', manual: picked }, `Theme set to ${getSeason(picked).label} (manual)`)
  const saveSchedule = () => {
    const e = validateSchedule(rows)
    setErrs(e)
    if (hasErrors(e)) { show({ message: 'Fix the highlighted dates first.' }); return }
    commit({ ...cfg, mode: 'auto', schedule: rows.map((r) => ({ season: r.season, start: r.start.trim(), end: r.end.trim() })), fallback }, 'Theme schedule saved (auto by calendar)')
  }
  const reset = async () => {
    try { await unpublishConfig() } catch (e) { show({ message: e.message }); return }
    preview(null); const d = defaultConfig(); setCfg(d); setRows(d.schedule); setFallback(d.fallback); setMode('auto'); setPicked(d.manual); setErrs(d.schedule.map(() => ({})))
    log('Theme settings reset to defaults'); show({ message: 'Theme settings reset to defaults.' })
  }
  const setRow = (i, patch) => { setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r))); setErrs((es) => es.map((e, k) => (k === i ? {} : e))) }

  return (
    <div className="themes-admin">
      <StaffHead id="themes" />
      <div className="panel mb-3">
        <p className="mb-1"><strong>Live now:</strong> {getSeason(liveNow).emoji} {getSeason(liveNow).label} <span className="text-soft">({cfg.mode === 'manual' ? 'set manually' : 'auto, by the calendar'})</span></p>
        <p className="small text-soft mb-3">Visitors cannot change the theme; only admins can. Your choice is saved on the server; open pages pick it up within a minute.</p>
        <div role="radiogroup" aria-label="Theme mode" className="d-flex flex-wrap gap-2">
          {[['auto', 'Auto (by calendar)'], ['manual', 'Manual (pick one)']].map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={mode === id} className="chip" data-active={mode === id} onClick={() => { setMode(id); preview(null) }}>{label}</button>
          ))}
        </div>
      </div>

      {previewing && (
        <div className="panel mb-3 preview-bar" role="status">
          <span><strong>Previewing {getSeason(previewing).emoji} {getSeason(previewing).label}.</strong> Only you can see this, in this tab. Visitors still see {getSeason(liveNow).label}.</span>
          <span className="d-flex gap-2 flex-wrap">
            {mode === 'manual' && <button type="button" className="btn btn-scoop btn-sm" onClick={applyManual}>Apply to the site</button>}
            <Link to="/" className="btn btn-outline-scoop btn-sm">See it on the shop</Link>
            <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => preview(null)}>Stop preview</button>
          </span>
        </div>
      )}

      {mode === 'manual' && (
        <div className="panel">
          <h2 className="h5">Pick a theme</h2>
          <div className="theme-grid" role="radiogroup" aria-label="Themes">
            {SEASONS.map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={picked === s.id} className="theme-card" data-active={picked === s.id} onClick={() => { setPicked(s.id); preview(s.id === liveNow && cfg.mode === 'manual' ? null : s.id) }}>
                <span className="theme-emoji" aria-hidden="true">{s.emoji}</span>
                <strong>{s.label}</strong>
                <Swatch s={s} />
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-scoop mt-3" onClick={applyManual}>Apply {getSeason(picked).label} to the site</button>
          {cfg.mode === 'manual' && cfg.manual === picked && <span className="small text-soft ms-3">This theme is live.</span>}
        </div>
      )}

      {mode === 'auto' && (
        <div className="panel">
          <h2 className="h5">Calendar schedule</h2>
          <p className="small text-soft">Use Preview on a row to try that theme first. Each row is a window that repeats every year (MM-DD). Windows can run over New Year (12-20 to 01-05) and must not overlap. Festival dates move each year, so adjust them when needed.</p>
          <div className="table-responsive">
            <table className="table admin-table at-dates align-middle mb-2">
              <caption className="visually-hidden">Theme schedule</caption>
              <thead><tr><th scope="col" style={{ minWidth: 190 }}>Theme</th><th scope="col">From (MM-DD)</th><th scope="col">To (MM-DD)</th><th scope="col"><span className="visually-hidden">Preview or remove</span></th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td data-label="Theme"><ThemedSelect id={`${uid}-t${i}`} labelledBy={`${uid}-tl${i}`} value={r.season} options={OPTIONS} onChange={(v) => setRow(i, { season: v })} /><span className="visually-hidden" id={`${uid}-tl${i}`}>Theme for row {i + 1}</span></td>
                    <td data-label="From (MM-DD)">
                      <input id={`${uid}-s${i}`} className={`form-control ${errs[i]?.start ? 'is-invalid' : ''}`} value={r.start} onChange={(e) => setRow(i, { start: e.target.value })} placeholder="10-30" maxLength={5} aria-label={`Row ${i + 1} start date, MM-DD`} aria-invalid={!!errs[i]?.start} aria-describedby={errs[i]?.start ? `${uid}-se${i}` : undefined} />
                      {errs[i]?.start && <span id={`${uid}-se${i}`} className="invalid-msg" role="alert">{errs[i].start}</span>}
                    </td>
                    <td data-label="To (MM-DD)">
                      <input id={`${uid}-e${i}`} className={`form-control ${errs[i]?.end || errs[i]?.row ? 'is-invalid' : ''}`} value={r.end} onChange={(e) => setRow(i, { end: e.target.value })} placeholder="11-12" maxLength={5} aria-label={`Row ${i + 1} end date, MM-DD`} aria-invalid={!!(errs[i]?.end || errs[i]?.row)} aria-describedby={errs[i]?.end || errs[i]?.row ? `${uid}-ee${i}` : undefined} />
                      {(errs[i]?.end || errs[i]?.row) && <span id={`${uid}-ee${i}`} className="invalid-msg" role="alert">{errs[i].end || errs[i].row}</span>}
                    </td>
                    <td className="text-nowrap"><button type="button" className="btn btn-outline-scoop btn-sm me-1" onClick={() => preview(previewing === r.season ? null : r.season)} aria-pressed={previewing === r.season} aria-label={`Preview ${getSeason(r.season).label}`}>Preview</button><button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => { setRows((rs) => rs.filter((_, k) => k !== i)); setErrs((es) => es.filter((_, k) => k !== i)) }} aria-label={`Remove row ${i + 1}`}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
            <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => { setRows((rs) => [...rs, { season: 'classic', start: '01-01', end: '01-01' }]); setErrs((es) => [...es, {}]) }}>Add a window</button>
            <span className="d-flex align-items-center gap-2"><span id={`${uid}-fb`} className="fw-semibold">On days with no window:</span><span style={{ minWidth: 190 }}><ThemedSelect id={`${uid}-fbs`} labelledBy={`${uid}-fb`} value={fallback} options={OPTIONS} onChange={setFallback} /></span></span>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-scoop" onClick={saveSchedule}>Save schedule</button>
            <button type="button" className="btn btn-outline-scoop" onClick={reset}>Reset to defaults</button>
          </div>
        </div>
      )}
    </div>
  )
}
