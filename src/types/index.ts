export type NavTab = 'beranda' | 'agenda' | 'gym' | 'profil';
export type AppView =
  | NavTab
  | 'study'
  | 'finance'
  | 'health'
  | 'files'
  | 'productivity'
  | 'tools';

export type WeightUnit = 'kg' | 'lb';

export type HomeWidgetId =
  | 'study'
  | 'finance'
  | 'gym'
  | 'habits'
  | 'health'
  | 'files'
  | 'tools';

export interface HomeWidgetConfig {
  id: HomeWidgetId;
  visible: boolean;
  order: number;
}

export interface UserProfile {
  name: string;
  subtitle: string;
  weightUnit: WeightUnit;
  waterTargetMl: number;
  pinHash?: string;
  notificationsEnabled: boolean;
  onboardingCompleted?: boolean;
  homeWidgets: HomeWidgetConfig[];
}

/* ==================== STUDY ==================== */
export type CourseAlarmMode = 'off' | 'silent' | 'sound';

export interface Course {
  id: string;
  name: string;
  lecturer: string;
  dayOfWeek: number; // 0=Minggu, 1=Senin, ... 6=Sabtu
  startTime: string; // "10:00"
  endTime: string; // "11:40"
  location: string;
  reminderMinutes: number;
  alarmMode?: CourseAlarmMode;
}

export type TaskPriority = 'rendah' | 'sedang' | 'tinggi';
export type StudyTaskStatus = 'belum_dimulai' | 'berjalan' | 'selesai';

export interface StudyTask {
  id: string;
  title: string;
  description: string;
  courseId?: string;
  courseName: string;
  dueDate: string; // YYYY-MM-DD
  priority: TaskPriority;
  status: StudyTaskStatus;
  createdAt: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  courseId?: string;
  courseName: string;
  type: 'pdf' | 'catatan' | 'tautan';
  content: string;
  tags: string[];
  linkedFileId?: string;
  updatedAt: string;
}

/* ==================== FINANCE ==================== */
export type ExpenseCategory =
  | 'Makan'
  | 'Transportasi'
  | 'Kuliah'
  | 'Hiburan'
  | 'Belanja'
  | 'Gym';

export type TransactionCategory = ExpenseCategory | 'Pemasukan';
export type TransactionType = 'pengeluaran' | 'pemasukan';
export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer' | 'E-Wallet' | 'Kartu';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  note: string;
  createdAt: string;
}

export interface Budget {
  category: ExpenseCategory;
  monthlyLimit: number;
}

/* ==================== HEALTH ==================== */
export interface WaterLog {
  id: string;
  date: string; // YYYY-MM-DD
  amountMl: number;
  time: string; // HH:mm
}

export interface SleepLog {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  quality: 'nyenyak' | 'cukup' | 'kurang';
  note: string;
}

export interface BodyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  chestCm?: number;
  waistCm?: number;
  armCm?: number;
  note: string;
}

export interface ActivityLog {
  id: string;
  date: string; // YYYY-MM-DD
  steps: number;
  minutes: number;
  source: 'manual' | 'gym';
  gymSessionId?: string;
  note: string;
}

/* ==================== GYM ==================== */
export type MuscleGroup =
  | 'dada'
  | 'punggung'
  | 'bahu'
  | 'lengan'
  | 'kaki'
  | 'perut'
  | 'kardio';

export type MachineIllustrationKey =
  | 'chest_press'
  | 'incline_dumbbell'
  | 'lat_pulldown'
  | 'seated_row'
  | 'shoulder_press'
  | 'lateral_raise'
  | 'bicep_curl'
  | 'tricep_pushdown'
  | 'leg_press'
  | 'leg_extension'
  | 'cable_crunch'
  | 'treadmill'
  | 'generic';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipmentType: 'Mesin' | 'Kabel' | 'Dumbbell' | 'Kardio' | 'Berat badan';
  illustrationKey: MachineIllustrationKey;
  unit: WeightUnit;
  gymNote?: string;
}

export interface GymSet {
  id: string;
  sessionId: string;
  exerciseId: string;
  setNumber: number;
  weightKg: number; // Always stored internally in kg
  reps: number;
  completed: boolean;
}

export interface GymSession {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes: number;
  note: string;
  createdAt: string;
}

export type PRType = 'max_weight' | 'max_volume' | 'est_1rm';

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  type: PRType;
  value: number;
  date: string;
  sourceSessionId: string;
}

export type GymGoalType =
  | 'sessions_count'
  | 'exercise_weight_1set'
  | 'exercise_est_1rm'
  | 'weekly_frequency'
  | 'monthly_hours';

export interface GymGoal {
  id: string;
  month: string; // YYYY-MM
  title: string;
  type: GymGoalType;
  exerciseId?: string;
  targetValue: number;
  startValue?: number;
}

export interface GymSchedule {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  title: string;
  muscleFocus: string;
  completed: boolean;
}

/* ==================== FILES ==================== */
export type FileFolder = 'kuliah' | 'keuangan' | 'pribadi';
export type FileKind = 'pdf' | 'image' | 'text' | 'other';

export interface StoredFile {
  id: string;
  name: string;
  folder: FileFolder;
  kind: FileKind;
  mimeType: string;
  sizeBytes: number;
  isFavorite: boolean;
  isProtected: boolean;
  encryptedText?: string; // AES-GCM payload when protected
  previewNote?: string;
  createdAt: string;
  lastOpenedAt: string;
}

/* ==================== PRODUCTIVITY ==================== */
export type DailyTaskStatus = 'belum_dimulai' | 'berjalan' | 'selesai' | 'dilewati';

export interface DailyTask {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  durationMinutes?: number;
  status: DailyTaskStatus;
  note?: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  targetLabel: string;
  completedDates: string[]; // YYYY-MM-DD[]
  skippedDates?: string[];
}

export interface FocusSession {
  id: string;
  title: string;
  durationMinutes: number;
  date: string; // YYYY-MM-DD
  completedAt: string;
}

/* ==================== TOOLS ==================== */
export type ToolId =
  | 'converter'
  | 'math'
  | 'price_scanner'
  | 'music'
  | 'dev_toolkit'
  | 'qr_toolkit';

export interface ShoppingItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  store: string;
  category: ExpenseCategory;
  checked: boolean;
  loggedToFinance?: boolean;
  createdAt: string;
}

export interface MathScore {
  id: string;
  level: 'mudah' | 'sedang' | 'sulit';
  score: number;
  totalQuestions: number;
  durationSeconds: number;
  date: string;
}

export interface PlaylistTrack {
  id: string;
  title: string;
  artist: string;
  type: 'builtin' | 'local';
  builtinMode?: 'rain' | 'warm' | 'white';
  durationLabel: string;
}

/* ==================== APP STATE ==================== */
export interface AppState {
  version: number;
  profile: UserProfile;
  courses: Course[];
  studyTasks: StudyTask[];
  studyMaterials: StudyMaterial[];
  transactions: Transaction[];
  budgets: Budget[];
  waterLogs: WaterLog[];
  sleepLogs: SleepLog[];
  bodyMetrics: BodyMetric[];
  activityLogs: ActivityLog[];
  exercises: Exercise[];
  gymSessions: GymSession[];
  gymSets: GymSet[];
  gymGoals: GymGoal[];
  gymSchedules: GymSchedule[];
  files: StoredFile[];
  dailyTasks: DailyTask[];
  habits: Habit[];
  focusSessions: FocusSession[];
  shoppingItems: ShoppingItem[];
  mathScores: MathScore[];
  playlist: PlaylistTrack[];
  recentTools: ToolId[];
  readNotificationIds: string[];
}
