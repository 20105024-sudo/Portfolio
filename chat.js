// A small helper that answers from the facts below. It runs in the visitor's browser and sends nothing.
(() => {
  const $ = (s) => document.querySelector(s), root = document.body.dataset.root, home = `${root}index.html`;
  const topics = [
    { ask: 'Who is Rubyat?', words: 'who about bio background introduce yourself summary profile rubyat', say: 'A. K. M. Rubyat Hasan Apu is a civil engineer from Dhaka, Bangladesh. The focus is how reinforced concrete buildings behave in earthquakes and how existing ones can be strengthened.', link: ['About', '#about'] },
    { ask: 'What research?', words: 'research paper papers publication publications thesis interest interests seismic earthquake retrofit retrofitting pushover soil iccei conference published orcid researchgate', say: 'Two pieces of research: an ICCEI 2025 conference paper comparing the seismic response of 3, 6 and 10-storey RC buildings with soil-structure interaction, and a group thesis on retrofitting an RC building using pushover analysis.', link: ['Research', '#research'] },
    { ask: 'Which projects?', words: 'render renders rendering 3d drawing drawings model models modelled apartment commercial project projects portfolio built design designed amphibious house building showcase', say: 'The site shows a retrofitting thesis, a soil-structure interaction study, a multi-storey RC building to BNBC 2020, a prize-winning amphibious house, and four building projects with drawings and 3D models.', link: ['Projects', '#projects'] },
    { ask: 'Work experience?', words: 'experience job jobs work works worked company career employer yaqeen thikana engineer years sheuli site', say: 'Junior Structural Engineer at Yaqeen Engineering Limited (November 2025 to April 2026) and Junior Engineer at Thikana Living & Consultant Ltd. (October 2024 to August 2025), both in Dhaka.', link: ['Experience', '#experience'] },
    { ask: 'Which software?', words: 'software skill skills tool tools etabs sap2000 staad autocad revit python programming bim sketchup code language languages english german bengali speak', say: 'ETABS, SAP2000, STAAD.Pro, AutoCAD, Revit and SketchUp, with C++ and some Python. Languages: Bengali, English (C1) and beginner German.', link: ['Skills', '#achievements'] },
    { words: 'education study studies studied university degree bachelor bsc master masters msc darmstadt germany uap asia pacific college admitted', say: 'B.Sc. in Civil Engineering from the University of Asia Pacific, Dhaka. Admitted to the M.Sc. in Civil Engineering at TU Darmstadt, Germany, for the Summer Semester 2027.', link: ['Education', '#experience'] },
    { words: 'award awards achievement achievements prize won competition certificate certificates training leadership president aci ieb member', say: 'First place in an AutoCAD detailing competition, second places in project and presentation competitions, a place on the Vice Chancellor\'s List, and President of the ACI UAP Student Chapter.', link: ['Achievements', '#achievements'] },
    { words: 'gpa cgpa grade grades marks result results score ielts transcript', say: 'Grades are not published on this site. If you need them for an application or a job, please ask through the request form.', link: ['Request form', '#contact'] },
    { ask: 'Get the CV', words: 'cv resume curriculum vitae download pdf', say: 'You can download the CV after filling in a short form with your name and email.', cv: true },
    { ask: 'How do I get in touch?', words: 'contact email mail phone call whatsapp reach message hire hiring available collaborate collaboration request linkedin freelance', say: 'Use the request form for a document, a collaboration or a job, or send a WhatsApp message.', link: ['Contact', '#contact'] },
    { words: 'comment comments review feedback testimonial', say: 'You can leave a comment near the end of the home page. It appears once it has been approved.', link: ['Comments', '#comments'] },
    { words: 'blog post posts article articles write writing read travel adventure science math', say: 'Rubyat writes about engineering, research and other interests on the blog.', page: ['Read the blog', 'blog/index.html'] },
    { words: 'game play bridge truss fun', say: 'There is a truss bridge game: draw the bars, send a truck across and see what breaks.', page: ['Play the bridge game', 'play/index.html'] },
    { words: 'privacy data store stored security safe cookie cookies', say: 'This chat stays in your browser. The forms store only what you type, and there are no tracking cookies.', page: ['Privacy note', 'privacy/index.html'] },
    { words: 'bot robot ai human chatbot real person', say: 'I am a simple helper with prepared answers about Rubyat, not a person. For anything I cannot answer, use the request form.', link: ['Request form', '#contact'] },
    { words: 'hello hi hey salam assalamu alaikum hallo thanks thank', say: 'Hello! Ask me about projects, research, experience, software or how to get in touch.' },
  ];
  topics.forEach((t) => { t.set = new Set(t.words.split(' ')); });
  const find = (q) => {
    const words = q.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    let best = null, most = 0;
    topics.forEach((t, i) => {
      // The name and greetings appear in many questions, so they count for less.
      const n = words.reduce((s, w) => s + (t.set.has(w) ? (i === 0 || i === topics.length - 1 ? 0.5 : 1) : 0), 0);
      if (n > most) { most = n; best = t; }
    });
    return best;
  };
  const box = $('#chat'), open = $('#chat-open'), log = $('#chat-log'), text = $('#chat-text'), ideas = $('#chat-ideas');
  const add = (t, me) => { const li = document.createElement('li'); li.textContent = t; if (me) li.className = 'me'; log.append(li); while (log.children.length > 60) log.firstChild.remove(); return li; };
  const answer = (q) => {
    add(q, true);
    const t = find(q) || { say: 'I do not have an answer for that. Rubyat can answer it if you send it through the request form.', link: ['Request form', '#contact'] };
    const li = add(t.say);
    const to = t.link ? [t.link[0], (root === './' ? '' : home) + t.link[1]] : t.page ? [t.page[0], root + t.page[1]] : null;
    if (to) { li.append(document.createElement('br')); li.append(Object.assign(document.createElement('a'), { textContent: to[0], href: to[1] })); if (to[1][0] === '#') li.lastChild.addEventListener('click', () => { if (innerWidth < 700) show(false); }); }
    if (t.cv) { li.append(document.createElement('br')); const b = Object.assign(document.createElement('button'), { textContent: 'Open the CV form', className: 'btn mt', type: 'button' }); b.dataset.cv = ''; li.append(b); }
    log.scrollTop = log.scrollHeight;
  };
  const show = (on) => {
    box.hidden = !on; open.hidden = on; open.setAttribute('aria-expanded', on);
    if (on) { if (!log.children.length) add('Hello! I am a small helper with prepared answers about Rubyat. What would you like to know?'); text.focus(); } else open.focus();
  };
  topics.filter((t) => t.ask).forEach((t) => { const b = Object.assign(document.createElement('button'), { textContent: t.ask, type: 'button' }); b.addEventListener('click', () => answer(t.ask)); ideas.append(b); });
  open.addEventListener('click', () => show(true)); $('#chat-close').addEventListener('click', () => show(false));
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });
  $('#chat-form').addEventListener('submit', (e) => { e.preventDefault(); const q = text.value.trim(); if (q) { answer(q); text.value = ''; } });
})();
