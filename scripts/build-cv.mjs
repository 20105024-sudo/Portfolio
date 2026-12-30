// Builds the public CV from src/profile.ts, then the SQL that puts it in the database.
// Output goes to private/, which git ignores, so the PDF cannot be fetched without the form.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { jobs, education, awards, roles, training, skills } from '../src/profile.ts';
import { site, profiles } from '../src/site.config.ts';
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const photo = readFileSync('scripts/cv-assets/portrait.jpg').toString('base64'), font = (w) => readFileSync(`scripts/cv-assets/archivo-${w}.ttf`).toString('base64');
const item = (when, title, detail, list = []) => `<div class="i"><span>${esc(when)}</span><div>${title ? `<b>${esc(title)}</b>` : ''}${detail ? `<p>${esc(detail)}</p>` : ''}${list.length ? `<ul>${list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}</div></div>`;
const sec = (t, h) => `<section><h2>${t}</h2>${h}</section>`;
const contact = [site.location, site.email, site.whatsappLabel, 'rubyat.me', ...profiles.map((p) => `${p.name}: ${p.label}`)].filter(Boolean);
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${site.name} CV</title><style>
@font-face{font-family:A;src:url(data:font/ttf;base64,${font(400)});font-weight:400}@font-face{font-family:A;src:url(data:font/ttf;base64,${font(700)});font-weight:700}
@page{size:A4;margin:12mm 15mm}*{margin:0;padding:0;box-sizing:border-box}body{font:9.2pt/1.36 A;color:#152422}
header{display:grid;grid-template-columns:1fr 26mm;gap:8mm;align-items:center;border-bottom:1.2mm solid #14574f;padding-bottom:5mm}header img{width:26mm}
h1{font-size:21pt;line-height:1.1;letter-spacing:-.01em}header p{color:#53645f;margin-top:1.5mm}h2{font-size:12.5pt;color:#14574f;margin:4mm 0 1.4mm;break-after:avoid}
.i{display:grid;grid-template-columns:36mm 1fr;gap:4mm;margin-bottom:1.5mm;break-inside:avoid}.i>span{color:#53645f}.i p{color:#2f413d}ul{padding-left:4mm}
</style><body><header><div><h1>${site.name}</h1><p><b>Civil engineer. Admitted to the M.Sc. in Civil Engineering, TU Darmstadt</b></p><p>${contact.map(esc).join(' &nbsp;|&nbsp; ')}</p></div><img src="data:image/jpeg;base64,${photo}"></header>
${sec('Profile', '<p>Civil engineer with experience in the structural analysis and design of residential and commercial buildings in Dhaka. Bachelor thesis and conference paper on the seismic performance and retrofitting of reinforced concrete buildings. Research interests: seismic assessment, retrofitting, soil-structure interaction, structural dynamics and structural health monitoring.</p>')}
${sec('Experience', jobs.map((j) => item(j.when, j.title, j.place, j.did)).join(''))}
${sec('Education', education.map((e) => item(e.when, e.title, e.place)).join(''))}
${sec('Research and projects', [
  item('December 2025', 'Comparison of Seismic Responses of RC Structures for Varying Support Conditions and Soil-Structure Interaction in Bangladesh', 'M. Hasan, A. K. M. R. H. Apu, S. Datta and M. S. Kabir. ICCEI 2025, Rajshahi University of Engineering & Technology. Paper ID 1231. Linear time history analysis of three, six and ten-storey buildings in SAP2000; developed the six and ten-storey models.'),
  item('2023', 'A Comprehensive Approach to Retrofitting RC Building Using Nonlinear Pushover Analysis', 'B.Sc. group thesis, University of Asia Pacific, supervised by Md. Nazmul Alam. Pushover analysis in ETABS of an existing five-storey flat-slab building before and after concrete jacketing.'),
  item('June 2024', 'Analysis and Design of a Multi-storey RC Building to BNBC 2020', 'Course project, University of Asia Pacific.'),
  item('March to April 2022', 'Amphibious House, flood-resilient housing design', 'Second place, project competition, CE Structure Club.')].join(''))}
${sec('Awards', awards.map((a) => item(a.detail.match(/(\w+ \d{4})$/)[1], `${/^\d/.test(a.mark) ? `${a.mark} place, ` : ''}${a.title}`, a.detail.replace(/,?\s*(awarded )?\w+ \d{4}$/, ''))).join(''))}
${sec('Leadership and memberships', roles.map((r) => item(r.detail.match(/(Since .*|[A-Z][a-z]+( \d{4})? to .*)$/)[1], r.title, r.detail.replace(/,? ?(Since .*|[A-Z][a-z]+( \d{4})? to .*)$/, ''))).join(''))}
${sec('Skills', skills.map((s) => item(s.title, '', s.detail)).join(''))}
${sec('Training', `<ul>${training.map((t) => `<li><b>${esc(t.title)}</b>. ${esc(t.detail)}</li>`).join('')}</ul>`)}
${sec('References', '<p>Available on request.</p>')}</body></html>`;
mkdirSync('private', { recursive: true });
const path = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const b = await chromium.launch(path ? { executablePath: path } : { channel: 'chrome' });
const p = await b.newPage(); await p.setContent(html); await p.evaluate(() => document.fonts.ready);
const pdf = await p.pdf({ path: 'private/A_K_M_Rubyat_Hasan_Apu_CV.pdf', preferCSSPageSize: true, printBackground: true, tagged: false, outline: false }); await b.close();
writeFileSync('private/cv-upload.sql', `-- Run in Supabase after setup.sql, and again whenever the CV changes.\ninsert into private.cv_file (only_one, filename, content) values (true, 'A_K_M_Rubyat_Hasan_Apu_CV.pdf', '${pdf.toString('base64')}')\non conflict (only_one) do update set filename = excluded.filename, content = excluded.content;\n`);
console.log(`CV: ${Math.round(pdf.length / 1024)} KB`);
