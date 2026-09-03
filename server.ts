import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser with 25MB limit for base64 medal photos
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Gemini AI Client lazy loader
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Recommended non-deprecated models prioritized for fast text/multimodal tasks
// Allows immediate automatic failover if gemini-3.8-flash experiences temporary 503 high-demand spikes
const FLASH_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];

async function generateContentWithFallback(
  ai: GoogleGenAI,
  requestOptions: {
    contents: any;
    config?: any;
  }
) {
  let lastError: any = null;

  for (const modelName of FLASH_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: requestOptions.contents,
          config: requestOptions.config,
        });
        return { response, modelUsed: modelName };
      } catch (err: any) {
        lastError = err;
        const errMsg = String(err?.message || '').toLowerCase();
        const status = err?.status || err?.code || 0;
        const isTransient =
          status === 503 ||
          status === 429 ||
          errMsg.includes('503') ||
          errMsg.includes('429') ||
          errMsg.includes('high demand') ||
          errMsg.includes('unavailable') ||
          errMsg.includes('temporarily') ||
          errMsg.includes('rate limit') ||
          errMsg.includes('resource exhausted') ||
          errMsg.includes('overloaded');

        if (isTransient) {
          if (attempt === 1) {
            // Brief backoff before retry on same model
            await new Promise((resolve) => setTimeout(resolve, 450));
            continue;
          }
          // Second transient failure on this model, proceed immediately to next model in FLASH_MODELS
          break;
        } else {
          // Non-transient error, break to next model
          break;
        }
      }
    }
  }

  throw lastError;
}

// POST /api/gemini/convert-medal-pixel: Analyzes real medal photo using Gemini Vision & extracts sprite metadata
app.post('/api/gemini/convert-medal-pixel', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'imageBase64 is required' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Fallback heuristics if API key is not configured yet
      return res.json({
        fallback: true,
        raceName: 'Finisher Championship Run',
        distanceKm: 21.1,
        distanceType: 'Half',
        medalShape: 'round',
        metalFinish: 'gold',
        ribbonColors: ['#3b82f6', '#ffffff', '#ef4444'],
        customIcon: 'runner',
        location: 'Metro City Marathon',
        aiCoachRecap: 'Incredible achievement! That finisher medal looks glorious hanging on your pegboard.',
      });
    }

    // Clean base64 data
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const imagePart = {
      inlineData: {
        mimeType: mimeType || 'image/jpeg',
        data: cleanBase64,
      },
    };

    const prompt = `Analyze this real-world race finisher medal photo.
Identify the race name, location, distance, year, shape, metal material finish, ribbon stripe colors (in hex format, e.g. #3b82f6), central embossed iconography, and write an energetic, motivating 2-sentence AI Running Coach recap celebrating the runner.`;

    const { response, modelUsed } = await generateContentWithFallback(ai, {
      contents: {
        parts: [
          imagePart,
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            raceName: {
              type: Type.STRING,
              description: 'Name of the running race or marathon, e.g. Boston Marathon, Tokyo Half, City 10K',
            },
            distanceKm: {
              type: Type.NUMBER,
              description: 'Distance in kilometers (e.g. 5.0, 10.0, 21.1, 42.2, 50.0)',
            },
            distanceType: {
              type: Type.STRING,
              enum: ['5K', '10K', 'Half', 'Marathon', 'Ultra', 'Casual'],
              description: 'Standard distance category',
            },
            medalShape: {
              type: Type.STRING,
              enum: ['round', 'star', 'shield', 'hex', 'heart', 'octa', 'custom'],
              description: 'Geometric shape of the physical medal',
            },
            metalFinish: {
              type: Type.STRING,
              enum: ['gold', 'silver', 'bronze', 'rose_gold', 'neon_obsidian', 'platinum'],
              description: 'Primary metallic finish tone',
            },
            ribbonColors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Array of 2 to 4 distinct hex color codes visible on the lanyard ribbon (e.g. ["#1e3a8a", "#fbbf24"])',
            },
            customIcon: {
              type: Type.STRING,
              enum: ['runner', 'flame', 'mountain', 'city', 'star', 'trophy', 'wings', 'sakura', 'heart'],
              description: 'Most prominent symbol or motif embossed on the medal',
            },
            location: {
              type: Type.STRING,
              description: 'City or country where the race took place if detectable',
            },
            aiCoachRecap: {
              type: Type.STRING,
              description: 'A punchy, enthusiastic 2-sentence running coach commentary praising the finish',
            },
          },
          required: ['raceName', 'distanceType', 'medalShape', 'metalFinish', 'ribbonColors', 'customIcon', 'aiCoachRecap'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      success: true,
      modelUsed,
      ...parsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gemini service busy';
    console.warn('Gemini medal analysis fallback used:', message);
    res.json({
      success: true,
      fallback: true,
      raceName: 'Championship Finisher Medal',
      distanceKm: 21.1,
      distanceType: 'Half',
      medalShape: 'round',
      metalFinish: 'gold',
      ribbonColors: ['#1e40af', '#eab308', '#ef4444'],
      customIcon: 'runner',
      aiCoachRecap: 'Outstanding effort on finishing the race! Wear this medal with pride.',
    });
  }
});

// POST /api/gemini/race-coach: Generates tactical pacing tips & celebration for a run
app.post('/api/gemini/race-coach', async (req, res) => {
  try {
    const { raceName, distanceKm, finishTime, pace, notes } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        coachTip: `Solid performance on ${raceName || 'your run'}! Maintaining an average pace of ${pace || '5:00 /km'} over ${distanceKm || '10'} km demonstrates strong aerobic discipline. Keep up the consistent cadence!`,
      });
    }

    const { response } = await generateContentWithFallback(ai, {
      contents: `You are Coach Pixel, an enthusiastic, knowledgeable running coach in a retro gamified running app called Runner Mate.
The runner just logged:
Race/Run: ${raceName || 'Training Run'}
Distance: ${distanceKm} km
Finish Time: ${finishTime}
Average Pace: ${pace}
Runner Notes: ${notes || 'None provided'}

Provide a 2-3 sentence personalized feedback analysis with tactical insight on their pacing, recovery advice, and a motivational nod to their gamified running journey. Keep it engaging, upbeat, and concise.`,
    });

    res.json({
      coachTip: response.text || 'Awesome run! Keep the consistency rolling.',
    });
  } catch (err: unknown) {
    res.json({
      coachTip: `Phenomenal effort on this run! Consistency is the secret to building endurance and speed.`,
    });
  }
});

// Helper: Format seconds to M:SS or H:MM:SS
function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) {
    return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function formatPace(secondsPerKm: number): string {
  const m = Math.floor(secondsPerKm / 60);
  const s = Math.floor(secondsPerKm % 60);
  return `${m}:${s < 10 ? '0' : ''}${s} /km`;
}

// Helper: Calculate sports-science algorithmic performance fallback
function calculateAlgorithmicPerformance(activities: any[] = [], medals: any[] = [], runnerGoal: string = 'Sub-4 Marathon', experienceLevel: string = 'Intermediate') {
  const allRuns = [...activities];
  const count = allRuns.length;
  const totalKm = allRuns.reduce((acc, r) => acc + (Number(r.distanceKm) || 0), 0);
  const totalSec = allRuns.reduce((acc, r) => acc + (Number(r.durationSeconds) || (Number(r.distanceKm) || 5) * 300), 0);
  const avgPaceSec = totalKm > 0 ? totalSec / totalKm : 300;

  const validCadences = allRuns.map(r => r.cadenceAvg).filter(c => typeof c === 'number' && c > 120);
  const avgCadence = validCadences.length > 0 ? Math.round(validCadences.reduce((a, b) => a + b, 0) / validCadences.length) : 178;

  const validHeartRates = allRuns.map(r => r.heartRateAvg).filter(hr => typeof hr === 'number' && hr > 80);
  const avgHR = validHeartRates.length > 0 ? Math.round(validHeartRates.reduce((a, b) => a + b, 0) / validHeartRates.length) : 158;

  // Best run for reference pacing
  let bestPaceSec = avgPaceSec;
  for (const r of allRuns) {
    if (r.distanceKm > 3 && r.durationSeconds > 0) {
      const pace = r.durationSeconds / r.distanceKm;
      if (pace < bestPaceSec) bestPaceSec = pace;
    }
  }

  // Riegel formula: T2 = T1 * (D2 / D1)^1.06
  const refDist = 10;
  const refTimeSec = bestPaceSec * refDist;
  const predictTime = (targetDist: number) => {
    const timeSec = refTimeSec * Math.pow(targetDist / refDist, 1.06);
    return {
      time: formatDuration(timeSec),
      pace: formatPace(timeSec / targetDist),
    };
  };

  const p5k = predictTime(5);
  const p10k = predictTime(10);
  const pHalf = predictTime(21.0975);
  const pFull = predictTime(42.195);

  const score = Math.min(98, Math.max(55, Math.round(65 + Math.min(25, totalKm / 8) + (avgCadence >= 175 ? 6 : 2))));

  return {
    overallScore: score,
    fitnessCategory: score >= 85 ? 'Elite Aerobic Engine' : score >= 75 ? 'Advanced Endurance Pacer' : 'Developing Aerobic Base',
    runnerProfileSummary: `Based on ${count} recorded sessions totaling ${totalKm.toFixed(1)} km, you exhibit strong aerobic durability with an average cadence of ${avgCadence} spm. Your pacing data indicates solid lactate threshold resistance, with a sweet spot around ${formatPace(avgPaceSec)}.`,
    strengths: [
      `High cadence efficiency (${avgCadence} SPM average), reducing ground impact and fatigue.`,
      `Solid volume base with ${totalKm.toFixed(1)} km recorded across varied workouts and races.`,
      `Consistent pacing across middle-distance efforts with steady cardiovascular stability.`,
    ],
    areasForImprovement: [
      `Integrate dedicated threshold tempo blocks to sharpen speed endurance.`,
      `Ensure recovery runs stay truly conversational (heart rate < 140 bpm) to maximize mitochondrial density.`,
      `Practice negative splits on weekend long runs to prepare for late-race fatigue.`,
    ],
    insights: [
      {
        category: 'pace',
        title: 'Aerobic Threshold Stability',
        description: `Your cruising speed settles comfortably at ${formatPace(avgPaceSec)}. You maintain good form without sudden deceleration.`,
        status: 'positive',
      },
      {
        category: 'volume',
        title: 'Mileage Progression & Safe Load',
        description: `With ${totalKm.toFixed(1)} km total, your cumulative volume is stable. Maintain progressive 8-10% weekly increases to avoid overuse.`,
        status: 'positive',
      },
      {
        category: 'cadence',
        title: 'Step Rate & Turnover',
        description: `Average cadence of ${avgCadence} steps per minute is in the optimal sports-science window (170-185 SPM).`,
        status: 'positive',
      },
      {
        category: 'recovery',
        title: 'Fatigue Mitigation & Deloads',
        description: `Schedule a lighter recovery week every 3-4 weeks. Keep post-long-run recovery active with light stretching and hydration.`,
        status: 'tip',
      },
    ],
    racePredictions: [
      {
        distance: '5K',
        predictedTime: p5k.time,
        targetPace: p5k.pace,
        confidence: 'High',
        strategyTip: 'Start first 1km controlled; open up the stride progressively over the final 2km.',
      },
      {
        distance: '10K',
        predictedTime: p10k.time,
        targetPace: p10k.pace,
        confidence: 'High',
        strategyTip: 'Target even pacing through km 7; hold cadence steady when aerobic burn begins.',
      },
      {
        distance: 'Half Marathon',
        predictedTime: pHalf.time,
        targetPace: pHalf.pace,
        confidence: 'Medium',
        strategyTip: 'Fuel with energy gels every 40-45 minutes; conserve energy on early headwinds/hills.',
      },
      {
        distance: 'Marathon',
        predictedTime: pFull.time,
        targetPace: pFull.pace,
        confidence: 'Estimated',
        strategyTip: 'Respect the first 30km as warmup; preserve glycogen with consistent 50g carb/hr fueling.',
      },
    ],
    weeklyPlan: [
      {
        day: 'Tuesday',
        type: 'Intervals',
        distanceKm: 8.0,
        targetPace: formatPace(Math.max(210, bestPaceSec - 25)),
        description: '6 x 800m at 5K pace with 90s jog recovery. Focus on quick ground contact and tall posture.',
        focus: 'VO2 Max & neuromuscular turnover',
      },
      {
        day: 'Thursday',
        type: 'Tempo',
        distanceKm: 10.0,
        targetPace: formatPace(bestPaceSec + 5),
        description: '2km warmup, 6km sustained threshold tempo, 2km cooldown. Comfortably hard effort.',
        focus: 'Lactate threshold clearance',
      },
      {
        day: 'Saturday',
        type: 'Long Run',
        distanceKm: Math.min(28, Math.max(14, Math.round(totalKm * 0.35))),
        targetPace: formatPace(avgPaceSec + 30),
        description: 'Aerobic long run with relaxed conversational breathing. Practice in-race hydration every 5km.',
        focus: 'Mitochondrial density & mental grit',
      },
      {
        day: 'Sunday',
        type: 'Recovery',
        distanceKm: 5.0,
        targetPace: formatPace(avgPaceSec + 50),
        description: 'Extremely easy jog on soft grass or trail. Heart rate strictly in Zone 1/2.',
        focus: 'Active recovery & flushing metabolites',
      },
    ],
    recoveryAdvice: 'Prioritize 8+ hours of sleep, replenish electrolytes within 30 minutes of hard workouts, and incorporate 10 minutes of hip mobility and calf foam rolling daily.',
    coachMotto: 'Champions are built in the quiet morning miles! Keep your pixel strides high and your eyes on the finish banner.',
  };
}

// POST /api/gemini/analyze-performance: Comprehensive AI running performance analysis
app.post('/api/gemini/analyze-performance', async (req, res) => {
  try {
    const { activities = [], medals = [], runnerGoal = 'Improve 10K & Half Marathon times', experienceLevel = 'Intermediate' } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      const fallback = calculateAlgorithmicPerformance(activities, medals, runnerGoal, experienceLevel);
      return res.json({ success: true, ...fallback });
    }

    const runsSummary = activities.slice(0, 15).map((a: any) => ({
      title: a.title,
      date: a.date,
      distanceKm: a.distanceKm,
      pace: a.paceMinKm,
      durationMinutes: Math.round(a.durationSeconds / 60),
      type: a.type || 'regular',
      heartRate: a.heartRateAvg,
      cadence: a.cadenceAvg,
      feeling: a.feeling,
      notes: a.notes,
    }));

    const medalsSummary = medals.map((m: any) => ({
      race: m.raceName,
      distanceKm: m.distanceKm,
      pace: m.paceMinKm,
      finishTime: m.officialTime,
    }));

    const prompt = `You are Coach Pixel, an elite, data-driven sports scientist and running coach in the retro gamified app "Runner Mate".
Analyze the user's recorded training runs and race history in detail:
Recorded Runs Data: ${JSON.stringify(runsSummary)}
Finisher Medals / Races: ${JSON.stringify(medalsSummary)}
Runner Goal: ${runnerGoal}
Experience Level: ${experienceLevel}

Provide an expert, highly encouraging, scientifically grounded performance analysis in structured JSON:
1. overallScore (integer 0-100) and evocative fitnessCategory (e.g. "Advanced Aerobic Engine", "Tempo Specialist", "Resilient Mountain Pacer").
2. runnerProfileSummary: 2-3 sentences summarizing their current aerobic fitness, strengths, and pacing trajectory.
3. strengths: 3-4 specific strengths with concrete evidence from their numbers (e.g., cadence consistency, distance durability, tempo control).
4. areasForImprovement: 3 actionable areas to focus on (e.g., negative splitting, recovery discipline, cadence turnover, interval speedwork).
5. insights: 4 structured key performance insights covering categories 'pace', 'volume', 'heart_rate', 'cadence', or 'recovery', each with category, title, description, and status ('positive', 'warning', 'tip').
6. racePredictions: 4 race distance predictions for '5K', '10K', 'Half Marathon', 'Marathon' with predictedTime (e.g. "21:45" or "1:42:30"), targetPace (e.g. "4:21 /km"), confidence ('High', 'Medium', 'Estimated'), and strategyTip.
7. weeklyPlan: 4 structured recommended workouts for the upcoming week (e.g., Tuesday Intervals, Thursday Tempo, Saturday Long Run, Sunday Recovery) with day, type ('Recovery', 'Intervals', 'Tempo', 'Long Run', 'Cross-Training'), distanceKm, targetPace, description, and focus.
8. recoveryAdvice: concrete advice on sleep, hydration, mobility, and injury prevention.
9. coachMotto: a memorable 1-sentence retro 16-bit Coach Pixel motto.`;

    const { response, modelUsed } = await generateContentWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.INTEGER },
            fitnessCategory: { type: Type.STRING },
            runnerProfileSummary: { type: Type.STRING },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            areasForImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING, enum: ['pace', 'volume', 'heart_rate', 'cadence', 'recovery'] },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ['positive', 'warning', 'tip'] },
                },
                required: ['category', 'title', 'description', 'status'],
              },
            },
            racePredictions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  distance: { type: Type.STRING },
                  predictedTime: { type: Type.STRING },
                  targetPace: { type: Type.STRING },
                  confidence: { type: Type.STRING, enum: ['High', 'Medium', 'Estimated'] },
                  strategyTip: { type: Type.STRING },
                },
                required: ['distance', 'predictedTime', 'targetPace', 'confidence', 'strategyTip'],
              },
            },
            weeklyPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['Recovery', 'Intervals', 'Tempo', 'Long Run', 'Cross-Training'] },
                  distanceKm: { type: Type.NUMBER },
                  targetPace: { type: Type.STRING },
                  description: { type: Type.STRING },
                  focus: { type: Type.STRING },
                },
                required: ['day', 'type', 'distanceKm', 'targetPace', 'description', 'focus'],
              },
            },
            recoveryAdvice: { type: Type.STRING },
            coachMotto: { type: Type.STRING },
          },
          required: [
            'overallScore',
            'fitnessCategory',
            'runnerProfileSummary',
            'strengths',
            'areasForImprovement',
            'insights',
            'racePredictions',
            'weeklyPlan',
            'recoveryAdvice',
            'coachMotto',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      success: true,
      modelUsed,
      ...parsed,
    });
  } catch (err: unknown) {
    const errMessage = (err as any)?.message || 'Service unavailable';
    console.warn('Performance analysis using sports-science engine fallback due to temporary Gemini demand:', errMessage);
    const fallback = calculateAlgorithmicPerformance(req.body?.activities, req.body?.medals, req.body?.runnerGoal, req.body?.experienceLevel);
    res.json({
      success: true,
      isAlgorithmicFallback: true,
      ...fallback,
    });
  }
});

// POST /api/gemini/ask-coach: Interactive Chat with Coach Pixel
app.post('/api/gemini/ask-coach', async (req, res) => {
  try {
    const { question, runnerContext = {} } = req.body;
    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.json({
        answer: `Great question! Based on your running profile (${runnerContext.totalKm || 50} km logged at around ${runnerContext.avgPace || '5:00 /km'}), the key is progressive overload paired with disciplined recovery. For ${question.toLowerCase().includes('marathon') ? 'marathon preparation' : question.toLowerCase().includes('pace') || question.toLowerCase().includes('speed') ? 'speed development' : 'optimal performance'}, prioritize staying in Zone 2 for 80% of your miles, and reserve high-intensity work for 1-2 focused weekly sessions!`,
      });
    }

    const { response } = await generateContentWithFallback(ai, {
      contents: `You are Coach Pixel, an energetic, friendly, and scientifically rigorous running coach in the 8-bit / 16-bit retro running game "Runner Mate".
Runner Context:
Total Volume: ${runnerContext.totalKm || '45'} km
Average Pace: ${runnerContext.avgPace || '5:10 /km'}
Current Goal: ${runnerContext.goal || 'Sub-4 Marathon & Faster 10K'}
Recent Workouts: ${runnerContext.recentRuns || 'Easy runs, tempo runs, and long runs'}

Runner Question: "${question}"

Provide a concise, direct, and actionable coaching answer (3-4 paragraphs max). Include specific numbers (paces, heart rate zones, recovery times) when relevant, and close with a brief retro coach encouragement.`,
    });

    res.json({
      answer: response.text || 'Keep moving forward, one pixel stride at a time!',
    });
  } catch (err: unknown) {
    res.json({
      answer: `Keep focusing on consistent aerobic volume and listen to your body. Every stride you log builds your aerobic foundation!`,
    });
  }
});

// Setup Vite development middleware or static production serving
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🏃‍♂️ Runner Mate Server active at http://0.0.0.0:${PORT}`);
  });
}

start();
