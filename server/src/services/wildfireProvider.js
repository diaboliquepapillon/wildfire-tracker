import axios from 'axios';

const getProvider = () => (process.env.DATA_PROVIDER || 'eonet').toLowerCase();

const fetchFromEonet = async () => {
  const response = await axios.get('https://eonet.gsfc.nasa.gov/api/v3/events', {
    params: {
      category: 'wildfires',
      status: 'open',
      limit: 500,
    },
    timeout: 15000,
  });

  return { provider: 'eonet', payload: response.data };
};

const fetchFromFirms = async ({ source, days }) => {
  const apiKey = process.env.NASA_FIRMS_API_KEY;
  const country = process.env.FIRMS_COUNTRY || 'USA';
  if (!apiKey) {
    throw new Error('NASA_FIRMS_API_KEY is required when DATA_PROVIDER=firms');
  }

  const selectedSource = source || process.env.FIRMS_SOURCE || 'viirs_noaa20_nrt';
  const url = `https://firms.modaps.eosdis.nasa.gov/api/country/csv/${apiKey}/${selectedSource}/${country}/${days}`;

  const response = await axios.get(url, { timeout: 20000, responseType: 'text' });
  return { provider: 'firms', payload: response.data };
};

export const fetchWildfires = async ({ source, days }) => {
  const provider = getProvider();
  if (provider === 'firms') {
    return fetchFromFirms({ source, days });
  }
  return fetchFromEonet();
};
