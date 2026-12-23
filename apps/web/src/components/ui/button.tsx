import type { ComponentProps } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
const styles = cva(
  'inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 font-semibold text-sm no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-0 bg-primary text-primary-foreground hover:bg-foreground',
        outline: 'border border-solid border-primary bg-transparent text-primary'
      }
    },
    defaultVariants: { variant: 'default' }
  }
);
export function Button({
  asChild = false,
  variant,
  className,
  type,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof styles> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(styles({ variant }), className)}
      {...props}
    />
  );
}
