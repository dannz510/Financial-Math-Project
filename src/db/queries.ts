import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  calculationHistory,
  fundSettings,
  fundTransactions,
  lessonProgress,
  practiceAttempts,
  users,
} from './schema.ts';
import {
  INITIAL_CLASS_FUND_SETTINGS,
  SEED_CLASS_FUND_TRANSACTIONS,
  type FundTransactionInput,
} from '../data/seedFund.ts';

const DB_ERROR_MSG = 'Lỗi truy vấn cơ sở dữ liệu. Vui lòng thử lại sau.';

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const [existing] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? email.split('@')[0] ?? 'Học sinh',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? existing?.displayName ?? email.split('@')[0] ?? 'Học sinh',
          updatedAt: new Date(),
        },
      })
      .returning();

    const user = result[0];

    // Seed initial class fund settings & reference 12A1 transactions only on very first account creation
    if (!existing && user) {
      await db
        .insert(fundSettings)
        .values({
          userId: user.id,
          ...INITIAL_CLASS_FUND_SETTINGS,
        })
        .onConflictDoNothing();

      await db.insert(fundTransactions).values(
        SEED_CLASS_FUND_TRANSACTIONS.map((tx) => ({
          userId: user.id,
          transactionDate: tx.transactionDate,
          type: tx.type,
          category: tx.category,
          description: tx.description,
          unitPrice: tx.unitPrice,
          quantity: tx.quantity,
          amount: tx.amount,
          recipient: tx.recipient ?? '',
          note: tx.note ?? '',
        })),
      );
    }

    return user;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getBootstrapData(uid: string, email: string, displayName?: string) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const [transactions, history, attempts, progress, settingsRows] = await Promise.all([
      db
        .select()
        .from(fundTransactions)
        .where(eq(fundTransactions.userId, user.id))
        .orderBy(desc(fundTransactions.transactionDate), desc(fundTransactions.id)),
      db
        .select()
        .from(calculationHistory)
        .where(eq(calculationHistory.userId, user.id))
        .orderBy(desc(calculationHistory.createdAt))
        .limit(40),
      db
        .select()
        .from(practiceAttempts)
        .where(eq(practiceAttempts.userId, user.id))
        .orderBy(desc(practiceAttempts.createdAt))
        .limit(100),
      db.select().from(lessonProgress).where(eq(lessonProgress.userId, user.id)),
      db.select().from(fundSettings).where(eq(fundSettings.userId, user.id)).limit(1),
    ]);

    return {
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        xp: user.xp,
        streakDays: user.streakDays,
      },
      transactions,
      history,
      attempts,
      completedLessons: progress.filter((p) => p.completed).map((p) => p.lessonSlug),
      settings: settingsRows[0] ?? {
        ...INITIAL_CLASS_FUND_SETTINGS,
      },
    };
  } catch (error) {
    console.error('Database bootstrap failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createTransaction(uid: string, email: string, input: FundTransactionInput) {
  try {
    const user = await getOrCreateUser(uid, email);
    const [created] = await db
      .insert(fundTransactions)
      .values({
        userId: user.id,
        transactionDate: input.transactionDate,
        type: input.type,
        category: input.category,
        description: input.description,
        unitPrice: input.unitPrice,
        quantity: input.quantity,
        amount: input.amount,
        recipient: input.recipient ?? '',
        note: input.note ?? '',
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Create transaction failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateTransaction(
  uid: string,
  id: number,
  input: Partial<FundTransactionInput>,
) {
  try {
    const [user] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!user) throw new Error('Không tìm thấy tài khoản.');
    const [updated] = await db
      .update(fundTransactions)
      .set({
        ...(input.transactionDate !== undefined ? { transactionDate: input.transactionDate } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.unitPrice !== undefined ? { unitPrice: input.unitPrice } : {}),
        ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
        ...(input.amount !== undefined ? { amount: input.amount } : {}),
        ...(input.recipient !== undefined ? { recipient: input.recipient } : {}),
        ...(input.note !== undefined ? { note: input.note } : {}),
      })
      .where(and(eq(fundTransactions.id, id), eq(fundTransactions.userId, user.id)))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Update transaction failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function deleteTransaction(uid: string, id: number) {
  try {
    const [user] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!user) return false;
    const deleted = await db
      .delete(fundTransactions)
      .where(and(eq(fundTransactions.id, id), eq(fundTransactions.userId, user.id)))
      .returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Delete transaction failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function bulkImportTransactions(
  uid: string,
  email: string,
  items: FundTransactionInput[],
) {
  try {
    const user = await getOrCreateUser(uid, email);
    if (items.length === 0) return [];
    const created = await db
      .insert(fundTransactions)
      .values(
        items.map((tx) => ({
          userId: user.id,
          transactionDate: tx.transactionDate,
          type: tx.type,
          category: tx.category,
          description: tx.description,
          unitPrice: tx.unitPrice,
          quantity: tx.quantity,
          amount: tx.amount,
          recipient: tx.recipient ?? '',
          note: tx.note ?? '',
        })),
      )
      .returning();
    return created;
  } catch (error) {
    console.error('Bulk import failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function resetSeedTransactions(uid: string, email: string) {
  try {
    const user = await getOrCreateUser(uid, email);
    await db.delete(fundTransactions).where(eq(fundTransactions.userId, user.id));
    const inserted = await db
      .insert(fundTransactions)
      .values(
        SEED_CLASS_FUND_TRANSACTIONS.map((tx) => ({
          userId: user.id,
          transactionDate: tx.transactionDate,
          type: tx.type,
          category: tx.category,
          description: tx.description,
          unitPrice: tx.unitPrice,
          quantity: tx.quantity,
          amount: tx.amount,
          recipient: tx.recipient ?? '',
          note: tx.note ?? '',
        })),
      )
      .returning();
    return inserted;
  } catch (error) {
    console.error('Reset seed transactions failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function addCalculationHistory(
  uid: string,
  email: string,
  payload: { formulaCode: string; title: string; inputsJson: string; resultSummary: string },
) {
  try {
    const user = await getOrCreateUser(uid, email);
    const [row] = await db
      .insert(calculationHistory)
      .values({
        userId: user.id,
        ...payload,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Add calculation history failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function recordPracticeAttempt(
  uid: string,
  email: string,
  payload: {
    questionId: string;
    questionType: string;
    isCorrect: boolean;
    score: number;
    xpEarned: number;
  },
) {
  try {
    const user = await getOrCreateUser(uid, email);
    const [attempt] = await db
      .insert(practiceAttempts)
      .values({
        userId: user.id,
        ...payload,
      })
      .returning();

    const newXp = user.xp + payload.xpEarned;
    await db
      .update(users)
      .set({ xp: newXp, updatedAt: new Date() })
      .where(eq(users.id, user.id));

    return { attempt, xp: newXp };
  } catch (error) {
    console.error('Record practice attempt failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function toggleLessonCompletion(
  uid: string,
  email: string,
  lessonSlug: string,
  completed: boolean,
) {
  try {
    const user = await getOrCreateUser(uid, email);
    const [existing] = await db
      .select()
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.lessonSlug, lessonSlug)))
      .limit(1);

    await db
      .insert(lessonProgress)
      .values({
        userId: user.id,
        lessonSlug,
        completed,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonSlug],
        set: { completed, updatedAt: new Date() },
      });

    let xpDelta = 0;
    if (completed && !existing?.completed) xpDelta = 40;
    if (!completed && existing?.completed) xpDelta = -40;
    const newXp = Math.max(0, user.xp + xpDelta);

    if (xpDelta !== 0) {
      await db.update(users).set({ xp: newXp, updatedAt: new Date() }).where(eq(users.id, user.id));
    }

    return { lessonSlug, completed, xp: newXp };
  } catch (error) {
    console.error('Toggle lesson progress failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateFundSettings(
  uid: string,
  email: string,
  input: {
    className?: string;
    schoolYear?: string;
    semester?: string;
    spreadsheetId?: string;
    sheetName?: string;
  },
) {
  try {
    const user = await getOrCreateUser(uid, email);
    const [existing] = await db
      .select()
      .from(fundSettings)
      .where(eq(fundSettings.userId, user.id))
      .limit(1);

    if (!existing) {
      const [created] = await db
        .insert(fundSettings)
        .values({
          userId: user.id,
          ...INITIAL_CLASS_FUND_SETTINGS,
          ...input,
        })
        .returning();
      return created;
    }

    const [updated] = await db
      .update(fundSettings)
      .set({
        ...(input.className !== undefined ? { className: input.className } : {}),
        ...(input.schoolYear !== undefined ? { schoolYear: input.schoolYear } : {}),
        ...(input.semester !== undefined ? { semester: input.semester } : {}),
        ...(input.spreadsheetId !== undefined ? { spreadsheetId: input.spreadsheetId } : {}),
        ...(input.sheetName !== undefined ? { sheetName: input.sheetName } : {}),
        updatedAt: new Date(),
      })
      .where(eq(fundSettings.userId, user.id))
      .returning();
    return updated;
  } catch (error) {
    console.error('Update fund settings failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}
