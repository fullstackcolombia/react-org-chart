/** Root component: composes the hooks and the interface. */
import { forwardRef, useRef, type ForwardedRef, type PointerEvent, type ReactElement } from 'react';
import { useAnnouncer } from './hooks/useAnnouncer';
import { useCardDrag } from './hooks/useCardDrag';
import { useChartHandle } from './hooks/useChartHandle';
import { useClickSelect } from './hooks/useClickSelect';
import { useExport } from './hooks/useExport';
import { useHighlights } from './hooks/useHighlights';
import { useLabels } from './hooks/useLabels';
import { useMoves } from './hooks/useMoves';
import { useOrgModel } from './hooks/useOrgModel';
import { useToggle } from './hooks/useToggle';
import { useTreeFocus } from './hooks/useTreeFocus';
import { useTreeKeyboard } from './hooks/useTreeKeyboard';
import { useViewAnchor } from './hooks/useViewAnchor';
import { useViewGestures } from './hooks/useViewGestures';
import { useViewport } from './hooks/useViewport';
import { useVisible } from './hooks/useVisible';
import { format } from './labels';
import type { OrgChartHandle, OrgChartProps } from './types';
import { Canvas } from './ui/Canvas';
import { Toolbar } from './ui/Toolbar';
import { DragGhost } from './ui/DragGhost';

function Chart<T>(props: Omit<OrgChartProps<T>, 'ref'>, ref: ForwardedRef<OrgChartHandle>) {
  const { orientation = 'top', connector = 'step', theme = 'auto', editable = false } = props;
  const { toolbar = true } = props;
  const model = useOrgModel(props);
  const { index, layout, collapsed, change } = model;
  const labels = useLabels(props.locale, props.labels);
  const { message, announce } = useAnnouncer();

  const rootRef = useRef<HTMLDivElement>(null);
  const { view, size, latest, actions } = useViewport(rootRef, layout);
  const gestures = useViewGestures(rootRef, actions.update);
  const { keepStill, centerOnNode, fitWhen } = useViewAnchor(layout, model, actions);

  const { selected, select, path, matched, setQuery, search } = useHighlights(index, props);
  const toBlob = useExport(rootRef, model, props);
  const handle = useChartHandle(ref, {
    setAt: search.setAt,
    toBlob,
    ...{ index, change, actions, centerOnNode, fitWhen, setQuery, announce, labels },
  });

  const {
    current: focused,
    moveTo,
    follow,
    onFocus,
    onBlur,
    notePointer,
  } = useTreeFocus(rootRef, index, layout, selected, actions.reveal);
  const toggle = useToggle(model, keepStill, announce, labels);

  const { canMoveTo, commit } = useMoves({
    ...{ nodes: model.nodes, index, apply: model.apply, change, keepStill, announce, labels },
    canMove: props.canMove,
    onMoved: follow,
    onChange: props.onChange,
  });
  const keyboard = useTreeKeyboard({
    ...{ orientation, editable, index, layout, collapsed, labels, actions, announce },
    ...{ select, toggle, canMoveTo, commit, moveTo },
  });
  const {
    drag,
    onPointerDown: onCardDown,
    ghostRef,
  } = useCardDrag({
    ...{ rootRef, editable, layout, latest, actions, control: gestures.control, canMoveTo },
    onDrop: commit,
    onPick: (id) =>
      announce(format(labels.dragging, { name: index.byId.get(id)!.name }, labels.locale)),
    onCancel: () => announce(labels.cancelled),
  });

  const source = drag?.id ?? keyboard.move?.id;
  const target = drag ? drag.target : keyboard.move?.target;
  const visible = useVisible(layout, view, size, [focused, source, target]);

  const onClick = useClickSelect(gestures.wasDragged, select);
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    notePointer();
    keyboard.cancel();
    if (!onCardDown(event)) gestures.onPointerDown(event);
  };

  return (
    <div
      className={['roc-root', props.className].filter(Boolean).join(' ')}
      data-theme={theme}
      style={props.style}
    >
      {toolbar && (
        <Toolbar
          labels={labels}
          handle={handle}
          search={search}
          scale={view.scale}
          zoomBy={actions.zoomBy}
          onError={props.onError}
          announce={announce}
        />
      )}
      <div
        ref={rootRef}
        className="roc-viewport"
        data-orientation={orientation}
        data-editable={editable || undefined}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onKeyDown={keyboard.onKeyDown}
        onFocus={onFocus}
        onBlur={(event) => {
          onBlur(event);
          const next = event.relatedTarget;
          if (next && !event.currentTarget.contains(next)) keyboard.cancel();
        }}
      >
        <Canvas<T>
          view={view}
          layout={layout}
          nodes={visible.nodes}
          edges={visible.edges}
          connector={connector}
          index={index}
          descendants={model.descendants}
          positions={model.positions}
          collapsed={collapsed}
          selected={selected}
          path={path}
          matched={matched}
          focused={focused}
          source={source}
          target={target}
          targetValid={drag ? drag.valid : true}
          renderNode={props.renderNode}
          labels={labels}
          onToggle={toggle}
        />
        {drag && (
          <DragGhost<T>
            ghostRef={ghostRef}
            id={drag.id}
            model={model}
            selected={selected}
            matched={matched}
            renderNode={props.renderNode}
          />
        )}
      </div>
      <div className="roc-sr" role="status" aria-live="polite">
        <span key={message.key}>{message.text}</span>
      </div>
    </div>
  );
}

/** Org chart drawn from flat `id` + `parentId` data. Keys: see `useTreeKeyboard`. */
export const OrgChart = forwardRef(Chart) as unknown as <T = unknown>(
  props: OrgChartProps<T>,
) => ReactElement;
