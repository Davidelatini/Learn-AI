import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#EEF3FC] text-[#2D6BE4]',
        secondary: 'border-transparent bg-[#F7F7F5] text-[#6B6B6B]',
        destructive: 'border-transparent bg-red-100 text-red-700',
        outline: 'border-border text-[#6B6B6B]',
        success: 'border-transparent bg-green-100 text-green-700',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
