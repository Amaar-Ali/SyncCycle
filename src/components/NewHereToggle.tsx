import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface NewHereToggleProps {
  active: boolean;
  onToggle: (origin: { x: number; y: number }) => void;
  disabled?: boolean;
  className?: string;
}

/** Compact pill — lives beside greeting, not a hero control. */
const NewHereToggle = forwardRef<HTMLButtonElement, NewHereToggleProps>(
  function NewHereToggle({ active, onToggle, disabled, className }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        aria-pressed={active}
        aria-label={active ? 'Turn off New Here mode' : 'Turn on New Here mode'}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          onToggle({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          });
        }}
        className={cn(
          'quiet-ring inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[0.65rem] font-bold tracking-wide transition-all duration-300 ease-quiet active:scale-[0.97] disabled:opacity-50',
          active
            ? 'border-primary/30 bg-coral-soft text-primary shadow-sm'
            : 'border-border bg-card text-muted-foreground hover:text-foreground',
          className,
        )}
      >
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full transition-colors',
            active ? 'bg-primary' : 'bg-muted-foreground/50',
          )}
        />
        New Here
      </button>
    );
  },
);

export default NewHereToggle;
