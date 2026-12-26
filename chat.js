/* "Ask about my work" chat.
   It has no facts of its own: every answer is read from index.html, so editing the page updates the chat.
   A new project card works once its id is added to `topics` below with words people would use for it. */
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const text = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';

  const topics = {
    'resume-intelligence': ['Resume Intelligence Platform', /\bresumes\b|\bresume (intelligence|platform|pipeline|project|system|pars|extract|process|profil|match|work)|5\.8 ?m|task match|skill profil/],
    'rater-assistant': ['Search Quality Rater Assistant', /search quality|rater assistant|\braters\b|knowledge graph|graphiti|neptune|migration|\brag (assistant|project|system)/],
    'guideline-assistant': ['AI Annotation Guideline Assistant', /guideline|google|\bepp\b|annotation (chatbot|assistant)/],
    'ai-interviewer': ['AI Interviewer', /\binterview(er|ers|s|ing)?\b|(built?|build|made|projects?|work) (with|on|using) (ai )?agents|multi agent (project|system)/],
    'evaluation-framework': ['AI Evaluation & Reliability Framework', /evaluat|reliab|\birr\b|inter rater|agreement|benchmark/],
  };

  /* Read the page. Case study text is marked with data-part, so its layout can change freely. */
  const projects = $$('.card').map(card => {
    const id = card.hash.slice(1), box = document.getElementById(id), part = {};
    for (const key of ['problem', 'built', 'impact']) {
      const found = $$(`[data-part=${key}]`, box).map(el => $('h4', el) ? text($('h4', el)).replace(/^\d+\. /, '') + ': ' + text($('p', el)) : text(el));
      if (found.length) part[key] = found.length > 1 ? found : found[0];
    }
    part.stack = $$('[data-part=stack] li', box).map(text);
    const [name, words] = topics[id] ?? [text($('h3', card)), /$^/];
    return { id, name, words, line: text($('.txt p', card)), all: plain([text(card), text(box), ...part.stack].join(' ')), ...part };
  });
  const groups = $$('.skills > div').map(s => ({ name: text($('h3', s)), chips: $$('li', s).map(text) }));
  const papers = $$('.papers article').map(a => ({ name: text($('h3', a)), venue: text($('.venue', a)), body: text($('p:not(.venue, .aka)', a)), url: $('h3 a', a).href }));
  const other = $$('.other > div').map(d => ({ name: text($('h4', d)), body: text($('p', d)) }));
  const jobs = $$('.jobs > li').map(li => ({ when: text($('.when', li)), role: text($('h3', li)), where: text($('.where', li)), body: text($('.what', li)) }));
  const lists = $$('#education .list').map(ul => $$('li', ul).map(li => text($('h3', li)) + ': ' + text($('p', li))));
  const mail = $('.mail a').href, cv = $('.hero a[download]').getAttribute('href');

  /* Lower case, no apostrophes, hyphens as spaces, so "Fine-tuning" and "fine tuning" match */
  function plain(s) { return ' ' + s.toLowerCase().replace(/[’']/g, '').replace(/[-–—]/g, ' ').replace(/[?!,;:"“”()/&]/g, ' ').replace(/\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim() + ' '; }
  const has = (q, term) => new RegExp('(^|[^a-z0-9+#])' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9+#])').test(q);

  /* Every tool named on the page, with the short names people type */
  const short = { kubernetes: ['k8s'], postgresql: ['postgres'], javascript: ['js'], 'scikit learn': ['sklearn'], mongodb: ['mongo'], 'gpt 4': ['gpt'], 'krippendorffs alpha': ['krippendorff'], 'gwets ac1 ac2': ['gwet'], 'knowledge graphs': ['knowledge graph'], 'llm as a judge': ['llm judge'], embeddings: ['embedding'], transformers: ['transformer'], 'gold datasets': ['gold dataset'] };
  const tools = new Map();
  const add = (name, group) => {
    const key = plain(name).trim();
    if (tools.has(key)) { if (group) tools.get(key).groups.push(group); return; }
    const pieces = name.split(/[(),/&]/).map(p => plain(p).trim()).filter(p => p && p !== 'ac2');
    tools.set(key, { name, groups: group ? [group] : [], terms: [...new Set([key, ...pieces, ...(short[key] ?? [])])] });
  };
  for (const g of groups) for (const c of g.chips) add(c, g.name);
  for (const p of projects) for (const c of p.stack ?? []) if (![...tools.values()].some(t => t.terms.some(x => has(plain(c), x)))) add(c);
  const mentioned = q => [...tools.values()].filter(t => t.terms.some(x => has(q, x)));

  /* Answers: { say, list, links, next } */
  const caseLink = p => ['Open the case study', '#' + p.id];
  const mailLink = ['Email me', mail];
  const starters = ['What have you built with agents?', 'How did you process 5.8M resumes?', 'What is your research about?', 'Which tools do you use?', 'Are you open to new roles?'];
  const facets = [
    ['cost', /\b(costs?|price|pricing|expensive|cheap|budget|money|spend|spent)\b/, /\$/],
    ['speed', /\b(latency|latencies|fast|faster|speed|slow|quick|how long)\b/, /latency/],
    ['stack', /\b(stack|tools?|tech|technolog\w+|built with(?= $)|run on)\b/],
    ['problem', /\b(problem|why|challenge|goal)\b/],
    ['impact', /\b(impact|results?|outcome|metrics?|numbers?|scale|how many|successful)\b/],
    ['built', /\b(how|stages?|architecture|design|contribut\w+|your role|did you do|what did you build)\b/],
  ];
  const sentences = (p, re) => typeof p.impact === 'string' ? p.impact.split(/(?<=\.) (?=[A-Z])/).filter(s => re.test(s)) : [];
  const followUps = p => [p.stack && 'What stack did it use?', p.problem && 'What problem did it solve?', p.impact && 'What was the impact?', 'What else have you built?'].filter(Boolean);
  let last = null;

  const project = (p, q, fromContext) => {
    last = p;
    const f = facets.find(([, ask]) => ask.test(q));
    const a = { links: [caseLink(p)], next: followUps(p).filter(s => !f || !f[1].test(plain(s))) };
    if (f) {
      const [key, , pick] = f;
      const value = pick ? sentences(p, pick).join(' ') : p[key];
      if (value?.length) return { ...a, say: p.name + ':', ...(Array.isArray(value) ? { list: value } : { say: p.name + ': ' + value }) };
      if (key !== 'built') return { ...a, say: 'The ' + p.name + ' case study doesn’t say. You can email me to ask.', links: [caseLink(p), mailLink] };
    }
    return { ...a, say: [p.line, typeof p.impact === 'string' ? p.impact : [].concat(p.built).join(' ')] };
  };
  const across = re => projects.flatMap(p => { const s = sentences(p, re).join(' '); return s ? [p.name + ': ' + s] : []; });
  const tool = found => {
    const names = found.map(t => t.groups.length ? t.name + ' (' + t.groups.join(', ') + ')' : t.name);
    const used = projects.filter(p => found.some(t => t.terms.some(x => x.length > 2 && has(p.all, x))));
    return {
      say: 'I work with ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]) + '.' + (used.length ? ' It comes up in these projects:' : ''),
      links: used.length ? used.map(p => [p.name, '#' + p.id]) : [['See all skills', '#skills']],
      next: ['What do you work with?', 'What have you built?'],
    };
  };
  const group = name => { const g = groups.find(g => g.name === name); return g && { say: g.name + ':', list: [g.chips.join(', ')], links: [['See all skills', '#skills']], next: ['Have you used Kubernetes?', 'What have you built?'] }; };
  const paper = p => ({ say: [p.name + ' (' + p.venue + ')', p.body], links: [['Read the paper', p.url]], next: ['Tell me about your research', 'What have you built?'] });

  const asksTool = /\b(do you (know|use)|have you (ever )?(used|worked)|did you use|experience (with|in|using)|familiar with|worked with|good (at|with)|can you (use|code|write))\b/;
  const general = [
    [/\b(what|which).*\b(built|build|made|projects?|shipped)\b|\b(projects?|portfolio|featured work|your work|case stud(y|ies)|else have you)\b/, () => ({ say: 'Five projects. Open any of them for the full case study:', links: projects.map(p => [p.name, '#' + p.id]), next: ['What did they cost to run?', 'How fast are they?'] })],
    [facets[0][1], () => ({ say: 'Where I’ve published the numbers:', list: across(/\$/), next: ['How fast are they?', 'What have you built?'] })],
    [facets[1][1], () => ({ say: 'Latency by project:', list: across(/latency/), next: ['What did they cost to run?', 'What have you built?'] })],
    [/\b(papers?|publications?|published|research|journal|conference|thesis)\b/, () => ({ say: text($('#research .lead')), list: papers.map(p => p.name + ' (' + p.venue + ')'), links: [['See the research section', '#research']], next: ['Tell me about the EMNLP paper', 'Tell me about the IEEE paper'] })],
    [/\b(awards?|achievements?|recognition|hackathon|won|winner|proud)\b/, () => ({ say: 'Recognition:', list: lists[1], links: [['AI Interviewer case study', '#ai-interviewer']], next: ['What have you built?'] })],
    [/\b(education|degrees?|iit|patna|bit|mesra|phd|ph\.d|mtech|m\.tech|btech|college|university|study|studied|cgpa|gpa|qualifications?)\b/, () => ({ say: 'Education:', list: lists[0], links: [['See education', '#education']], next: ['Tell me about your research', 'Where do you work?'] })],
    [/\b(skills?|stack|tools|technolog\w+|work with|good at|strengths?|expertise)\b/, () => ({ say: 'My main areas. You can also ask about one tool, such as “Have you used Neo4j?”', list: groups.map(g => g.name + ': ' + g.chips.slice(0, 3).join(', ')), links: [['See all skills', '#skills']], next: ['Have you used Kubernetes?', 'What have you built?'] })],
    [/\b(experience|jobs?|career|telus|employ\w+|company|intern\w*|where do you work|work history|background|currently)\b/, () => ({ say: jobs[0].body, list: jobs.map(j => j.when + ': ' + j.role + ', ' + j.where), links: [['See experience', '#experience']], next: ['What have you built?', 'Are you open to roles?'] })],
    [/\b(who|about you|yourself|introduce|atul|about me|summary)\b/, () => ({ say: text($('.about .lead')), links: [['More about me', '#about']], next: starters.slice(0, 3) })],
    [/\b(cloud|infra\w*|devops|deploy\w*|production)\b/, () => group('Cloud & infra')],
    [/\b(monitor\w*|observab\w*)\b/, () => group('Observability')],
    [/\b(databases?|db)\b/, () => group('Data')],
    [/\b(programming|coding|languages?)\b/, () => group('Languages')],
    [/\b(agents?|agentic)\b/, () => group('Agents')],
    [/\b(retrieval|vector)\b/, () => group('Retrieval')],
    [/\b(llms?|genai|generative)\b/, () => group('LLMs & GenAI')],
    [/\b(ml|nlp|machine learning|deep learning)\b/, () => group('ML & NLP')],
  ];

  const answer = raw => {
    const q = plain(raw);
    if (/^ (hi+|hello|hey|hii+|namaste|good (morning|afternoon|evening))( there| atul)? $/.test(q)) return { say: 'Hi! Ask me about my projects, tools, research or experience.', next: starters };
    if (/^ (thanks?|thank you|thx|great|cool|nice|ok|okay|bye|goodbye)\b/.test(q) && q.length < 28) return { say: 'Thanks for stopping by. If you’d like to talk, email is the best way to reach me.', links: [mailLink] };
    if (/\b(are you|is this|r u) (an? |the )?(real|ai|bot|robot|human|person|chatgpt|claude|gpt|llm|atul|live)\b|\bwhat are you\b|how does this (chat|bot)/.test(q)) return { say: 'This chat is a small script that finds the matching answer on this page. There’s no live AI model behind it. To reach me directly, send an email.', links: [mailLink], next: starters.slice(0, 2) };
    if (/\b(salary|ctc|lpa|compensation|notice period|visa|sponsor\w*|remote|hybrid|age|how old|married|start date|joining|when can you (start|join))\b/.test(q)) return { say: 'This page doesn’t cover that. Email me and I’ll answer you directly.', links: [mailLink] };
    if (/\b(hire|hiring|open to|looking for|available|availability|opportunit\w+|roles?|vacancy|relocat\w+|location|based|which city|schedule|set up a call|recruit\w*|position)\b/.test(q) && !/\byour role\b/.test(q)) return { say: text($('.contact .lead')), links: [mailLink, ['Download resume', cv, 'file']], next: ['What have you built?', 'Where do you work?'] };
    if (/\bcv\b|\b(download|see|send|get|share|view|your|have a) (\w+ )?resume\b(?! (intelligence|platform|pipeline|project|system|pars|extract|work))|^ resume $/.test(q)) return { say: 'Here’s my resume. It’s a 2-page PDF.', links: [['Download resume', cv, 'file']], next: starters.slice(0, 2) };
    if (/\b(contact|e ?mail|reach|phone|call|mobile|whatsapp|linkedin|github|connect|get in touch|message you)\b/.test(q)) return { say: 'Email is the best way to reach me: ' + text($('.mail a')), links: [mailLink, ...$$('footer .links a').map(a => [text(a), a.href])] };

    const found = mentioned(q);
    if (asksTool.test(q) && found.length) return tool(found);

    if (/\b(ieee|tcss|multiseao|offensive|hinglish|code mixed)\b/.test(q) && !/emnlp/.test(q)) return paper(papers[0]);
    if (/\b(emnlp|distress|dcam|cause extraction|acl)\b/.test(q) && !/ieee/.test(q)) return paper(papers[1]);
    if (/\b(hate speech|hindi)\b/.test(q)) return { say: [other[0].name, other[0].body], links: [['See the research section', '#research']] };
    if (/\b(helios|wipro)\b/.test(q)) return { say: [other[1].name, other[1].body], links: [['See the research section', '#research']] };

    const named = projects.find(p => p.words.test(q));
    if (named) return project(named, q);
    if (last && facets.some(([, ask]) => ask.test(q)) && (/\b(it|its|that|this|there)\b/.test(q) || (/\bthe\b/.test(q) && !/\byour?\b/.test(q)))) return project(last, q);

    for (const [ask, reply] of general) if (ask.test(q)) { const a = reply(); if (a) return a; }
    if (found.length) return tool(found);

    const unknown = raw.match(/(?:know|used?|worked with|experience (?:with|in|using)|familiar with|good (?:at|with)|code in|write)\s+([^?.!]{2,40})/i);
    if (asksTool.test(q) && unknown) return { say: 'I don’t list ' + unknown[1].trim() + ' on this page. Email me if you’d like to know more, or see what I do list.', links: [['See all skills', '#skills'], mailLink] };
    return { say: 'I couldn’t match that to anything on this page. Try one of these, or email me your question.', links: [mailLink], next: starters };
  };

  /* The chat box */
  const box = $('.chat'), log = $('.log', box), tips = $('.tips', box), form = $('form', box), input = $('#chat-q'), jump = $('.jump');
  const make = (tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt) el.textContent = txt; return el; };
  const suggest = list => tips.replaceChildren(...list.map(s => { const b = make('button', '', s); b.type = 'button'; b.addEventListener('click', () => ask(s)); return b; }));
  const post = a => {
    const m = make('div', 'msg');
    for (const s of [].concat(a.say)) m.append(make('p', '', s));
    if (a.list) { const ul = make('ul'); ul.append(...a.list.map(s => make('li', '', s))); m.append(ul); }
    if (a.links) {
      const row = make('div', 'go');
      for (const [label, href, kind] of a.links) {
        const l = make('a', '', label);
        l.href = href;
        if (kind === 'file') l.download = '';
        else if (/^https?:/.test(href)) { l.target = '_blank'; l.rel = 'noopener'; }
        row.append(l);
      }
      m.append(row);
    }
    log.append(m);
    return m;
  };
  const ask = q => {
    log.append(make('div', 'msg me', q));
    const a = answer(q), m = post(a);
    suggest(a.next ?? starters);
    log.scrollTop = m.previousElementSibling.offsetTop;
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) { ask(q); input.value = ''; }
  });
  ask(starters[0]);
  suggest(starters);

  /* "Ask about my work" button: goes to the chat from anywhere, and steps aside near it and at the top and bottom of the page */
  const near = new Set();
  const watch = new IntersectionObserver(entries => {
    for (const e of entries) near[e.isIntersecting ? 'add' : 'delete'](e.target);
    jump.hidden = near.size > 0;
  });
  for (const el of [$('.hero'), box, $('.contact')]) watch.observe(el);
  jump.addEventListener('click', () => setTimeout(() => input.focus({ preventScroll: true }), 50));
}
