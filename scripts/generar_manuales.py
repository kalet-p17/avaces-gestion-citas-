#!/usr/bin/env python3
"""
Script para generar manuales del Sistema de Gestión de Citas SENA Bienestar
Genera: manual_usuario.pdf y manual_tecnico.pdf
"""

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm, mm
from reportlab.lib.colors import HexColor, white, black
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak,
    Table, TableStyle, KeepTogether, Image
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.pdfgen import canvas
import os
from datetime import datetime

# Colores del SENA
SENA_GREEN = HexColor('#39a900')
SENA_DARK = HexColor('#1a1a2e')
SENA_LIGHT = HexColor('#f0f4f8')
SENA_ACCENT = HexColor('#2563eb')
SENA_GRAY = HexColor('#6b7280')
SENA_WHITE = white
SENA_TABLE_HEADER = HexColor('#1e40af')
SENA_TABLE_ALT = HexColor('#e0e7ff')

class NumberedCanvas(canvas.Canvas):
    """Canvas personalizado con numeración de páginas"""
    def __init__(self, *args, **kwargs):
        canvas.Canvas.__init__(self, *args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_number(self, page_count):
        self.setFont("Helvetica", 9)
        self.setFillColor(SENA_GRAY)
        text = f"Página {self._pageNumber} de {page_count}"
        self.drawCentredString(A4[0]/2, 1.5*cm, text)
        self.drawString(A4[0] - 3*cm, 1.5*cm, "SENA Bienestar")


def create_styles():
    """Estilos personalizados para los documentos"""
    styles = getSampleStyleSheet()
    
    styles.add(ParagraphStyle(
        name='SENATitle',
        parent=styles['Title'],
        fontSize=28,
        textColor=SENA_DARK,
        spaceAfter=6,
        spaceBefore=0,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='SENASubtitle',
        parent=styles['Normal'],
        fontSize=14,
        textColor=SENA_ACCENT,
        spaceAfter=20,
        alignment=TA_CENTER,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='SENAHeading1',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=SENA_GREEN,
        spaceBefore=20,
        spaceAfter=10,
        fontName='Helvetica-Bold',
        borderWidth=0,
        borderColor=SENA_GREEN,
        borderPadding=5
    ))
    
    styles.add(ParagraphStyle(
        name='SENAHeading2',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=SENA_DARK,
        spaceBefore=15,
        spaceAfter=8,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='SENAHeading3',
        parent=styles['Heading3'],
        fontSize=12,
        textColor=SENA_ACCENT,
        spaceBefore=10,
        spaceAfter=6,
        fontName='Helvetica-Bold'
    ))
    
    styles.add(ParagraphStyle(
        name='SENABody',
        parent=styles['Normal'],
        fontSize=11,
        textColor=SENA_DARK,
        spaceBefore=6,
        spaceAfter=6,
        leading=16,
        alignment=TA_JUSTIFY,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='SENAList',
        parent=styles['Normal'],
        fontSize=11,
        textColor=SENA_DARK,
        spaceBefore=3,
        spaceAfter=3,
        leftIndent=20,
        leading=16,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='SENACode',
        parent=styles['Normal'],
        fontSize=9,
        textColor=HexColor('#1e293b'),
        spaceBefore=8,
        spaceAfter=8,
        leftIndent=15,
        rightIndent=15,
        backColor=SENA_LIGHT,
        borderWidth=1,
        borderColor=SENA_GRAY,
        borderPadding=8,
        fontName='Courier'
    ))
    
    styles.add(ParagraphStyle(
        name='SENATableHeader',
        parent=styles['Normal'],
        fontSize=10,
        textColor=white,
        fontName='Helvetica-Bold',
        alignment=TA_CENTER
    ))
    
    styles.add(ParagraphStyle(
        name='SENATableCell',
        parent=styles['Normal'],
        fontSize=9,
        textColor=SENA_DARK,
        fontName='Helvetica'
    ))
    
    styles.add(ParagraphStyle(
        name='SENAFooter',
        parent=styles['Normal'],
        fontSize=8,
        textColor=SENA_GRAY,
        alignment=TA_CENTER
    ))
    
    return styles


def add_cover_page(story, styles, title, subtitle):
    """Agregar portada al documento"""
    story.append(Spacer(1, 4*cm))
    
    # Título principal
    story.append(Paragraph("SENA BIENESTAR", styles['SENASubtitle']))
    story.append(Spacer(1, 1*cm))
    story.append(Paragraph(title, styles['SENATitle']))
    story.append(Spacer(1, 0.5*cm))
    story.append(Paragraph(subtitle, styles['SENASubtitle']))
    story.append(Spacer(1, 2*cm))
    
    # Información del documento
    info_data = [
        ['Proyecto:', 'Sistema de Gestión de Citas'],
        ['Versión:', '2.0.0'],
        ['Fecha:', datetime.now().strftime('%d de %B de %Y')],
        ['Documento:', title]
    ]
    
    info_table = Table(info_data, colWidths=[4*cm, 8*cm])
    info_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 0), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('TEXTCOLOR', (0, 0), (0, -1), SENA_DARK),
        ('TEXTCOLOR', (1, 0), (1, -1), SENA_GRAY),
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(info_table)
    story.append(PageBreak())


def add_toc(story, styles, sections):
    """Agregar tabla de contenidos"""
    story.append(Paragraph("TABLA DE CONTENIDOS", styles['SENAHeading1']))
    story.append(Spacer(1, 0.5*cm))
    
    for i, section in enumerate(sections, 1):
        toc_text = f"<b>{i}.</b> {section}"
        story.append(Paragraph(toc_text, styles['SENAList']))
    
    story.append(PageBreak())


def create_table(headers, data, col_widths=None):
    """Crear tabla estilizada"""
    table_data = [headers] + data
    table = Table(table_data, colWidths=col_widths)
    
    style = TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), SENA_TABLE_HEADER),
        ('TEXTCOLOR', (0, 0), (-1, 0), white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('ALIGN', (0, 1), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, SENA_GRAY),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [white, SENA_TABLE_ALT]),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ])
    
    table.setStyle(style)
    return table


def generar_manual_usuario():
    """Generar el manual de usuario"""
    output_path = os.path.join(os.path.dirname(__file__), '..', 'manual_usuario.pdf')
    
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2.5*cm,
        bottomMargin=2.5*cm
    )
    
    styles = create_styles()
    story = []
    
    # Portada
    add_cover_page(story, styles, 
                   "MANUAL DE USUARIO", 
                   "Guía de Uso del Sistema de Gestión de Citas")
    
    # Tabla de contenidos
    sections = [
        "Introducción",
        "Descripción General del Sistema",
        "Roles y Permisos",
        "Acceso al Sistema",
        "Módulo de Dashboard",
        "Módulo de Citas",
        "Módulo de Calendario",
        "Módulo de Actividades",
        "Módulo de Historial Clínico",
        "Módulo de Notificaciones",
        "Gestión de Perfil",
        "Preguntas Frecuentes"
    ]
    add_toc(story, styles, sections)
    
    # 1. Introducción
    story.append(Paragraph("1. INTRODUCCIÓN", styles['SENAHeading1']))
    story.append(Paragraph(
        "El Sistema de Gestión de Citas SENA Bienestar es una plataforma web diseñada para "
        "optimizar la gestión de citas médicas, actividades de bienestar y el seguimiento "
        "de aprendices en el Instituto Colombiano de Formación Técnica SENA. Este manual "
        "proporciona las instrucciones necesarias para el uso eficiente del sistema.",
        styles['SENABody']
    ))
    story.append(Spacer(1, 0.5*cm))
    
    # 2. Descripción General
    story.append(Paragraph("2. DESCRIPCIÓN GENERAL DEL SISTEMA", styles['SENAHeading1']))
    story.append(Paragraph(
        "El sistema integra múltiples funcionalidades para la gestión integral del bienestar:",
        styles['SENABody']
    ))
    
    features = [
        "• <b>Gestión de Citas:</b> Agendamiento, confirmación y seguimiento de citas médicas",
        "• <b>Calendario:</b> Vista mensual, semanal y diaria de citas programadas",
        "• <b>Dashboard:</b> Panel de control con KPIs y métricas en tiempo real",
        "• <b>Actividades:</b> Talleres, charlas y eventos de bienestar",
        "• <b>Historial Clínico:</b> Registro de atenciones con niveles de riesgo",
        "• <b>Notificaciones:</b> Alertas en tiempo real sobre el estado de citas",
        "• <b>Reportes:</b> Exportación de datos a CSV, Excel y PDF"
    ]
    for feature in features:
        story.append(Paragraph(feature, styles['SENAList']))
    
    story.append(Spacer(1, 0.5*cm))
    
    # 3. Roles y Permisos
    story.append(Paragraph("3. ROLES Y PERMISOS", styles['SENAHeading1']))
    story.append(Paragraph(
        "El sistema cuenta con un modelo de control de acceso basado en roles (RBAC) "
        "que define las funcionalidades disponibles para cada tipo de usuario:",
        styles['SENABody']
    ))
    
    roles_data = [
        ['SUPERADMIN', 'Administrador total', 'Acceso completo a todas las funcionalidades y configuración del sistema'],
        ['COORDINACION', 'Coordinador de Bienestar', 'Gestión de actividades, aprobación de solicitudes, reportes'],
        ['PSICOLOGIA', 'Psicólogo(a)', 'Gestión de citas, historial clínico, registro de novedades'],
        ['ENFERMERIA', 'Enfermero(a)', 'Gestión de citas, historial clínico, registro de novedades'],
        ['TRABAJO_SOCIAL', 'Trabajador(a) Social', 'Gestión de citas, historial clínico, registro de novedades'],
        ['APRENDIZ', 'Aprendiz SENA', 'Agendar citas, inscribirse a actividades, ver historial']
    ]
    
    story.append(create_table(
        ['ROL', 'DESCRIPCIÓN', 'PERMISOS PRINCIPALES'],
        roles_data,
        col_widths=[3.5*cm, 4*cm, 8*cm]
    ))
    
    story.append(Spacer(1, 0.5*cm))
    
    # 4. Acceso al Sistema
    story.append(Paragraph("4. ACCESO AL SISTEMA", styles['SENAHeading1']))
    
    story.append(Paragraph("4.1 Requisitos Previos", styles['SENAHeading2']))
    requirements = [
        "• Navegador web actualizado (Chrome, Firefox, Edge o Safari)",
        "• Conexión a internet estable",
        "• Credenciales de acceso proporcionadas por el administrador"
    ]
    for req in requirements:
        story.append(Paragraph(req, styles['SENAList']))
    
    story.append(Paragraph("4.2 Proceso de Inicio de Sesión", styles['SENAHeading2']))
    login_steps = [
        "1. Abrir el navegador y dirigirse a la URL del sistema",
        "2. Ingresar el correo electrónico registrado en el campo 'Email'",
        "3. Ingresar la contraseña en el campo 'Contraseña'",
        "4. Hacer clic en el botón 'Iniciar Sesión'",
        "5. El sistema redirigirá al Dashboard según el rol del usuario"
    ]
    for step in login_steps:
        story.append(Paragraph(step, styles['SENAList']))
    
    story.append(Paragraph("4.3 Primer Acceso", styles['SENAHeading2']))
    story.append(Paragraph(
        "Al iniciar sesión por primera vez, se recomienda cambiar la contraseña "
        "por defecto y completar la información del perfil personal.",
        styles['SENABody']
    ))
    
    story.append(PageBreak())
    
    # 5. Módulo de Dashboard
    story.append(Paragraph("5. MÓDULO DE DASHBOARD", styles['SENAHeading1']))
    story.append(Paragraph(
        "El Dashboard es la pantalla principal que muestra un resumen de la actividad "
        "del sistema. La información se presenta según el rol del usuario:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("5.1 KPIs Disponibles", styles['SENAHeading2']))
    kpis = [
        "• Total de citas programadas en el período seleccionado",
        "• Citas completadas exitosamente",
        "• Tiempo promedio de espera (en días)",
        "• Citas con inasistencia registrada",
        "• Citas pendientes de atención",
        "• Total de actividades activas",
        "• Total de inscripciones a actividades"
    ]
    for kpi in kpis:
        story.append(Paragraph(kpi, styles['SENAList']))
    
    story.append(Paragraph("5.2 Gráficos", styles['SENAHeading2']))
    story.append(Paragraph(
        "El Dashboard incluye gráficos interactivos que muestran:",
        styles['SENABody']
    ))
    charts = [
        "• Tendencia mensual de citas (completadas vs. programadas)",
        "• Distribución de citas por dependencia",
        "• Top profesionales con más citas atendidas",
        "• Indicadores de eficiencia por profesional"
    ]
    for chart in charts:
        story.append(Paragraph(chart, styles['SENAList']))
    
    # 6. Módulo de Citas
    story.append(Paragraph("6. MÓDULO DE CITAS", styles['SENAHeading1']))
    
    story.append(Paragraph("6.1 Agendar Nueva Cita (Aprendices)", styles['SENAHeading2']))
    appointment_steps = [
        "1. Acceder al módulo de Citas desde el menú lateral",
        "2. Hacer clic en el botón 'Nueva Cita'",
        "3. Seleccionar la dependencia (Psicología, Enfermería, Trabajo Social)",
        "4. Elegir la fecha disponible del calendario",
        "5. Seleccionar la hora disponible",
        "6. Ingresar el motivo de la consulta",
        "7. Confirmar la cita haciendo clic en 'Guardar'"
    ]
    for step in appointment_steps:
        story.append(Paragraph(step, styles['SENAList']))
    
    story.append(Paragraph("6.2 Estados de la Cita", styles['SENAHeading2']))
    
    status_data = [
        ['pending', 'Pendiente', 'Cita creada, esperando confirmación del profesional'],
        ['confirmed', 'Confirmada', 'Cita confirmada por el profesional asignado'],
        ['completed', 'Completada', 'Atención finalizada exitosamente'],
        ['cancelled', 'Cancelada', 'Cita cancelada por el usuario o profesional'],
        ['no_show', 'Inasistencia', 'El aprendiz no se presentó a la cita']
    ]
    
    story.append(create_table(
        ['ESTADO', 'NOMBRE', 'DESCRIPCIÓN'],
        status_data,
        col_widths=[3*cm, 3*cm, 9*cm]
    ))
    
    story.append(Paragraph("6.3 Cancelar una Cita", styles['SENAHeading2']))
    story.append(Paragraph(
        "Los aprendices pueden cancelar citas pendientes accediendo al detalle "
        "de la cita y seleccionando la opción 'Cancelar Cita'. Los profesionales "
        "y administradores también pueden cancelar citas desde el panel de gestión.",
        styles['SENABody']
    ))
    
    story.append(PageBreak())
    
    # 7. Módulo de Calendario
    story.append(Paragraph("7. MÓDULO DE CALENDARIO", styles['SENAHeading1']))
    story.append(Paragraph(
        "El calendario proporciona una vista visual de todas las citas programadas:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("7.1 Vistas Disponibles", styles['SENAHeading2']))
    views = [
        "• <b>Vista Mensual:</b> Muestra todas las citas del mes en un formato de cuadrícula",
        "• <b>Vista Semanal:</b> Detalle de citas por día de la semana seleccionada",
        "• <b>Vista Diaria:</b> Lista cronológica de todas las citas del día"
    ]
    for view in views:
        story.append(Paragraph(view, styles['SENAList']))
    
    story.append(Paragraph("7.2 Navegación", styles['SENAHeading2']))
    story.append(Paragraph(
        "Use las flechas de navegación para moverse entre períodos. El botón 'Hoy' "
        "regresa a la fecha actual. Haga clic en cualquier cita para ver sus detalles.",
        styles['SENABody']
    ))
    
    # 8. Módulo de Actividades
    story.append(Paragraph("8. MÓDULO DE ACTIVIDADES", styles['SENAHeading1']))
    story.append(Paragraph(
        "Gestión de actividades de bienestar como talleres, charlas y eventos:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("8.1 Tipos de Actividades", styles['SENAHeading2']))
    activity_types = [
        "• <b>Taller:</b> Capacitación práctica con participación activa",
        "• <b>Charla:</b> Sesión informativa sobre temas de bienestar",
        "• <b>Capacitación:</b> Formación técnica o complementaria",
        "• <b>Evento:</b> Actividad especial programada",
        "• <b>Jornada:</b> Jornada especial de atención"
    ]
    for act_type in activity_types:
        story.append(Paragraph(act_type, styles['SENAList']))
    
    story.append(Paragraph("8.2 Inscripción a Actividades", styles['SENAHeading2']))
    enroll_steps = [
        "1. Acceder al módulo de Actividades",
        "2. Explorar las actividades disponibles",
        "3. Hacer clic en la actividad de interés",
        "4. Revisar la información (fecha, hora, cupos disponibles)",
        "5. Hacer clic en 'Inscribirse'",
        "6. Recibir confirmación de la inscripción"
    ]
    for step in enroll_steps:
        story.append(Paragraph(step, styles['SENAList']))
    
    story.append(PageBreak())
    
    # 9. Módulo de Historial Clínico
    story.append(Paragraph("9. MÓDULO DE HISTORIAL CLÍNICO", styles['SENAHeading1']))
    story.append(Paragraph(
        "Registro de atenciones médicas y seguimiento de aprendices con "
        "niveles de riesgo:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("9.1 Niveles de Riesgo", styles['SENAHeading2']))
    
    risk_data = [
        ['Bajo', 'Verde', 'Sin indicadores de riesgo significativos'],
        ['Medio', 'Amarillo', 'Presencia de factores de riesgo moderados'],
        ['Alto', 'Naranja', 'Múltiples factores de riesgo identificados'],
        ['Crítico', 'Rojo', 'Situación que requiere intervención inmediata']
    ]
    
    story.append(create_table(
        ['NIVEL', 'COLOR INDICADOR', 'DESCRIPCIÓN'],
        risk_data,
        col_widths=[3*cm, 4*cm, 8*cm]
    ))
    
    # 10. Módulo de Notificaciones
    story.append(Paragraph("10. MÓDULO DE NOTIFICACIONES", styles['SENAHeading1']))
    story.append(Paragraph(
        "El sistema genera notificaciones automáticas para mantener informados "
        "a los usuarios sobre cambios importantes:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("10.1 Tipos de Notificación", styles['SENAHeading2']))
    notif_types = [
        "• <b>Confirmación de cita:</b> Cuando una cita es confirmada por el profesional",
        "• <b>Cita completada:</b> Cuando la atención ha sido finalizada",
        "• <b>Cita cancelada:</b> Cuando una cita es cancelada",
        "• <b>Inscripción exitosa:</b> Al inscribirse a una actividad",
        "• <b>Solicitud revisada:</b> Cuando una solicitud es aprobada o rechazada",
        "• <b>Inasistencia:</b> Registro de no asistencia a una cita"
    ]
    for notif in notif_types:
        story.append(Paragraph(notif, styles['SENAList']))
    
    story.append(Paragraph("10.2 Gestión de Notificaciones", styles['SENAHeading2']))
    story.append(Paragraph(
        "Las notificaciones aparecen en el icono de campana en la barra superior. "
        "Haga clic en una notificación para marcarla como leída. Use la opción "
        "'Marcar todas como leídas' para limpiar la lista.",
        styles['SENABody']
    ))
    
    # 11. Gestión de Perfil
    story.append(Paragraph("11. GESTIÓN DE PERFIL", styles['SENAHeading1']))
    story.append(Paragraph(
        "Cada usuario puede gestionar su información personal:",
        styles['SENABody']
    ))
    
    profile_features = [
        "• Visualizar y editar nombre completo",
        "• Actualizar número de documento",
        "• Modificar correo electrónico de contacto",
        "• Actualizar número de teléfono",
        "• Cambiar contraseña de acceso",
        "• Visualizar historial de actividad reciente"
    ]
    for feature in profile_features:
        story.append(Paragraph(feature, styles['SENAList']))
    
    # 12. Preguntas Frecuentes
    story.append(Paragraph("12. PREGUNTAS FRECUENTES", styles['SENAHeading1']))
    
    faq_data = [
        ['¿Cómo recuperar mi contraseña?', 'Contacte al administrador del sistema para restablecer su contraseña.'],
        ['¿Puedo cancelar una cita confirmada?', 'Solo los administradores y profesionales pueden cancelar citas confirmadas.'],
        ['¿Cómo veo mis citas programadas?', 'Acceda al módulo de Calendario o Dashboard para ver sus citas.'],
        ['¿Qué hago si no hay horarios disponibles?', 'Intente con otra fecha o contacte a la coordinación de bienestar.'],
        ['¿Cómo registro una novedad?', 'Los instructores pueden registrar novedades desde el módulo de Instructor.']
    ]
    
    story.append(create_table(
        ['PREGUNTA', 'RESPUESTA'],
        faq_data,
        col_widths=[6*cm, 9*cm]
    ))
    
    story.append(Spacer(1, 1*cm))
    story.append(Paragraph(
        "Para soporte técnico adicional, contacte al equipo de IT del SENA.",
        styles['SENABody']
    ))
    
    # Construir el documento
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[OK] Manual de usuario generado: {output_path}")


def generar_manual_tecnico():
    """Generar el manual técnico"""
    output_path = os.path.join(os.path.dirname(__file__), '..', 'manual_tecnico.pdf')
    
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2.5*cm,
        bottomMargin=2.5*cm
    )
    
    styles = create_styles()
    story = []
    
    # Portada
    add_cover_page(story, styles,
                   "MANUAL TÉCNICO",
                   "Documentación Técnica del Sistema de Gestión de Citas")
    
    # Tabla de contenidos
    sections = [
        "Introducción Técnica",
        "Arquitectura del Sistema",
        "Stack Tecnológico",
        "Estructura del Proyecto",
        "Base de Datos",
        "APIs y Endpoints",
        "Autenticación y Seguridad",
        "Despliegue y Configuración",
        "Guías de Desarrollo"
    ]
    add_toc(story, styles, sections)
    
    # 1. Introducción Técnica
    story.append(Paragraph("1. INTRODUCCIÓN TÉCNICA", styles['SENAHeading1']))
    story.append(Paragraph(
        "Este manual técnico proporciona documentación detallada sobre la "
        "arquitectura, implementación y configuración del Sistema de Gestión "
        "de Citas SENA Bienestar. Está dirigido a desarrolladores, administradores "
        "de sistemas y equipo técnico responsable del mantenimiento.",
        styles['SENABody']
    ))
    
    # 2. Arquitectura del Sistema
    story.append(Paragraph("2. ARQUITECTURA DEL SISTEMA", styles['SENAHeading1']))
    story.append(Paragraph(
        "El sistema sigue una arquitectura moderna de tipo SPA (Single Page Application) "
        "con comunicación directa a servicios backend en la nube:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("2.1 Diagrama de Arquitectura", styles['SENAHeading2']))
    arch_text = """
    [Navegador Web] → [React SPA] → [Supabase API] → [PostgreSQL]
         ↓                                    ↓
    [Vite Dev Server]              [Auth + Realtime + Storage]
    """
    story.append(Paragraph(arch_text, styles['SENACode']))
    
    story.append(Paragraph("2.2 Componentes Principales", styles['SENAHeading2']))
    components = [
        "• <b>Frontend:</b> Aplicación React 19 con Vite 8 como bundler",
        "• <b>Backend:</b> Supabase (BaaS) proporcionando API REST, autenticación y base de datos",
        "• <b>Base de Datos:</b> PostgreSQL 15 en la nube de Supabase",
        "• <b>Autenticación:</b> Supabase Auth con JWT tokens",
        "• <b>Realtime:</b> WebSockets para notificaciones en tiempo real",
        "• <b>RLS:</b> Row Level Security para control de acceso a nivel de fila"
    ]
    for comp in components:
        story.append(Paragraph(comp, styles['SENAList']))
    
    story.append(PageBreak())
    
    # 3. Stack Tecnológico
    story.append(Paragraph("3. STACK TECNOLÓGICO", styles['SENAHeading1']))
    
    story.append(Paragraph("3.1 Dependencias Principales", styles['SENAHeading2']))
    
    deps_data = [
        ['react', '^19.2.4', 'Framework de UI declarativo'],
        ['react-dom', '^19.2.4', 'Renderizado de React en DOM'],
        ['react-router-dom', '^7.14.0', 'Enrutamiento SPA'],
        ['@supabase/supabase-js', '^2.103.0', 'Cliente JavaScript para Supabase'],
        ['react-hook-form', '^7.72.1', 'Gestión de formularios'],
        ['@hookform/resolvers', '^5.2.2', 'Resolvers para validación de formularios'],
        ['zod', '^4.3.6', 'Validación de esquemas de datos'],
        ['recharts', '^3.8.1', 'Librería de gráficos para React'],
        ['lucide-react', '^1.8.0', 'Iconos SVG para React'],
        ['date-fns', '^4.1.0', 'Utilidades para manejo de fechas'],
        ['sonner', '^2.0.7', 'Componentes de notificación toast'],
        ['docx', '^9.7.1', 'Generación de documentos Word']
    ]
    
    story.append(create_table(
        ['PAQUETE', 'VERSIÓN', 'DESCRIPCIÓN'],
        deps_data,
        col_widths=[4*cm, 2.5*cm, 8*cm]
    ))
    
    story.append(Paragraph("3.2 Dependencias de Desarrollo", styles['SENAHeading2']))
    
    dev_deps_data = [
        ['vite', '^8.0.4', 'Build tool y servidor de desarrollo'],
        ['@vitejs/plugin-react', '^6.0.1', 'Plugin de React para Vite'],
        ['eslint', '^9.39.4', 'Linter de código JavaScript'],
        ['@eslint/js', '^9.39.4', 'Configuraciones base de ESLint'],
        ['eslint-plugin-react-hooks', '^7.0.1', 'Reglas ESLint para React Hooks'],
        ['eslint-plugin-react-refresh', '^0.5.2', 'Reglas para React Refresh'],
        ['globals', '^17.4.0', 'Variables globales para ESLint']
    ]
    
    story.append(create_table(
        ['PAQUETE', 'VERSIÓN', 'DESCRIPCIÓN'],
        dev_deps_data,
        col_widths=[4*cm, 2.5*cm, 8*cm]
    ))
    
    story.append(PageBreak())
    
    # 4. Estructura del Proyecto
    story.append(Paragraph("4. ESTRUCTURA DEL PROYECTO", styles['SENAHeading1']))
    
    structure = """
gestion_citas/
├── public/                    # Archivos estáticos
├── src/
│   ├── App.jsx               # Componente raíz
│   ├── main.jsx              # Punto de entrada
│   ├── assets/               # Recursos estáticos
│   ├── features/             # Módulos funcionales
│   │   ├── activities/       # Gestión de actividades
│   │   ├── admin/            # Panel de administración
│   │   ├── appointments/     # Gestión de citas
│   │   ├── auth/             # Autenticación
│   │   ├── calendar/         # Calendario
│   │   ├── clinical/         # Historial clínico
│   │   ├── dashboard/        # Panel principal
│   │   ├── instructor/       # Módulo de instructor
│   │   └── notifications/    # Notificaciones
│   ├── lib/                  # Utilidades compartidas
│   │   └── supabase.js       # Cliente Supabase
│   ├── providers/            # Context providers
│   ├── routes/               # Definición de rutas
│   │   ├── AppRoutes.jsx     # Rutas principales
│   │   └── ProtectedRoute.jsx # Rutas protegidas
│   └── shared/               # Componentes compartidos
├── supabase/
│   └── migrations/           # Migraciones SQL
├── .env                      # Variables de entorno
├── package.json              # Dependencias
├── vite.config.js            # Configuración de Vite
└── eslint.config.js          # Configuración ESLint
"""
    story.append(Paragraph(structure, styles['SENACode']))
    
    story.append(Paragraph("4.1 Cada módulo funcional sigue la estructura:", styles['SENAHeading2']))
    
    module_structure = """
features/[modulo]/
├── api/          # Funciones de comunicación con Supabase
├── components/   # Componentes React del módulo
├── hooks/        # Custom hooks personalizados
├── pages/        # Páginas/vistas del módulo
└── validations/  # Esquemas de validación Zod
"""
    story.append(Paragraph(module_structure, styles['SENACode']))
    
    story.append(PageBreak())
    
    # 5. Base de Datos
    story.append(Paragraph("5. BASE DE DATOS", styles['SENAHeading1']))
    story.append(Paragraph(
        "El sistema utiliza PostgreSQL 15 alojado en Supabase con las siguientes "
        "tablas principales:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("5.1 Diagrama Entidad-Relación", styles['SENAHeading2']))
    
    tables_data = [
        ['profiles', 'Perfiles de usuario extendidos desde auth.users', 'UUID (FK a auth.users)'],
        ['roles', 'Roles del sistema (SUPERADMIN, COORDINACION, etc.)', 'SERIAL PK'],
        ['dependencies', 'Dependencias del SENA', 'SERIAL PK'],
        ['appointments', 'Citas médicas/de bienestar', 'UUID PK'],
        ['activities', 'Actividades de bienestar', 'UUID PK'],
        ['activity_enrollments', 'Inscripciones a actividades', 'UUID PK'],
        ['requests', 'Solicitudes de los aprendices', 'UUID PK'],
        ['novelties', 'Novedades registradas por instructores', 'UUID PK'],
        ['notifications', 'Notificaciones del sistema', 'UUID PK'],
        ['audit_logs', 'Registro de auditoría', 'SERIAL PK'],
        ['system_config', 'Configuración del sistema', 'TEXT PK']
    ]
    
    story.append(create_table(
        ['TABLA', 'DESCRIPCIÓN', 'PRIMARY KEY'],
        tables_data,
        col_widths=[4*cm, 7*cm, 4*cm]
    ))
    
    story.append(Paragraph("5.2 Relaciones Principales", styles['SENAHeading2']))
    
    relations = [
        "• <b>profiles.role_id → roles.id:</b> Cada usuario tiene un rol asignado",
        "• <b>profiles.dependency_id → dependencies.id:</b> Usuario pertenece a una dependencia",
        "• <b>appointments.user_id → profiles.id:</b> Cita pertenece a un aprendiz",
        "• <b>appointments.professional_id → profiles.id:</b> Cita asignada a un profesional",
        "• <b>activities.dependency_id → dependencies.id:</b> Actividad de una dependencia",
        "• <b>activity_enrollments.activity_id → activities.id:</b> Inscripción a actividad",
        "• <b>novelties.apprentice_id → profiles.id:</b> Novedad de un aprendiz",
        "• <b>notifications.user_id → profiles.id:</b> Notificación para un usuario"
    ]
    for rel in relations:
        story.append(Paragraph(rel, styles['SENAList']))
    
    story.append(PageBreak())
    
    story.append(Paragraph("5.3 Índices de Rendimiento", styles['SENAHeading2']))
    story.append(Paragraph(
        "Se han creado índices para optimizar las consultas más frecuentes:",
        styles['SENABody']
    ))
    
    indexes_data = [
        ['idx_profiles_role', 'profiles', 'role_id', 'Búsqueda por rol'],
        ['idx_profiles_dependency', 'profiles', 'dependency_id', 'Búsqueda por dependencia'],
        ['idx_appointments_user', 'appointments', 'user_id', 'Citas por usuario'],
        ['idx_appointments_professional', 'appointments', 'professional_id', 'Citas por profesional'],
        ['idx_appointments_date', 'appointments', 'scheduled_date', 'Citas por fecha'],
        ['idx_activities_dependency', 'activities', 'dependency_id', 'Actividades por dependencia'],
        ['idx_notifications_user', 'notifications', 'user_id', 'Notificaciones por usuario']
    ]
    
    story.append(create_table(
        ['ÍNDICE', 'TABLA', 'COLUMNA', 'PROPÓSITO'],
        indexes_data,
        col_widths=[4*cm, 3*cm, 3.5*cm, 4*cm]
    ))
    
    story.append(Paragraph("5.4 Funciones RPC (Remote Procedure Call)", styles['SENAHeading2']))
    story.append(Paragraph(
        "Supabase permite ejecutar funciones PostgreSQL directamente desde el cliente:",
        styles['SENABody']
    ))
    
    rpc_data = [
        ['get_dashboard_kpis', 'Obtiene KPIs del dashboard para un período', 'start_date, end_date'],
        ['get_monthly_appointments', 'Obtiene tendencia mensual de citas', 'year_param'],
        ['get_appointments_by_dependency', 'Citas agrupadas por dependencia', 'start_date, end_date'],
        ['get_top_professionals', 'Top profesionales por citas atendidas', 'start_date, end_date, limit'],
        ['get_user_notifications', 'Notificaciones de un usuario', 'p_user_id, p_unread_only'],
        ['count_unread_notifications', 'Cuenta notificaciones no leídas', 'p_user_id'],
        ['mark_notification_read', 'Marca notificación como leída', 'p_notification_id'],
        ['mark_all_notifications_read', 'Marca todas como leídas', 'p_user_id'],
        ['get_instructor_stats', 'Estadísticas del instructor', 'p_user_id'],
        ['search_apprentices', 'Búsqueda de aprendices', 'p_search, p_limit, p_offset']
    ]
    
    story.append(create_table(
        ['FUNCIÓN', 'DESCRIPCIÓN', 'PARÁMETROS'],
        rpc_data,
        col_widths=[4*cm, 6*cm, 4*cm]
    ))
    
    story.append(PageBreak())
    
    # 6. APIs y Endpoints
    story.append(Paragraph("6. APIs Y ENDPOINTS", styles['SENAHeading1']))
    story.append(Paragraph(
        "El sistema se comunica con Supabase utilizando su cliente JavaScript oficial. "
        "Todas las operaciones se realizan a través de la API REST de Supabase:",
        styles['SENABody']
    ))
    
    story.append(Paragraph("6.1 Cliente Supabase", styles['SENAHeading2']))
    story.append(Paragraph(
        "La configuración del cliente se encuentra en src/lib/supabase.js:",
        styles['SENABody']
    ))
    
    supabase_code = """
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
"""
    story.append(Paragraph(supabase_code, styles['SENACode']))
    
    story.append(Paragraph("6.2 Operaciones Comunes", styles['SENAHeading2']))
    
    operations = [
        "• <b>Consulta:</b> supabase.from('tabla').select('*')",
        "• <b>Filtrado:</b> supabase.from('tabla').eq('campo', 'valor').select()",
        "• <b>Inserción:</b> supabase.from('tabla').insert({campo: 'valor'})",
        "• <b>Actualización:</b> supabase.from('tabla').update({campo: 'nuevo'}).eq('id', id)",
        "• <b>Eliminación:</b> supabase.from('tabla').delete().eq('id', id)",
        "• <b>RPC:</b> supabase.rpc('nombre_funcion', {param: 'valor'})"
    ]
    for op in operations:
        story.append(Paragraph(op, styles['SENAList']))
    
    # 7. Autenticación y Seguridad
    story.append(Paragraph("7. AUTENTICACIÓN Y SEGURIDAD", styles['SENAHeading1']))
    
    story.append(Paragraph("7.1 Autenticación", styles['SENAHeading2']))
    story.append(Paragraph(
        "El sistema utiliza Supabase Auth para la gestión de usuarios y sesiones:",
        styles['SENABody']
    ))
    
    auth_features = [
        "• Registro de nuevos usuarios con email y contraseña",
        "• Inicio de sesión con credenciales",
        "• Gestión de sesiones con JWT tokens",
        "• Timeout de sesión con alerta de inactividad",
        "• Auto-creación de perfil al registrarse (trigger)"
    ]
    for feature in auth_features:
        story.append(Paragraph(feature, styles['SENAList']))
    
    story.append(Paragraph("7.2 Row Level Security (RLS)", styles['SENAHeading2']))
    story.append(Paragraph(
        "Todas las tablas tienen habilitado RLS para control de acceso a nivel de fila:",
        styles['SENABody']
    ))
    
    rls_rules = [
        "• Los usuarios solo pueden ver su propio perfil",
        "• Los administradores pueden ver todos los perfiles",
        "• Los aprendices ven sus propias citas",
        "• Los profesionales ven citas de su dependencia",
        "• Las actividades son visibles para todos los usuarios autenticados",
        "• Las notificaciones solo son visibles para el usuario destino",
        "• Los logs de auditoría solo son accesibles por administradores"
    ]
    for rule in rls_rules:
        story.append(Paragraph(rule, styles['SENAList']))
    
    story.append(Paragraph("7.3 Políticas de Seguridad", styles['SENAHeading2']))
    
    policies_data = [
        ['profiles', 'Usuarios ven su perfil, admins ven todos', 'SELECT, UPDATE'],
        ['appointments', 'Aprendices ven las suyas, profesionales ven las de su dependencia', 'SELECT, INSERT, UPDATE'],
        ['activities', 'Todos ven activas, coordinadores gestionan', 'SELECT, ALL'],
        ['notifications', 'Solo usuario destino', 'SELECT, INSERT, UPDATE'],
        ['audit_logs', 'Solo admins', 'SELECT, INSERT']
    ]
    
    story.append(create_table(
        ['TABLA', 'POLÍTICA', 'OPERACIONES'],
        policies_data,
        col_widths=[3.5*cm, 7*cm, 4*cm]
    ))
    
    story.append(PageBreak())
    
    # 8. Despliegue y Configuración
    story.append(Paragraph("8. DESPLIEGUE Y CONFIGURACIÓN", styles['SENAHeading1']))
    
    story.append(Paragraph("8.1 Variables de Entorno", styles['SENAHeading2']))
    story.append(Paragraph(
        "El archivo .env debe contener las siguientes variables:",
        styles['SENABody']
    ))
    
    env_vars = """
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anon-aqui
"""
    story.append(Paragraph(env_vars, styles['SENACode']))
    
    story.append(Paragraph("8.2 Scripts Disponibles", styles['SENAHeading2']))
    
    scripts_data = [
        ['npm run dev', 'Inicia servidor de desarrollo con HMR'],
        ['npm run build', 'Genera build de producción optimizado'],
        ['npm run preview', 'Previsualiza el build de producción'],
        ['npm run lint', 'Ejecuta ESLint para verificar código']
    ]
    
    story.append(create_table(
        ['COMANDO', 'DESCRIPCIÓN'],
        scripts_data,
        col_widths=[5*cm, 10*cm]
    ))
    
    story.append(Paragraph("8.3 Proceso de Instalación", styles['SENAHeading2']))
    
    install_steps = [
        "1. Clonar el repositorio: git clone <url-repositorio>",
        "2. Instalar dependencias: npm install",
        "3. Configurar variables de entorno: cp .env.example .env",
        "4. Editar .env con credenciales de Supabase",
        "5. Ejecutar migraciones SQL en Supabase Dashboard",
        "6. Iniciar servidor: npm run dev"
    ]
    for step in install_steps:
        story.append(Paragraph(step, styles['SENAList']))
    
    story.append(Paragraph("8.4 Migraciones de Base de Datos", styles['SENAHeading2']))
    story.append(Paragraph(
        "Las migraciones SQL se encuentran en supabase/migrations/ y deben "
        "ejecutarse en orden cronológico:",
        styles['SENABody']
    ))
    
    migrations_data = [
        ['20260605000000', 'Corrección FK appointments-profiles'],
        ['20260609000000', 'Schema completo: tablas, RLS, funciones, triggers'],
        ['20260609000001', 'RBAC y permisos dinámicos'],
        ['20260609000002', 'Corrección de funciones RPC faltantes'],
        ['20260609000003', 'Tablas de chat, PQRS y horarios'],
        ['20260612000000', 'Permisos RLS para usuarios']
    ]
    
    story.append(create_table(
        ['MIGRACIÓN', 'DESCRIPCIÓN'],
        migrations_data,
        col_widths=[5*cm, 10*cm]
    ))
    
    story.append(PageBreak())
    
    # 9. Guías de Desarrollo
    story.append(Paragraph("9. GUÍAS DE DESARROLLO", styles['SENAHeading1']))
    
    story.append(Paragraph("9.1 Convenciones de Código", styles['SENAHeading2']))
    
    code_conventions = [
        "• Componentes funcionales con hooks",
        "• Naming: PascalCase para componentes, camelCase para funciones/variables",
        "• Un componente por archivo",
        "• Separar lógica de negocio en custom hooks",
        "• Validar formularios con Zod + React Hook Form",
        "• Estilos CSS personalizados con variables CSS"
    ]
    for convention in code_conventions:
        story.append(Paragraph(convention, styles['SENAList']))
    
    story.append(Paragraph("9.2 Estructura de un Módulo", styles['SENAHeading2']))
    
    module_example = """
# Ejemplo: Módulo de Citas
src/features/appointments/
├── api/
│   └── appointments.js       # Funciones CRUD con Supabase
├── components/
│   ├── AppointmentCard.jsx   # Tarjeta de cita
│   ├── AppointmentForm.jsx   # Formulario de cita
│   └── AppointmentList.jsx   # Lista de citas
├── hooks/
│   └── useAppointments.js    # Custom hook para citas
├── pages/
│   ├── AppointmentsPage.jsx  # Página principal
│   └── AppointmentDetail.jsx # Detalle de cita
└── validations/
    └── appointmentSchema.js  # Esquema Zod de validación
"""
    story.append(Paragraph(module_example, styles['SENACode']))
    
    story.append(Paragraph("9.3 Mejores Prácticas", styles['SENAHeading2']))
    
    best_practices = [
        "• <b>Separación de concerns:</b> Mantener lógica de negocio separada de UI",
        "• <b>Reutilización:</b> Crear componentes compartidos en shared/",
        "• <b>Validación:</b> Siempre validar datos del lado del cliente y servidor",
        "• <b>Seguridad:</b> Nunca exponer credenciales en el código fuente",
        "• <b>Rendimiento:</b> Usar lazy loading para rutas y componentes pesados",
        "• <b>Testing:</b> Escribir pruebas unitarias para lógica crítica",
        "• <b>Documentación:</b> Comentar funciones complejas y mantener README actualizado"
    ]
    for practice in best_practices:
        story.append(Paragraph(practice, styles['SENAList']))
    
    story.append(Spacer(1, 1*cm))
    story.append(Paragraph(
        "Para soporte técnico, contacte al equipo de IT del SENA.",
        styles['SENABody']
    ))
    
    # Construir el documento
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[OK] Manual tecnico generado: {output_path}")


if __name__ == '__main__':
    print("Generando manuales del Sistema de Gestión de Citas SENA Bienestar...")
    print()
    generar_manual_usuario()
    generar_manual_tecnico()
    print()
    print("[OK] Proceso completado exitosamente")
