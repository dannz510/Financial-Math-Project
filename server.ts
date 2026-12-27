import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addCalculationHistory,
  bulkImportTransactions,
  createTransaction,
  deleteTransaction,
  getBootstrapData,
  recordPracticeAttempt,
  resetSeedTransactions,
  toggleLessonCompletion,
  updateFundSettings,
  updateTransaction,
} from './src/db/queries.ts';
import { SEARCHABLE_CORPUS } from './src/data/knowledgeCatalog.ts';
import { FORMULA_CATALOG } from './src/engines/financialEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '4mb' }));

// Shared Gemini client for Interactions API & Embeddings
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Dedicated v1beta client for Decisions API (gemini-decision-2)
const decisionsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// In-memory cache of precomputed embeddings for FINMATH 12 semantic search
interface CachedEmbeddingDoc {
  id: string;
  type: 'lesson' | 'formula' | 'quiz';
  title: string;
  subtitle: string;
  targetView: 'learn' | 'tools' | 'practice';
  targetId: string;
  snippet: string;
  vector: number[];
}

let cachedCorpusVectors: CachedEmbeddingDoc[] | null = null;

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

const getFullSearchCorpus = () => [
  ...SEARCHABLE_CORPUS.map((d) => ({
    ...d,
    snippet: d.content.slice(0, 180),
  })),
  ...FORMULA_CATALOG.map((f) => ({
    id: `formula:${f.code}`,
    type: 'formula' as const,
    title: `${f.code} · ${f.title}`,
    subtitle: `${f.lessonGroup} · Công cụ tính toán`,
    content: `${f.code} ${f.title} ${f.summary} ${f.terms.map((t) => `${t.symbol} ${t.name} ${t.meaning}`).join(' ')}`,
    targetView: 'tools' as const,
    targetId: f.code,
    snippet: f.summary,
  })),
];

async function ensureCorpusEmbeddings(): Promise<CachedEmbeddingDoc[]> {
  if (cachedCorpusVectors) return cachedCorpusVectors;
  const docs = getFullSearchCorpus();
  const res = await ai.models.embedContent({
    model: 'gemini-embedding-2',
    contents: docs.map((d) => `${d.title}\n${d.content}`),
  });
  const embeddings = res.embeddings ?? [];
  cachedCorpusVectors = docs.map((d, idx) => ({
    id: d.id,
    type: d.type,
    title: d.title,
    subtitle: d.subtitle,
    targetView: d.targetView,
    targetId: d.targetId,
    snippet: d.snippet,
    vector: embeddings[idx]?.values ?? [],
  }));
  return cachedCorpusVectors;
}

// ==========================================
// 1. Gemini AI Endpoints (Server-Side Only)
// ==========================================

app.post('/api/ai/explain', async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().min(1).max(200),
      formulaLatex: z.string().max(300).optional(),
      resultSummary: z.string().max(500).optional(),
      question: z.string().max(800).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dữ liệu yêu cầu chưa hợp lệ.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
      return;
    }

    const { title, formulaLatex, resultSummary, question } = parsed.data;
    const prompt = [
      `Chủ đề / phép tính: ${title}`,
      formulaLatex ? `Công thức: ${formulaLatex}` : '',
      resultSummary ? `Kết quả hiện tại: ${resultSummary}` : '',
      question ? `Câu hỏi cụ thể của học sinh: ${question}` : 'Hãy diễn giải trực quan kết quả trên bằng ví dụ đời sống tại Việt Nam cho học sinh lớp 12.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Bạn là giảng viên Toán tài chính lớp 12 tại Việt Nam. Giải thích ngắn gọn, dễ hiểu, có ví dụ thực tế Việt Nam (tiền đồng, gửi tiết kiệm, vay mua xe/học tập). Trả lời hoàn toàn bằng tiếng Việt, chia ý rõ ràng, không dùng ký hiệu Markdown rối rắm.',
      input: prompt,
      store: false,
    });

    res.json({
      explanation: interaction.output_text ?? 'Không nhận được nội dung phản hồi.',
    });
  } catch (err: unknown) {
    console.error('AI explain error:', err);
    const msg = err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ giải thích.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/search-web', async (req, res) => {
  try {
    const schema = z.object({
      query: z.string().min(2).max(400),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Vui lòng nhập từ khóa tra cứu hợp lệ.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Bạn là chuyên gia tra cứu số liệu kinh tế tài chính thực tế bằng tiếng Việt (Việt Nam và thế giới). Tóm tắt số liệu mới nhất một cách ngắn gọn, súc tích, trích rõ năm/thời điểm để học sinh lớp 12 áp dụng vào bài toán tài chính.',
      input: parsed.data.query,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const sources: Array<{ url: string; title?: string }> = [];
    const seen = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
                seen.add(ann.url);
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    res.json({
      answer: interaction.output_text ?? 'Không tìm thấy dữ liệu phù hợp.',
      sources: sources.slice(0, 6),
    });
  } catch (err: unknown) {
    console.error('Search grounding error:', err);
    const msg = err instanceof Error ? err.message : 'Lỗi tra cứu dữ liệu Google Search.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/semantic-search', async (req, res) => {
  try {
    const schema = z.object({
      query: z.string().min(2).max(300),
      topK: z.number().int().min(1).max(10).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung tìm kiếm hợp lệ.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
      return;
    }

    const [corpus, queryRes] = await Promise.all([
      ensureCorpusEmbeddings(),
      ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: [parsed.data.query],
      }),
    ]);

    const qVec = queryRes.embeddings?.[0]?.values ?? [];
    if (qVec.length === 0) {
      res.status(500).json({ error: 'Không tạo được vector tìm kiếm.' });
      return;
    }

    const topK = parsed.data.topK ?? 5;
    const ranked = corpus
      .map((doc) => ({
        id: doc.id,
        type: doc.type,
        title: doc.title,
        subtitle: doc.subtitle,
        snippet: doc.snippet,
        targetView: doc.targetView,
        targetId: doc.targetId,
        similarity: Number(cosineSimilarity(qVec, doc.vector).toFixed(4)),
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    res.json({ results: ranked });
  } catch (err: unknown) {
    console.error('Semantic search error:', err);
    const msg = err instanceof Error ? err.message : 'Lỗi tìm kiếm ngữ nghĩa.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/classify-transaction', async (req, res) => {
  try {
    const schema = z.object({
      description: z.string().min(2).max(300),
      type: z.enum(['income', 'expense']),
      amount: z.number().min(0).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Thông tin giao dịch chưa hợp lệ.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
      return;
    }

    const { description, type, amount } = parsed.data;
    const inputText = JSON.stringify({
      loai: type === 'income' ? 'Thu quỹ lớp' : 'Chi quỹ lớp',
      noi_dung: description,
      so_tien_vnd: amount ?? 0,
    });

    const categoryCriteria: Record<string, string> =
      type === 'income'
        ? {
            dong_quy_lop: 'Thu quỹ lớp định kỳ hoặc bổ sung từ học sinh trong lớp.',
            tai_tro_ung_ho: 'Phụ huynh, giáo viên hoặc nhà tài trợ ủng hộ.',
            gay_quy_lop: 'Bán hàng hội trại, gây quỹ từ hoạt động tập thể.',
            tai_che_khac: 'Kế hoạch nhỏ, bán giấy vụn, thu khác.',
          }
        : {
            hoc_tap_de_thi: 'In ấn tài liệu, đề cương, bút bảng, phấn, giấy A4, học cụ.',
            trang_tri_ve_sinh: 'Bảng nội quy, cây xanh, vệ sinh lớp, khăn trải bàn.',
            sinh_hoat_lop: 'Nước uống, bánh kẹo, đồ dùng sinh hoạt lớp.',
            khen_thuong_qua: 'Phần thưởng thi đua, học bổng nhỏ, quà học tập.',
            phong_trao_su_kien: 'Hoa 20/11, văn nghệ, hội trại, đạo cụ thuyết trình.',
            tham_hoi_du_phong: 'Sinh nhật tập thể, thăm bạn ốm, quỹ dự phòng.',
            chi_khac: 'Khoản chi nằm ngoài các danh mục trên.',
          };

    const result = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input: inputText,
      questions: {
        category: {
          type: 'choice',
          instructions: 'Phân loại giao dịch quỹ lớp 12A1 này vào đúng danh mục phù hợp nhất.',
          criteria: categoryCriteria,
        },
        is_essential: {
          type: 'noul',
          instructions: 'Khoản giao dịch này có phục vụ trực tiếp nhu cầu học tập hoặc vận hành thiết yếu của lớp không?',
          criteria: {
            true_description: 'Cần thiết cho học tập, vận hành lớp hoặc kế hoạch quỹ bắt buộc.',
            false_description: 'Chi tiêu giải trí linh hoạt hoặc có thể trì hoãn.',
          },
        },
        priority_level: {
          type: 'score',
          instructions: 'Đánh giá mức độ ưu tiên ngân sách của khoản giao dịch này theo thang 0–3.',
          criteria: [
            'Thấp: tùy chọn, có thể cắt giảm ngay.',
            'Trung bình: hữu ích nhưng không cấp bách.',
            'Cao: quan trọng cho kế hoạch học kỳ của lớp.',
            'Bắt buộc: thiết yếu, cần thực hiện đúng hạn.',
          ],
        },
      },
    });

    if (!result.answers) {
      res.status(400).json({
        error: 'Hệ thống đánh giá không thể xử lý nội dung này.',
      });
      return;
    }

    const catMap: Record<string, string> = {
      dong_quy_lop: 'Đóng quỹ lớp',
      tai_tro_ung_ho: 'Tài trợ & Ủng hộ',
      gay_quy_lop: 'Gây quỹ lớp',
      tai_che_khac: 'Tái chế & Khác',
      hoc_tap_de_thi: 'Học tập & Đề thi',
      trang_tri_ve_sinh: 'Trang trí & Vệ sinh',
      sinh_hoat_lop: 'Sinh hoạt lớp',
      khen_thuong_qua: 'Khen thưởng & Quà',
      phong_trao_su_kien: 'Phong trào & Sự kiện',
      tham_hoi_du_phong: 'Thăm hỏi & Dự phòng',
      chi_khac: 'Khác',
    };

    const catAns = result.answers.category;
    const essAns = result.answers.is_essential;
    const priAns = result.answers.priority_level;

    res.json({
      categoryKey: catAns?.type === 'choice' ? catAns.choice : '',
      suggestedCategory: catAns?.type === 'choice' ? (catMap[catAns.choice] ?? 'Khác') : 'Khác',
      categoryConfidence: catAns?.type === 'choice' ? catAns.confidence : 0,
      isEssentialProb: essAns?.type === 'noul' ? essAns.noul : 0,
      priorityScore: priAns?.type === 'score' ? priAns.score : 0,
      priorityLabel:
        priAns?.type === 'score'
          ? priAns.legend?.[String(Math.round(priAns.score))] ?? ''
          : '',
      priorityConfidence: priAns?.type === 'score' ? priAns.confidence : 0,
    });
  } catch (err: unknown) {
    console.error('Decision classify error:', err);
    const msg = err instanceof Error ? err.message : 'Lỗi phân loại tự động bằng Decisions API.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/score-case-study', async (req, res) => {
  try {
    const schema = z.object({
      scenario: z.string().min(5).max(1500),
      rubricGuide: z.string().min(5).max(1000),
      studentAnswer: z.string().min(10).max(3000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Vui lòng nhập câu trả lời tối thiểu 10 ký tự.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
      return;
    }

    const { scenario, rubricGuide, studentAnswer } = parsed.data;
    const payload = JSON.stringify({
      tinh_huong: scenario,
      tieu_chi_cham: rubricGuide,
      bai_lam_hoc_sinh: studentAnswer,
    });

    const result = await decisionsAi.decisions.create({
      model: 'gemini-decision-2',
      input: payload,
      questions: {
        rubric_score: {
          type: 'score',
          instructions:
            'Chấm điểm bài giải tình huống tài chính của học sinh lớp 12 dựa trên độ chính xác toán học và lập luận thực tế.',
          criteria: [
            'Chưa đạt: lập luận sai lệch hoặc chưa trả lời đúng trọng tâm.',
            'Cơ bản: nhận diện đúng hướng nhưng thiếu số liệu hoặc phân tích còn sơ sài.',
            'Khá: tính toán cơ bản đúng, có so sánh phương án rõ ràng.',
            'Xuất sắc: lập luận chặt chẽ, sử dụng đúng công thức tài chính và có đề xuất thực tiễn tối ưu.',
          ],
        },
        has_math_reasoning: {
          type: 'noul',
          instructions: 'Bài làm có sử dụng con số, công thức hoặc tính toán định lượng tài chính hợp lý không?',
        },
        has_risk_awareness: {
          type: 'noul',
          instructions: 'Bài làm có nhận diện được rủi ro (lạm phát, lãi suất nợ cao hoặc thâm hụt ngân sách) không?',
        },
        recommendation_quality: {
          type: 'choice',
          instructions: 'Đánh giá tính thực tiễn trong giải pháp đề xuất của học sinh.',
          criteria: {
            khong_kha_thi: 'Đề xuất không an toàn hoặc thiếu cơ sở.',
            can_bo_sung: 'Hướng đi ổn nhưng cần thêm kế hoạch dự phòng.',
            rat_hop_ly: 'Giải pháp cân bằng, rõ ràng và có thể áp dụng ngay.',
          },
        },
      },
    });

    if (!result.answers) {
      res.status(400).json({ error: 'Không thể chấm bài trả lời này.' });
      return;
    }

    const scoreAns = result.answers.rubric_score;
    const mathAns = result.answers.has_math_reasoning;
    const riskAns = result.answers.has_risk_awareness;
    const qualAns = result.answers.recommendation_quality;

    const rawScore = scoreAns?.type === 'score' ? scoreAns.score : 0;
    const scoreOutOf10 = Number(((rawScore / 3) * 10).toFixed(1));
    const xpEarned = Math.max(15, Math.round(scoreOutOf10 * 8));

    res.json({
      scoreOutOf10,
      rawScore: Number(rawScore.toFixed(2)),
      confidence: scoreAns?.type === 'score' ? scoreAns.confidence : 0,
      levelLabel:
        scoreAns?.type === 'score'
          ? scoreAns.legend?.[String(Math.round(rawScore))] ?? ''
          : '',
      probabilities: scoreAns?.type === 'score' ? scoreAns.probabilities : {},
      hasMathReasoningProb: mathAns?.type === 'noul' ? mathAns.noul : 0,
      hasRiskAwarenessProb: riskAns?.type === 'noul' ? riskAns.noul : 0,
      recommendationQuality: qualAns?.type === 'choice' ? qualAns.choice : '',
      xpEarned,
    });
  } catch (err: unknown) {
    console.error('Decision rubric scoring error:', err);
    const msg = err instanceof Error ? err.message : 'Lỗi chấm điểm tự động.';
    res.status(500).json({ error: msg });
  }
});

// ==========================================
// 2. Cloud SQL PostgreSQL Routes (Auth Protected)
// ==========================================

const transactionSchema = z.object({
  transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.enum(['income', 'expense']),
  category: z.string().min(1).max(120),
  description: z.string().min(1).max(300),
  unitPrice: z.number().min(0),
  quantity: z.number().positive(),
  amount: z.number().min(0),
  recipient: z.string().max(150).optional(),
  note: z.string().max(400).optional(),
});

app.get('/api/db/bootstrap', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const name = req.user!.name;
    const data = await getBootstrapData(uid, email, name);
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi tải dữ liệu tài khoản.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/db/transactions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = transactionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dữ liệu giao dịch không hợp lệ.' });
      return;
    }
    const created = await createTransaction(req.user!.uid, req.user!.email ?? '', parsed.data);
    res.status(201).json({ transaction: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể lưu giao dịch.';
    res.status(500).json({ error: message });
  }
});

app.put('/api/db/transactions/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Mã giao dịch không hợp lệ.' });
      return;
    }
    const parsed = transactionSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dữ liệu cập nhật không hợp lệ.' });
      return;
    }
    const updated = await updateTransaction(req.user!.uid, id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Không tìm thấy giao dịch.' });
      return;
    }
    res.json({ transaction: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể cập nhật giao dịch.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/db/transactions/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Mã giao dịch không hợp lệ.' });
      return;
    }
    const ok = await deleteTransaction(req.user!.uid, id);
    if (!ok) {
      res.status(404).json({ error: 'Không tìm thấy giao dịch cần xóa.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể xóa giao dịch.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/db/transactions/import', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z.object({ items: z.array(transactionSchema).min(1).max(500) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Danh sách giao dịch nhập vào chưa hợp lệ.' });
      return;
    }
    const created = await bulkImportTransactions(req.user!.uid, req.user!.email ?? '', parsed.data.items);
    res.status(201).json({ transactions: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể nhập hàng loạt giao dịch.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/db/transactions/reset', requireAuth, async (req: AuthRequest, res) => {
  try {
    const inserted = await resetSeedTransactions(req.user!.uid, req.user!.email ?? '');
    res.json({ transactions: inserted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể khôi phục sổ quỹ mẫu.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/db/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        formulaCode: z.string().min(1).max(20),
        title: z.string().min(1).max(200),
        inputsJson: z.string().max(2000),
        resultSummary: z.string().min(1).max(300),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dữ liệu lịch sử không hợp lệ.' });
      return;
    }
    const row = await addCalculationHistory(req.user!.uid, req.user!.email ?? '', parsed.data);
    res.status(201).json({ item: row });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể lưu lịch sử tính toán.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/db/practice', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        questionId: z.string().min(1).max(60),
        questionType: z.enum(['quiz', 'calculation', 'case-study']),
        isCorrect: z.boolean(),
        score: z.number().min(0).max(100),
        xpEarned: z.number().int().min(0).max(200),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Kết quả luyện tập không hợp lệ.' });
      return;
    }
    const out = await recordPracticeAttempt(req.user!.uid, req.user!.email ?? '', parsed.data);
    res.status(201).json(out);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể lưu kết quả luyện tập.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/db/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        lessonSlug: z.string().min(1).max(100),
        completed: z.boolean(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dữ liệu tiến trình không hợp lệ.' });
      return;
    }
    const out = await toggleLessonCompletion(
      req.user!.uid,
      req.user!.email ?? '',
      parsed.data.lessonSlug,
      parsed.data.completed,
    );
    res.json(out);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể cập nhật tiến trình học.';
    res.status(500).json({ error: message });
  }
});

app.put('/api/db/settings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        className: z.string().min(1).max(60).optional(),
        schoolYear: z.string().min(1).max(60).optional(),
        semester: z.string().min(1).max(60).optional(),
        spreadsheetId: z.string().max(150).optional(),
        sheetName: z.string().max(150).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Cài đặt quỹ không hợp lệ.' });
      return;
    }
    const updated = await updateFundSettings(req.user!.uid, req.user!.email ?? '', parsed.data);
    res.json({ settings: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Không thể lưu cài đặt quỹ.';
    res.status(500).json({ error: message });
  }
});

// ==========================================
// 3. Vite Dev / Static Production Serving
// ==========================================
const PORT = 3000;

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FINMATH 12 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FINMATH 12 server:', err);
  process.exit(1);
});
