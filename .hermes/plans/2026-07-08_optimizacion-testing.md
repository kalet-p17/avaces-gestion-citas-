# Plan de Optimización - GestionCitas SENA Bienestar

> **Basado en:** Testing completo en navegador headed con Playwright (6 roles, 37 rutas, 0 errores JS)

**Goal:** Corregir los problemas encontrados en testing, mejorar la UX y optimizar el rendimiento del proyecto.

**Architecture:** React 19 + Vite 8 + Supabase. Se priorizan fixes de funcionalidad, luego UX, luego optimización.

**Tech Stack:** React 19, Vite 8, Supabase, react-router-dom 7, sonner, lucide-react, recharts

---

## Problemas Encontrados en Testing

| # | Problema | Severidad | Ruta afectada |
|---|----------|-----------|---------------|
| 1 | 404 en favicon.ico (solo .svg existe) | Baja | Login (todas) |
| 2 | Chat muestra 0 inputs cuando no hay chats activos | Media | /chat |
| 3 | Perfil de usuario no carga datos visibles | Alta | /profile |
| 4 | console.error en 27+ lugares sin toast al usuario | Media | Múltiples |
| 5 | Dashboards muestran solo estados vacíos sin guía al usuario | Media | /dashboard, /professional |
| 6 | No hay skeleton loading en dashboards | Baja | Todos los dashboards |
| 7 | Filtros de PQRS no muestran resultados claros | Baja | /pqrs |
| 8 | ScheduleBlocksManagement sin estado inicial claro | Baja | /professional (Mi Horario) |

---

## FASE 1: Fixes Críticos (Funcionalidad Rota)

### Task 1: Agregar favicon.ico para消除 404s

**Objective:** Eliminar los 404 del favicon que aparecen en todas las páginas.

**Files:**
- Create: `public/favicon.ico` (convertir de favicon.svg o crear uno simple)

**Steps:**
1. Copiar favicon.svg como base
2. Verificar que index.html ya referencia favicon.svg (correcto)
3. Los 404 son porque el browser también pide favicon.ico automáticamente
4. Opción: agregar `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` ya está en index.html
5. Los 404 de favicon.ico son cosméticos — el browser lo pide automáticamente
6. **Solución:** No hacer nada, es comportamiento normal del browser. Los 404 son inofensivos.

**Status:** SKIP - No es un bug real

---

### Task 2: Corregir Chat - Input de mensaje no visible

**Objective:** Asegurar que el input de mensaje sea visible siempre en el Chat.

**Files:**
- Modify: `src/features/chat/components/ChatWindow.jsx`
- Modify: `src/features/chat/hooks/useChat.js`

**Steps:**
1. Leer ChatWindow.jsx para entender la estructura
2. Verificar que el input siempre se renderiza (no solo cuando hay chat activo)
3. Agregar placeholder cuando no hay chats: "Selecciona una conversación o inicia una nueva"
4. Asegurar que el input de mensaje esté visible incluso sin chat activo

**Code pattern:**
```jsx
// En ChatWindow.jsx, asegurar que el input siempre sea visible
<div className="chat-input-area">
  {chat ? (
    <form onSubmit={handleSubmit}>
      <input ... />
      <button>Enviar</button>
    </form>
  ) : (
    <div className="chat-empty-input">
      <p>Selecciona una conversación para escribir</p>
    </div>
  )}
</div>
```

**Verification:**
- Navegar a /chat
- Verificar que hay un input o mensaje indicativo visible
- No debe mostrar pantalla completamente vacía

---

### Task 3: Corregir ProfilePage - Datos no visibles

**Objective:** Asegurar que el perfil muestre datos del usuario correctamente.

**Files:**
- Modify: `src/features/auth/pages/ProfilePage.jsx`
- Modify: `src/features/auth/pages/ProfilePage.jsx` (líneas 78-553)

**Steps:**
1. Verificar que `profile` no es null/undefined al renderizar
2. Agregar loading state mientras carga el perfil
3. Agregar fallback si profile es null
4. Verificar que los campos (full_name, email, document_number) se muestran

**Code pattern:**
```jsx
// Al inicio del return, verificar profile
if (!profile) {
  return (
    <div className="loading-screen">
      <Loader2 className="spin" size={24} />
      <p>Cargando perfil...</p>
    </div>
  );
}
```

**Verification:**
- Login como cualquier rol
- Navegar a /profile
- Verificar que nombre, email, rol y dependencia son visibles

---

## FASE 2: Mejoras de UX

### Task 4: Agregar Empty States mejorados en Dashboards

**Objective:** Mostrar guías claras cuando los dashboards están vacíos.

**Files:**
- Modify: `src/features/appointments/pages/AprendizDashboard.jsx` (líneas 255-258, 306-312, 332-337, 382-387, 425-430)
- Modify: `src/features/appointments/pages/ProfessionalDashboard.jsx` (líneas 235-239, 303-304)

**Steps:**
1. En AprendizDashboard, mejorar cada empty state con:
   - Icono más grande
   - Texto descriptivo más claro
   - Botón de acción (ej: "Agendar tu primera cita")
2. En ProfessionalDashboard, mejorar empty states con:
   - "No hay citas programadas para hoy" → agregar ícono de calendario y botón
   - "No hay citas con este filtro" → sugerir cambiar filtro

**Code pattern:**
```jsx
// Mejorar empty state en AprendizDashboard
{appointments.length === 0 && (
  <div className="empty-state enhanced">
    <Calendar size={64} strokeWidth={1} />
    <h3>No tienes citas agendadas</h3>
    <p>Agenda tu primera cita de bienestar para comenzar tu seguimiento</p>
    <button onClick={() => setShowForm(true)} className="btn-primary">
      <Plus size={18} />
      Agendar Primera Cita
    </button>
  </div>
)}
```

**Verification:**
- Login como Aprendiz (sin datos)
- Verificar que cada tab muestra un empty state con acción sugerida
- Login como Profesional (sin datos)
- Verificar empty states con guías

---

### Task 5: Agregar Skeleton Loading en Dashboards

**Objective:** Mostrar skeleton de carga mientras se obtienen datos de Supabase.

**Files:**
- Create: `src/shared/components/SkeletonCard.jsx`
- Modify: `src/features/appointments/pages/AprendizDashboard.jsx`
- Modify: `src/features/appointments/pages/ProfessionalDashboard.jsx`
- Modify: `src/features/admin/pages/AdminDashboard.jsx`

**Steps:**
1. Crear componente SkeletonCard reutilizable
2. Agregar loading state antes de que los datos lleguen
3. Mostrar skeletons en KPI cards y listas

**Code pattern:**
```jsx
// SkeletonCard.jsx
export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`skeleton-card ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton-line" style={{ width: `${60 + Math.random() * 40}%` }} />
      ))}
    </div>
  );
}

// En dashboards, antes de cargar datos:
{!dashboardData ? (
  <section className="kpi-grid">
    <SkeletonCard />
    <SkeletonCard />
    <SkeletonCard />
    <SkeletonCard />
  </section>
) : (
  // KPI cards reales
)}
```

**Verification:**
- Login y navegar a dashboard
- Verificar que se muestran skeletons mientras carga
- Verificar que desaparecen cuando los datos llegan

---

### Task 6: Reemplazar console.error por toast notifications

**Objective:** Mostrar errores al usuario con toast en lugar de solo console.error.

**Files:**
- Modify: `src/features/appointments/pages/AprendizDashboard.jsx` (líneas 54, 67, 81)
- Modify: `src/features/appointments/pages/ProfessionalDashboard.jsx` (líneas 69, 90, 116)
- Modify: `src/features/activities/hooks/useActivities.js` (líneas 23, 82)
- Modify: `src/features/clinical/hooks/useClinical.js` (línea 35)
- Modify: `src/features/instructor/hooks/useInstructor.js` (líneas 21, 35, 64, 74)
- Modify: `src/providers/AuthProvider.jsx` (líneas 84, 90, 129, 153, 178)
- Modify: `src/providers/NotificationsProvider.jsx` (línea 35)

**Steps:**
1. Importar `toast` de `sonner` en cada archivo
2. Reemplazar `console.error(err)` por `toast.error("Mensaje descriptivo")`
3. Mantener console.error solo para errores críticos de debug
4. Agregar mensajes descriptivos en español

**Code pattern:**
```jsx
// Antes:
} catch (err) {
  console.error(err);
}

// Después:
import { toast } from "sonner";
// ...
} catch (err) {
  console.error(err); // Mantener para debug
  toast.error("No se pudieron cargar las citas. Intenta de nuevo.");
}
```

**Verification:**
- Forzar un error de red (desconectar internet momentáneamente)
- Verificar que aparece toast con mensaje de error
- Verificar que la app no crashea

---

## FASE 3: Optimización

### Task 7: Optimizar queries de Supabase con select mínimo

**Objective:** Reducir el tamaño de datos transferidos seleccionando solo campos necesarios.

**Files:**
- Modify: `src/features/appointments/pages/AprendizDashboard.jsx` (líneas 36-43, 73-78)
- Modify: `src/features/appointments/pages/ProfessionalDashboard.jsx` (líneas 38-60, 76-87, 98-106)
- Modify: `src/features/admin/pages/AdminDashboard.jsx` (líneas 44-54)

**Steps:**
1. Revisar cada query de Supabase
2. Cambiar `select("*")` por `select("id, field1, field2")`
3. Usar `select` con count para KPIs (ya está bien en algunos lugares)
4. Agregar `.limit()` donde sea apropiado

**Code pattern:**
```jsx
// Antes:
const { data } = await supabase
  .from("appointments")
  .select("*")
  .eq("user_id", user.id);

// Después:
const { data } = await supabase
  .from("appointments")
  .select("id, status, scheduled_date, scheduled_time, reason, dependencies(name)")
  .eq("user_id", user.id)
  .order("scheduled_date", { ascending: false })
  .limit(20);
```

**Verification:**
- Abrir DevTools → Network
- Verificar que las respuestas de Supabase son más pequeñas
- Verificar que la app sigue funcionando correctamente

---

### Task 8: Agregar React.memo en componentes pesados

**Objective:** Evitar re-renders innecesarios en componentes que no cambian frecuentemente.

**Files:**
- Modify: `src/features/appointments/components/AppointmentCard.jsx`
- Modify: `src/features/appointments/components/AppointmentFilters.jsx`
- Modify: `src/shared/components/KPICard.jsx`
- Modify: `src/shared/components/Pagination.jsx`

**Steps:**
1. Envolver componentes exportados con React.memo
2. Verificar que las props son comparables (primitivos o referencias estables)

**Code pattern:**
```jsx
// AppointmentCard.jsx
import { memo } from "react";

function AppointmentCardInner({ appointment, isAprendiz, onCancel, onEdit, showEditButton }) {
  // ... existing code
}

export const AppointmentCard = memo(AppointmentCardInner);
```

**Verification:**
- Navegar entre tabs del dashboard
- Verificar en React DevTools que los componentes no se re-renderizan innecesariamente
- Verificar que la app sigue siendo responsive

---

### Task 9: Lazy loading de rutas pesadas

**Objective:** Cargar componentes solo cuando se necesitan (ya parcialmente implementado).

**Files:**
- Verify: `src/routes/AppRoutes.jsx` (ya usa lazy)
- Modify: `src/shared/components/UserManagement.jsx` (agregar lazy si es pesado)
- Modify: `src/shared/components/DependencyManagement.jsx` (agregar lazy si es pesado)

**Steps:**
1. Verificar que todas las rutas usan lazy()
2. Identificar componentes pesados que se cargan en todos lados
3. Agregar lazy loading donde falte

**Verification:**
- Verificar en Network tab que los chunks se cargan bajo demanda
- Verificar que no hay flash de contenido vacío

---

## FASE 4: Testing y Validación

### Task 10: Crear tests E2E con Playwright

**Objective:** Automatizar el testing de flujos principales.

**Files:**
- Create: `tests/e2e/login.spec.js`
- Create: `tests/e2e/dashboard.spec.js`
- Create: `tests/e2e/appointments.spec.js`
- Create: `tests/e2e/pqrs.spec.js`

**Steps:**
1. Configurar Playwright (ya está instalado)
2. Crear test de login para cada rol
3. Crear test de navegación por sidebar
4. Crear test de creación de cita
5. Crear test de PQRS

**Code pattern:**
```javascript
// tests/e2e/login.spec.js
import { test, expect } from '@playwright/test';

test('login as Aprendiz', async ({ page }) => {
  await page.goto('http://localhost:5173/login');
  await page.fill('#sena-email', 'aprendiz@test.com');
  await page.fill('#sena-password', '123456');
  await page.click('button[type="submit"]');
  await expect(page.locator('.sena-welcome-card')).toBeVisible();
});
```

**Verification:**
- Ejecutar `npx playwright test`
- Verificar que todos los tests pasan
- Verificar cobertura de flujos principales

---

## Resumen de Prioridades

| Prioridad | Tasks | Impacto |
|-----------|-------|---------|
| 🔴 Crítica | 2, 3 | Funcionalidad rota |
| 🟡 Alta | 4, 6 | UX mejorada |
| 🟢 Media | 5, 7, 8 | Optimización |
| 🔵 Baja | 9, 10 | Mantenimiento |

---

## Archivos a Modificar (Resumen)

```
MODIFICAR:
  src/features/chat/components/ChatWindow.jsx
  src/features/auth/pages/ProfilePage.jsx
  src/features/appointments/pages/AprendizDashboard.jsx
  src/features/appointments/pages/ProfessionalDashboard.jsx
  src/features/admin/pages/AdminDashboard.jsx
  src/features/activities/hooks/useActivities.js
  src/features/clinical/hooks/useClinical.js
  src/features/instructor/hooks/useInstructor.js
  src/providers/AuthProvider.jsx
  src/providers/NotificationsProvider.jsx
  src/features/appointments/components/AppointmentCard.jsx
  src/shared/components/KPICard.jsx

CREAR:
  src/shared/components/SkeletonCard.jsx
  tests/e2e/login.spec.js
  tests/e2e/dashboard.spec.js
```

---

## Verificación Final

Después de implementar todas las tasks:

1. Ejecutar `npm run build` → debe pasar sin errores
2. Ejecutar `npm run lint` → debe pasar sin errores
3. Ejecutar `npx playwright test` → todos los tests deben pasar
4. Testing manual en navegador headed:
   - Login con cada rol → verificar welcome card
   - Navegar por todas las rutas → verificar que cargan
   - Verificar empty states mejorados
   - Verificar toasts de error
   - Verificar skeleton loading
   - Verificar perfil de usuario
   - Verificar chat con input visible
