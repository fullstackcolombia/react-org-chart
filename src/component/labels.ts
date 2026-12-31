/** Interface and screen reader texts. `{name}`, `{target}`, `{count}`... are replaced. */

export type Locale = 'en' | 'es';

export interface Labels {
  chart: string;
  expand: string;
  collapse: string;
  expanded: string;
  collapsed: string;
  allExpanded: string;
  allCollapsed: string;
  /** Keyboard pick-up, with its instructions. */
  pickedUp: string;
  /** Pointer drag. */
  dragging: string;
  target: string;
  rootTarget: string;
  noTarget: string;
  moved: string;
  movedToRoot: string;
  cancelled: string;
  oneResult: string;
  results: string;
  noResults: string;
  toolbar: string;
  search: string;
  matchPosition: string;
  previousMatch: string;
  nextMatch: string;
  zoomIn: string;
  zoomOut: string;
  zoomLevel: string;
  fit: string;
  expandAll: string;
  collapseAll: string;
  exportPng: string;
  exportSvg: string;
  exportFailed: string;
}

/** Labels of the active locale, which also formats the numbers. */
export type Texts = Labels & { locale: Locale };

export const LABELS: Record<Locale, Labels> = {
  en: {
    chart: 'Organization chart',
    expand: 'Expand ({count} hidden)',
    collapse: 'Collapse',
    expanded: '{name} expanded',
    collapsed: '{name} collapsed, {count} hidden',
    allExpanded: 'All expanded',
    allCollapsed: 'All collapsed',
    pickedUp:
      '{name} picked up. Arrows choose the new manager, Enter confirms, R removes the manager, Escape cancels.',
    dragging: '{name} picked up',
    target: 'New manager: {name}',
    rootTarget: 'No manager, top level',
    noTarget: 'No other valid destination',
    moved: '{name} now reports to {target}',
    movedToRoot: '{name} is now at the top level',
    cancelled: 'Move cancelled',
    oneResult: '1 result',
    results: '{count} results',
    noResults: 'No results',
    toolbar: 'Chart tools',
    search: 'Search people',
    matchPosition: '{current} of {count}',
    previousMatch: 'Previous result',
    nextMatch: 'Next result',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomLevel: 'Zoom level',
    fit: 'Fit to screen',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    exportPng: 'Download as PNG',
    exportSvg: 'Download as SVG',
    exportFailed: 'The chart could not be exported',
  },
  es: {
    chart: 'Organigrama',
    expand: 'Desplegar ({count} ocultos)',
    collapse: 'Plegar',
    expanded: '{name} desplegado',
    collapsed: '{name} plegado, {count} ocultos',
    allExpanded: 'Todo desplegado',
    allCollapsed: 'Todo plegado',
    pickedUp:
      '{name} tomado. Las flechas eligen el nuevo jefe, Enter confirma, R lo deja sin jefe, Escape cancela.',
    dragging: '{name} tomado',
    target: 'Nuevo jefe: {name}',
    rootTarget: 'Sin jefe, primer nivel',
    noTarget: 'No hay otro destino válido',
    moved: '{name} ahora depende de {target}',
    movedToRoot: '{name} ahora está en el primer nivel',
    cancelled: 'Movimiento cancelado',
    oneResult: '1 resultado',
    results: '{count} resultados',
    noResults: 'Sin resultados',
    toolbar: 'Herramientas del organigrama',
    search: 'Buscar personas',
    matchPosition: '{current} de {count}',
    previousMatch: 'Resultado anterior',
    nextMatch: 'Resultado siguiente',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    zoomLevel: 'Nivel de zoom',
    fit: 'Ajustar a la pantalla',
    expandAll: 'Desplegar todo',
    collapseAll: 'Plegar todo',
    exportPng: 'Descargar PNG',
    exportSvg: 'Descargar SVG',
    exportFailed: 'No se pudo exportar el organigrama',
  },
};

/** A number written the way the locale does it. */
export const formatNumber = (value: number, locale: Locale, style?: 'percent') =>
  new Intl.NumberFormat(locale, { style }).format(value);

/** Replaces `{key}` placeholders; numbers are formatted for the locale. */
export function format(text: string, values: Record<string, string | number>, locale: Locale) {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    if (value === undefined) return match;
    return typeof value === 'number' ? formatNumber(value, locale) : value;
  });
}
