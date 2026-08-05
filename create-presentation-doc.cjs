const fs = require("fs");
const path = require("path");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
        AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType,
        PageBreak, LevelFormat } = require("docx");

const screenshotDir = path.join(__dirname, "presentation-screenshots");

function loadImg(filename) {
  const p = path.join(screenshotDir, filename);
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}

const imgs = {
  login: loadImg("01-login-page.png"),
  dashboard: loadImg("02-aprendiz-dashboard.png"),
  psicologia: loadImg("09-psicologia-dashboard.png"),
  coordinacion: loadImg("13-coordinacion-dashboard.png"),
  admin: loadImg("14-superadmin-dashboard.png"),
};

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const cb = { top: border, bottom: border, left: border, right: border };

const numbering = {
  config: [
    {
      reference: "bullets",
      levels: [{
        level: 0,
        format: LevelFormat.BULLET,
        text: "\u2022",
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } }
      }]
    },
    {
      reference: "numbers",
      levels: [{
        level: 0,
        format: LevelFormat.DECIMAL,
        text: "%1.",
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } }
      }]
    }
  ]
};

function H1(t) { return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, bold: true, size: 36, font: "Arial" })], spacing: { before: 360, after: 240 } }); }
function H2(t) { return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, bold: true, size: 28, font: "Arial" })], spacing: { before: 240, after: 120 } }); }
function H3(t) { return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: t, bold: true, size: 24, font: "Arial" })], spacing: { before: 180, after: 60 } }); }
function P(t, sz = 24, bold = false, color = null) { return new Paragraph({ children: [new TextRun({ text: t, size: sz, bold, font: "Arial", color })], spacing: { after: 120 } }); }
function Bullet(t) { return new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun({ text: t, size: 24, font: "Arial" })], spacing: { after: 60 } }); }
function Num(t) { return new Paragraph({ numbering: { reference: "numbers", level: 0 }, children: [new TextRun({ text: t, size: 24, font: "Arial" })], spacing: { after: 60 } }); }
function Img(f, w = 420, h = 280) {
  const data = imgs[f];
  if (!data) return P("[Imagen no disponible: " + f + "]", 20, false, "999999");
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new ImageRun({ type: "png", data, transformation: { width: w, height: h }, altText: { title: f, description: f, name: f } })],
    spacing: { after: 120 }
  });
}
function Tbl(headers, rows) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: headers.map(() => Math.floor(9360 / headers.length)),
    rows: [
      new TableRow({
        children: headers.map(h => new TableCell({
          borders: cb, width: { size: Math.floor(9360 / headers.length), type: WidthType.DXA },
          shading: { fill: "39a900", type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 22, font: "Arial", color: "FFFFFF" })], alignment: AlignmentType.CENTER })]
        })), header: true
      }),
      ...rows.map(row => new TableRow({
        children: row.map(cell => new TableCell({
          borders: cb, width: { size: Math.floor(9360 / headers.length), type: WidthType.DXA },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: String(cell), size: 22, font: "Arial" })] })]
        }))
      }))
    ]
  });
}

const doc = new Document({
  numbering,
  styles: {
    default: { document: { run: { font: "Arial", size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 36, bold: true, font: "Arial" }, paragraph: { spacing: { before: 360, after: 240 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 28, bold: true, font: "Arial" }, paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 24, bold: true, font: "Arial" }, paragraph: { spacing: { before: 180, after: 60 }, outlineLevel: 2 } },
    ]
  },
  sections: [{
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } }
    },
    children: [
      // COVER
      new Paragraph({ children: [new TextRun({ text: "SENA BIENESTAR", size: 48, bold: true, color: "39a900" })], alignment: AlignmentType.CENTER, spacing: { after: 360 } }),
      new Paragraph({ children: [new TextRun({ text: "Sistema de Gestión de Citas", size: 36, bold: true })], alignment: AlignmentType.CENTER, spacing: { after: 360 } }),
      new Paragraph({ children: [new TextRun({ text: "Documento de Presentación", size: 30, bold: true })], alignment: AlignmentType.CENTER, spacing: { after: 480 } }),
      new Paragraph({ children: [new TextRun({ text: "Agosto 2026", size: 24 })], alignment: AlignmentType.CENTER }),
      new Paragraph({ children: [new TextRun({ text: "Versión 2.0.0", size: 20 })], alignment: AlignmentType.CENTER }),
      new Paragraph({ children: [new PageBreak()] })

      // TOC
      ,new Paragraph({ children: [new TextRun({ text: "Tabla de Contenidos", size: 28, bold: true })], spacing: { after: 240 } })
      ,H1("1. Descripción del Proyecto"),
      P("El Sistema SENA Bienestar es una solución integral de gestión de citas institucional desarrollada para el Instituto Colombiano de Formación Técnica (SENA). El sistema integrado permite a los aprendices agendar citas en diferentes especialidades, a los profesionales gestionar sus agendas, y a la coordinación administrar todo el proceso de bienestar."),
      H2("Funcionalidades Principales"),
      Bullet("Gestión de citas con validaciones de negocio"),
      Bullet("Calendario con vista mensual, semanal y diaria"),
      Bullet("Dashboard diferenciado por roles"),
      Bullet("Historial clínico con niveles de riesgo"),
      Bullet("Chat en tiempo real"),
      Bullet("Sistema PQRS"),
      Bullet("Gestión de actividades"),
      Bullet("Notificaciones via WebSocket"),
      Bullet("Reportes exportables a CSV, Excel y PDF"),
      Bullet("Temas claro/oscuro persistentes"),
      Bullet("Timeout de sesión con alerta de inactividad"),
      H2("Tecnologías Utilizadas"),
      Img("dashboard"),
      H2("Arquitectura"),
      P("• Frontend: React 19 + Vite 8"),
      P("• Backend: Supabase (PostgreSQL + Auth + Realtime)"),
      P("• Formularios: React Hook Form + Zod"),
      P("• Gráficas: Recharts"),
      P("• Iconos: Lucide React"),
      P("• Notificaciones: Sonner (toast)"),
      P("• Fechas: date-fns"),
      new Paragraph({ children: [new PageBreak()] })

      ,H1("2. Funcionalidades por Rol"),
      H2("Roles del Sistema"),
      Tbl(["Rol", "Nombre", "Descripción"], [
        ["1", "SUPERADMIN", "Administrador total del sistema"],
        ["2", "COORDINACION", "Coordinador de Bienestar"],
        ["3", "PSICOLOGIA", "Psicólogo(a)"],
        ["4", "ENFERMERIA", "Enfermero(a)"],
        ["5", "TRABAJO_SOCIAL", "Trabajador(a) Social"],
        ["6", "APRENDIZ", "Aprendiz SENA"],
      ]),
      H2("Dashboard de Aprendiz"),
      P("El aprendiz puede:"),
      Bullet("Ver su panel de KPIs (citas totales, pendientes, completadas)"),
      Bullet("Agendar nuevas citas"),
      Bullet("Ver y cancelar citas pendientes"),
      Bullet("Participar en actividades"),
      Bullet("Acceder al chat, PQRS y mi perfil"),
      Img("dashboard", 420, 280),
      H2("Dashboard de Profesional (Psicología)"),
      P("El profesional puede:"),
      Bullet("Ver citas de su dependencia especializada"),
      Bullet("Confirmar y completar citas"),
      Bullet("Marcar citas como 'No asistió'"),
      Bullet("Gestionar su horario"),
      Bullet("Acceder al chat, PQRS y mi perfil"),
      Img("psicologia", 420, 280),
      H2("Dashboard de Coordinación"),
      P("La coordinación puede:"),
      Bullet("Ver todas las citas de la institución"),
      Bullet("Administrar actividades"),
      Bullet("Gestionar solicitudes"),
      Bullet("Ver métricas y reportes"),
      Img("coordinacion", 420, 280),
H2("Dashboard de Superadmin"),
P("El superadmin tiene acceso total al sistema:"),
      Bullet("Administrar usuarios"),
      Bullet("Ver sesiones activas"),
      Bullet("Acceso completo a todas las funcionalidades"),
      Img("admin", 420, 280),
      new Paragraph({ children: [new PageBreak()] })

      ,H1("3. Desventajas y Limitaciones"),
      H2("Limitaciones Técnicas"),
      Bullet("El proyecto de Supabase puede quedar INACTIVO tras periodos de inactividad, causando errores 502"),
      Bullet("El timeout de red para fetchProfile está configurado a 20 segundos (puede ser insuficiente en conexiones lentas)"),
      Bullet("No hay un mecanismo de reintento automático para la autenticación fallida"),
      Bullet("El sistema de búsqueda de profesionales asigna el primero disponible (no hay round-robin ni prioridad)"),
      H2("Limitaciones Funcionales"),
      Bullet("La creación de citas deja professional_id como NULL hasta que se asigne un profesional"),
      Bullet("No hay notificaciones push en tiempo real (dependen de WebSocket)"),
      Bullet("Los reportes están limitados a las vistas ya implementadas"),
      Bullet("No hay integración con sistemas externos del SENA"),
      new Paragraph({ children: [new PageBreak()] })

      ,H1("4. Seguridad"),
      H2("Autenticación"),
      P("El sistema utiliza Supabase Auth para la autenticación, con:"),
      Bullet("JWT tokens para sesiones"),
      Bullet("Recuperación de contraseña por email"),
      Bullet("Protección de rutas mediante ProtectedRoute"),
      Bullet("Timeout de sesión con alerta de inactividad"),
      H2("Autorización (RBAC)"),
      P("Control de acceso basado en roles con permisos granulares:"),
      Tbl(["Rol", "Permisos Clave"], [
        ["SUPERADMIN", "Acceso total (*))"],
        ["COORDINACION", "Ver reportes, gestionar actividades, aprobar solicitudes"],
        ["PSICOLOGIA", "Ver/gestionar citas, crear novedades"],
        ["ENFERMERIA", "Ver/gestionar citas, crear novedades"],
        ["TRABAJO_SOCIAL", "Ver/gestionar citas, crear novedades"],
        ["APRENDIZ", "Crear citas, ver propias, cancelar, inscribirse"],
      ]),
      H2("Row Level Security (RLS)"),
      P("Las políticas de RLS garantizan que:"),
      Bullet("Los aprendices solo ven sus propias citas"),
      Bullet("Los profesionales ven citas de su dependencia"),
      Bullet("Los administradores pueden ver y modificar todo"),
      Bullet("Los propietarios pueden editar/cancelar sus citas"),
      Bullet("Se puede eliminar citas propias (después de arreglo aplicado)"),
      H2("Auditoría"),
      P("El sistema registra logs de auditoría (audit_logs) para:"),
      Bullet("Todas las acciones de usuarios"),
      Bullet("Cambios en entidades críticas"),
      Bullet("IP y User-Agent"),
      new Paragraph({ children: [new PageBreak()] })

      ,H1("5. Estado Actual del Proyecto"),
      H2("Base de Datos"),
      P("Tablas principales:"),
      Tbl(["Tabla", "Descripción"], [
        ["roles", "6 roles definidos (SUPERADMIN a APRENDIZ)"],
        ["dependencies", "5 especialidades (General, Psicología, Enfermería, Trabajo Social, Bienestar)"],
        ["profiles", "Perfiles de usuarios con dependency_id y role_id"],
        ["appointments", "Citas con dependency_id, user_id, professional_id"],
        ["activities", "Actividades de bienestar"],
        ["activity_enrollments", "Inscripciones a actividades"],
        ["requests", "Solicitudes (PQRS)"],
        ["notifications", "Notificaciones del sistema"],
        ["audit_logs", "Registro de auditoría"],
        ["system_config", "Configuración del sistema"],
        ["chat_messages", "Mensajes de chat"],
        ["schedule_blocks", "Horarios de profesionales"],
      ]),
      H2("Usuarios de Prueba"),
      Tbl(["Rol", "Email", "Contraseña"], [
        ["SUPERADMIN", "admin@test.com", "123456"],
        ["COORDINACION", "coordinacion@test.com", "123456"],
        ["PSICOLOGIA", "psicologia@test.com", "123456"],
        ["ENFERMERIA", "enfermeria@test.com", "123456"],
        ["TRABAJO_SOCIAL", "trabajo_social@test.com", "123456"],
        ["APRENDIZ", "aprendiz@test.com", "123456"],
      ]),
      H2("Resultados de Tests E2E"),
      P("Todos los 41 tests de Playwright pasan correctamente:"),
      Img("login", 360, 240),
      P("Login page - Interfaz de autenticación"),
      Img("psicologia", 360, 240),
      P("Professional Dashboard - Visualización de citas por dependencia"),
      H2("Migraciones de Base de Datos"),
      Bullet("20260605: Fix FK constraints auth.users → profiles"),
      Bullet("20260609: Schema completo + RLS + triggers + datos iniciales"),
      Bullet("20260612: RBAC + permisos dinámicos"),
      Bullet("20260706: Sistema de recordatorios"),
      Bullet("20260709: Fix UPDATE RLS para profesionales"),
      Bullet("20260714: Fix recursion profiles RLS"),
      new Paragraph({ children: [new PageBreak()] })

      ,H1("6. Capturas de Pantalla"),
      H2("Pantalla de Login"),
      P("Interfaz de autenticación del sistema:"),
      Img("login", 480, 320),
      H2("Dashboard del Aprendiz"),
      P("Panel principal con KPIs, citas recientes y actividades:"),
      Img("dashboard", 480, 320),
      H2("Dashboard del Profesional (Psicología)"),
      P("Gestión de agenda del día y todas las citas de la dependencia:"),
      Img("psicologia", 480, 320),
      H2("Dashboard de Coordinación"),
      P("Panel de coordinación con actividades y gestión:"),
      Img("coordinacion", 480, 320),
      H2("Dashboard de Superadmin"),
      P("Panel de administración total con acceso a usuarios y sesiones:"),
      Img("admin", 480, 320),
      new Paragraph({ children: [new PageBreak()] })

      ,H1("7. Consideraciones Finales"),
      P("El Sistema SENA Bienestar es una solución robusta para la gestión de citas del Bienestar del SENA, con:"),
      Bullet("Arquitectura basada en roles con control de acceso granular"),
      Bullet("Base de datos en Supabase con RLS para seguridad nivel fila"),
      Bullet("Tests E2E automatizados (41 tests)"),
      Bullet("Diseño responsivo con tema claro/oscuro"),
      P("Se recomienda mantener el proyecto de Supabase activo para evitar errores de conexión."),
    ]
  }]
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync(path.join(__dirname, "presentacion-sena-bienestar.docx"), buffer);
  console.log("Documento creado: presentacion-sena-bienestar.docx");
});
