export type ISODate = string; // YYYY-MM-DD (local time)
export type Importance = 'low' | 'medium' | 'high' | 'critical';
export type EffortType = 'quick' | 'multiday';
export type ReminderRule = 'auto' | 'dayBefore' | 'none';
export type DayColor = 'red' | 'green' | 'blue';

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: ISODate;
  dueTime: string; // HH:mm
  /** Total hours of work needed. */
  estimatedHours: number;
  /** Number of calendar days the work is spread over (1 for quick tasks). */
  spanDays: number;
  effort: EffortType;
  /** Category colour (hex). */
  color: string;
  importance: Importance;
  reminder: ReminderRule;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskDraft = Omit<Task, 'id' | 'completed' | 'completedAt' | 'createdAt' | 'updatedAt'>;

export interface Settings {
  dailyBudgetHours: number;
  notificationsEnabled: boolean;
  weekStartsOn: 0 | 1;
}

export interface AppData {
  version: 1;
  tasks: Task[];
  settings: Settings;
  dismissedAlerts: string[];
  firedAlerts: string[];
}

export type ReminderStage = 'dayBefore' | 'hoursBefore' | 'start' | 'halfway' | 'final';
export type ReminderLevel = 'info' | 'warn' | 'urgent';

export interface ReminderEvent {
  id: string;
  taskId: string;
  stage: ReminderStage;
  /** ISO datetime when the reminder should fire. */
  at: string;
  level: ReminderLevel;
  title: string;
  body: string;
}

export type Severity = 'info' | 'warn' | 'critical';

export interface AnalysisWarning {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
  taskIds: string[];
}

export interface DailySplit {
  taskId: string;
  title: string;
  hoursPerDay: number;
  days: number;
  startDate: ISODate;
  dueDate: ISODate;
  text: string;
  overBudget: boolean;
}

export interface DayLoad {
  date: ISODate;
  hours: number;
  budget: number;
  over: boolean;
}

export interface AnalysisResult {
  generatedAt: string;
  status: 'ok' | 'tight' | 'overloaded';
  headline: string;
  warnings: AnalysisWarning[];
  splits: DailySplit[];
  dayLoads: DayLoad[];
  /** Hours of work due within the next 7 days (incl. overdue). */
  needHours7: number;
  /** Free hours in the next 7 days given the daily budget. */
  availHours7: number;
  loadPercent: number;
  overdueCount: number;
}

/** Plug an LLM in here later: return extra advice lines for the current analysis. */
export interface AnalysisProvider {
  name: string;
  enhance(result: AnalysisResult, tasks: Task[]): Promise<string[]>;
}
