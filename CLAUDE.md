# blindspot

Follow [AGENTS.md](AGENTS.md) for project conventions, verification and release instructions. See [README.md](README.md) for architecture and setup.

### Git Commit Guidelines

**Clean commit messages**: Never include "Generated with Claude Code" or similar AI attribution messages
**No co-authoring**: Do not add Co-Authored-By lines for Claude in commit messages
**Professional format**: Use conventional commit format (feat:, fix:, docs:, style:, refactor:, etc.)
**Technical focus**: Describe what was changed and why, not how it was generated
**Concise descriptions**: Keep commit messages focused on the actual code changes and their purpose

### Development Notes

**Do not run dev server**: Do not run `npm run dev` or any development server commands

### UI Styling Guidelines

Never use any font weight (I've set-up the custom font in the css file and I want everything to be consistent).

### Claude Guidance

- never use capital letters

## Design System

### Design Tokens (defined in `tailwind.config.js`)

#### Color Palette

- **Primary**: Blue shades (`primary-50` through `primary-900`) - Used for main actions and links
- **Accent**: Purple shades (`accent-50` through `accent-900`) - Used for secondary actions and gradients
- **Gold**: Custom gold colors with sparkle variant - Used for special CTAs and highlights
- **Semantic**: Standard success (green), error (red), and info (blue) colors

#### Background Gradients

- **Light Mode**: `from-blue-50 via-white to-purple-50` (functional pages)
- **Dark Mode**: `from-gray-900 via-black to-gray-950` (all pages)
- **Intentional Dark**: Landing and feedback pages use dark backgrounds regardless of theme

### Component Classes (defined in `src/index.css`)

#### Button Variants

- `.btn-primary` - Blue-to-purple gradient for main actions
- `.btn-secondary` - Solid blue for secondary actions
- `.btn-gold` - Gold gradient for special CTAs (landing page)
- `.btn-ghost` - Text-only with hover underline for subtle actions
- `.btn-danger` - Red for destructive actions
- `.btn-icon` - Icon-only buttons with hover states

#### Form Elements

- `.input-base` - Standardized input styling with focus states
- `.textarea-base` - Extends input-base for textareas

#### Cards & Containers

- `.card-base` - Basic card with background, border, shadow
- `.card-hover` - Extends card-base with hover effects
- `.card-interactive` - Extends card-hover with cursor and focus states

#### Typography Classes

- `.text-heading-1` through `.text-heading-4` - Semantic heading styles
- `.text-body` - Standard body text with proper contrast
- `.text-body-secondary` - Secondary body text
- `.text-caption` - Small caption text
- `.text-muted` - Muted/disabled text

### Usage Guidelines

1. **Always use design token classes** instead of raw Tailwind colors
2. **Button hierarchy**: Primary > Secondary > Ghost > Icon for visual priority
3. **Card consistency**: Use card-\* classes for all container elements
4. **Text contrast**: Use semantic text classes for proper light/dark mode contrast
5. **Focus states**: All interactive elements include focus rings for accessibility

### Theme Strategy

- **Functional pages** (Dashboard, AuthForm): Light backgrounds in light mode, dark in dark mode
- **Brand pages** (Landing, FeedbackForm): Intentionally dark for dramatic effect and brand identity
- **Consistent elements**: Header, buttons, and interactive elements adapt to theme appropriately