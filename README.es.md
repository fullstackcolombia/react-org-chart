# react-org-chart

**Organigrama interactivo para React.** Muestra quién depende de quién, busca personas, cambia de jefe
arrastrando y exporta el organigrama completo a PNG o SVG. Sin dependencias.

[English](./README.md)

![Organigrama con una persona seleccionada y su línea de mando resaltada](https://unpkg.com/@fullstackcolombia/react-org-chart@0.1.0/docs/preview.png)

## DEMO

Pruébalo en tu navegador: **[probar-plugins.vercel.app/react-org-chart](https://probar-plugins.vercel.app/react-org-chart)**

## Instalación

```bash
npm install @fullstackcolombia/react-org-chart
```

## Inicio rápido

```tsx
import { OrgChart } from '@fullstackcolombia/react-org-chart';
import '@fullstackcolombia/react-org-chart/styles.css';

const personas = [
  { id: '1', parentId: null, name: 'Valentina Ríos', title: 'Gerente general' },
  { id: '2', parentId: '1', name: 'José Peña', title: 'Director de tecnología' },
  { id: '3', parentId: '1', name: 'Camila Ortiz', title: 'Directora comercial' },
];

export function Organigrama() {
  return <OrgChart defaultValue={personas} locale="es" style={{ height: 500 }} />;
}
```

`parentId` es el `id` del jefe, o `null` para el primer nivel. También puedes agregar `tag` (área o sede),
`image`, `color` y `data` con tus propios datos.

## Usos frecuentes

### Cambiar de jefe arrastrando y guardar

```tsx
import { useState } from 'react';
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function OrganigramaEditable({ inicial }: { inicial: OrgNode[] }) {
  const [personas, setPersonas] = useState(inicial);

  return (
    <OrgChart
      value={personas}
      editable
      canMove={({ toParentId }) => toParentId !== null}
      onChange={(nuevas, { node, toParentId }) => {
        setPersonas(nuevas);
        void fetch(`/api/empleados/${node.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jefeId: toParentId }),
        });
      }}
      locale="es"
    />
  );
}
```

El plugin nunca permite que una persona termine dependiendo de sí misma. `canMove` agrega tus propias reglas.

### Empresas grandes

```tsx
import { OrgChart, type OrgNode } from '@fullstackcolombia/react-org-chart';

export function EmpresaGrande({ personas }: { personas: OrgNode[] }) {
  return <OrgChart defaultValue={personas} compact defaultExpandedDepth={2} locale="es" />;
}
```

### Exportar

La barra descarga PNG y SVG. Con `ref` y `toBlob()` obtienes el archivo para subirlo a tu servidor. La
exportación usa siempre la tarjeta estándar, aunque en pantalla uses `renderNode`.

## Teclado

Las flechas recorren el organigrama, `Enter` selecciona, `+` y `-` despliegan y pliegan, y `0` ajusta a la
pantalla. Con `editable`, `M` toma a la persona, las flechas eligen el nuevo jefe, `Enter` confirma y `Escape`
cancela.

Todas las opciones, ejemplos y soluciones a problemas frecuentes están en el [README en inglés](./README.md).

## Licencia

MIT © [FullStack Colombia](https://fullstackcolombia.com)
