import {
  AlarmClock,
  Apple,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  Heart,
  Leaf,
  Moon,
  Pill,
  Repeat,
  Sun,
  type LucideIcon,
} from 'lucide-react';

export interface IconOption {
  id: string;
  label: string;
  Icon: LucideIcon;
}

export const REMINDER_ICONS: IconOption[] = [
  { id: 'droplets', label: 'Water', Icon: Droplets },
  { id: 'pill', label: 'Medicine', Icon: Pill },
  { id: 'footprints', label: 'Walk', Icon: Footprints },
  { id: 'leaf', label: 'Greens', Icon: Leaf },
  { id: 'clock', label: 'Break', Icon: Clock },
  { id: 'moon', label: 'Night', Icon: Moon },
  { id: 'sun', label: 'Morning', Icon: Sun },
  { id: 'apple', label: 'Food', Icon: Apple },
  { id: 'coffee', label: 'Drink', Icon: Coffee },
  { id: 'book', label: 'Read', Icon: BookOpen },
  { id: 'dumbbell', label: 'Workout', Icon: Dumbbell },
  { id: 'brain', label: 'Focus', Icon: Brain },
  { id: 'alarm', label: 'Alarm', Icon: AlarmClock },
  { id: 'check', label: 'Task', Icon: CheckCircle2 },
  { id: 'heart', label: 'Health', Icon: Heart },
  { id: 'repeat', label: 'Repeat', Icon: Repeat },
];

// Maps both new clean icon IDs and any legacy emoji stored in Supabase/localStorage
const LEGACY_EMOJI_MAP: Record<string, string> = {
  '💧': 'droplets',
  '💊': 'pill',
  '🚶': 'footprints',
  '🥗': 'leaf',
  '🧘': 'heart',
  '👀': 'clock',
  '🌙': 'moon',
  '☀️': 'sun',
  '🍎': 'apple',
  '🍵': 'coffee',
  '📖': 'book',
  '💪': 'dumbbell',
  '🧠': 'brain',
  '⏰': 'alarm',
  '✅': 'check',
  '❤️': 'heart',
  '🔁': 'repeat',
};

export function resolveIconComponent(iconKey: string | undefined): LucideIcon {
  if (!iconKey) return AlarmClock;
  const mappedId = LEGACY_EMOJI_MAP[iconKey] || iconKey;
  const found = REMINDER_ICONS.find((item) => item.id === mappedId);
  return found ? found.Icon : AlarmClock;
}

export function ReminderIcon({
  icon,
  className = 'w-5 h-5',
  strokeWidth = 2,
}: {
  icon?: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = resolveIconComponent(icon);
  return <Icon className={className} strokeWidth={strokeWidth} />;
}
