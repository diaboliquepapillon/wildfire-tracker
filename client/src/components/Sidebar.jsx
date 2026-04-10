import { format } from 'date-fns';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const bucketIntensity = (value) => {
  if (value >= 360) return 'Critical';
  if (value >= 330) return 'High';
  if (value >= 300) return 'Moderate';
  return 'Low';
};

export default function Sidebar({ fires, lastUpdated }) {
  const total = fires.length;
  const critical = fires.filter((f) => f.intensity >= 360).length;
  const alerts = fires
    .filter((f) => f.intensity >= 360)
    .sort((a, b) => (b.intensity ?? 0) - (a.intensity ?? 0))
    .slice(0, 4);

  const topRegions = Object.entries(
    fires.reduce((acc, fire) => {
      const k = fire.region || 'Unknown';
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const chartData = Object.entries(
    fires.reduce((acc, fire) => {
      const key = bucketIntensity(fire.intensity ?? 0);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  return (
    <aside className="sidebar">
      <div className="panel">
        <h2>Wildfire Dashboard</h2>
        <p className="muted">Live incident monitoring and geospatial risk overview.</p>
      </div>

      <div className="stats-grid">
        <article className="panel stat">
          <span>Total fires</span>
          <strong>{total}</strong>
        </article>
        <article className="panel stat">
          <span>Critical hotspots</span>
          <strong>{critical}</strong>
        </article>
      </div>

      <div className="panel chart-panel">
        <h3>Intensity distribution</h3>
        <ResponsiveContainer width="100%" height={170}>
          <BarChart data={chartData}>
            <XAxis dataKey="name" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip />
            <Bar dataKey="value" fill="#f97316" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="panel">
        <h3>High-risk areas</h3>
        <ul className="region-list">
          {topRegions.map(([region, count]) => (
            <li key={region}>
              <span>{region}</span>
              <strong>{count}</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel">
        <h3>Alerts</h3>
        <ul className="region-list alerts">
          {alerts.length === 0 && <li>No active critical alerts.</li>}
          {alerts.map((fire) => (
            <li key={fire.id}>
              <span>{fire.region}</span>
              <strong>{Math.round(fire.intensity ?? 0)}</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel muted small">
        Last update: {lastUpdated ? format(lastUpdated, 'PPpp') : '—'}
      </div>
    </aside>
  );
}
