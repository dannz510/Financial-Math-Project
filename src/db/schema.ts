import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  xp: integer('xp').notNull().default(0),
  streakDays: integer('streak_days').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const fundTransactions = pgTable('fund_transactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  transactionDate: text('transaction_date').notNull(), // YYYY-MM-DD
  type: text('type').notNull(), // 'income' | 'expense'
  category: text('category').notNull(),
  description: text('description').notNull(),
  unitPrice: doublePrecision('unit_price').notNull().default(0),
  quantity: doublePrecision('quantity').notNull().default(1),
  amount: doublePrecision('amount').notNull().default(0),
  recipient: text('recipient').default(''),
  note: text('note').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const calculationHistory = pgTable('calculation_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  formulaCode: text('formula_code').notNull(), // FIN-01 .. FIN-09
  title: text('title').notNull(),
  inputsJson: text('inputs_json').notNull(),
  resultSummary: text('result_summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const practiceAttempts = pgTable('practice_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  questionId: text('question_id').notNull(),
  questionType: text('question_type').notNull(), // quiz | calculation | case-study
  isCorrect: boolean('is_correct').notNull().default(false),
  score: doublePrecision('score').notNull().default(0),
  xpEarned: integer('xp_earned').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const lessonProgress = pgTable(
  'lesson_progress',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    lessonSlug: text('lesson_slug').notNull(),
    completed: boolean('completed').notNull().default(true),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('lesson_progress_user_slug_idx').on(table.userId, table.lessonSlug)],
);

export const fundSettings = pgTable('fund_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  className: text('class_name').notNull().default('12A1'),
  schoolYear: text('school_year').notNull().default('2026–2027'),
  semester: text('semester').notNull().default('Học kỳ I'),
  spreadsheetId: text('spreadsheet_id').default(''),
  sheetName: text('sheet_name').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  transactions: many(fundTransactions),
  history: many(calculationHistory),
  attempts: many(practiceAttempts),
  progress: many(lessonProgress),
  settings: one(fundSettings),
}));

export const fundTransactionsRelations = relations(fundTransactions, ({ one }) => ({
  user: one(users, { fields: [fundTransactions.userId], references: [users.id] }),
}));

export const calculationHistoryRelations = relations(calculationHistory, ({ one }) => ({
  user: one(users, { fields: [calculationHistory.userId], references: [users.id] }),
}));

export const practiceAttemptsRelations = relations(practiceAttempts, ({ one }) => ({
  user: one(users, { fields: [practiceAttempts.userId], references: [users.id] }),
}));

export const lessonProgressRelations = relations(lessonProgress, ({ one }) => ({
  user: one(users, { fields: [lessonProgress.userId], references: [users.id] }),
}));

export const fundSettingsRelations = relations(fundSettings, ({ one }) => ({
  user: one(users, { fields: [fundSettings.userId], references: [users.id] }),
}));
