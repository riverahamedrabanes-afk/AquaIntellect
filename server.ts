import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);

interface ForecastDayPayload {
  day: string;
  dateLabel: string;
  conditionDetail: string;
  rainfallMm: number;
  rainProbabilityPct: number;
  expectedCollectionLiters: number;
  predictedDemandLiters: number;
  projectedTankLiters: number;
}

interface WaterInsightsRequestBody {
  tank?: {
    currentVolumeLiters: number;
    maxCapacityLiters: number;
    lowWaterThresholdPct: number;
    minProtectedReservePct: number;
    dailyConsumptionLiters: number;
  };
  allocation?: {
    toiletFlushing: number;
    gardenIrrigation: number;
    cleaning: number;
    protectedReserve: number;
  };
  quality?: {
    potableDispenseLocked: boolean;
    uvcActive: boolean;
    labVerificationStatus: string;
  };
  harvesting?: {
    rainDetected: boolean;
    rainfallIntensityMmHr: number;
  };
  forecast?: ForecastDayPayload[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_KEY');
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

function normalizeAllocation(
  raw: {
    toiletFlushing?: number;
    gardenIrrigation?: number;
    cleaning?: number;
    protectedReserve?: number;
  },
  minReservePct: number
) {
  let protectedReserve = Math.max(
    minReservePct,
    Math.min(60, Math.round(Number(raw.protectedReserve ?? minReservePct)))
  );
  let toiletFlushing = Math.max(10, Math.round(Number(raw.toiletFlushing ?? 40)));
  let gardenIrrigation = Math.max(0, Math.round(Number(raw.gardenIrrigation ?? 20)));
  let cleaning = Math.max(5, Math.round(Number(raw.cleaning ?? 15)));

  const total = toiletFlushing + gardenIrrigation + cleaning + protectedReserve;
  const diff = 100 - total;
  if (diff !== 0) {
    // Adjust toiletFlushing or gardenIrrigation cleanly to hit exact 100%
    if (toiletFlushing + diff >= 10) {
      toiletFlushing += diff;
    } else if (gardenIrrigation + diff >= 0) {
      gardenIrrigation += diff;
    } else {
      protectedReserve = Math.max(minReservePct, 100 - toiletFlushing - gardenIrrigation - cleaning);
      const remainder = 100 - (toiletFlushing + gardenIrrigation + cleaning + protectedReserve);
      toiletFlushing += remainder;
    }
  }

  return {
    toiletFlushing,
    gardenIrrigation,
    cleaning,
    protectedReserve,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/water-insights', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as WaterInsightsRequestBody;
      if (!body.tank || !body.allocation || !Array.isArray(body.forecast) || body.forecast.length === 0) {
        res.status(400).json({
          error: 'Live tank telemetry, allocation settings, and 7-day forecast data are required to generate AI insights.',
        });
        return;
      }

      let ai: GoogleGenAI;
      try {
        ai = getGeminiClient();
      } catch {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets to enable AI-powered water insights.',
        });
        return;
      }

      const { tank, allocation, quality, harvesting, forecast } = body;
      const capacityPct = Math.round((tank.currentVolumeLiters / Math.max(1, tank.maxCapacityLiters)) * 100);
      const totalRainfallMm = forecast.reduce((s, d) => s + Number(d.rainfallMm || 0), 0).toFixed(1);
      const totalEstIntakeL = forecast.reduce((s, d) => s + Number(d.expectedCollectionLiters || 0), 0);
      const totalEstDemandL = forecast.reduce((s, d) => s + Number(d.predictedDemandLiters || 0), 0);

      const promptContext = {
        campus: 'Quezon City University (QCU), Quezon City, Philippines',
        tank: {
          currentVolumeLiters: tank.currentVolumeLiters,
          maxCapacityLiters: tank.maxCapacityLiters,
          fillPercentage: capacityPct,
          lowWaterThresholdPct: tank.lowWaterThresholdPct,
          minProtectedReservePct: tank.minProtectedReservePct,
          dailyConsumptionBaselineLiters: tank.dailyConsumptionLiters,
        },
        currentAllocationPct: allocation,
        waterSafety: {
          potableDispenseLocked: quality?.potableDispenseLocked ?? true,
          uvcActive: quality?.uvcActive ?? true,
          labVerificationStatus: quality?.labVerificationStatus ?? 'Pending',
        },
        facilityRainSensor: {
          rainDetectedNow: harvesting?.rainDetected ?? false,
          intensityMmHr: harvesting?.rainfallIntensityMmHr ?? 0,
        },
        sevenDaySummary: {
          totalForecastRainfallMm: Number(totalRainfallMm),
          totalEstimatedIntakeLiters: totalEstIntakeL,
          totalEstimatedDemandLiters: totalEstDemandL,
        },
        dailyForecast: forecast.map((d) => ({
          day: d.day,
          date: d.dateLabel,
          weather: d.conditionDetail,
          rainfallMm: d.rainfallMm,
          rainProbPct: d.rainProbabilityPct,
          estCollectionL: d.expectedCollectionLiters,
          estDemandL: d.predictedDemandLiters,
          estEndTankL: d.projectedTankLiters,
        })),
      };

      const promptText = `Analyze this live Quezon City University rainwater harvesting & smart distribution telemetry and 7-day Open-Meteo weather forecast:\n${JSON.stringify(promptContext, null, 2)}`;
      const generateConfig = {
        systemInstruction:
          'You are AquaIntellect Hydro-Advisor for Quezon City University. Provide concise, operational rainwater allocation insights grounded strictly in the provided telemetry and Open-Meteo 7-day forecast. Always distinguish forecast estimates from physical sensor readings. Keep executiveSummary under 45 words, each insight detail under 42 words, and ensure recommendedAllocation integer percentages sum to exactly 100 while keeping protectedReserve >= minProtectedReservePct.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategyLabel: {
              type: Type.STRING,
              description:
                'Short 2-4 word strategic posture such as Surplus Harvest Window, Balanced Reserve Mode, or Conservation Priority.',
            },
            executiveSummary: {
              type: Type.STRING,
              description:
                'Concise 1-2 sentence synthesis of the 7-day rainfall outlook and optimal campus water strategy.',
            },
            insights: {
              type: Type.ARRAY,
              description:
                'Exactly 3 specific operational insights covering rainfall capture, demand/dry-window risk, and zone optimization.',
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  severity: {
                    type: Type.STRING,
                    description: 'Must be one of: info, warning, action',
                  },
                  impactLabel: {
                    type: Type.STRING,
                    description:
                      'Short quantitative impact note such as +940 L capture or -10% irrigation draw',
                  },
                  timeframe: {
                    type: Type.STRING,
                    description: 'Short timeframe such as Next 48 Hours or Days 3–6',
                  },
                },
                required: ['title', 'detail', 'severity', 'impactLabel', 'timeframe'],
              },
            },
            recommendedAllocation: {
              type: Type.OBJECT,
              properties: {
                toiletFlushing: { type: Type.INTEGER },
                gardenIrrigation: { type: Type.INTEGER },
                cleaning: { type: Type.INTEGER },
                protectedReserve: { type: Type.INTEGER },
              },
              required: [
                'toiletFlushing',
                'gardenIrrigation',
                'cleaning',
                'protectedReserve',
              ],
            },
            reserveRationale: {
              type: Type.STRING,
              description:
                'Brief explanation of why this smart reserve adjustment optimizes campus water usage.',
            },
          },
          required: [
            'strategyLabel',
            'executiveSummary',
            'insights',
            'recommendedAllocation',
            'reserveRationale',
          ],
        },
      };

      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      const extractErrorInfo = (errorObj: unknown) => {
        const rawMsg =
          errorObj instanceof Error
            ? errorObj.message
            : 'Failed to generate AI water insights.';
        let cleanMsg = rawMsg;
        let code = 500;
        let statusText = '';

        try {
          const parsedErr = JSON.parse(rawMsg) as {
            error?: { code?: number; message?: string; status?: string };
          };
          if (parsedErr?.error) {
            if (typeof parsedErr.error.code === 'number') code = parsedErr.error.code;
            if (parsedErr.error.message) cleanMsg = parsedErr.error.message;
            if (parsedErr.error.status) statusText = parsedErr.error.status;
          }
        } catch {
          // Non-JSON error message; infer status code from known substrings
          if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('400')) code = 400;
          else if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) code = 403;
          else if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) code = 429;
          else if (rawMsg.includes('UNAVAILABLE') || rawMsg.includes('503')) code = 503;
          else if (rawMsg.includes('NOT_FOUND') || rawMsg.includes('404')) code = 404;
        }

        const isTransient =
          code === 503 ||
          code === 500 ||
          statusText === 'UNAVAILABLE' ||
          rawMsg.includes('high demand') ||
          rawMsg.includes('UNAVAILABLE');

        return { code, cleanMsg, isTransient };
      };

      const modelQueue = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
      let responseText: string | undefined;
      let modelUsed = 'gemini-4-hydrogen';
      let lastError: unknown;

      for (let attempt = 0; attempt < modelQueue.length; attempt++) {
        const candidateModel = modelQueue[attempt];
        if (attempt > 0) {
          await sleep(attempt === 1 ? 650 : 1200);
        }
        try {
          const response = await ai.models.generateContent({
            model: candidateModel,
            contents: promptText,
            config: generateConfig,
          });
          responseText = response.text?.trim();
          modelUsed = candidateModel;
          if (responseText) break;
        } catch (err) {
          lastError = err;
          const info = extractErrorInfo(err);
          if (!info.isTransient && attempt === 0) {
            throw err;
          }
        }
      }

      if (!responseText) {
        if (lastError) throw lastError;
        res.status(502).json({
          error: 'Gemini returned an empty analysis response. Please retry.',
        });
        return;
      }

      const parsed = JSON.parse(responseText) as {
        strategyLabel?: string;
        executiveSummary?: string;
        insights?: Array<{
          title?: string;
          detail?: string;
          severity?: string;
          impactLabel?: string;
          timeframe?: string;
        }>;
        recommendedAllocation?: {
          toiletFlushing?: number;
          gardenIrrigation?: number;
          cleaning?: number;
          protectedReserve?: number;
        };
        reserveRationale?: string;
      };

      const normalizedAllocation = normalizeAllocation(
        parsed.recommendedAllocation ?? allocation,
        tank.minProtectedReservePct ?? 20
      );

      const safeInsights = (parsed.insights ?? []).slice(0, 4).map((item, idx) => ({
        id: `ai-ins-${idx + 1}`,
        title: String(item.title || 'Campus Water Insight'),
        detail: String(item.detail || ''),
        severity:
          item.severity === 'warning' || item.severity === 'action' ? item.severity : 'info',
        impactLabel: String(item.impactLabel || 'Forecast-driven'),
        timeframe: String(item.timeframe || '7-Day Window'),
      }));

      res.json({
        generatedAtIso: new Date().toISOString(),
        model: modelUsed,
        strategyLabel: String(parsed.strategyLabel || 'Balanced Campus Posture'),
        executiveSummary: String(parsed.executiveSummary || ''),
        insights: safeInsights,
        recommendedAllocation: normalizedAllocation,
        reserveRationale: String(parsed.reserveRationale || ''),
      });
    } catch (err) {
      const rawMsg =
        err instanceof Error ? err.message : 'Failed to generate AI water insights.';
      let cleanMsg = rawMsg;
      let statusCode = 500;

      try {
        const parsedErr = JSON.parse(rawMsg) as {
          error?: { code?: number; message?: string; status?: string };
        };
        if (parsedErr?.error) {
          if (typeof parsedErr.error.code === 'number') statusCode = parsedErr.error.code;
          if (parsedErr.error.message) cleanMsg = parsedErr.error.message;
        }
      } catch {
        if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('400')) statusCode = 400;
        else if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) statusCode = 403;
        else if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) statusCode = 429;
        else if (rawMsg.includes('UNAVAILABLE') || rawMsg.includes('503')) statusCode = 503;
      }

      res.status(statusCode).json({ error: cleanMsg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-dev-hmr-websocket',
          apply: 'serve',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('/vite/dist/client/client.mjs')) {
              return {
                code: code
                  .replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR WebSocket disabled in middleware proxy mode */'
                  )
                  .replace(
                    'else throw new SendBeforeConnectError("send was called before connect");',
                    'else return;'
                  )
                  .replace(
                    'else throw new SendBeforeConnectError("invoke was called before connect");',
                    'else return;'
                  ),
                map: null,
              };
            }
          },
        },
      ],
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Service-Worker-Allowed', '/');
          } else if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint not found.' });
        return;
      }
      if (
        /\.(js|mjs|css|map|png|jpe?g|svg|ico|webp|gif|json|webmanifest|woff2?)$/i.test(
          req.path
        )
      ) {
        res.status(404).send('Asset not found.');
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AquaIntellect server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
