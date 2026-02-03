'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

interface ImportLog {
  _id: string;
  fileName: string;
  timestamp: string;
  totalFetched: number;
  totalImported: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  status: string;
}

interface ListResponse {
  items: ImportLog[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const API_BASE_RAW = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';
const API_BASE = API_BASE_RAW.replace(/\/+$/, '');

export default function HomePage() {
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [fileName, setFileName] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [status, setStatus] = useState('');

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (fileName.trim()) {
      params.set('fileName', fileName.trim());
    }
    if (fromDate) {
      params.set('from', fromDate);
    }
    if (toDate) {
      params.set('to', toDate);
    }
    if (status) {
      params.set('status', status);
    }
    return params.toString();
  }, [page, limit, fileName, fromDate, toDate, status]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}/api/import-logs?${queryString}`);
      if (!response.ok) {
        throw new Error(`Failed to load: ${response.status}`);
      }
      const payload = (await response.json()) as ListResponse;
      setData(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const totalPages = data?.totalPages ?? 1;

  return (
    <main className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">Job Import Admin</p>
          <h1>Import History</h1>
          <p className="subtitle">
            Track hourly ingestion runs, new vs. updated jobs, and failures in real time.
          </p>
        </div>
        <button className="ghost" onClick={fetchLogs} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </section>

      <section className="panel">
        <div className="filters">
          <div className="field">
            <label>Feed URL contains</label>
            <input
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
              placeholder="jobicy.com"
            />
          </div>
          <div className="field">
            <label>From</label>
            <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </div>
          <div className="field">
            <label>To</label>
            <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All</option>
              <option value="running">Running</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div className="field">
            <label>Rows</label>
            <select value={limit} onChange={(event) => setLimit(Number(event.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>File Name (URL)</th>
                <th>Timestamp</th>
                <th>Total</th>
                <th>New</th>
                <th>Updated</th>
                <th>Failed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.items?.length ? (
                data.items.map((log) => (
                  <tr key={log._id}>
                    <td className="mono">{log.fileName}</td>
                    <td>{new Date(log.timestamp).toLocaleString()}</td>
                    <td>{log.totalFetched}</td>
                    <td className="accent">{log.newJobs}</td>
                    <td>{log.updatedJobs}</td>
                    <td className={log.failedJobs ? 'danger' : ''}>{log.failedJobs}</td>
                    <td>
                      <span className={`status ${log.status}`}>{log.status}</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="empty">
                    {loading ? 'Loading...' : 'No import runs yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <button className="ghost" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
            Previous
          </button>
          <div className="page-meta">
            Page {page} of {totalPages}
          </div>
          <button
            className="ghost"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      </section>
    </main>
  );
}
