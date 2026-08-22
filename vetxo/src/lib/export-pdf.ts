import jsPDF from "jspdf"
import html2canvas from "html2canvas"

interface ExportData {
  pacienteNombre: string
  especie: string
  raza: string
  dueno: string
  visitas: Array<{
    fecha: string
    motivo: string
    diagnostico: string
    notas: string
    veterinarioNombre: string
  }>
  tratamientos: Array<{
    medicamentoNombre: string
    dosis: string
    frecuencia: string
    duracion: string
    inicio: string
    estado: string
  }>
  prescripciones: Array<{
    fecha: string
    medicamentos: Array<{ medicamento: string; dosis: string; frecuencia: string }>
    veterinarioNombre: string
  }>
}

export async function exportHistorialToPdf(data: ExportData) {
  const iframe = document.createElement("iframe")
  iframe.style.cssText = "position:fixed;left:-9999px;top:0;width:800px;height:0;border:0"
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument!
  doc.open()
doc.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          width: 800px; padding: 40px;
          background: #ffffff; color: #000000;
          font-family: Helvetica, Arial, sans-serif;
          font-size: 12px; line-height: 1.5;
        }
        h1 { font-size: 22px; margin: 0 0 4px; color: #1e1b4b; }
        h2 { font-size: 16px; color: #1e1b4b; border-bottom: 1px solid #ddd; padding-bottom: 6px; margin: 24px 0 12px; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 4px 8px; text-align: left; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #622ED7; padding-bottom: 20px; }
        .info td { font-weight: bold; color: #1e1b4b; width: 120px; }
        .visit { margin-bottom: 12px; padding: 10px; background: #f8fafc; border-left: 3px solid #622ED7; border-radius: 4px; }
        .visit-title { font-weight: bold; font-size: 13px; }
        .visit-meta { color: #666; font-size: 11px; margin-bottom: 4px; }
        .visit-detail { font-size: 11px; margin-top: 2px; }
        .thead th { background: #f1f5f9; padding: 6px 8px; font-weight: 600; }
        .tbody td { padding: 5px 8px; border-bottom: 1px solid #eee; }
        .recipe { margin-bottom: 12px; padding: 10px; background: #f8fafc; border-left: 3px solid #622ED7; border-radius: 4px; }
        .footer { text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #ddd; color: #999; font-size: 10px; }
        .empty { color: #999; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Historial Clínico</h1>
        <p style="margin:0;color:#666;font-size:13px">Reporte Médico Generado</p>
      </div>

      <table style="margin-bottom:24px">
        <tr>
          <td class="info" style="width:120px">Paciente</td>
          <td style="padding:4px 8px">${escapeHtml(data.pacienteNombre)}</td>
          <td class="info" style="width:80px">Especie</td>
          <td style="padding:4px 8px">${escapeHtml(data.especie)}</td>
        </tr>
        <tr>
          <td class="info">Raza</td>
          <td style="padding:4px 8px">${escapeHtml(data.raza)}</td>
          <td class="info">Dueño</td>
          <td style="padding:4px 8px">${escapeHtml(data.dueno)}</td>
        </tr>
      </table>

      <h2>Visitas (${data.visitas.length})</h2>
      ${data.visitas.length === 0 ? '<p class="empty">No hay visitas registradas</p>' : data.visitas.map(v => `
        <div class="visit">
          <div class="visit-title">${escapeHtml(v.motivo)}</div>
          <div class="visit-meta">${formatDate(v.fecha)} — Dr(a). ${escapeHtml(v.veterinarioNombre)}</div>
          ${v.diagnostico ? `<div class="visit-detail"><strong>Diagnóstico:</strong> ${escapeHtml(v.diagnostico)}</div>` : ''}
          ${v.notas ? `<div class="visit-detail" style="color:#666"><strong>Notas:</strong> ${escapeHtml(v.notas)}</div>` : ''}
        </div>
      `).join('')}

      <h2>Tratamientos (${data.tratamientos.length})</h2>
      ${data.tratamientos.length === 0 ? '<p class="empty">No hay tratamientos registrados</p>' : `
      <table>
        <thead>
          <tr class="thead">
            <th>Medicamento</th>
            <th>Dosis</th>
            <th>Frecuencia</th>
            <th>Duración</th>
            <th>Inicio</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          ${data.tratamientos.map(t => `
            <tr class="tbody">
              <td>${escapeHtml(t.medicamentoNombre)}</td>
              <td>${escapeHtml(t.dosis)}</td>
              <td>${escapeHtml(t.frecuencia)}</td>
              <td>${escapeHtml(t.duracion)}</td>
              <td>${t.inicio}</td>
              <td>${t.estado === "activo" ? "Activo" : "Completado"}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>`}

      <h2>Prescripciones (${data.prescripciones.length})</h2>
      ${data.prescripciones.length === 0 ? '<p class="empty">No hay prescripciones registradas</p>' : data.prescripciones.map(p => `
        <div class="recipe">
          <div class="visit-title">Prescripción del ${formatDate(p.fecha)} — Dr(a). ${escapeHtml(p.veterinarioNombre)}</div>
          ${p.medicamentos.map((m, i) => `
            <div class="visit-detail" style="margin-top:4px"><strong>${i + 1}.</strong> ${escapeHtml(m.medicamento)} — ${escapeHtml(m.dosis)}, ${escapeHtml(m.frecuencia)}</div>
          `).join('')}
        </div>
      `).join('')}

      <div class="footer">
        <p>Reporte generado por Vetxo — Sistema de Gestión Veterinaria</p>
        <p>${new Date().toLocaleDateString('es-PE')}</p>
      </div>
    </body>
    </html>
  `)
  doc.close()

  await new Promise((resolve) => { iframe.onload = resolve; if (doc.readyState === "complete") resolve(undefined) })

  try {
    const iframeBody = doc.body
    iframe.style.height = `${iframeBody.scrollHeight}px`

    const canvas = await html2canvas(iframeBody, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      width: 800,
      height: iframeBody.scrollHeight,
    })

    const imgData = canvas.toDataURL("image/jpeg", 0.95)
    const pdf = new jsPDF("p", "mm", "a4")
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = pdf.internal.pageSize.getHeight()
    const margin = 10
    const usableWidth = pdfWidth - margin * 2

    const imgHeight = (canvas.height * usableWidth) / canvas.width
    let heightLeft = imgHeight
    let position = margin

    pdf.addImage(imgData, "JPEG", margin, position, usableWidth, imgHeight)
    heightLeft -= pdfHeight - margin * 2

    while (heightLeft > 0) {
      position = -(pdfHeight - margin * 2 - heightLeft)
      pdf.addPage()
      pdf.addImage(imgData, "JPEG", margin, position, usableWidth, imgHeight)
      heightLeft -= pdfHeight - margin * 2
    }

    const filename = `historial-${data.pacienteNombre.toLowerCase().replace(/\s+/g, "-")}.pdf`
    pdf.save(filename)
  } finally {
    document.body.removeChild(iframe)
  }
}

interface KardexExportData {
  pacienteNombre: string
  especie: string
  raza: string
  dueno: string
  motivo: string
  diagnostico?: string
  jaula?: string
  ingreso: string
  egreso?: string
  duracion: string
  estado: string
  veterinarioNombre?: string
  items: Array<{
    tipo: string
    descripcion: string
    dosis?: string
    via?: string
    frecuencia?: string
    administradoPor?: string
    aplicadoEn: string
    constanteVital?: { temperatura: number; frecuenciaCardiaca: number; frecuenciaRespiratoria: number; peso?: number; saturacionO2?: number }
    observaciones?: string
    completado: boolean
  }>
}

export async function exportHospitalizacionToPdf(data: KardexExportData) {
  const iframe = document.createElement("iframe")
  iframe.style.cssText = "position:fixed;left:-9999px;top:0;width:800px;height:0;border:0"
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument!
  doc.open()
  doc.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          width: 800px; padding: 40px;
          background: #ffffff; color: #000000;
          font-family: Helvetica, Arial, sans-serif;
          font-size: 12px; line-height: 1.5;
        }
        h1 { font-size: 22px; margin: 0 0 4px; color: #991b1b; }
        h2 { font-size: 16px; color: #991b1b; border-bottom: 1px solid #ddd; padding-bottom: 6px; margin: 24px 0 12px; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 4px 8px; text-align: left; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #dc2626; padding-bottom: 20px; }
        .info td { font-weight: bold; color: #991b1b; width: 120px; }
        .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; }
        .badge-activa { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
        .badge-alta { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
        .badge-trasladada { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }
        .kardex-item { margin-bottom: 8px; padding: 10px; border-radius: 4px; border-left: 3px solid #ddd; }
        .kardex-item.constante_vital { background: #eff6ff; border-left-color: #3b82f6; }
        .kardex-item.medicamento { background: #faf5ff; border-left-color: #a855f7; }
        .kardex-item.observacion { background: #fffbeb; border-left-color: #f59e0b; }
        .kardex-item.procedimiento { background: #ecfeff; border-left-color: #06b6d4; }
        .item-title { font-weight: bold; font-size: 13px; }
        .item-meta { color: #666; font-size: 11px; margin-bottom: 2px; }
        .item-detail { font-size: 11px; }
        .constantes-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; font-size: 11px; }
        .constante-label { color: #666; }
        .constante-value { font-weight: bold; }
        .footer { text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #ddd; color: #999; font-size: 10px; }
        .empty { color: #999; font-style: italic; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Reporte de Hospitalización</h1>
        <p style="margin:0;color:#666;font-size:13px">Kardex Clínico</p>
      </div>

      <table style="margin-bottom:24px">
        <tr>
          <td class="info">Paciente</td>
          <td style="padding:4px 8px">${escapeHtml(data.pacienteNombre)}</td>
          <td class="info" style="width:80px">Especie</td>
          <td style="padding:4px 8px">${escapeHtml(data.especie)}</td>
        </tr>
        <tr>
          <td class="info">Raza</td>
          <td style="padding:4px 8px">${escapeHtml(data.raza)}</td>
          <td class="info">Dueño</td>
          <td style="padding:4px 8px">${escapeHtml(data.dueno)}</td>
        </tr>
      </table>

      <h2>Información del Ingreso</h2>
      <table style="margin-bottom:12px">
        <tr>
          <td class="info">Motivo</td>
          <td style="padding:4px 8px">${escapeHtml(data.motivo)}</td>
          <td class="info">Estado</td>
          <td style="padding:4px 8px"><span class="badge badge-${data.estado}">${data.estado === "activa" ? "Activa" : data.estado === "dada_de_alta" ? "Alta" : "Trasladada"}</span></td>
        </tr>
        <tr>
          <td class="info">Diagnóstico</td>
          <td style="padding:4px 8px">${data.diagnostico ? escapeHtml(data.diagnostico) : '<span class="empty">—</span>'}</td>
          <td class="info">Jaula</td>
          <td style="padding:4px 8px">${data.jaula ? escapeHtml(data.jaula) : '<span class="empty">—</span>'}</td>
        </tr>
        <tr>
          <td class="info">Ingreso</td>
          <td style="padding:4px 8px">${formatDate(data.ingreso)}</td>
          <td class="info">Duración</td>
          <td style="padding:4px 8px">${data.duracion}</td>
        </tr>
        <tr>
          <td class="info">Egreso</td>
          <td style="padding:4px 8px">${data.egreso ? formatDate(data.egreso) : '<span class="empty">—</span>'}</td>
          <td class="info">Médico</td>
          <td style="padding:4px 8px">${data.veterinarioNombre ? escapeHtml(data.veterinarioNombre) : '<span class="empty">—</span>'}</td>
        </tr>
      </table>

      <h2>Kardex (${data.items.length} registros)</h2>
      ${data.items.length === 0 ? '<p class="empty">No hay registros en el kardex</p>' : data.items.map(item => {
        const tipoLabel = item.tipo === "constante_vital" ? "Constantes Vitales" : item.tipo === "medicamento" ? "Medicamento" : item.tipo === "observacion" ? "Observación" : "Procedimiento"
        return `
        <div class="kardex-item ${item.tipo}">
          <div class="item-title">${tipoLabel}</div>
          <div class="item-meta">${formatDate(item.aplicadoEn)}${item.administradoPor ? ' — ' + escapeHtml(item.administradoPor) : ''}${item.completado ? '' : ' <span style="color:#dc2626">(pendiente)</span>'}</div>
          <div class="item-detail">${escapeHtml(item.descripcion)}</div>
          ${item.constanteVital ? `
          <div class="constantes-grid" style="margin-top:6px">
            <div><span class="constante-label">Temp:</span> <span class="constante-value">${item.constanteVital.temperatura}°C</span></div>
            <div><span class="constante-label">FC:</span> <span class="constante-value">${item.constanteVital.frecuenciaCardiaca} lpm</span></div>
            <div><span class="constante-label">FR:</span> <span class="constante-value">${item.constanteVital.frecuenciaRespiratoria} rpm</span></div>
            ${item.constanteVital.peso ? `<div><span class="constante-label">Peso:</span> <span class="constante-value">${item.constanteVital.peso} kg</span></div>` : ''}
            ${item.constanteVital.saturacionO2 != null ? `<div><span class="constante-label">SpO2:</span> <span class="constante-value">${item.constanteVital.saturacionO2}%</span></div>` : ''}
          </div>` : ''}
          ${item.dosis ? `<div class="item-detail" style="margin-top:4px"><strong>Dosis:</strong> ${escapeHtml(item.dosis)}${item.via ? ' (' + escapeHtml(item.via) + ')' : ''}${item.frecuencia ? ', ' + escapeHtml(item.frecuencia.replace(/_/g, ' ')) : ''}</div>` : ''}
          ${item.observaciones ? `<div class="item-detail" style="margin-top:2px;color:#666"><strong>Obs:</strong> ${escapeHtml(item.observaciones)}</div>` : ''}
        </div>`
      }).join('')}

      <div class="footer">
        <p>Reporte generado por Vetxo — Sistema de Gestión Veterinaria</p>
        <p>${new Date().toLocaleDateString('es-PE')}</p>
      </div>
    </body>
    </html>
  `)
  doc.close()

  await new Promise((resolve) => { iframe.onload = resolve; if (doc.readyState === "complete") resolve(undefined) })

  try {
    const iframeBody = doc.body
    iframe.style.height = `${iframeBody.scrollHeight}px`

    const canvas = await html2canvas(iframeBody, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      width: 800,
      height: iframeBody.scrollHeight,
    })

    const imgData = canvas.toDataURL("image/jpeg", 0.95)
    const pdf = new jsPDF("p", "mm", "a4")
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = pdf.internal.pageSize.getHeight()
    const margin = 10
    const usableWidth = pdfWidth - margin * 2

    const imgHeight = (canvas.height * usableWidth) / canvas.width
    let heightLeft = imgHeight
    let position = margin

    pdf.addImage(imgData, "JPEG", margin, position, usableWidth, imgHeight)
    heightLeft -= pdfHeight - margin * 2

    while (heightLeft > 0) {
      position = -(pdfHeight - margin * 2 - heightLeft)
      pdf.addPage()
      pdf.addImage(imgData, "JPEG", margin, position, usableWidth, imgHeight)
      heightLeft -= pdfHeight - margin * 2
    }

    const filename = `hospitalizacion-${data.pacienteNombre.toLowerCase().replace(/\s+/g, "-")}.pdf`
    pdf.save(filename)
  } finally {
    document.body.removeChild(iframe)
  }
}

function escapeHtml(str: string): string {
  const div = document.createElement("div")
  div.textContent = str
  return div.innerHTML
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("es-PE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}
