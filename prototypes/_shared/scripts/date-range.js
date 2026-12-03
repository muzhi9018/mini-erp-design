(function (host) {
  'use strict';
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const parse = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isNaN(+date) || date.getUTCFullYear() < 1 || date.toISOString().slice(0,10) !== value ? null : date;
  };
  const iso = date => date.toISOString().split('T')[0];
  const shift = (value, days) => { const date = parse(value); date.setUTCDate(date.getUTCDate() + days); return date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999 ? value : iso(date); };
  const month = (value, months = 0) => { const first = value.slice(0,7) + '-01', date = parse(first); date.setUTCMonth(date.getUTCMonth() + months); return date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999 ? first : iso(date); };
  const days = value => {
    const first = month(value), offset = (parse(first).getUTCDay() + 6) % 7;
    return Array.from({length:42}, (_,i) => { const date = parse(first); date.setUTCDate(1+i-offset); return iso(date); });
  };
  const error = (start,end) => [start,end].some(value => value && !parse(value)) ? '请输入有效日期，格式为 YYYY-MM-DD。' : start && end && start > end ? '开始日期不能晚于结束日期。' : '';
  function render(label,start = '',end = '') {
    const prefix = label.replace(/(?:时间|日期)$/,'');
    return `<div class="erp-date-range" data-erp-range data-range-label="${escape(label)}"><span class="erp-range-caption">${escape(label)}</span><div class="erp-range-control" role="group" aria-label="${escape(label)}"><input type="text" name="start" aria-label="${escape(prefix)}开始日期" placeholder="开始日期" value="${escape(start)}" maxlength="10" autocomplete="off" inputmode="numeric" aria-haspopup="dialog" aria-expanded="false" aria-controls="erp-range-popup"><span class="erp-range-arrow" aria-hidden="true">→</span><input type="text" name="end" aria-label="${escape(prefix)}结束日期" placeholder="结束日期" value="${escape(end)}" maxlength="10" autocomplete="off" inputmode="numeric" aria-haspopup="dialog" aria-expanded="false" aria-controls="erp-range-popup"><button type="button" data-range-clear aria-label="清除${escape(label)}" ${start || end ? '' : 'hidden'}>×</button><button type="button" data-range-open aria-label="选择${escape(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/></svg></button></div><span class="erp-range-error" role="alert" hidden></span></div>`;
  }
  function validate(root,focus = false) {
    let valid = true;
    root.querySelectorAll('[data-erp-range]').forEach(field => {
      const inputs = [...field.querySelectorAll('input')], message = error(...inputs.map(input => input.value.trim()));
      const output = field.querySelector('.erp-range-error');
      output.textContent = message; output.hidden = !message;
      inputs.forEach(input => { input.setCustomValidity(message); input.setAttribute('aria-invalid',String(Boolean(message))); });
      field.querySelector('[data-range-clear]').hidden = !inputs.some(input => input.value);
      if (message && valid && focus) inputs[0].focus();
      if (message) valid = false;
    });
    return valid;
  }
  host.ERPDateRange = {render,validate,parse,shift,month,days,error};
  if (typeof document === 'undefined') return;

  const popup = document.createElement('div');
  popup.id = 'erp-range-popup'; popup.className = 'erp-range-popup';
  popup.setAttribute('popover','auto'); popup.setAttribute('role','dialog');
  document.body.append(popup);
  let active;
  const today = () => new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const values = field => [field.querySelector('[name="start"]').value.trim(),field.querySelector('[name="end"]').value.trim()];
  const write = (field,start,end) => { field.querySelector('[name="start"]').value = start; field.querySelector('[name="end"]').value = end; };
  const emit = field => { if (validate(field.parentElement)) { const [start,end] = values(field); field.dispatchEvent(new CustomEvent('erp:date-range',{bubbles:true,detail:{start,end}})); } };
  function close(focus = false) {
    if (!active) return;
    const previous = active; active = null;
    if (previous.preview && previous.field.isConnected) write(previous.field,...previous.original);
    previous.field.querySelectorAll('input').forEach(input => input.setAttribute('aria-expanded','false'));
    if (popup.matches(':popover-open')) popup.hidePopover();
    if (focus && previous.input.isConnected) previous.input.focus({preventScroll:true});
  }
  function position() {
    if (!active?.field.isConnected) { close(); return; }
    const anchor = active.field.querySelector('.erp-range-control').getBoundingClientRect(), rect = popup.getBoundingClientRect();
    popup.style.left = Math.max(16,Math.min(anchor.left,innerWidth-rect.width-16)) + 'px';
    const top = anchor.bottom + 8 + rect.height <= innerHeight-16 ? anchor.bottom+8 : anchor.top-rect.height-8;
    popup.style.top = Math.max(16,Math.min(top,innerHeight-rect.height-16)) + 'px';
  }
  const dateLabel = value => { const [y,m,d] = value.split('-').map(Number); return `${y}年${m}月${d}日`; };
  function draw() {
    const count = innerWidth <= 600 ? 1 : 2;
    if (count === 2 && active.month === '9999-12-01') active.month = month(active.month,-1);
    const nav = (delta,label,text) => `<button type="button" data-range-nav="${delta}" aria-label="${label}">${text}</button>`;
    const calendars = Array.from({length:count},(_,index) => {
      const current = month(active.month,index), [year,m] = current.split('-').map(Number);
      const cells = days(current).map(value => {
        if (value.slice(0,7) !== current.slice(0,7)) return `<td class="erp-range-outside"><span aria-hidden="true">${Number(value.slice(8))}</span></td>`;
        const selected = value === active.start || value === active.end;
        const inside = active.start && active.end && value >= active.start && value <= active.end;
        return `<td data-range-cell="${value}" class="${inside ? 'erp-range-between' : ''}"><button type="button" data-range-day="${value}" aria-label="${dateLabel(value)}" aria-pressed="${selected}" ${value === today() ? 'aria-current="date"' : ''} tabindex="${value === active.focus ? '0' : '-1'}">${Number(value.slice(8))}</button></td>`;
      });
      return `<section class="erp-range-month"><header><div>${index === 0 ? nav(-12,'上一年','«')+nav(-1,'上个月','‹') : ''}</div><strong>${year}年 ${m}月</strong><div>${index === count-1 ? nav(1,'下个月','›')+nav(12,'下一年','»') : ''}</div></header><table aria-label="${year}年${m}月"><thead><tr>${['一','二','三','四','五','六','日'].map(day=>`<th scope="col">${day}</th>`).join('')}</tr></thead><tbody>${Array.from({length:6},(_,row)=>`<tr>${cells.slice(row*7,row*7+7).join('')}</tr>`).join('')}</tbody></table></section>`;
    }).join('');
    popup.innerHTML = `<div class="erp-range-months">${calendars}</div><p class="erp-range-message" role="status">请选择${active.stage === 'start' ? '开始' : '结束'}日期</p>`;
    if (popup.matches(':popover-open')) position();
  }
  function open(field,input) {
    close();
    const [start,end] = values(field), focus = parse(input.value) ? input.value : parse(start) ? start : today();
    const count = innerWidth <= 600 ? 1 : 2;
    let first = month(focus);
    if (parse(start) && focus >= month(start) && focus < month(start,count)) first = month(start);
    else if (input.name === 'end' && count === 2) first = month(focus,-1);
    active = {field,input,original:[start,end],start:parse(start) ? start : '',end:parse(end) ? end : '',stage:input.name === 'end' && parse(start) ? 'end' : 'start',month:first,focus,preview:false};
    field.querySelectorAll('input').forEach(el=>el.setAttribute('aria-expanded','true'));
    popup.setAttribute('aria-label',`选择${field.dataset.rangeLabel}`);
    draw(); popup.showPopover(); position();
  }
  function choose(value) {
    if (active.stage === 'start') {
      active.start = value; active.end = ''; active.stage = 'end'; active.focus = value; active.preview = true;
      write(active.field,value,''); draw(); popup.querySelector(`[data-range-day="${value}"]`)?.focus({preventScroll:true});
      return;
    }
    const field = active.field, [start,end] = [active.start,value].sort();
    write(field,start,end); active.preview = false; close(true); emit(field);
  }
  document.addEventListener('click',event => {
    const field = event.target.closest('[data-erp-range]');
    if (field) {
      if (event.target.closest('[data-range-clear]')) { close(); write(field,'',''); emit(field); field.querySelector('input').focus({preventScroll:true}); }
      else if (event.target.matches('input') || event.target.closest('[data-range-open]')) open(field,event.target.matches('input') ? event.target : field.querySelector('input'));
      return;
    }
    const day = event.target.closest('[data-range-day]'), nav = event.target.closest('[data-range-nav]');
    if (day && active) choose(day.dataset.rangeDay);
    if (nav && active) {
      active.month = month(active.month,Number(nav.dataset.rangeNav)); active.focus = active.month; draw();
      popup.querySelector(`[data-range-nav="${nav.dataset.rangeNav}"]`)?.focus({preventScroll:true});
    }
  });
  document.addEventListener('input',event => {
    const field = event.target.closest('[data-erp-range]'); if (!field) return;
    if (active?.field === field) active.preview = false;
    if (field.querySelector('.erp-range-error').textContent) validate(field.parentElement);
    field.querySelector('[data-range-clear]').hidden = !values(field).some(Boolean);
  });
  document.addEventListener('change',event => {
    const field = event.target.closest('[data-erp-range]'); if (!field) return;
    if (active?.field === field) { active.preview = false; active.original = values(field); }
    emit(field);
  });
  document.addEventListener('keydown',event => {
    const field = event.target.closest('[data-erp-range]');
    if (field && event.target.matches('input') && ['Enter','ArrowDown'].includes(event.key)) {
      event.preventDefault(); open(field,event.target); popup.querySelector(`[data-range-day="${active.focus}"]`)?.focus({preventScroll:true}); return;
    }
    if (!active) return;
    if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
    const day = event.target.dataset.rangeDay;
    if (!day) return;
    const deltas = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
    let next;
    if (event.key in deltas) next = shift(day,deltas[event.key]);
    else if (event.key === 'Home') next = shift(day,-((parse(day).getUTCDay()+6)%7));
    else if (event.key === 'End') next = shift(day,6-((parse(day).getUTCDay()+6)%7));
    else if (['PageUp','PageDown'].includes(event.key)) next = month(day,(event.key === 'PageUp' ? -1 : 1)*(event.shiftKey ? 12 : 1));
    if (!next) return;
    event.preventDefault(); active.focus = next;
    if (next < active.month || next >= month(active.month,innerWidth<=600 ? 1 : 2)) active.month = month(next);
    draw(); popup.querySelector(`[data-range-day="${next}"]`)?.focus({preventScroll:true});
  });
  popup.addEventListener('pointerover',event => {
    const value = event.target.closest('[data-range-day]')?.dataset.rangeDay;
    if (!value || !active || active.stage !== 'end') return;
    const [start,end] = [active.start,value].sort();
    popup.querySelectorAll('[data-range-cell]').forEach(cell=>cell.classList.toggle('erp-range-between',cell.dataset.rangeCell>=start && cell.dataset.rangeCell<=end));
  });
  document.addEventListener('pointerdown',event=>{if(active && !popup.contains(event.target) && !active.field.contains(event.target))close();},true);
  document.addEventListener('focusin',event=>{if(active && !popup.contains(event.target) && !active.field.contains(event.target))close();});
  document.addEventListener('scroll',event=>{if(active && !popup.contains(event.target))close();},true);
  popup.addEventListener('toggle',event=>{if(event.newState==='closed')close();});
  window.addEventListener('hashchange',()=>close());
  window.addEventListener('resize',()=>{if(active){draw();position();}});
})(typeof window === 'undefined' ? module.exports : window);
