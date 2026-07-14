import { format } from "date-fns";

/**
 * Exporta datos a formato CSV
 */
export function exportToCSV(data, filename, columns = null) {
  if (!data || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  const keys = columns || Object.keys(data[0]);
  const headers = columns
    ? columns.map((c) => c.label || c.key)
    : Object.keys(data[0]);

  const csvRows = [
    headers.join(","),
    ...data.map((row) =>
      keys
        .map((key) => {
          const value = typeof key === "string" ? row[key] : row[key.key];
          const strValue = value === null || value === undefined ? "" : String(value);
          return `"${strValue.replace(/"/g, '""')}"`;
        })
        .join(","),
    ),
  ];

  const csv = csvRows.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}_${format(new Date(), "yyyyMMdd_HHmmss")}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

/**
 * Exporta datos a formato Excel (XLSX) usando una tabla HTML
 */
export function exportToExcel(data, filename, columns = null) {
  if (!data || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  const keys = columns ? columns.map((c) => c.key) : Object.keys(data[0]);
  const headers = columns
    ? columns.map((c) => c.label || c.key)
    : Object.keys(data[0]);

  let html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <style>
        table { border-collapse: collapse; }
        th, td { border: 1px solid #ccc; padding: 8px; }
        th { background-color: #39a900; color: white; font-weight: bold; }
        tr:nth-child(even) { background-color: #f5f5f5; }
      </style>
    </head>
    <body>
      <table>
        <thead>
          <tr>
            ${headers.map((h) => `<th>${h}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${data
            .map(
              (row) => `
            <tr>
              ${keys.map((key) => {
                const value = row[key];
                return `<td>${value === null || value === undefined ? "" : value}</td>`;
              }).join("")}
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(["\ufeff" + html], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}_${format(new Date(), "yyyyMMdd_HHmmss")}.xls`;
  link.click();
  URL.revokeObjectURL(link.href);
}

/**
 * Exporta datos a PDF usando window.print()
 */
export function exportToPDF(data, title, columns = null) {
  if (!data || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  const keys = columns ? columns.map((c) => c.key) : Object.keys(data[0]);
  const headers = columns
    ? columns.map((c) => c.label || c.key)
    : Object.keys(data[0]);

  const printWindow = window.open("", "_blank");
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h1 { color: #39a900; font-size: 18px; }
        h2 { font-size: 14px; color: #666; margin-bottom: 20px; }
        table { border-collapse: collapse; width: 100%; font-size: 12px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #39a900; color: white; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        .footer { margin-top: 20px; font-size: 11px; color: #999; text-align: center; }
        @media print {
          body { padding: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <h1>SENA Bienestar</h1>
      <h2>${title}</h2>
      <p>Generado: ${format(new Date(), "dd/MM/yyyy HH:mm")}</p>
      <table>
        <thead>
          <tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${data
            .map(
              (row) =>
                `<tr>${keys.map((key) => `<td>${row[key] || ""}</td>`).join("")}</tr>`,
            )
            .join("")}
        </tbody>
      </table>
      <div class="footer">
        Sistema de Bienestar SENA - Reporte generado automáticamente
      </div>
      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}
