# AGENTS.md — Repository Development Guidelines

These guidelines apply to **every change in this repository**, including new features, bug fixes, refactoring, UI changes, API changes, scripts, configuration, and documentation.

The objective is to maintain a clean, consistent, maintainable, well-tested, and production-ready codebase.

Treat the existing codebase as the source of truth. Understand its architecture and conventions before making changes. Prefer extending existing functionality over introducing new patterns or abstractions.

---

# General Development Principles

## Understand Before Changing

- Always inspect the relevant parts of the codebase before implementing a change.
- Understand how the existing functionality works and how the affected components interact.
- Identify existing functions, hooks, utilities, types, components, and patterns that can be reused.
- Check whether the requested functionality already exists in another part of the application.
- Understand the dependencies and potential side effects of a change before modifying code.
- Do not assume that a new implementation is necessary just because the existing implementation is not immediately obvious.
- Follow the established architecture and conventions unless there is a concrete reason to improve them.

**Never start implementing a feature without first understanding where its responsibilities belong.**

## Keep Changes Focused

- Keep every change as small and focused as reasonably possible.
- Only modify code that is necessary for the requested behavior.
- Do not introduce unrelated improvements, refactoring, formatting changes, or architectural changes.
- Avoid modifying working functionality unless the requested change requires it.
- Do not solve hypothetical problems that are outside the scope of the task.
- Avoid unnecessary dependencies and additional configuration.
- Preserve existing behavior unless a change explicitly requires otherwise.

If a broader refactoring is genuinely necessary, explain why before expanding the scope.

## Prefer Simplicity

- Prefer straightforward implementations over clever or overly abstract solutions.
- Write code that another developer can understand without extensive investigation.
- Avoid premature optimization and premature abstraction.
- Do not introduce abstractions for functionality that is only used once unless there is a clear architectural benefit.
- Avoid deeply nested conditionals and unnecessarily complex control flows.
- Prefer early returns and clearly separated responsibilities.
- Avoid excessive indirection between functions and modules.

The simplest maintainable solution is usually the preferred solution.

# Code Reuse and Maintainability

## Reuse Existing Functionality

**Always prefer reusing existing functionality over implementing something new.**

Before creating a function, hook, utility, component, or helper:

1. Search the codebase for existing implementations with similar responsibilities.
2. Check whether an existing implementation can be extended.
3. Check whether the functionality already exists under a different name or in another layer.
4. Determine whether existing shared functionality can be reused.
5. Only create something new if existing functionality cannot reasonably fulfill the requirement.

Additional rules:

- Never duplicate existing business logic.
- Never create a second implementation of functionality that already exists.
- Do not copy and slightly modify existing functions when the original can be generalized safely.
- Prefer extending existing functions with optional parameters or clearly defined configuration when appropriate.
- Do not create unnecessary wrapper functions that only forward arguments to another function.
- Do not create multiple utilities that perform essentially the same operation.
- Keep shared logic centralized in the appropriate existing module.
- When two pieces of code perform the same operation, consider whether they should use a common implementation.

However, avoid creating overly generic utilities simply to eliminate a few lines of duplication.

# Frontend and UI Development

## Reuse Existing UI Components

**Always reuse existing UI components before creating new ones.**

Before implementing UI functionality:

1. Inspect the existing component library.
2. Search for components with similar appearance or behavior.
3. Check whether existing components support the required configuration.
4. Reuse and extend existing components where appropriate.
5. Only create a new component when existing components cannot reasonably fulfill the requirement.

Rules:

- Do not create duplicate buttons, dialogs, inputs, dropdowns, tables, cards, or other common UI elements.
- Do not implement special-case versions of existing components.
- Do not recreate functionality that already exists in shared UI components.
- Prefer composition and existing component variants over duplicated markup.
- Extend existing components carefully without breaking their current usage.
- Keep shared components reusable and independent of individual feature implementations.
- Avoid creating components that are only thin wrappers around existing components without providing meaningful value.

## Design Consistency

- Follow the existing design system.
- Reuse established colors, typography, spacing, borders, shadows, radii, and layout patterns.
- Use existing design tokens and CSS variables.
- Prefer existing component variants over custom styling.
- Use shadcn primitives for frontend UI.
- Follow the existing component composition patterns.
- Keep the interface simple, intuitive, and predictable.
- Avoid introducing new visual styles without a clear reason.
- Do not use OS-native dialogs, controls, or styling when an existing application component is appropriate.
- Avoid unnecessary visual decoration and excessive animations.

## Layout Stability

Avoid layout shifts wherever possible.

- Reserve space for asynchronously loaded content.
- Use predictable component dimensions.
- Avoid changing element dimensions unnecessarily during loading.
- Keep buttons and other interactive elements dimensionally stable when their state changes.
- Avoid inserting content in a way that unexpectedly moves surrounding elements.
- Use skeletons or existing loading patterns where appropriate.
- Prevent layout shifts caused by validation messages, notifications, and conditional content.
- Consider responsive layouts and different viewport sizes.

## UI States

Every interactive component must handle its relevant states.

Consider:

- Initial state.
- Loading state.
- Success state.
- Empty state.
- Error state.
- Disabled state.
- Validation state.
- Permission-restricted state.

Do not implement only the ideal success scenario.

## Accessibility

- Use semantic HTML.
- Ensure interactive elements are keyboard accessible.
- Provide accessible labels for inputs and controls.
- Use appropriate ARIA attributes where necessary.
- Maintain sufficient color contrast.
- Ensure focus states are visible.
- Do not rely exclusively on color to communicate information.
- Use appropriate heading hierarchy.
- Support screen readers.
- Ensure dialogs and popovers follow accessible interaction patterns.

Accessibility should be considered during implementation, not added as an afterthought.

## Frontend Performance

- Avoid unnecessary re-renders.
- Avoid unnecessary state.
- Keep state as close as reasonably possible to the components that need it.
- Reuse existing hooks and state management patterns.
- Avoid unnecessary `useEffect` usage.
- Prefer derived values over duplicated state.
- Avoid expensive computations during rendering when they can reasonably be avoided.
- Lazy-load larger features where appropriate.
- Avoid unnecessary dependencies and oversized imports.
- Clean up subscriptions, event listeners, and other resources when necessary.

Do not optimize prematurely, but avoid introducing obvious performance problems.

# Testing

Meaningful tests are mandatory.

**A change is not complete until its relevant tests pass.**

Use Vitest (`npm test`) and follow the existing test conventions.

Keep tests next to the code they cover, matching the existing `*.test.ts` naming patterns.

## Test Observable Behavior

Tests should verify behavior that users or callers can actually observe.

Avoid testing implementation details that make tests unnecessarily brittle.

## Test Quality

- Use descriptive test names.
- Keep tests focused.
- Avoid unnecessary mocking.
- Mock external dependencies when appropriate.
- Do not mock the functionality that the test is supposed to verify.
- Reuse test utilities and fixtures.
- Keep test data predictable.
- Ensure tests are independent of execution order.
- Avoid flaky tests and arbitrary timeouts.
- Do not weaken or remove tests simply to make a change pass.

## Verification

After implementing a change:

1. Run the relevant tests.
2. Run the complete test suite when appropriate.
3. Run TypeScript type checking.
4. Run the production build.
5. Run linting if configured.
6. Review the final diff.
7. Check for unintended changes.

Do not claim that tests or builds passed unless they were actually executed successfully.

If a check cannot be executed, explicitly report why.

If a test fails:

- Determine whether the failure is caused by the new implementation or an existing issue.
- Fix failures introduced by the change.
- Do not ignore failures without explaining them.

# Documentation and Versioning

Documentation must remain synchronized with the implementation.

## README

When a change affects functionality, configuration, setup, usage, architecture, or deployment, update the root `README.md` where appropriate.

Documentation should explain:

- What the functionality does.
- How it is configured.
- How it is used.
- Any relevant limitations.
- Any new environment variables.
- Any changes to setup or deployment.
- Any relevant prerequisites.

Do not add documentation that merely repeats obvious implementation details.

Do not leave outdated instructions after changing functionality.

## Version Number

After every completed change, update the version number in the root `package.json`.

Use the following version format:

`0.0.nnn`

Rules:

- Increment the final numeric segment by one for each completed change.
- Preserve the first and second version segments as `0.0`.
- Do not reset or reuse an existing version number.
- Check the current version before incrementing.
- Do not update the version for intermediate development steps within the same requested change.
- Update the version only once when the complete change is finished.
- Ensure the root `package.json` contains the correct final version.

Example:

`0.0.12` → `0.0.13`

# Required Completion Report

After every completed change, provide a report using exactly this structure:

## Summary

One sentence explaining why the change was made.

## Description

Two or three sentences explaining:

- What was changed.
- Which application areas or functionality are affected.
- How the change was verified.

Mention relevant test results, type checking, linting, and build results.

If a check could not be performed or failed, state that explicitly.

Example:

**Summary**

Improve API authentication handling to prevent unauthorized access to user resources.

**Description**

Updated the API authorization middleware to enforce resource ownership and reused the existing permission utilities. Added tests covering successful access, unauthorized requests, and cross-user resource access. Verified with Vitest, TypeScript checks, and the production build.
