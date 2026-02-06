---
inclusion: always
---

# Design System Rules

## Project Overview
This is a keyboard navigation accessibility testing application built with React, TypeScript, and Tailwind CSS.

## Technology Stack
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS (utility-first)
- **Build Tool**: Vite
- **Component Pattern**: Functional components with hooks

## Design Tokens & Styling

### Colors
- **Primary**: Blue (`bg-blue-600`, `hover:bg-blue-700`, `focus:ring-blue-500`)
- **Background**: Gray scale (`bg-gray-50`, `bg-white`)
- **Text**: Gray scale (`text-gray-900`, `text-gray-600`, `text-gray-800`)
- **Error States**: Red (`bg-red-50`, `border-red-200`, `text-red-800`)
- **Disabled States**: Gray (`bg-gray-400`)

### Typography
- **Headings**: `text-3xl font-bold` for main titles
- **Body**: Default system font stack (Segoe UI, Roboto, etc.)
- **Subtext**: `text-gray-600` for secondary information

### Spacing
- **Container**: `max-w-7xl mx-auto px-4`
- **Sections**: `py-6`, `py-8` for vertical spacing
- **Components**: `p-6`, `p-4` for internal padding
- **Gaps**: `gap-4` for flex layouts

### Border Radius
- **Standard**: `rounded-md` for inputs and buttons
- **Cards**: `rounded-lg` for larger containers

### Shadows
- **Header**: `shadow-sm`
- **Cards**: `shadow-md`

## Component Patterns

### Form Elements
- **Inputs**: Full-width with border, focus ring, and disabled states
  ```tsx
  className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
  ```

- **Buttons**: Primary action style with hover and disabled states
  ```tsx
  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
  ```

### Layout
- **Page Structure**: Header with white background, main content area with gray background
- **Cards**: White background with rounded corners and shadow
- **Responsive**: Mobile-first with max-width containers

### Accessibility
- Focus states with visible rings (`focus:ring-2`)
- Disabled states clearly indicated
- Semantic HTML structure
- ARIA-compliant form elements

## Figma Integration Guidelines

When implementing designs from Figma:

1. **Replace Tailwind classes** from Figma output with project-consistent utilities
2. **Reuse existing components** instead of creating duplicates
3. **Match color tokens**: Use blue-600/700 for primary actions, gray scale for backgrounds
4. **Maintain spacing**: Use established padding/margin patterns (px-4, py-6, etc.)
5. **Preserve accessibility**: Ensure focus states, disabled states, and semantic HTML
6. **Visual parity**: Strive for 1:1 match with Figma designs while respecting design system

## File Structure
- Components: `frontend/src/components/`
- Types: `frontend/src/types.ts`
- Styles: Tailwind utilities + `frontend/src/index.css`
- Entry: `frontend/src/main.tsx`
