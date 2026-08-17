/**
 * Barrel for the house UI primitives, ported from skytutor-agent.
 *
 * Nothing in this directory may import application code — no `@/lib/*`, no
 * `@/types/*`, no next/font, and no literal hex colours. `boundary.test.ts`
 * enforces all of that. The point is that this directory could be lifted into
 * a shared package without edits, exactly as the house layer intends.
 *
 * See docs/DESIGN.md.
 */

export { cn, type ClassValue } from './cn';
export {
  Button,
  IconButton,
  buttonClasses,
  type ButtonProps,
  type IconButtonProps,
  type ButtonVariant,
  type ButtonSize,
} from './Button';
export { Card, CardHeader, CardBody, type CardProps, type CardHeaderProps } from './Card';
export { Badge, type BadgeProps, type BadgeTone } from './Badge';
export {
  Field,
  Input,
  Select,
  Checkbox,
  type FieldProps,
  type InputProps,
  type SelectProps,
  type CheckboxProps,
} from './Field';
export {
  Spinner,
  Skeleton,
  EmptyState,
  type SkeletonProps,
  type EmptyStateProps,
} from './Feedback';
export {
  IconClose,
  IconChevronUp,
  IconChevronDown,
  IconUpload,
  IconAlert,
  IconDownload,
} from './Icon';
