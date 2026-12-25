function download(filename, text, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = filename;
  link.click();
}

function downloadCSV(filename, rows, columns) {
  const cell = value => {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text)) text = "'" + text; // stops spreadsheets running it as a formula
    return '"' + text.replace(/"/g, '""') + '"';
  };
  const lines = [columns.join(",")].concat(rows.map(r => columns.map(c => cell(r[c])).join(",")));
  download(filename, "\ufeff" + lines.join("\n"), "text/csv");
}

async function restoreBackup(file) {
  try {
    const copy = JSON.parse(await file.text());
    if (![copy.products, copy.history, copy.categories].every(Array.isArray)) throw new Error();
    if (!confirm("Replace all current data with this backup?")) return;
    data = copy;
    saveData();
    render();
    alert("Backup restored.");
  } catch (error) {
    alert("That is not a valid backup file.");
  }
}
