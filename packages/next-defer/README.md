# next-defer

A `<Defer>` component (plus a `useDefer` hook and a `deferred()` factory) for
React/Next.js that lets you **declaratively control when** a component's JavaScript is
downloaded and displayed. Inspired by Angular's [`@defer`](https://angular.dev/guide/templates/defer).

`next/dynamic` already splits code into chunks, but fetches the chunk as soon as the
component mounts. With `next-defer` it is possible to pick the **trigger** that kicks
off the download, with its own placeholder/loading/error states and optional prefetch
separate from display.

```tsx
import { Defer } from 'next-defer';

<Defer
  load={() => import('./HeavyChart')}
  on="viewport"
  placeholder={<Skeleton />}
  loading={<Spinner />}
/>;
```

## Why

A heavy component (chart, editor, map, chat) that not every visitor will use shouldn't
compete for the main thread on first page load. `next-defer` makes the condition that
justifies paying that cost explicit, right in the JSX.

## Installation

```bash
pnpm add next-defer
# or: npm install next-defer / yarn add next-defer
```

Peer dependencies: `react >= 18` and, optionally, `next >= 14` (the library works in any
React app, not just Next.js). This package ships with a `'use client'` banner, so it
works directly from Server Components with no extra setup via `deferred()`.

## Usage

### `<Defer>`

```tsx
<Defer
  load={() => import('./HeavyChart')}
  on="interaction"
  props={{ data }}
  placeholder={<button>Load chart</button>}
  loading={<Spinner />}
  error={(retry) => <button onClick={retry}>Retry</button>}
/>
```

| Prop | Type | Description |
| --- | --- | --- |
| `load` | `() => Promise<{ default: ComponentType<P> }>` | Same shape as a dynamic `import()`. `P` is inferred from it. |
| `props` | `P` | Props passed to the loaded component once visible. |
| `placeholder` | `ReactNode` | Rendered before the trigger fires. |
| `loading` | `ReactNode` | Rendered while the module is being downloaded. |
| `error` | `ReactNode \| ((retry: () => void) => ReactNode)` | Static, or a render-prop with a `retry()` function. |
| `UseDeferOptions` | — | `on`, `prefetch`, `loadingDelay`, `minPlaceholderTime`, `minLoadingTime`, `onStateChange` |

### `useDefer`

For full control over rendering instead of the `<Defer>` component:

```tsx
const { ref, viewportRef, state, module, retry } = useDefer(
  () => import('./HeavyChart'),
  { on: 'hover' },
);
```

You need to attach both refs to your own markup for the triggers to work:

```tsx
<div ref={ref as React.RefObject<HTMLDivElement>}>
  <span ref={viewportRef as React.RefObject<HTMLSpanElement>} />
  {/* your placeholder/loading/error/content here, based on `state` */}
</div>
```

- `ref` goes on the element that should react to `interaction` or `hover` (click,
  touch, keydown, or mouse-enter on that element fires the trigger) — as long as no
  custom `ref` was given inside the trigger option itself.
- `viewportRef` is a separate element just for the `viewport` trigger. It exists
  because `viewport` works by checking, via `IntersectionObserver`, whether an element
  is visible on screen, and that check only works on an element with actual layout
  (width and height). If your wrapper has no size of its own (for example `display:
  contents`), `viewport` would never fire on it. So `viewportRef` gives it a small,
  separate element to watch instead. If you're not using `viewport` at all, you can
  skip rendering the `viewportRef` span.

### `deferred()` (for Server Components)

`<Defer load={...} />` requires passing a function (`load`) as a prop, and React Server
Components doesn't allow passing functions from a Server Component to a Client
Component. `deferred()` works around this by pre-capturing `load` and the options once,
inside a `'use client'` file:

```tsx
// components/DeferredChart.tsx
'use client';
import { deferred } from 'next-defer';

export const DeferredChart = deferred(() => import('./HeavyChart'), {
  on: 'interaction',
  placeholder: <button>Load</button>,
});
```

```tsx
// app/page.tsx (Server Component)
import { DeferredChart } from '../components/DeferredChart';

export default function Page() {
  return <DeferredChart data={data} />;
}
```

> Calling `deferred()` directly inside a Server Component's own module **does not
> work** — it fails the build ("Attempted to call deferred() from the server but
> deferred is on the client"). It must be called once inside its own `'use client'`
> file, as shown above.

## Triggers (`on` / `prefetch`)

```ts
type Trigger =
  | 'idle'
  | { idle: { timeout?: number } }
  | 'viewport'
  | { viewport: { ref?: ElementRef; rootMargin?: string; threshold?: number } }
  | 'interaction'
  | { interaction: { ref: ElementRef } }
  | 'hover'
  | { hover: { ref: ElementRef } }
  | { timer: Duration }        // Duration = number | `${number}ms` | `${number}s`
  | { when: boolean };
```

- **`idle`** — fires via `requestIdleCallback` (falls back to `setTimeout(fn, 1)` in
  browsers without support).
- **`viewport`** — fires when the element enters the viewport (`IntersectionObserver`).
- **`interaction`** — fires on the first `click`, `touchstart`, or `keydown`.
- **`hover`** — fires on the first `mouseenter`.
- **`timer`** — fires after a fixed duration.
- **`when`** — fires when a boolean you control becomes `true` (useful for arbitrary
  conditions from your own application).

`on` accepts a single `Trigger` or an array, in which case it behaves as an OR:
whichever fires first wins, and the rest are disarmed.

`prefetch` uses the same syntax, but only downloads the module in the background
without changing what's displayed — useful for, say, prefetching on `hover` while
content is only shown on `click`.

Any trigger that depends on an element (`viewport`/`interaction`/`hover`) accepts a
custom `ref` to observe/listen on a different element than the `<Defer>` wrapper.

## Timing options

| Option | Effect |
| --- | --- |
| `loadingDelay` | Only shows `loading` if the download is still pending after this delay (avoids a loading flash on fast downloads). |
| `minPlaceholderTime` | Keeps `placeholder` visible for at least this long, even if the trigger fires sooner. |
| `minLoadingTime` | Keeps `loading` visible for at least this long, even if the module has already resolved. |
| `onStateChange` | Callback invoked on every `state` transition (`'placeholder' \| 'loading' \| 'visible' \| 'error'`). |

## License

[MIT](./LICENSE)
