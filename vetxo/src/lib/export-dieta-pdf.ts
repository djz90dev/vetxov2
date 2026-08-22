import jsPDF from "jspdf"
import html2canvas from "html2canvas"

interface DietaPdfData {
  nombre: string
  tipo: string
  pacienteNombre: string
  especie: string
  raza: string
  dueno: string
  pesoActual?: number | null
  pesoIdeal?: number | null
  caloriasDiarias?: number | null
  proteinasG?: number | null
  grasasG?: number | null
  carbohidratosG?: number | null
  frecuencia?: string | null
  alimentoRecomendado?: string | null
  notas?: string | null
  fechaInicio: string
  fechaFin?: string | null
}

const TIPOS_LABEL: Record<string, string> = {
  mantenimiento: "Mantenimiento",
  perdida_peso: "Pérdida de peso",
  ganancia_peso: "Ganancia de peso",
  renal: "Renal",
  hepatico: "Hepático",
  diabetico: "Diabético",
  alergia: "Alergia alimentaria",
  gastrointestinal: "Gastrointestinal",
  otro: "Otro",
}

export async function exportDietaToPdf(data: DietaPdfData) {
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
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #622ED7; padding-bottom: 20px; }
        .header p { margin: 0; color: #666; font-size: 13px; }
        table.info { width: 100%; margin-bottom: 24px; }
        table.info td { padding: 4px 8px; }
        table.info td.label { font-weight: bold; color: #1e1b4b; width: 140px; }
        .section { margin-bottom: 20px; }
        .section-title { font-weight: bold; font-size: 14px; color: #1e1b4b; border-bottom: 1px solid #eee; padding-bottom: 6px; margin-bottom: 10px; }
        .field { display: flex; padding: 4px 0; }
        .field-label { color: #666; width: 160px; flex-shrink: 0; }
        .field-value { font-weight: 500; }
        .notes-block { background: #f8fafc; padding: 12px; border-radius: 4px; margin-top: 8px; font-size: 11px; }
        .highlight { background: #f0fdf4; border-left: 3px solid #22c55e; padding: 8px 12px; margin: 8px 0; border-radius: 4px; }
        .footer { text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #ddd; color: #999; font-size: 10px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Plan de Alimentación</h1>
        <p>Prescripción Nutricional — Vetxo</p>
      </div>

      <table class="info">
        <tr>
          <td class="label">Paciente</td>
          <td>${escapeHtml(data.pacienteNombre)}</td>
          <td class="label">Especie</td>
          <td>${escapeHtml(data.especie)}</td>
        </tr>
        <tr>
          <td class="label">Raza</td>
          <td>${escapeHtml(data.raza)}</td>
          <td class="label">Dueño</td>
          <td>${escapeHtml(data.dueno)}</td>
        </tr>
      </table>

      <div class="section">
        <div class="section-title">Dieta: ${escapeHtml(data.nombre)}</div>
        <div class="field">
          <span class="field-label">Tipo</span>
          <span class="field-value">${TIPOS_LABEL[data.tipo] ?? data.tipo}</span>
        </div>
        ${data.frecuencia ? `<div class="field"><span class="field-label">Frecuencia</span><span class="field-value">${escapeHtml(data.frecuencia)}</span></div>` : ''}
        ${data.alimentoRecomendado ? `<div class="field"><span class="field-label">Alimento recomendado</span><span class="field-value">${escapeHtml(data.alimentoRecomendado)}</span></div>` : ''}
        <div class="field">
          <span class="field-label">Inicio</span>
          <span class="field-value">${formatDate(data.fechaInicio)}</span>
        </div>
        ${data.fechaFin ? `<div class="field"><span class="field-label">Fin</span><span class="field-value">${formatDate(data.fechaFin)}</span></div>` : ''}
      </div>

      <div class="section">
        <div class="section-title">Control de peso</div>
        ${data.pesoActual ? `<div class="field"><span class="field-label">Peso actual</span><span class="field-value">${data.pesoActual} kg</span></div>` : ''}
        ${data.pesoIdeal ? `<div class="field"><span class="field-label">Peso ideal</span><span class="field-value">${data.pesoIdeal} kg</span></div>` : ''}
        ${data.pesoActual && data.pesoIdeal ? `<div class="highlight">${data.pesoActual > data.pesoIdeal ? 'Requiere reducción de peso' : data.pesoActual < data.pesoIdeal ? 'Requiere aumento de peso' : 'Peso ideal alcanzado'}</div>` : ''}
      </div>

      <div class="section">
        <div class="section-title">Composición nutricional diaria</div>
        ${data.caloriasDiarias ? `<div class="field"><span class="field-label">Calorías</span><span class="field-value">${data.caloriasDiarias} kcal</span></div>` : ''}
        ${data.proteinasG ? `<div class="field"><span class="field-label">Proteínas</span><span class="field-value">${data.proteinasG} g</span></div>` : ''}
        ${data.grasasG ? `<div class="field"><span class="field-label">Grasas</span><span class="field-value">${data.grasasG} g</span></div>` : ''}
        ${data.carbohidratosG ? `<div class="field"><span class="field-label">Carbohidratos</span><span class="field-value">${data.carbohidratosG} g</span></div>` : ''}
        ${!data.caloriasDiarias && !data.proteinasG && !data.grasasG && !data.carbohidratosG ? '<p style="color:#999">No se especificó composición nutricional</p>' : ''}
      </div>

      ${data.notas ? `
      <div class="section">
        <div class="section-title">Notas</div>
        <div class="notes-block">${escapeHtml(data.notas)}</div>
      </div>` : ''}

      <div class="footer">
        <p>Reporte generado por Vetxo — ${new Date().toLocaleDateString('es-PE')}</p>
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

    const filename = `dieta-${data.pacienteNombre.toLowerCase().replace(/\s+/g, "-")}.pdf`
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
