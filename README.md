# react-org-chart 🌳

**An interactive org chart for React.** Show who reports to whom, find anybody, drag people to a new
manager and export the whole chart to PNG or SVG. It reads the flat `id` + `parentId` rows you already
have in your database.

[![npm version](https://img.shields.io/npm/v/@fullstackcolombia/react-org-chart)](https://www.npmjs.com/package/@fullstackcolombia/react-org-chart)
[![license](https://img.shields.io/npm/l/@fullstackcolombia/react-org-chart)](https://www.npmjs.com/package/@fullstackcolombia/react-org-chart)
![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue)
![React](https://img.shields.io/badge/React-18%20%7C%2019-61dafb)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)

![Org chart with a selected person, the chain of command highlighted and a folded branch](https://unpkg.com/@fullstackcolombia/react-org-chart@0.1.0/docs/preview.png)

MIT licensed. No watermark, no account, no runtime dependencies.
Documentación en español: [README.es.md](https://github.com/fullstackcolombia/react-org-chart/blob/main/README.es.md)

## 🎮 DEMO

Try it in your browser: **[probar-plugins.vercel.app/react-org-chart](https://probar-plugins.vercel.app/react-org-chart)**

## 📚 Contents

- [DEMO](#-demo)
- [Features](#-features)
- [Installation](#-installation)
- [Quick start](#-quick-start)
- [Your data](#-your-data)
- [Usage examples](#-usage-examples)
- [Next.js](#-nextjs-app-router)
- [API reference](#-api-reference)
- [Exporting](#-exporting)
- [Theming](#-theming)
- [Languages](#-languages)
- [Keyboard and accessibility](#-keyboard-and-accessibility)
- [Troubleshooting](#-troubleshooting)

## ✨ Features

- 🗂️ **Flat data**: `id` + `parentId`, as it comes from a SQL table; `fromTree` converts nested objects
- 🖱️ **Drag to reorganize**: with mouse, touch or keyboard, and never into a cycle. Add your own rules with `canMove`
- 🔍 **Search that finds people**: ignores case and accents, unfolds the branch and centers the result
- 🪪 **Your own cards**: render any React component, or use the standard card with photo or initials
- 🧭 **Four orientations**, a compact mode that stacks leaves, and three line styles
- 🪗 **Folding** with a counter of hidden people; the card you press never jumps
- ⚡ **Built for large companies**: only the visible cards are in the DOM
- 📤 **Export to PNG and SVG**: the whole chart, not just what is on screen
- 🩹 **Tolerates bad data**: duplicate ids, missing managers and cycles are reported, not thrown
- ♿ **Accessible**: `tree` pattern, full keyboard support and screen reader announcements
- 🌗 **Light, dark and automatic themes**, English and Spanish, SSR-safe and written in TypeScript

Common uses: company directories, HR systems, reporting lines, branches and cost centers, account hierarchies.

![The same chart in the dark theme, left to right](https://unpkg.com/@fullstackcolombia/react-org-chart@0.1.0/docs/dark.png)

## 📦 Installation

```bash
npm install @fullstackcolombia/react-org-chart
```

```bash
yarn add @fullstackcolombia/react-org-chart
```

```bash
pnpm add @fullstackcolombia/react-org-chart
```

Then import the stylesheet **once** in your app, for example in `main.tsx` or `app/layout.tsx`:

```tsx
import '@fullstackcolombia/react-org-chart/styles.css';
```

## 🚀 Quick start

```tsx
import { OrgChart } from '@fullstackcolombia/react-org-chart';
import '@fullstackcolombia/react-org-chart/styles.css';

const people = [
  { id: '1', parentId: null, name: 'Emma Clark', title: 'CEO' },
  { id: '2', parentId: '1', name: 'Liam Turner', title: 'CTO' },
  { id: '3', parentId: '1', name: 'Olivia Reed', title: 'Head of Sales' },
  { id: '4', parentId: '2', name: 'Noah Brooks', title: 'Developer' },
];

export function QuickStart() {
  return <OrgChart defaultValue={people} style={{ height: 500 }} />;
}
```

The chart is 480 px high unless you set another height with `style` or `className`.

## 📊 Your data

Each person is one object. Only `id`, `parentId` and `name` are required.

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier |
| `parentId` | `string \| null` | `id` of the manager; `null` for the top level. Several roots are allowed |
| `name` | `string` | Shown on the card and read by screen readers |
| `title` | `string` | Position |
| `tag` | `string` | Area, branch or team |
| `image` | `string` | Photo URL; without it, or if it fails, the initials are shown |
| `color` | `string` | Accent color, any CSS color |
| `data` | `T` | Anything else you need in `renderNode` |

Search looks in `name`, `title` and `tag`.

## 📖 Usage examples

Import the stylesheet once, as shown above. Every example is complete.

### 1. Show rows from your database

```tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

interface EmployeeRow {
  id: number;
  manager_id: number | null;
  full_name: string;
  position: string;
}

const toNode = (row: EmployeeRow): OrgNode => ({
  id: String(row.id),
  parentId: row.manager_id === null ? null : String(row.manager_id),
  name: row.full_name,
  title: row.position,
});

export function CompanyChart({ rows }: { rows: EmployeeRow[] }) {
  return <OrgChart value={rows.map(toNode)} />;
}
```

### 2. Drag people to a new manager and save it

`onChange` is called once per move, with the new list and what changed.

```tsx
import { useState } from 'react';
import { OrgChart, type MoveEvent, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function EditableChart({ initial }: { initial: OrgNode[] }) {
  const [people, setPeople] = useState(initial);

  const handleChange = async (next: OrgNode[], move: MoveEvent) => {
    const previous = people;
    setPeople(next);
    const response = await fetch(`/api/employees/${move.node.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ managerId: move.toParentId }),
    });
    if (!response.ok) setPeople(previous);
  };

  return <OrgChart value={people} onChange={handleChange} editable />;
}
```

### 3. Decide which moves are allowed

Moves that would create a cycle are always rejected. `canMove` adds your rules, and the card under the
pointer shows whether the move is valid.

```tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function RestrictedChart({ people }: { people: OrgNode[] }) {
  const tagOf = (id: string | null) => people.find((person) => person.id === id)?.tag;

  return (
    <OrgChart
      defaultValue={people}
      editable
      canMove={({ node, toParentId }) => toParentId !== null && tagOf(toParentId) === node.tag}
    />
  );
}
```

### 4. Draw your own card

Declare the size with `nodeSize`. Buttons, links and fields inside the card keep working: they do not
select the card or start a drag.

```tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

interface Employee {
  email: string;
  vacancies: number;
}

export function CustomCards({ people }: { people: OrgNode<Employee>[] }) {
  return (
    <OrgChart<Employee>
      defaultValue={people}
      nodeSize={{ width: 240, height: 110 }}
      renderNode={(person, state) => (
        <article className={state.selected ? 'employee employee--selected' : 'employee'}>
          <strong>{person.name}</strong>
          <span>{state.descendantCount} people in the team</span>
          <a href={`mailto:${person.data?.email}`}>Write an email</a>
        </article>
      )}
    />
  );
}
```

### 5. Start from nested data

```tsx
import { fromTree, OrgChart } from '@fullstackcolombia/react-org-chart';

interface Department {
  code: string;
  label: string;
  children?: Department[];
}

const company: Department = {
  code: 'HQ',
  label: 'Headquarters',
  children: [
    { code: 'OPS', label: 'Operations' },
    { code: 'FIN', label: 'Finance', children: [{ code: 'TAX', label: 'Taxes' }] },
  ],
};

const nodes = fromTree([company], {
  node: (item) => ({ id: item.code, name: item.label }),
  children: (item) => item.children,
});

export function Departments() {
  return <OrgChart defaultValue={nodes} />;
}
```

### 6. Fit wide teams: compact and left to right

`compact` stacks the people without reports, which makes wide charts much narrower.

```tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function CompactChart({ people }: { people: OrgNode[] }) {
  return <OrgChart defaultValue={people} compact orientation="left" connector="curve" />;
}
```

### 7. Open only the first levels

`0` shows the top level, `1` adds their direct reports, and so on.

```tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function OverviewChart({ people }: { people: OrgNode[] }) {
  return <OrgChart defaultValue={people} defaultExpandedDepth={1} />;
}
```

### 8. Show the details of the selected person

Selecting a card also highlights the line up to the top.

```tsx
import { useState } from 'react';
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function ChartWithDetails({ people }: { people: OrgNode[] }) {
  const [person, setPerson] = useState<OrgNode | null>(null);

  return (
    <>
      <OrgChart defaultValue={people} selectedId={person?.id ?? null} onSelect={setPerson} />
      {person && (
        <aside>
          <h2>{person.name}</h2>
          <p>{person.title}</p>
        </aside>
      )}
    </>
  );
}
```

### 9. Control the chart from your own buttons

```tsx
import { useRef } from 'react';
import { OrgChart, type OrgChartHandle, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function ChartWithButtons({ people, myId }: { people: OrgNode[]; myId: string }) {
  const chart = useRef<OrgChartHandle>(null);

  return (
    <>
      <button type="button" onClick={() => chart.current?.centerOn(myId)}>Find me</button>
      <button type="button" onClick={() => chart.current?.collapseAll()}>Collapse all</button>
      <button type="button" onClick={() => chart.current?.fit()}>Fit</button>
      <OrgChart ref={chart} defaultValue={people} toolbar={false} />
    </>
  );
}
```

### 10. Upload the chart as an image

```tsx
import { useRef } from 'react';
import { OrgChart, type OrgChartHandle, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function ChartForReports({ people }: { people: OrgNode[] }) {
  const chart = useRef<OrgChartHandle>(null);

  const upload = async () => {
    const image = await chart.current?.toBlob({ background: '#ffffff', includeCollapsed: true });
    if (!image) return;
    const form = new FormData();
    form.append('file', image, 'org-chart.png');
    await fetch('/api/reports', { method: 'POST', body: form });
  };

  return (
    <>
      <OrgChart ref={chart} defaultValue={people} />
      <button type="button" onClick={() => void upload()}>Attach to the report</button>
    </>
  );
}
```

### 11. Warn about problems in the data

The chart is still drawn: a repeated id keeps its first row, and people with an unknown manager go to the
top level.

```tsx
import { useCallback, useState } from 'react';
import { OrgChart, type OrgChartError, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function CheckedChart({ people }: { people: OrgNode[] }) {
  const [problems, setProblems] = useState<string[]>([]);
  const report = useCallback((error: OrgChartError) => {
    setProblems((list) => [...list, `${error.code}: ${error.nodeId ?? ''}`]);
  }, []);

  return (
    <>
      <OrgChart value={people} onError={report} />
      <ul>{problems.map((problem, i) => <li key={i}>{problem}</li>)}</ul>
    </>
  );
}
```

## ▲ Next.js (App Router)

The package is marked with `"use client"` and is safe to render on the server. Import the stylesheet in
the layout:

```tsx
// app/layout.tsx
import type { ReactNode } from 'react';
import '@fullstackcolombia/react-org-chart/styles.css';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

A Server Component can load the people and pass them to the chart:

```tsx
// app/team/page.tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

async function getPeople(): Promise<OrgNode[]> {
  const response = await fetch('https://api.example.com/people');
  return response.json();
}

export default async function TeamPage() {
  return <OrgChart defaultValue={await getPeople()} />;
}
```

Functions such as `onChange` or `renderNode` cannot be passed from a Server Component: put the chart in
your own file with `'use client'` when you need them.

To call `fromTree` on the server, import it from the `/data` entry, which has no `"use client"`:

```ts
import { fromTree } from '@fullstackcolombia/react-org-chart/data';
```

## 📋 API reference

### `<OrgChart>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `OrgNode<T>[]` | – | Controlled data |
| `defaultValue` | `OrgNode<T>[]` | `[]` | Initial data when uncontrolled |
| `onChange` | `(nodes, move) => void` | – | Called once per move. In controlled mode, nothing changes until you apply `nodes` |
| `editable` | `boolean` | `false` | Allows moving people |
| `canMove` | `(move) => boolean` | – | Extra rule for each possible move |
| `renderNode` | `(node, state) => ReactNode` | standard card | Content of each card |
| `nodeSize` | `NodeSize \| (node) => NodeSize` | `220 × 88` | Size of the cards, in pixels |
| `orientation` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | Side where the top level sits |
| `compact` | `boolean` | `false` | Stacks sibling people without reports |
| `connector` | `'step' \| 'curve' \| 'straight'` | `'step'` | Line style |
| `collapsedIds` | `string[]` | – | Folded people, controlled |
| `defaultCollapsedIds` | `string[]` | – | Folded people at the start |
| `defaultExpandedDepth` | `number` | all open | Levels open at the start. Ignored with `defaultCollapsedIds` |
| `onCollapsedChange` | `(ids) => void` | – | Called when something is folded or unfolded |
| `selectedId` | `string \| null` | – | Selected person, controlled |
| `defaultSelectedId` | `string \| null` | `null` | Selected person at the start |
| `onSelect` | `(node \| null) => void` | – | Click on a card, or on the background to clear |
| `toolbar` | `boolean` | `true` | Search, zoom, fold and export controls |
| `onError` | `(error: OrgChartError) => void` | – | Problems in the data, and failed exports from the toolbar |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'auto'` | `auto` follows the system |
| `locale` | `'en' \| 'es'` | `'en'` | Language of the interface |
| `labels` | `Partial<Labels>` | – | Overrides any text |
| `className` | `string` | – | Added to the root element |
| `style` | `CSSProperties` | – | Applied to the root element |
| `ref` | `Ref<OrgChartHandle>` | – | See the methods below |

Changing the data never moves the view. The second argument of `renderNode` has `depth`, `childCount`,
`descendantCount`, `collapsed`, `selected` and `matched`. `MoveEvent` has `node`, `fromParentId` and
`toParentId`.

### Ref methods

| Method | Description |
|---|---|
| `fit()` | Shows the whole chart, down to a zoom of 10%. If it is still larger, shows the top level |
| `zoomTo(scale)` | Zoom around the center; `1` is 100%. Limits: `0.1` to `2.5` |
| `centerOn(id)` | Centers a person, unfolding the branch if needed |
| `expandAll()` / `collapseAll()` | Unfolds or folds everything and fits the view |
| `search(text)` | Highlights the matches, centers the first and returns their ids. An empty text clears |
| `toBlob(options?)` | Image of the whole chart. See [Exporting](#-exporting) |

### Functions

| Function | Description |
|---|---|
| `fromTree(roots, { node, children })` | Converts nested objects to the flat list. Also in `@fullstackcolombia/react-org-chart/data` |

### Errors

`OrgChartError` has a `code`, a `message` in English and, for data problems, the `nodeId`.

| Code | Meaning | What the chart does |
|---|---|---|
| `DUPLICATE_ID` | Two people share an id | Keeps the first |
| `MISSING_PARENT` | The manager is not in the list | Shows the person at the top level |
| `CYCLE` | Somebody ends up reporting to themselves | Breaks the cycle at one person, who goes to the top level |
| `EXPORT_FAILED` | The image could not be created | `toBlob` rejects |

### Types

`OrgNode`, `OrgChartProps`, `OrgChartHandle`, `NodeState`, `NodeSize`, `MoveEvent`, `Orientation`,
`ExportOptions`, `OrgChartErrorCode`, `Labels` and `Locale`.

## 📤 Exporting

The toolbar downloads PNG and SVG files. `toBlob` gives you the file instead:

| Option | Type | Default | Description |
|---|---|---|---|
| `type` | `'image/png' \| 'image/svg+xml'` | `'image/png'` | Format |
| `scale` | `number` | `2` | Pixel density of the PNG. Lowered when the image would exceed the browser limits |
| `background` | `string \| null` | theme background | `null` is transparent |
| `includeCollapsed` | `boolean` | `false` | Also draws the folded branches |

- The export always uses the **standard card**. The content of `renderNode` is not copied.
- Photos are embedded in the file. The server of the photos must allow it with
  [CORS](https://developer.mozilla.org/docs/Web/HTTP/CORS); otherwise that person is exported with initials.

## 🎨 Theming

Set any of these variables on the chart, or on a class passed with `className`:

```css
.my-chart {
  --roc-accent: #7c3aed;
  --roc-radius: 4px;
}
```

| Variable | Light | Dark | Used for |
|---|---|---|---|
| `--roc-accent` | `#2563eb` | `#6ea8fe` | Selection, highlighted line, search matches |
| `--roc-bg` | `#ffffff` | `#0d1117` | Background |
| `--roc-fg` | `#1f2328` | `#e6edf3` | Main text |
| `--roc-muted` | `#59636e` | `#9da7b3` | Secondary text |
| `--roc-surface` | `#ffffff` | `#161b22` | Cards and buttons |
| `--roc-subtle` | `#eef1f4` | `#262c36` | Background of the initials |
| `--roc-border` | `#d8dee4` | `#30363d` | Borders |
| `--roc-line` | `#818b98` | `#6e7681` | Lines between people |
| `--roc-ok` | `#1a7f37` | `#3fb950` | Valid destination |
| `--roc-danger` | `#cf222e` | `#f85149` | Invalid destination |
| `--roc-radius` | `10px` | `10px` | Corners |

## 🌍 Languages

English and Spanish are included. Change any text with `labels`, or pass all of them to add a language:

```tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function SpanishChart({ people }: { people: OrgNode[] }) {
  return (
    <OrgChart defaultValue={people} locale="es" labels={{ search: 'Buscar por nombre o cargo' }} />
  );
}
```

Texts can contain placeholders such as `{name}`, `{target}` or `{count}`. Your editor lists every key of
the `Labels` type.

## ⌨ Keyboard and accessibility

The chart is a single tab stop. These keys work while a card has the focus:

| Key | Action |
|---|---|
| Arrows | Move through the chart as it is drawn: manager, reports and people of the same level |
| Arrow towards the reports | Unfolds a folded person first |
| Arrow towards the manager | Folds an open person first |
| `Home` / `End` | First and last visible person |
| `Enter` or `Space` | Select |
| `+` / `-` | Unfold / fold |
| `I` / `O` | Zoom in / out |
| `0` | Fit to screen |
| `C` | Center the current person |
| `Shift` + arrows | Move the view |
| `M` | Pick up the person to change their manager (with `editable`) |

After `M`: arrows choose the new manager among the valid ones, `+` unfolds the candidate, `R` removes the
manager, `Enter` confirms and `Escape` cancels.

In the search field, `Enter` and `Shift` + `Enter` go through the results and `Escape` clears it.

With the mouse, `Ctrl` or `⌘` + wheel zooms; the wheel alone scrolls the page. On a touch screen, one finger
moves the view, two fingers zoom, and a long press on a card picks it up.

## 🛠 Troubleshooting

| Problem | Fix |
|---|---|
| Cards have no style and lines are missing | Import `@fullstackcolombia/react-org-chart/styles.css` once |
| The content of my card is cut or leaves empty space | Set `nodeSize`: the size is declared, not measured |
| Dragging does nothing | Set `editable`. With `value`, also apply the list you receive in `onChange` |
| Nobody can be left without a manager by dragging | Use the keyboard (`M`, then `R`) or change `parentId` in your data |
| The page does not scroll when I swipe over the chart | Touch gestures belong to the chart. Leave some space around it |
| A photo is visible on screen but exported as initials | The server of the photo does not allow CORS |
| The exported image does not show my custom card | The export always uses the standard card |
| A large company opens far away and centered on the top level | Use `compact` or `defaultExpandedDepth` |
| `onError` is called with `MISSING_PARENT` | The list is filtered: include the managers, or set `parentId` to `null` |

## 🤝 Contributing

Report bugs and suggest ideas in [GitHub issues](https://github.com/fullstackcolombia/react-org-chart/issues).
To work on the code:

```bash
npm install
npm test
npm run build
```

## 📄 License

MIT © [FullStack Colombia](https://fullstackcolombia.com)

---

<div align="center">
  <p>Made with ❤️ by <a href="https://fullstackcolombia.com">FullStack Colombia</a></p>
  <p>Also by us: <a href="https://www.npmjs.com/package/@fullstackcolombia/react-image-markup">react-image-markup</a>, an image annotation editor for React · <a href="https://www.npmjs.com/package/@fullstackcolombia/roseselect">RoseSelector</a>, an azimuth and compass selector</p>
</div>
