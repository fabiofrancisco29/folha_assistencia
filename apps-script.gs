// Colar em script.google.com (Novo projeto) e implementar como Aplicação Web.
const INTERNO = 'teu@email.com';   // recebes sempre uma cópia aqui
const TOKEN   = 'A_TUA_SENHA';     // igual a MAIL_TOKEN no app.js

function doPost(e) {
  const p = JSON.parse(e.postData.contents);
  if (p.token !== TOKEN) return ContentService.createTextOutput('negado');
  const d = p.d, f = p.files || {};

  const pdf = Utilities.newBlob(html(d, f), 'text/html', d.number + '.html')
    .getAs('application/pdf').setName(d.number + '.pdf');
  const anexos = [pdf];
  (f.docs || []).forEach(x => anexos.push(blob(x.data, x.name)));

  const para = [INTERNO];
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) para.push(d.email);

  MailApp.sendEmail({
    to: para.join(','),
    subject: 'Folha de assistência ' + d.number + ' - ' + d.client,
    body: 'Segue em anexo a folha de assistência ' + d.number + '.',
    attachments: anexos
  });
  return ContentService.createTextOutput('ok');
}

function blob(dataUrl, name) {
  const i = dataUrl.indexOf(',');
  const tipo = dataUrl.slice(5, dataUrl.indexOf(';'));
  return Utilities.newBlob(Utilities.base64Decode(dataUrl.slice(i + 1)), tipo, name);
}

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/\n/g, '<br>');
}
function linha(a, b) {
  return '<tr><td style="width:32%;color:#555;vertical-align:top">' + a + '</td><td>' + esc(b) + '</td></tr>';
}
function titulo(t) {
  return '<h3 style="background:#123b63;color:#fff;padding:4px 8px;margin:14px 0 6px">' + t + '</h3>';
}

function html(d, f) {
  let h = '<html><body style="font-family:Arial,sans-serif;font-size:11px">';
  h += '<h2>Folha de assistência ' + esc(d.number) + '</h2>';
  h += '<table style="width:100%">' + linha('Data', d.date) + linha('Local', d.location) + '</table>';

  h += titulo('Cliente') + '<table style="width:100%">' + linha('Nome / Empresa', d.client) +
    linha('NIF', d.vat) + linha('Telefone', d.phone) + linha('Email', d.email) + '</table>';

  if ((d.materials || []).length) {
    h += titulo('Materiais aplicados') + '<table style="width:100%">';
    d.materials.forEach(m => {
      h += linha(esc(m.name), [m.model, m.serial ? 'N.º série: ' + m.serial : ''].filter(Boolean).join(' · '));
    });
    h += '</table>';
  }

  h += titulo('Intervenção técnica') + '<table style="width:100%">' + linha('Avaria identificada', d.fault) +
    linha('Trabalhos realizados', d.work) + linha('Observações', d.notes) + '</table>';

  let total = 0;
  h += titulo('Técnicos e horas') + '<table style="width:100%">';
  (d.technicians || []).forEach(t => { total += +t.hours || 0; h += linha(esc(t.name), (t.hours || 0) + ' h'); });
  h += linha('<b>Total de horas</b>', total + ' h') + '</table>';

  h += titulo('Deslocações') + '<table style="width:100%">' + linha('N.º deslocações', d.trips) +
    linha('Km totais', d.km) + linha('Descrição', d.travelNote) + '</table>';

  if ((f.photos || []).length) {
    h += titulo('Fotografias');
    f.photos.forEach(p => {
      h += '<p><img src="' + p.data + '" width="320"><br><i>' + esc(p.caption) + '</i></p>';
    });
  }

  if ((f.docs || []).length) {
    h += titulo('Documentos anexados') + '<ul>';
    f.docs.forEach(x => { h += '<li>' + esc(x.name) + '</li>'; });
    h += '</ul>';
  }

  h += titulo('Assinatura do cliente');
  if (d.signature) h += '<img src="' + d.signature + '" width="260"><br>';
  h += esc(d.signer);
  h += titulo('Técnico responsável') + esc(d.responsible);
  return h + '</body></html>';
}
