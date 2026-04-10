const parseCsv = (csvText) => {
  if (!csvText || typeof csvText !== 'string') return [];
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length <= 1) return [];

  const parseCsvLine = (line) => {
    const values = [];
    let value = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          value += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(value.trim());
        value = '';
      } else {
        value += char;
      }
    }
    values.push(value.trim());
    return values;
  };

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return headers.reduce((acc, header, index) => {
      acc[header] = values[index]?.trim() ?? '';
      return acc;
    }, {});
  });
};

const normalizeFirms = (payload) => {
  const rows = typeof payload === 'string' ? parseCsv(payload) : [];

  return rows
    .map((r, index) => {
      const lat = Number(r.latitude);
      const lng = Number(r.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

      const acqDate = r.acq_date || '';
      const acqTime = String(r.acq_time || '0000').padStart(4, '0');
      const observedAt = `${acqDate}T${acqTime.slice(0, 2)}:${acqTime.slice(2, 4)}:00Z`;
      const intensity = Number(r.bright_ti4 || r.brightness || 0);

      return {
        id: `${r.latitude}-${r.longitude}-${r.acq_date}-${r.acq_time}-${index}`,
        lat,
        lng,
        observedAt,
        intensity,
        confidence: r.confidence || null,
        source: r.satellite || 'FIRMS',
        country: r.country_id || 'Unknown',
        region: r.state || r.county || 'Unknown',
        instrument: r.instrument || null,
      };
    })
    .filter(Boolean);
};

const normalizeEonet = (payload) => {
  const events = payload?.events || [];

  return events.flatMap((event) => {
    const geometries = event.geometry || [];

    return geometries
      .map((g, index) => {
        const [lng, lat] = g.coordinates || [];
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

        return {
          id: `${event.id}-${index}`,
          lat,
          lng,
          observedAt: g.date || event.closed || new Date().toISOString(),
          intensity: 30,
          confidence: 'n/a',
          source: 'EONET',
          country: event.sources?.[0]?.id || 'Global',
          region: event.title || 'Wildfire',
          instrument: g.magnitudeValue ? String(g.magnitudeValue) : null,
        };
      })
      .filter(Boolean);
  });
};

export const normalizeRecords = ({ provider, payload }) => {
  if (provider === 'firms') return normalizeFirms(payload);
  return normalizeEonet(payload);
};
