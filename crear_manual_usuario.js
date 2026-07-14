import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, LevelFormat } from 'docx';
import { writeFileSync } from 'fs';

const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 240, after: 240 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 180, after: 180 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 120, after: 120 }, outlineLevel: 2 } },
    ]
  },
  numbering: {
    config: [
      { reference: "bullets",
        levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbers",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ]
  },
  sections: [{
    properties: {
      page: {
        size: {
          width: 12240,
          height: 15840
        },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
      }
    },
    children: [
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun("SENA Bienestar - Sistema de Gestion de Citas\n")]
      }),
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun("Indice\n")]
      }),
      new Paragraph({
        children: [new TextRun("1. Descripcion General\n\n")]
      }),
      new Paragraph({
        children: [new TextRun("SENA Bienestar es un sistema integral de gesti\u00f3n de bienestar institucional del Servicio Nacional de Aprendizaje. Proporciona una soluci\u00f3n completa para gestionar citas m\xe9dicas, actividades, historial cl\xednico, chat, PQRS y reportes con control de acceso basado en roles.\n\n")]
      }),
      new Paragraph({
        children: [new TextRun("2. Caracteristicas Principales\n\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Gestion de Citas: Agendar, confirmar, completar y cancelar citas con validaciones de negocio\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Calendario: Vista mensual, semanal y diaria con navegaci\u00f3n intuitiva\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Dashboard por Roles: Paneles diferenciados para Aprendices, Profesionales, Coordinaci\u00f3n y Admin\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Historial Cl\xednico: Registro de atenciones con niveles de riesgo y seguimiento\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Chat en Tiempo Real: Comunicaci\u00f3n directa entre aprendices y profesionales\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("PQRS: Sistema de Peticiones, Quejas, Reclamos, Sugerencias y Felicitaciones\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Actividades: Talleres, charlas y eventos con inscripci\u00f3n\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Notificaciones: Alertas en tiempo real via WebSocket\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Reportes: Exportaci\u00f3n a CSV, Excel y PDF con m\xe9tricas KPI\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Gestión de Usuarios: CRUD de usuarios con roles y permisos\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Tema Claro/Oscuro: Alternancia de tema persistente\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Sesion Timeout: Alerta de inactividad con 30 min de timeout\n")]
      }),
      new Paragraph({
        children: [new TextRun("\n3. Roles del Sistema\n\n")]
      }),
      new Paragraph({
        children: [new TextRun("El sistema cuenta con los siguientes roles:\n")]
      }),
      new Paragraph({
        numbering: { reference: "numbers", level: 0 },
        children: [new TextRun("SUPERADMIN: Administrador total con permisos para gestionar usuarios, configuraci\u00f3n y auditor\u00eda\n")]
      }),
      new Paragraph({
        numbering: { reference: "numbers", level: 0 },
        children: [new TextRun("COORDINACION: Coordinador de Bienestar con permisos para m\xe9tricas, reportes y gestionar actividades\n")]
      }),
      new Paragraph({
        numbering: { reference: "numbers", level: 0 },
        children: [new TextRun("PSICOLOGIA: Psicologo(a) con citas de dependencia y acceso al historial cl\xednico\n")]
      }),
      new Paragraph({
        numbering: { reference: "numbers", level: 0 },
        children: [new TextRun("ENFERMERIA: Enfermero(a) con citas de dependencia y acceso al historial cl\xednico\n")]
      }),
      new Paragraph({
        numbering: { reference: "numbers", level: 0 },
        children: [new TextRun("TRABAJO_SOCIAL: Trabajador(a) Social con citas de dependencia y acceso al historial cl\xednico\n")]
      }),
      new Paragraph({
        numbering: { reference: "numbers", level: 0 },
        children: [new TextRun("APRENDIZ: Aprendiz SENA con capacidad para agendar citas e inscribirse en actividades\n")]
      }),
      new Paragraph({
        children: [new TextRun("\n4. Instalaci\u00f3n\n\n")]
      }),
      new Paragraph({
        children: [new TextRun("Para instalar el Sistema de Gesti\u00f3n de Citas, siga estos pasos:\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Clonar el repositorio: git clone <url-del-repositorio>\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Instalar dependencias: npm install\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Configurar variables de entorno: cp .env.example .env\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Editar .env con sus credenciales de Supabase\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("Iniciar servidor de desarrollo: npm run dev\\n")]
      }),
      new Paragraph({
        children: [new TextRun("\\n5. Variables de Entorno\\n\\n")]
      }),
      new Paragraph({
        children: [new TextRun("Variable de entorno requerida:\\n")]
      }),
      new Paragraph({
        children: [new TextRun("VITE_SUPABASE_URL: URL del proyecto Supabase\\n")]
      }),
      new Paragraph({
        children: [new TextRun("VITE_SUPABASE_ANON_KEY: Clave an\\xf3nima de Supabase\\n")]
      }),
      new Paragraph({
        children: [new TextRun("\\n6. Scripts Disponibles\\n\\n")]
      }),
      new Paragraph({
        children: [new TextRun("El sistema cuenta con los siguientes scripts disponibles:\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("npm run dev: Servidor de desarrollo con HMR\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("npm run build: Build de producci\\u00f3n\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("npm run preview: Previsualizar build de producci\\u00f3n\\n")]
      }),
      new Paragraph({
        numbering: { reference: "bullets", level: 0 },
        children: [new TextRun("npm run lint: Verificar c\\xf3digo con ESLint\\n")]
      }),
      new Paragraph({
        children: [new TextRun("\\n7. Arquitectura\\n\\n")]
      }),
      new Paragraph({
        children: [new TextRun("La estructura del proyecto sigue esta organizaci\\u00f3n:\\n")]
      }),
      new Paragraph({
        children: [new TextRun("El c\\xf3digo fuente est\\xe1 organizado en m\\xf3dulos por funcionalidad, con features separados para cada m\\xeddulo principal (autenticaci\\u00f3n, citas, calendario, historial cl\\xednico, chat, PQRS, actividades, etc.)\\n\\n")]
      }),
      new Paragraph({
        children: [new TextRun("8. Modulos\\n\\n")]
      }),
      new Paragraph({
        children: [new TextRun("Para mayores detalles, consulte la documentaci\\u00f3n t\\xe9cnica.\\n\\n")]
      }),
      new Paragraph({
        children: [new TextRun("Para soporte t\\xe9cnico, contacte al equipo de IT del SENA.\\n\\n")]
      })
    ]
  }]
});

Packer.toBuffer(doc).then(buffer => {
  writeFileSync("manual_usuario.docx", buffer);
  console.log("manual_usuario.docx creado exitosamente");
});