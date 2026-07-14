# DOCUMENTACIÓN - SENA Bienestar - Sistema de Gestión de Citas

## Tipo de Documentos

El proyecto incluye los siguientes documentos oficiales:

### 1. Manual de Usuario (manual_usuario.pdf)
**Descripción:** Guía completa de usuario para el acceso y uso del sistema SENA Bienestar.

**Contenido:**
- Descripción general del sistema
- Características principales del módulo  
- Roles y permisos del sistema
- Procedimientos de instalación
- Configuración de variables de entorno
- Descripción de scripts disponibles
- Arquitectura del sistema
- Contacto para soporte técnico

### 2. Manual Técnico (manual_tecnico.pdf)
**Descripción:** Documentación técnica del sistema de gestión de citas del SENA Bienestar.

**Contenido:**
- Arquitectura y diseño del sistema
- Estructura de la base de datos  
- Seguridad y control de acceso
- Descripción detallada de la base de datos
- Procedimientos de migración
- APIs y servicios web
- Descripción de interfaces
- Protocolos utilizados
- Documentos técnicos requeridos

## Características del Proyecto

### Módulo de Gestión de Citas
- **Name:** SENA Bienestar - Sistema de Gestion de Citas
- **Type:** Completa solución de gestión institucional
- **Descripción:** Integra citas, actividades, historial clínico, chat, PQRS y reportes con control de acceso por roles

### Funcionalidades Principales
- Gestión de citas con validaciones de negocio
- Calendario con vista mensual, semanal y diaria
- Dashboard diferenciado por roles
- Historial clínico con niveles de riesgo
- Chat en tiempo real
- Sistema PQRS
- Gestión de actividades
- Notificaciones via WebSocket
- Reportes exportables a CSV, Excel y PDF
- Gestión completa de usuarios
- Temas claro/oscuro persistentes
- Timeout de sesión con alerta de inactividad

### Roles del Sistema
- **SUPERADMIN:** Administrador total
- **COORDINACION:** Coordinador de bienestar
- **PSICOLOGIA:** Psicólogo(a)
- **ENFERMERIA:** Enfermero(a)
- **TRABAJO_SOCIAL:** Trabajador(a) Social
- **APRENDIZ:** Aprendiz SENA

### Arquitectura Tecnológica
- **Frontend:** React 19 + Vite 8
- **Backend:** Supabase (PostgreSQL + Auth + Realtime)
- **Estilos:** CSS personalizado con variables CSS
- **Formularios:** React Hook Form + Zod
- **Graficas:** Recharts
- **Iconos:** Lucide React
- **Notificaciones:** Sonner (toast)
- **Fechas:** date-fns

## Configuración del Ambiente

### Variables de Entorno
```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anon-aqui
```

### Scripts Disponibles
```bash
npm run dev      # Servidor de desarrollo con HMR
npm run build    # Build de producción
npm run preview  # Previsualizar build de producción
npm run lint     # Verificar código con ESLint
```

## Instalación

```bash
# Clonar el repositorio
git clone <url-del-repositorio>

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales de Supabase

# Iniciar servidor de desarrollo
npm run dev
```

## Migración de Base de Datos

Las migraciones SQL se encuentran en `supabase/migrations/`. Ejecutarlas en orden cronológico para configurar:

1. Tablas base (roles, dependencias, profiles, appointments, activities)
2. RBAC y permisos dinámicos
3. Funciones RPC para dashboards y métricas
4. Tablas de chat, PQRS y horarios
5. RLS (Row Level Security) para seguridad a nivel de fila
6. Triggers para notificaciones automáticas

## Contacto

Para soporte técnico, contacte al equipo de IT del SENA.

---

El presente proyecto es una iniciativa interna del SENA - Instituto Colombiano de Formación Técnica.