/**
 * Central icon registry (lucide-svelte).
 * Deep imports keep the type checker and bundle small.
 * Data stored in IndexedDB keeps only icon keys, never components.
 */
import Bell from 'lucide-svelte/icons/bell'
import BookOpen from 'lucide-svelte/icons/book-open'
import Briefcase from 'lucide-svelte/icons/briefcase'
import Bus from 'lucide-svelte/icons/bus'
import CalendarDays from 'lucide-svelte/icons/calendar-days'
import Check from 'lucide-svelte/icons/check'
import Circle from 'lucide-svelte/icons/circle'
import ChevronLeft from 'lucide-svelte/icons/chevron-left'
import ChevronRight from 'lucide-svelte/icons/chevron-right'
import CircleCheck from 'lucide-svelte/icons/circle-check'
import Droplets from 'lucide-svelte/icons/droplets'
import Dumbbell from 'lucide-svelte/icons/dumbbell'
import Flame from 'lucide-svelte/icons/flame'
import Footprints from 'lucide-svelte/icons/footprints'
import Gamepad2 from 'lucide-svelte/icons/gamepad-2'
import Gift from 'lucide-svelte/icons/gift'
import Headphones from 'lucide-svelte/icons/headphones'
import Heart from 'lucide-svelte/icons/heart'
import House from 'lucide-svelte/icons/house'
import Inbox from 'lucide-svelte/icons/inbox'
import Laptop from 'lucide-svelte/icons/laptop'
import Settings from 'lucide-svelte/icons/settings'
import Trash2 from 'lucide-svelte/icons/trash-2'
import Download from 'lucide-svelte/icons/download'
import Upload from 'lucide-svelte/icons/upload'
import Pencil from 'lucide-svelte/icons/pencil'
import Clock from 'lucide-svelte/icons/clock'
import Moon from 'lucide-svelte/icons/moon'
import NotebookPen from 'lucide-svelte/icons/notebook-pen'
import Package from 'lucide-svelte/icons/package'
import PenLine from 'lucide-svelte/icons/pen-line'
import Pill from 'lucide-svelte/icons/pill'
import Plus from 'lucide-svelte/icons/plus'
import Receipt from 'lucide-svelte/icons/receipt'
import Salad from 'lucide-svelte/icons/salad'
import Search from 'lucide-svelte/icons/search'
import ShoppingBag from 'lucide-svelte/icons/shopping-bag'
import Sparkles from 'lucide-svelte/icons/sparkles'
import Sun from 'lucide-svelte/icons/sun'
import Utensils from 'lucide-svelte/icons/utensils'
import Wallet from 'lucide-svelte/icons/wallet'
import X from 'lucide-svelte/icons/x'

export const icons = {
  // navigation / ui
  home: House,
  wallet: Wallet,
  notes: NotebookPen,
  calendar: CalendarDays,
  'check-circle': CircleCheck,
  plus: Plus,
  search: Search,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  bell: Bell,
  sun: Sun,
  moon: Moon,
  flame: Flame,
  check: Check,
  circle: Circle,
  x: X,
  inbox: Inbox,
  settings: Settings,
  trash: Trash2,
  download: Download,
  upload: Upload,
  edit: Pencil,
  clock: Clock,

  // money categories
  utensils: Utensils,
  bus: Bus,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  gamepad: Gamepad2,
  pill: Pill,
  house: House,
  package: Package,
  briefcase: Briefcase,
  laptop: Laptop,
  gift: Gift,

  // habits
  footprints: Footprints,
  dumbbell: Dumbbell,
  'book-open': BookOpen,
  droplets: Droplets,
  salad: Salad,
  headphones: Headphones,
  'pen-line': PenLine,
  sparkles: Sparkles,
  heart: Heart,
}

export type IconKey = keyof typeof icons

type IconComponent = typeof Sparkles

export function getIcon(key: string | undefined): IconComponent {
  return (key && (icons as Record<string, IconComponent>)[key]) || Sparkles
}
