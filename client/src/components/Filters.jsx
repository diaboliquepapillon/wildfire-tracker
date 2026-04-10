export default function Filters({
  filters,
  onChange,
  onReset,
  maxAgeHours,
  onMaxAgeChange,
  showHeatLayer,
  onToggleHeatLayer,
  darkMode,
  onToggleDarkMode,
  regionSuggestions,
}) {
  return (
    <section className="panel filters">
      <h3>Filters</h3>
      <label>
        Region
        <input
          value={filters.region}
          onChange={(e) => onChange('region', e.target.value)}
          placeholder="e.g. California"
          list="region-suggestions"
        />
        <datalist id="region-suggestions">
          {regionSuggestions.map((entry) => (
            <option key={entry} value={entry} />
          ))}
        </datalist>
      </label>

      <label>
        Min intensity
        <input
          type="number"
          value={filters.minIntensity}
          onChange={(e) => onChange('minIntensity', e.target.value)}
          placeholder="e.g. 330"
        />
      </label>

      <label>
        Start date
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => onChange('startDate', e.target.value)}
        />
      </label>

      <label>
        End date
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => onChange('endDate', e.target.value)}
        />
      </label>

      <label>
        Lookback days
        <select value={filters.days} onChange={(e) => onChange('days', e.target.value)}>
          {[1, 2, 3, 5, 7].map((d) => (
            <option key={d} value={d}>
              {d} day{d > 1 ? 's' : ''}
            </option>
          ))}
        </select>
      </label>

      <label>
        Time window: {maxAgeHours}h
        <input
          type="range"
          min="6"
          max="168"
          step="6"
          value={maxAgeHours}
          onChange={(e) => onMaxAgeChange(Number(e.target.value))}
        />
      </label>

      <label className="check-control">
        <input type="checkbox" checked={showHeatLayer} onChange={onToggleHeatLayer} />
        <span>Heat layer</span>
      </label>

      <label className="check-control">
        <input type="checkbox" checked={darkMode} onChange={onToggleDarkMode} />
        <span>Dark mode</span>
      </label>

      <button className="btn" onClick={onReset} type="button">
        Reset filters
      </button>
    </section>
  );
}
