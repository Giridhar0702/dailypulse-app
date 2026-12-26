import type { AppSettings, Reminder } from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  vibrationEnabled: true,
  notificationsEnabled: true,
  quietHoursEnabled: true,
  quietHoursStart: '22:30',
  quietHoursEnd: '06:30',
  defaultSnoozeMinutes: 10,
  theme: 'system',
  hasCompletedOnboarding: false,
};

export const STARTER_REMINDERS: Reminder[] = [
  {
    id: 'starter-water',
    title: 'Drink a glass of water',
    kind: 'interval',
    enabled: true,
    icon: '💧',
    color: 'sky',
    notes: 'Stay hydrated throughout the day',
    intervalMinutes: 60,
    startTime: '08:00',
    endTime: '21:00',
    createdAt: Date.now() - 5000,
  },
  {
    id: 'starter-walk',
    title: 'Daily morning walk',
    kind: 'daily',
    enabled: true,
    icon: '🚶',
    color: 'emerald',
    notes: '30 minutes brisk walk outdoors for fresh air & energy',
    time: '07:00',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    createdAt: Date.now() - 4000,
  },
  {
    id: 'starter-greens',
    title: 'Eat greens & veggies',
    kind: 'daily',
    enabled: true,
    icon: '🥗',
    color: 'lime',
    notes: 'Include fresh leafy greens or salad with your lunch',
    time: '12:30',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    createdAt: Date.now() - 3000,
  },
  {
    id: 'starter-morning-tablet',
    title: 'Morning tablet',
    kind: 'medicine',
    enabled: true,
    icon: '💊',
    color: 'rose',
    dosage: '1 tablet',
    foodTiming: 'after_food',
    notes: 'Take with a full glass of water',
    steps: [
      'Check the right tablet & dose',
      'Have breakfast first',
      'Swallow with a full glass of water',
      'Mark as taken below',
    ],
    time: '08:30',
    followUpMinutes: 10,
    persistent: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    createdAt: Date.now() - 2000,
  },
  {
    id: 'starter-night-tablet',
    title: 'Night tablet',
    kind: 'medicine',
    enabled: true,
    icon: '🌙',
    color: 'violet',
    dosage: '1 tablet',
    foodTiming: 'after_food',
    notes: 'Before sleep after dinner',
    steps: [
      'Finish dinner',
      'Take tablet with warm water',
      'Mark as taken to stop alerts',
    ],
    time: '21:00',
    followUpMinutes: 10,
    persistent: true,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    createdAt: Date.now() - 1000,
  },
];

export interface QuickTemplate {
  label: string;
  draft: Omit<Reminder, 'id' | 'createdAt'>;
}

export const QUICK_TEMPLATES: QuickTemplate[] = [
  {
    label: 'Drink Water (1h)',
    draft: {
      title: 'Drink a glass of water',
      kind: 'interval',
      enabled: true,
      icon: '💧',
      color: 'sky',
      notes: 'Keep your body hydrated',
      intervalMinutes: 60,
      startTime: '08:00',
      endTime: '21:00',
    },
  },
  {
    label: 'Stretch Break (45m)',
    draft: {
      title: 'Stand up & stretch',
      kind: 'interval',
      enabled: true,
      icon: '🧘',
      color: 'amber',
      notes: 'Move your shoulders, neck & legs for 2 minutes',
      intervalMinutes: 45,
      startTime: '09:00',
      endTime: '18:00',
    },
  },
  {
    label: 'Eye Rest (30m)',
    draft: {
      title: '20-20-20 Eye break',
      kind: 'interval',
      enabled: true,
      icon: '👀',
      color: 'teal',
      notes: 'Look 20 feet away for 20 seconds',
      intervalMinutes: 30,
      startTime: '09:00',
      endTime: '19:00',
    },
  },
  {
    label: 'Morning Walk',
    draft: {
      title: 'Daily walk',
      kind: 'daily',
      enabled: true,
      icon: '🚶',
      color: 'emerald',
      notes: '30 minutes walk',
      time: '06:30',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    },
  },
  {
    label: 'Eat Greens',
    draft: {
      title: 'Eat greens & salad',
      kind: 'daily',
      enabled: true,
      icon: '🥗',
      color: 'lime',
      notes: 'Fresh vegetables / spinach / greens',
      time: '12:30',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    },
  },
  {
    label: 'Tablet / Medicine',
    draft: {
      title: 'Take tablet',
      kind: 'medicine',
      enabled: true,
      icon: '💊',
      color: 'rose',
      dosage: '1 tablet',
      foodTiming: 'after_food',
      notes: 'Take with warm water',
      steps: [
        'Confirm the medicine & dosage',
        'Take with water',
        'Tap Mark Taken to confirm',
      ],
      time: '09:00',
      followUpMinutes: 10,
      persistent: true,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    },
  },
];

export const COLOR_OPTIONS = [
  { id: 'teal', label: 'Teal', bg: 'bg-teal-100 dark:bg-teal-950/60', text: 'text-teal-700 dark:text-teal-300', dot: 'bg-teal-500', ring: 'ring-teal-500' },
  { id: 'emerald', label: 'Emerald', bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500', ring: 'ring-emerald-500' },
  { id: 'lime', label: 'Greens', bg: 'bg-lime-100 dark:bg-lime-950/60', text: 'text-lime-700 dark:text-lime-300', dot: 'bg-lime-500', ring: 'ring-lime-500' },
  { id: 'sky', label: 'Sky', bg: 'bg-sky-100 dark:bg-sky-950/60', text: 'text-sky-700 dark:text-sky-300', dot: 'bg-sky-500', ring: 'ring-sky-500' },
  { id: 'amber', label: 'Amber', bg: 'bg-amber-100 dark:bg-amber-950/60', text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-500', ring: 'ring-amber-500' },
  { id: 'rose', label: 'Rose', bg: 'bg-rose-100 dark:bg-rose-950/60', text: 'text-rose-700 dark:text-rose-300', dot: 'bg-rose-500', ring: 'ring-rose-500' },
  { id: 'violet', label: 'Violet', bg: 'bg-violet-100 dark:bg-violet-950/60', text: 'text-violet-700 dark:text-violet-300', dot: 'bg-violet-500', ring: 'ring-violet-500' },
];

export const ICON_OPTIONS = ['💧', '💊', '🚶', '🥗', '🧘', '👀', '🌙', '☀️', '🍎', '🍵', '📖', '💪', '🧠', '⏰', '✅', '❤️'];

export function getColorClasses(colorId: string) {
  return COLOR_OPTIONS.find((c) => c.id === colorId) || COLOR_OPTIONS[0];
}
