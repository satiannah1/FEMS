import { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import { downloadReport } from '../api';
import './ReportDownload.css';

const PERIODS = [
  { value: 'daily', label: 'Daily' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

/**
 * Top-bar report download control — available to all roles (data scoped server-side).
 */
export default function ReportDownload() {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState('daily');
  const [loading, setLoading] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const handleDownload = async (format) => {
    setLoading(format);
    try {
      await downloadReport(format, period);
      toast.success(`${format.toUpperCase()} report downloaded`);
      setOpen(false);
    } catch (err) {
      toast.error(err.message || 'Download failed');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="report-download" ref={ref}>
      <button
        type="button"
        className="report-download-btn"
        onClick={() => setOpen(!open)}
        title="Download real-time reports"
      >
        📥 Reports
      </button>
      {open && (
        <div className="report-download-menu">
          <p className="report-download-title">Real-time export</p>
          <p className="report-download-hint">
            Stock, inspections, expired units &amp; maintenance history
          </p>
          <label className="report-download-label">
            Period
            <select
              className="form-control"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </label>
          <div className="report-download-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!!loading}
              onClick={() => handleDownload('pdf')}
            >
              {loading === 'pdf' ? '…' : '📄 PDF'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!!loading}
              onClick={() => handleDownload('csv')}
            >
              {loading === 'csv' ? '…' : '📊 CSV'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
