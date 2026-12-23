import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
const styles = cva(
  'inline-flex items-center rounded-full border border-solid px-2 py-1 text-xs font-semibold normal-case',
  {
    variants: {
      variant: {
        default: 'border-primary text-primary',
        outline: 'border-muted-foreground text-muted-foreground',
        destructive: 'border-destructive text-destructive'
      }
    },
    defaultVariants: { variant: 'outline' }
  }
);
export function Badge({
  className,
  variant,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof styles>) {
  return <span data-slot="badge" className={cn(styles({ variant }), className)} {...props} />;
}
