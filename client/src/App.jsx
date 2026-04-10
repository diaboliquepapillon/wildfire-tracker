import { useEffect, useMemo, useState } from 'react';
import { fetchFires } from './api/firesApi';
import Filters from './components/Filters';
import FireMap from './components/FireMap';
import Sidebar from './components/Sidebar';
import { useDebouncedValue } from './hooks/useDebouncedValue';

const initialFilters = {
  region: '',
  minIntensity: '',
  startDate: '',
  endDate: '',
  days: '3',
};

function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [fires, setFires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [maxAgeHours, setMaxAgeHours] = useState(72);
  const [showHeatLayer, setShowHeatLayer] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  const debouncedFilters = useDebouncedValue(filters, 500);

  const query = useMemo(
    () => ({
      page: 1,
      pageSize: 800,
      days: Number(debouncedFilters.days),
      ...(debouncedFilters.region ? { region: debouncedFilters.region } : {}),
      ...(debouncedFilters.minIntensity
        ? { minIntensity: Number(debouncedFilters.minIntensity) }
        : {}),
      ...(debouncedFilters.startDate ? { startDate: debouncedFilters.startDate } : {}),
      ...(debouncedFilters.endDate ? { endDate: debouncedFilters.endDate } : {}),
    }),
    [debouncedFilters]
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetchFires(query);
        if (!mounted) return;
        setFires(response.data || []);
        setLastUpdated(new Date());
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Unable to load wildfire data.');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    run();
    const timer = setInterval(run, 1000 * 60 * 5);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [query]);

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const displayedFires = useMemo(() => {
    const now = Date.now();
    const maxAgeMs = maxAgeHours * 60 * 60 * 1000;
    return fires.filter((fire) => {
      const ts = new Date(fire.observedAt).getTime();
      return Number.isFinite(ts) && now - ts <= maxAgeMs;
    });
  }, [fires, maxAgeHours]);

  const regionSuggestions = useMemo(() => {
    const set = new Set();
    for (const fire of fires) {
      if (fire.region) set.add(fire.region);
      if (fire.country) set.add(fire.country);
      if (set.size >= 100) break;
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [fires]);

  return (
    <div className="layout">
      <Sidebar fires={displayedFires} lastUpdated={lastUpdated} />
      <main className="content">
        <Filters
          filters={filters}
          onChange={setFilter}
          onReset={() => setFilters(initialFilters)}
          maxAgeHours={maxAgeHours}
          onMaxAgeChange={setMaxAgeHours}
          showHeatLayer={showHeatLayer}
          onToggleHeatLayer={() => setShowHeatLayer((v) => !v)}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((v) => !v)}
          regionSuggestions={regionSuggestions}
        />

        {loading && <div className="panel status">Loading wildfire feed...</div>}
        {error && !loading && <div className="panel status error">{error}</div>}
        {!loading && !error && <FireMap fires={displayedFires} showHeatLayer={showHeatLayer} />}
      </main>
    </div>
  );
}

export default App;
