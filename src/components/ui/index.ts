/**
 * UI Components with Premium Animations
 * Export all animated components from this index file
 */

// Page Transitions
export {
  default as PageTransition,
  SectionTransition,
  StaggeredContainer,
  StaggeredItem,
} from "./PageTransition";

// Buttons
export {
  default as Button,
  IconButton,
} from "./Button";

// Cards
export {
  default as Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardGroup,
  AnimatedCard,
} from "./Card";

// Skeleton Loaders
export {
  Skeleton,
  SkeletonText,
  ProjectCardSkeleton,
  FileCardSkeleton,
  AnnotationItemSkeleton,
  StatCardSkeleton,
  ActivityItemSkeleton,
  TableRowSkeleton,
  SkeletonGroup,
  UserAvatarSkeleton,
  ButtonSkeleton,
  InputSkeleton,
  BadgeSkeleton,
  ImageSkeleton,
} from "./Skeleton";

// Toast Notifications
export {
  default as ToastProvider,
  useToast,
  toast,
  setToastFn,
} from "./Toast";
export type { Toast, ToastType } from "./Toast";

// Confetti
export {
  default as ConfettiTrigger,
  useConfetti,
  ApprovalConfetti,
} from "./Confetti";

// Empty States
export {
  default as EmptyState,
  NoFilesEmptyState,
  NoProjectsEmptyState,
  NoAnnotationsEmptyState,
  NoNotificationsEmptyState,
  NoSearchResultsEmptyState,
  ErrorEmptyState,
} from "./EmptyState";

// Form Inputs
export {
  Input,
  Textarea,
  SearchInput,
  PasswordInput,
} from "./Input";

// Modal
export {
  default as Modal,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalContent,
  ModalFooter,
} from "./Modal";

// Dropdown Menu
export {
  default as DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "./DropdownMenu";
