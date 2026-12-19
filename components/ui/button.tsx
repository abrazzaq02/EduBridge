import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Chunky "sticker" buttons: 2px outline, hard offset shadow, press-in on click.
// Minimum height is 44px for thumb-friendly targets.
const buttonVariants = cva(
  "press inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border-2 border-outline font-bold whitespace-nowrap select-none outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-grape-strong text-white shadow-hard-sm hover:brightness-110",
        outline: "bg-surface text-foreground shadow-hard-sm hover:bg-accent",
        butter: "bg-butter text-ink shadow-hard-sm hover:brightness-105",
        secondary: "bg-lilac text-ink shadow-hard-sm hover:brightness-105",
        ghost: "border-transparent bg-transparent text-foreground hover:bg-accent",
        destructive: "bg-destructive text-white shadow-hard-sm hover:brightness-110 dark:text-ink",
        link: "border-transparent bg-transparent text-link underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-11 px-4 text-[15px]",
        sm: "min-h-11 px-3 text-sm",
        lg: "min-h-13 max-w-full shrink px-6 py-2 text-base whitespace-normal text-center",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
