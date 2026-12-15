import { Component, HostBinding, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn.util';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#4F46E5] text-white',
        secondary: 'border-transparent bg-[#F1F5F9] text-[#475569]',
        destructive: 'border-transparent bg-[#FFF1F2] text-[#E11D48]',
        outline: 'border-[#E2E8F0] bg-white text-[#334155]',
        success: 'border-transparent bg-[#ECFDF5] text-[#059669]',
        warning: 'border-transparent bg-[#FFFBEB] text-[#D97706]',
        info: 'border-transparent bg-[#EEF2FF] text-[#4F46E5]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

type BadgeVariants = VariantProps<typeof badgeVariants>;

@Component({
  selector: 'ui-badge',
  standalone: true,
  template: `<ng-content></ng-content>`,
})
export class BadgeComponent {
  variant = input<BadgeVariants['variant']>('default');
  class = input<string>('');

  @HostBinding('class')
  get hostClasses() {
    return cn(badgeVariants({ variant: this.variant(), className: this.class() }));
  }
}
