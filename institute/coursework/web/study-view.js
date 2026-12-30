// This view consumes only the public directory. It never uses a student
// session, the grading endpoints or private assessment items.
export function studyView({ box, directory, passes, labs, trackName, esc, link, action, message, navigate }) {
  const find = id => directory.find(c => c.id === id);
  const catalog = '<a href="/university#catalog">Course Catalog</a>';
  function download() {
    const { pass } = passes.read();
    if (!pass) return message('Open your enrollment pass first.');
    const file = new Blob([JSON.stringify(pass)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Blueback-Study-Pass.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function myCourses() {
    const { pass, remember } = passes.read();
    const enrolled = Object.keys(pass?.courses || {}).map(find);
    box.innerHTML = `<p class="eyebrow">Free self-study</p><h1>My Courses</h1>
      ${pass ? `<section class="focus">
        <h2>Private enrollment pass</h2>
        <p>${remember ? 'Saved in this browser on this device.' : 'Saved in this tab until you close it.'}
        Download an updated copy after studying. The file contains your course choices and checkmarks. Keep it private.</p>
        <div class="row">${action('pass-download','Download pass')} ${action('pass-clear','Remove from device')}</div>
      </section>
      <div class="grid">${enrolled.map(c => `<article>
        <p class="eyebrow">${esc(c.id)} · ${esc(trackName(c.track))}</p>
        <h2>${esc(c.title)}</h2><p>${pass.courses[c.id].length} of ${c.topics.length} steps complete</p>
        <div class="row">${link('study/'+c.id,'Open class')} ${link('practice/'+c.id,'Practice test')}</div>
      </article>`).join('')}</div>` :
      '<p>Enroll in a free class or open a pass you saved earlier.</p>'}
      <p class="row"><a class="btn" href="/university#enroll">${pass ? 'Add a class' : 'Enroll free'}</a> ${catalog}</p>
      <form id="restore-pass" class="narrow">
        <h2>Restore a pass</h2>
        <p>Choose a saved Blueback pass. It opens on this device without uploading the file.</p>
        <label>Pass file <input type="file" name="file" required accept=".json,application/json"></label>
        <label><input type="checkbox" name="remember" ${remember?'checked':''}> Remember this pass on this device</label>
        <button type="submit">Restore pass</button>
        <p class="restore-error" role="alert"></p>
      </form>`;
    const form = box.querySelector('#restore-pass');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      event.stopPropagation();
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        await passes.restore(form.elements.file.files[0], form.elements.remember.checked);
        if (form.isConnected) { navigate('study'); message('Enrollment pass restored. Choose a class to continue.'); }
      } catch (error) {
        form.querySelector('.restore-error').textContent = error.message;
      } finally { button.disabled = false; }
    });
  }
  function open(id) {
    const c = find(id);
    if (!c) return myCourses();
    const { pass, remember } = passes.read();
    const done = pass?.courses[id];
    if (!done) {
      box.innerHTML = `<h1>${esc(c.title)}</h1><section><p>Enroll for free or restore your pass to continue on this device.</p>
        <div class="row"><a class="btn" href="/university#enroll/${c.id}">Enroll in this class</a>
        ${link('study','Restore pass')} ${link('practice/'+id,'Practice test')}</div></section>`;
      return;
    }
    const prompts = [
      c.sample || 'Describe the situation in your own words. Which two details would you need to explain this topic?',
      'Pick a term or fact from the case. Define it and give a different example.',
      'Make a diagram or a short list connecting this topic to the case. Label the most important relationship.',
      'Work through an example. Show your reasoning so another learner could repeat it.',
      'Identify a likely mistake. How would you catch it before sharing your answer?',
      'Change one assumption in the case. Predict the effect and check your prediction.',
      'Compare two approaches. Choose one and use a specific detail from the case to explain why.',
      'Explain your result without looking at your notes. Check what you missed, then revise your explanation.',
      c.project
    ];
    const next = c.topics.findIndex((_,i) => !done.includes(i+1));
    box.innerHTML = `<p><a href="#study">← My Courses</a> &nbsp; / &nbsp; ${catalog}</p>
      <p class="eyebrow">${esc(trackName(c.track))} · ${esc(c.id)} · Free self-study</p>
      <h1>${esc(c.title)}</h1>
      <section class="focus study-intro">
        <p><strong>Class added to your private pass.</strong> ${remember?'Saved in this browser.':'Download your pass before you close this tab.'}</p>
        <div class="row">${action('pass-download','Download pass')} ${link('practice/'+id,'Practice test')}</div>
        <h2>Your case</h2><p>${esc(c.preview)}</p>
        ${c.id==='YTH-310'?'<p>'+link('resources/YTH-310/bridge-evidence','Bridge evidence lesson')+' '+link('practice/YTH-310/bridge-check','Transfer practice')+'</p>':''}
        ${labs.filter(x=>x[2]===id).map(([label,url,,goal])=>`<p><a href="${esc(url)}">${esc(label)}</a> · ${esc(goal)}</p>`).join('')}
        <p class="muted">Use your own notes for these exercises. Check off each step as you finish. This checklist is separate from grades and certificates.</p>
        <progress aria-label="Self-study progress" max="${c.topics.length}" value="${done.length}"></progress>
        <p id="step-count" role="status"></p>
      </section>
      ${c.topics.map((topic,i) => `<details class="study-step" ${i===next?'open':''}>
        <summary>Step ${i+1} · ${esc(topic)}<span>${done.includes(i+1)?' · Done':''}</span></summary>
        <p>${esc(prompts[i])}</p>${action('speak','Read aloud')}
        <label><input type="checkbox" data-step="${i+1}" ${done.includes(i+1)?'checked':''}> Mark step ${i+1} complete</label>
      </details>`).join('')}
      <div class="row">${link('practice/'+id,'Take the practice test')} ${action('pass-download','Download pass')} ${link('study','My Courses')}</div>`;
    const update = count => {
      box.querySelector('progress').value = count;
      box.querySelector('#step-count').textContent = count + ' of ' + c.topics.length + ' steps complete' +
        (count === c.topics.length ? ' · Ready for practice.' : '');
    };
    update(done.length);
    for (const input of box.querySelectorAll('[data-step]')) {
      input.addEventListener('change', () => {
        try {
          const saved = passes.mark(id, Number(input.dataset.step), input.checked);
          input.closest('details').querySelector('summary span').textContent = input.checked ? ' · Done' : '';
          update(saved.courses[id].length);
        } catch (error) { input.checked = !input.checked; message(error.message); }
      });
    }
  }
  function clear() {
    if (!confirm('Remove this pass and its checkmarks from this device? Download a copy first to keep your progress.')) return;
    try { passes.clear(); navigate('study'); } catch (error) { message(error.message); }
  }
  return { open, download, clear };
}
