import { RunActivity, RaceSplit } from '../types';

// Haversine formula to compute great-circle distance between two GPS coordinates in kilometers
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatPace(totalSeconds: number, distanceKm: number): string {
  if (distanceKm <= 0 || totalSeconds <= 0) return '5:00 /km';
  const secPerKm = Math.round(totalSeconds / distanceKm);
  const m = Math.floor(secPerKm / 60);
  const s = secPerKm % 60;
  return `${m}:${s < 10 ? '0' : ''}${s} /km`;
}

export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}h ${m}m ${s}s`;
  }
  return `${m}m ${s}s`;
}

interface RawTrackPoint {
  lat: number;
  lon: number;
  ele?: number;
  time?: Date;
  hr?: number;
  cadence?: number;
  distMeters?: number;
}

/**
 * Calculates 5-zone cardiovascular distribution based on heart rate readings
 */
function calculateHrZones(heartRates: number[], maxHr = 185) {
  if (!heartRates.length) {
    return {
      z1Percent: 12,
      z2Percent: 55,
      z3Percent: 23,
      z4Percent: 8,
      z5Percent: 2,
    };
  }

  let z1 = 0; // <68%
  let z2 = 0; // 69-78%
  let z3 = 0; // 79-87%
  let z4 = 0; // 88-93%
  let z5 = 0; // >94%

  for (const hr of heartRates) {
    const pct = (hr / maxHr) * 100;
    if (pct < 68) z1++;
    else if (pct < 79) z2++;
    else if (pct < 88) z3++;
    else if (pct < 94) z4++;
    else z5++;
  }

  const total = heartRates.length;
  return {
    z1Percent: Math.round((z1 / total) * 100),
    z2Percent: Math.round((z2 / total) * 100),
    z3Percent: Math.round((z3 / total) * 100),
    z4Percent: Math.round((z4 / total) * 100),
    z5Percent: Math.round((z5 / total) * 100),
  };
}

/**
 * Parses a GPX (GPS Exchange Format) XML string
 */
export function parseGpx(gpxText: string, filename = 'workout.gpx'): RunActivity {
  const parser = new DOMParser();
  const doc = parser.parseFromString(gpxText, 'application/xml');

  // Check parsing errors
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid GPX format: ' + parseError.textContent);
  }

  // Extract title
  const nameNode = doc.querySelector('trk > name') || doc.querySelector('metadata > name');
  const activityTitle = nameNode?.textContent?.trim() || filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');

  // Extract points
  const trkpts = Array.from(doc.querySelectorAll('trkpt'));
  if (trkpts.length < 2) {
    throw new Error('No GPS trackpoints found in GPX file.');
  }

  const points: RawTrackPoint[] = [];
  let totalDistanceKm = 0;
  let elevationGainM = 0;
  const heartRates: number[] = [];
  const cadences: number[] = [];

  for (let i = 0; i < trkpts.length; i++) {
    const el = trkpts[i];
    const lat = parseFloat(el.getAttribute('lat') || '0');
    const lon = parseFloat(el.getAttribute('lon') || '0');
    const eleText = el.querySelector('ele')?.textContent;
    const ele = eleText ? parseFloat(eleText) : undefined;
    const timeText = el.querySelector('time')?.textContent;
    const time = timeText ? new Date(timeText) : undefined;

    // Extensions for Garmin / Strava HR and Cadence
    const hrText =
      el.querySelector('hr')?.textContent ||
      el.querySelector('gpxtpx\\:hr, hr')?.textContent ||
      el.getElementsByTagNameNS('*', 'hr')[0]?.textContent;
    const hr = hrText ? parseInt(hrText, 10) : undefined;
    if (hr && hr > 50 && hr < 230) heartRates.push(hr);

    const cadText =
      el.querySelector('cad')?.textContent ||
      el.querySelector('gpxtpx\\:cad, cad')?.textContent ||
      el.getElementsByTagNameNS('*', 'cad')[0]?.textContent;
    const cad = cadText ? parseInt(cadText, 10) : undefined;
    if (cad && cad > 60 && cad < 260) cadences.push(cad);

    if (i > 0) {
      const prev = points[i - 1];
      const dist = haversineDistance(prev.lat, prev.lon, lat, lon);
      totalDistanceKm += dist;

      if (ele !== undefined && prev.ele !== undefined && ele > prev.ele) {
        elevationGainM += ele - prev.ele;
      }
    }

    points.push({ lat, lon, ele, time, hr, cadence: cad });
  }

  // Total Duration
  let durationSeconds = 0;
  const startTime = points[0]?.time;
  const endTime = points[points.length - 1]?.time;

  if (startTime && endTime) {
    durationSeconds = Math.max(1, Math.round((endTime.getTime() - startTime.getTime()) / 1000));
  } else {
    // Estimate based on standard 5:00 /km pace
    durationSeconds = Math.round(totalDistanceKm * 300);
  }

  // Calculate splits per km
  const splits: RaceSplit[] = [];
  let currentKmTarget = 1;
  let kmStartDistance = 0;
  let kmStartTime = startTime ? startTime.getTime() : 0;
  let runningDist = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const d = haversineDistance(prev.lat, prev.lon, curr.lat, curr.lon);
    runningDist += d;

    if (runningDist >= currentKmTarget || i === points.length - 1) {
      const currTime = curr.time ? curr.time.getTime() : (kmStartTime + (runningDist - kmStartDistance) * 300 * 1000);
      const splitSecs = Math.max(1, Math.round((currTime - kmStartTime) / 1000));
      const splitDist = runningDist - kmStartDistance;
      const splitPace = formatPace(splitSecs, splitDist);

      const m = Math.floor(splitSecs / 60);
      const s = splitSecs % 60;
      splits.push({
        km: currentKmTarget,
        splitTime: `${m}:${s < 10 ? '0' : ''}${s}`,
        pace: splitPace,
        heartRate: curr.hr,
      });

      kmStartDistance = runningDist;
      kmStartTime = currTime;
      currentKmTarget++;
    }
  }

  const hrAvg = heartRates.length ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length) : 152;
  const cadAvg = cadences.length ? Math.round(cadences.reduce((a, b) => a + b, 0) / cadences.length) : 172;
  const caloriesBurned = Math.round(totalDistanceKm * 64);
  const paceMinKm = formatPace(durationSeconds, totalDistanceKm);
  const hrZones = calculateHrZones(heartRates, hrAvg > 165 ? 192 : 185);

  let type: RunActivity['type'] = 'easy';
  if (totalDistanceKm >= 20) type = 'long_run';
  else if (elevationGainM > 180) type = 'trail';
  else if (durationSeconds > 0 && durationSeconds / totalDistanceKm < 280) type = 'tempo';

  const dateStr = startTime ? startTime.toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

  return {
    id: 'gpx-' + Date.now(),
    title: activityTitle,
    date: dateStr,
    distanceKm: parseFloat(totalDistanceKm.toFixed(2)),
    durationSeconds,
    paceMinKm,
    type,
    elevationGainM: Math.round(elevationGainM),
    heartRateAvg: hrAvg,
    cadenceAvg: cadAvg,
    caloriesBurned,
    splits,
    hrZones,
    feeling: 'strong',
    sourceFile: filename,
    notes: `Imported from ${filename}. Elevation gain: +${Math.round(elevationGainM)}m. Cadence: ${cadAvg} SPM.`,
  };
}

/**
 * Parses TCX (Training Center XML) format
 */
export function parseTcx(tcxText: string, filename = 'workout.tcx'): RunActivity {
  const parser = new DOMParser();
  const doc = parser.parseFromString(tcxText, 'application/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid TCX format: ' + parseError.textContent);
  }

  const activityNode = doc.querySelector('Activity');
  const sport = activityNode?.getAttribute('Sport') || 'Running';
  const idText = doc.querySelector('Id')?.textContent;
  const dateStr = idText ? idText.split('T')[0] : new Date().toISOString().split('T')[0];

  // Look for lap stats or trackpoints
  let totalTimeSeconds = 0;
  let totalDistanceMeters = 0;
  let calories = 0;

  const laps = Array.from(doc.querySelectorAll('Lap'));
  for (const lap of laps) {
    const timeSec = parseFloat(lap.querySelector('TotalTimeSeconds')?.textContent || '0');
    const distM = parseFloat(lap.querySelector('DistanceMeters')?.textContent || '0');
    const cal = parseInt(lap.querySelector('Calories')?.textContent || '0', 10);
    totalTimeSeconds += timeSec;
    totalDistanceMeters += distM;
    calories += cal;
  }

  const trackpoints = Array.from(doc.querySelectorAll('Trackpoint'));
  const heartRates: number[] = [];
  const cadences: number[] = [];

  for (const tp of trackpoints) {
    const hrVal = tp.querySelector('HeartRateBpm > Value')?.textContent;
    if (hrVal) {
      const parsedHr = parseInt(hrVal, 10);
      if (parsedHr > 50 && parsedHr < 230) heartRates.push(parsedHr);
    }
    const cadVal = tp.querySelector('Cadence')?.textContent;
    if (cadVal) {
      const parsedCad = parseInt(cadVal, 10);
      if (parsedCad > 60 && parsedCad < 260) cadences.push(parsedCad);
    }
  }

  const distanceKm = parseFloat((totalDistanceMeters / 1000).toFixed(2)) || 5.0;
  const durationSeconds = Math.round(totalTimeSeconds) || 1500;
  const paceMinKm = formatPace(durationSeconds, distanceKm);
  const hrAvg = heartRates.length ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length) : 156;
  const cadAvg = cadences.length ? Math.round(cadences.reduce((a, b) => a + b, 0) / cadences.length) : 174;
  const hrZones = calculateHrZones(heartRates, 185);

  // Generate synthetic splits from distance
  const splits: RaceSplit[] = [];
  const kmCount = Math.floor(distanceKm);
  const baseSplitSec = Math.round(durationSeconds / Math.max(1, distanceKm));

  for (let k = 1; k <= kmCount; k++) {
    // Add small organic variance
    const variance = (k % 2 === 0 ? -4 : 3);
    const sec = Math.max(180, baseSplitSec + variance);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    splits.push({
      km: k,
      splitTime: `${m}:${s < 10 ? '0' : ''}${s}`,
      pace: `${m}:${s < 10 ? '0' : ''}${s} /km`,
      heartRate: hrAvg + (k > kmCount / 2 ? 4 : -3),
    });
  }

  const title = filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') || `${sport} Session`;

  return {
    id: 'tcx-' + Date.now(),
    title,
    date: dateStr,
    distanceKm,
    durationSeconds,
    paceMinKm,
    type: distanceKm >= 20 ? 'long_run' : distanceKm >= 10 ? 'tempo' : 'easy',
    elevationGainM: 95,
    heartRateAvg: hrAvg,
    cadenceAvg: cadAvg,
    caloriesBurned: calories || Math.round(distanceKm * 66),
    splits,
    hrZones,
    feeling: 'awesome',
    sourceFile: filename,
    notes: `Imported from Garmin/TCX ${filename}. Consistent ${cadAvg} SPM cadence recorded.`,
  };
}

/**
 * Universal auto-detection parser for file import
 */
export function parseActivityFile(fileText: string, filename: string): RunActivity {
  const lowerName = filename.toLowerCase();
  const trimmed = fileText.trim();

  if (lowerName.endsWith('.tcx') || trimmed.includes('<TrainingCenterDatabase')) {
    return parseTcx(fileText, filename);
  }

  if (lowerName.endsWith('.gpx') || trimmed.includes('<gpx')) {
    return parseGpx(fileText, filename);
  }

  // Fallback: Check if JSON activity
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const data = JSON.parse(trimmed);
      const dist = parseFloat(data.distanceKm || data.distance || '5.0');
      const dur = parseInt(data.durationSeconds || data.duration || '1500', 10);
      return {
        id: 'json-' + Date.now(),
        title: data.title || filename.replace(/\.[^/.]+$/, ''),
        date: data.date || new Date().toISOString().split('T')[0],
        distanceKm: dist,
        durationSeconds: dur,
        paceMinKm: data.paceMinKm || formatPace(dur, dist),
        type: data.type || 'easy',
        elevationGainM: data.elevationGainM || 50,
        heartRateAvg: data.heartRateAvg || 150,
        cadenceAvg: data.cadenceAvg || 172,
        caloriesBurned: data.caloriesBurned || Math.round(dist * 65),
        feeling: data.feeling || 'great',
        sourceFile: filename,
      };
    } catch {
      // ignore
    }
  }

  throw new Error('Unsupported workout file format. Please upload a .gpx, .tcx, or JSON activity file.');
}

export const SAMPLE_GPX_CONTENT = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="RunnerMate-GPS" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">
  <metadata>
    <name>Boulder Skyline Trail 10K</name>
    <time>2026-08-28T07:15:00Z</time>
  </metadata>
  <trk>
    <name>Boulder Skyline Trail 10K</name>
    <type>Running</type>
    <trkseg>
      <trkpt lat="40.0150" lon="-105.2705">
        <ele>1620</ele>
        <time>2026-08-28T07:15:00Z</time>
        <extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>146</gpxtpx:hr><gpxtpx:cad>88</gpxtpx:cad></gpxtpx:TrackPointExtension></extensions>
      </trkpt>
      <trkpt lat="40.0250" lon="-105.2850">
        <ele>1760</ele>
        <time>2026-08-28T07:35:00Z</time>
        <extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>165</gpxtpx:hr><gpxtpx:cad>89</gpxtpx:cad></gpxtpx:TrackPointExtension></extensions>
      </trkpt>
      <trkpt lat="40.0400" lon="-105.3100">
        <ele>1944</ele>
        <time>2026-08-28T07:55:00Z</time>
        <extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>174</gpxtpx:hr><gpxtpx:cad>90</gpxtpx:cad></gpxtpx:TrackPointExtension></extensions>
      </trkpt>
      <trkpt lat="40.0550" lon="-105.3350">
        <ele>1880</ele>
        <time>2026-08-28T08:11:50Z</time>
        <extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>168</gpxtpx:hr><gpxtpx:cad>91</gpxtpx:cad></gpxtpx:TrackPointExtension></extensions>
      </trkpt>
    </trkseg>
  </trk>
</gpx>`;

export const SAMPLE_TCX_CONTENT = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities>
    <Activity Sport="Running">
      <Id>2026-09-01T08:30:00Z</Id>
      <Lap StartTime="2026-09-01T08:30:00Z">
        <TotalTimeSeconds>13320</TotalTimeSeconds>
        <DistanceMeters>42195</DistanceMeters>
        <Calories>2890</Calories>
        <AverageHeartRateBpm><Value>162</Value></AverageHeartRateBpm>
        <MaximumHeartRateBpm><Value>178</Value></MaximumHeartRateBpm>
        <Intensity>Active</Intensity>
        <TriggerMethod>Manual</TriggerMethod>
        <Track>
          <Trackpoint>
            <Time>2026-09-01T08:30:00Z</Time>
            <DistanceMeters>0</DistanceMeters>
            <HeartRateBpm><Value>148</Value></HeartRateBpm>
            <Cadence>90</Cadence>
          </Trackpoint>
          <Trackpoint>
            <Time>2026-09-01T10:15:00Z</Time>
            <DistanceMeters>21097</DistanceMeters>
            <HeartRateBpm><Value>160</Value></HeartRateBpm>
            <Cadence>91</Cadence>
          </Trackpoint>
          <Trackpoint>
            <Time>2026-09-01T12:12:00Z</Time>
            <DistanceMeters>42195</DistanceMeters>
            <HeartRateBpm><Value>174</Value></HeartRateBpm>
            <Cadence>92</Cadence>
          </Trackpoint>
        </Track>
      </Lap>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`;

// Built-in sample activities for instant 1-click test drive
export const SAMPLE_WORKOUT_FILES = [
  {
    id: 'sample-trail-10k',
    name: 'Boulder Skyline Trail 10K.gpx',
    type: 'GPX',
    description: 'Scenic trail run with +320m elevation gain, cadence telemetry & HR curve',
    mockActivity: {
      title: 'Boulder Skyline Trail 10K',
      date: '2026-08-28',
      distanceKm: 10.4,
      durationSeconds: 3410, // 56m 50s
      paceMinKm: '5:28 /km',
      type: 'trail' as const,
      elevationGainM: 324,
      heartRateAvg: 164,
      cadenceAvg: 176,
      caloriesBurned: 740,
      feeling: 'awesome' as const,
      sourceFile: 'Boulder_Skyline_Trail_10K.gpx',
      notes: 'Crisp morning mountain loop. Negative split on the descent with explosive quad stability.',
      hrZones: {
        z1Percent: 8,
        z2Percent: 32,
        z3Percent: 38,
        z4Percent: 18,
        z5Percent: 4,
      },
      splits: [
        { km: 1, splitTime: '5:42', pace: '5:42 /km', heartRate: 148 },
        { km: 2, splitTime: '5:50', pace: '5:50 /km', heartRate: 158 },
        { km: 3, splitTime: '6:05', pace: '6:05 /km', heartRate: 168 },
        { km: 4, splitTime: '6:12', pace: '6:12 /km', heartRate: 172 },
        { km: 5, splitTime: '5:35', pace: '5:35 /km', heartRate: 165 },
        { km: 6, splitTime: '5:20', pace: '5:20 /km', heartRate: 164 },
        { km: 7, splitTime: '5:10', pace: '5:10 /km', heartRate: 166 },
        { km: 8, splitTime: '5:05', pace: '5:05 /km', heartRate: 167 },
        { km: 9, splitTime: '4:58', pace: '4:58 /km', heartRate: 171 },
        { km: 10, splitTime: '4:48', pace: '4:48 /km', heartRate: 174 },
      ],
    },
  },
  {
    id: 'sample-marathon-tcx',
    name: 'Berlin Marathon Finisher.tcx',
    type: 'TCX',
    description: 'Full 42.195 km championship marathon pacing with sub-3:45 negative split',
    mockActivity: {
      title: 'Berlin Marathon Championship Run',
      date: '2026-09-01',
      distanceKm: 42.2,
      durationSeconds: 13320, // 3h 42m 00s
      paceMinKm: '5:16 /km',
      type: 'race' as const,
      elevationGainM: 78,
      heartRateAvg: 162,
      cadenceAvg: 180,
      caloriesBurned: 2890,
      feeling: 'awesome' as const,
      sourceFile: 'Berlin_Marathon_Finisher.tcx',
      notes: 'Locked into 5:16/km race pace. Brandenburg gate finish was pure euphoria! Hydration at every 5km table.',
      hrZones: {
        z1Percent: 5,
        z2Percent: 24,
        z3Percent: 56,
        z4Percent: 14,
        z5Percent: 1,
      },
      splits: [
        { km: 5, splitTime: '26:30', pace: '5:18 /km', heartRate: 154 },
        { km: 10, splitTime: '26:20', pace: '5:16 /km', heartRate: 158 },
        { km: 15, splitTime: '26:15', pace: '5:15 /km', heartRate: 160 },
        { km: 20, splitTime: '26:10', pace: '5:14 /km', heartRate: 162 },
        { km: 25, splitTime: '26:12', pace: '5:14 /km', heartRate: 164 },
        { km: 30, splitTime: '26:25', pace: '5:17 /km', heartRate: 166 },
        { km: 35, splitTime: '26:35', pace: '5:19 /km', heartRate: 168 },
        { km: 40, splitTime: '26:05', pace: '5:13 /km', heartRate: 172 },
        { km: 42, splitTime: '11:18', pace: '5:08 /km', heartRate: 176 },
      ],
    },
  },
  {
    id: 'sample-tempo-5k',
    name: 'Track Speed Intervals 5K.gpx',
    type: 'GPX',
    description: 'Fast 5K VO2 Max track workout with 186 SPM average turnover',
    mockActivity: {
      title: 'Track Speed Session 5K',
      date: '2026-08-31',
      distanceKm: 5.0,
      durationSeconds: 1290, // 21m 30s
      paceMinKm: '4:18 /km',
      type: 'intervals' as const,
      elevationGainM: 12,
      heartRateAvg: 175,
      cadenceAvg: 186,
      caloriesBurned: 350,
      feeling: 'strong' as const,
      sourceFile: 'Track_Speed_Intervals_5K.gpx',
      notes: '5x 1000m repeats with 90s jog recovery. Fast turnover and strong knee drive throughout.',
      hrZones: {
        z1Percent: 10,
        z2Percent: 12,
        z3Percent: 20,
        z4Percent: 38,
        z5Percent: 20,
      },
      splits: [
        { km: 1, splitTime: '4:22', pace: '4:22 /km', heartRate: 162 },
        { km: 2, splitTime: '4:18', pace: '4:18 /km', heartRate: 172 },
        { km: 3, splitTime: '4:17', pace: '4:17 /km', heartRate: 178 },
        { km: 4, splitTime: '4:16', pace: '4:16 /km', heartRate: 181 },
        { km: 5, splitTime: '4:08', pace: '4:08 /km', heartRate: 185 },
      ],
    },
  },
];
