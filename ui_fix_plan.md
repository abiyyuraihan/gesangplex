# UI/UX Fix Plan

## Goal

Fix visual inconsistencies, spacing issues, and "messy" layout reported by the user across Home, Products, Custom Cuts, and About pages. Specifically addressing contrast, alignment, and fixed navbar overlap.

## Identified Issues

1.  **Navbar Overlap:** The Navbar is `fixed` and `h-20` (80px).
    - `src/app/products/page.tsx`: Uses `py-12` (48px). Content is likely partially hidden behind the navbar.
    - `src/app/custom-cuts/page.tsx`: Hero section might need adjustment to ensuring content isn't too high.
2.  **Font Configuration:** `globals.css` might not be correctly mapping the `next/font` variables to Tailwind utilities in V4 syntax.
3.  **Color/Contrast:** "Color and section didn't match" implies inconsistency in dark/light mode handling.
    - Need to ensure `bg-background` and `text-foreground` are the defaults, and specific sections distinctly override both.

## Proposed Changes

### 1. Global CSS (`src/app/globals.css`)

- Update `@theme` to properly map font variables.
- Ensure default background/foreground colors are solid.

### 2. Navbar Spacing Fixes

- **Products Page:** Increase top padding to `pt-24` or `pt-28`.
- **Custom Cuts Page:** Verify hero content spacing.
- **Home Page:** Ensure Hero text is visually centered with navbar taken into account.

### 3. Visual Polish

- **Products Page:**
  - Improve card styling (shadows, borders).
  - Ensure "Filter/Sort" area (currently empty comment) doesn't look broken.
- **Custom Cuts Page:**
  - Refine Gradient backgrounds to be smoother.
- **About Page:**
  - Check `text-zinc-500` contrast.

## Execution Steps

1.  **Update `globals.css`**: Fix font definitions.
2.  **Fix `src/app/products/page.tsx`**: Add top padding, refine grid.
3.  **Fix `src/app/custom-cuts/page.tsx`**: Adjust hero alignment.
4.  **Fix `src/app/page.tsx`**: Refine Hero and Feature section transitions.
5.  **Fix `src/app/about/page.tsx`**: Adjust typography contrast.
