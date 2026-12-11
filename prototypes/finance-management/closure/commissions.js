window.createCommissionWorkspace = function(ctx) {
  'use strict';
  const {root,view,dialog,store,state,F,f,safe,money,rawMoney,time,button,link,tag,num,row,cell,metadata,panel,empty,notice,stat,titleBar,filter,matches,list,show,values,form,field,select,proof,submit,finish,completion,showDetailPage,section,leave,showDetail,closeDialog}=ctx;
  const groups=()=>F.commissionGroups(f);
  const group=id=>groups().find(g=>g.id===id);
  const payout=id=>f.payouts.find(p=>p.id===id);
  const request=id=>f.requests.find(r=>r.source===id);
  const paid=p=>F.paid(f,p.id);
  const roleLabel=role=>role==='sales'?'销售提成':'代理佣金';
  const recordLabel=g=>g.role==='sales'?'工资单':'佣金结算单';
  const stateLabel=g=>g.status==='未归集'?(g.role==='sales'?'待纳入工资':'待结算'):g.status==='已归集待发放'?(g.role==='sales'?'已纳入工资':'待全额发放'):g.status==='已发放'?(g.role==='sales'?'已随工资发放':'已发放'):g.status;
  const payoutStatus=p=>p.state==='已撤销'?'已撤销':request(p.id)?.status==='因调整暂停'?'调整待复核':paid(p)>=BigInt(p.amount)?'已发放':F.hasPayoutPayment(f,p.id)?'差额待核对':request(p.id)?.status||'待申请';
  const problemDeducts=g=>g.role==='sales'?(f.problemOrders||[]).filter(po=>po.orderNumber===g.order&&po.processStatus!=='已作废'&&po.confirmed?.deductCommission):[];
  function groupRows(items){return items.map(g=>{
    const source=store.orders.find(o=>o.number===g.order),calculation=completion(g.completion),last=calculation?.adjustments.at(-1)?.result||calculation,deducts=problemDeducts(g);
    return row(cell(link(g.order,'commission-detail',g.id)+`<small>${safe(g.role==='sales'?source?.customer:source?.salesperson)} · 完结计提</small>`),cell(`${safe(g.person)}<small>${safe(g.personId||'')}</small>`),cell(g.month),cell(g.payoutMonth),...(g.role==='agent'?[num(last?.a1||'0'),num(last?.a2||'0')]:[]),num(g.amount),cell(tag(stateLabel(g))+(deducts.length?`<small class="od-muted">问题单待处理扣成 ${money(deducts.reduce((n,x)=>n+BigInt(x.confirmed.deductAmount),0n))}</small>`:'')),cell(g.batches.length?g.batches.map(p=>link(p.id,'payout-detail',p.id)).join('<br>'):'—'),cell(`<div class="od-actions">${link('查看详情','commission-detail',g.id)}${g.status==='调整待复核'?button('重核原单','payout-reconcile',g.batches.find(p=>request(p.id)?.status==='因调整暂停').id,'od-link'):g.role==='agent'&&g.remaining>0n&&!g.batches.some(p=>paid(p)<BigInt(p.amount))?button('生成月度结算','commission-generate',g.id,'od-link'):''}</div>`));
  });}
  function table(heads,rows,label){return ctx.table(heads,rows,label);}
  function page(){
    const role=state.page==='agent-commissions'?'agent':'sales',sales=role==='sales',label=roleLabel(role),v=state.filters[state.page],all=state.scene==='empty'?[]:groups().filter(g=>g.role===role);
    const result=all.filter(g=>matches(g.order+' '+(store.orders.find(o=>o.number===g.order)?.customer||''),g.person)&&(!v.month||g.month===v.month)&&(!v.payoutMonth||g.payoutMonth===v.payoutMonth)&&(!v.status||g.status===v.status));
    const deductCount=sales?result.filter(g=>problemDeducts(g).length>0).length:0;
    const stats=`<div class="od-stats">${stat(label+'合计',money(result.reduce((n,g)=>n+g.amount,0n)),'按原订单完结快照计提')}${stat(sales?'已随工资发放':'已发佣金',money(result.reduce((n,g)=>n+g.paid,0n)),'实际发放流水均可追溯')}${stat(sales?'待随工资发放':'待发佣金',money(result.reduce((n,g)=>n+g.remaining,0n)),'按月汇总、整单全额发放')}${stat(sales?'关联例外扣成（待处理）':'历史追回余额',sales?`${deductCount} 单`:money(result.reduce((n,g)=>n+g.recovery,0n)),sales?'默认公司承担损失，例外仅在问题单记录':'不因问题单自动重算或追回')}</div>`;
    const filters=filter(field('订单完结月份','month',v.month||'','type="month"')+field('计划发放月份','payoutMonth',v.payoutMonth||'','type="month"')+select('发放状态','status',[['','全部'],...['未归集','已归集待发放','已发放','待补发','调整待复核','无需发放','发放差额待核对'].map(x=>[x,stateLabel({role,status:x})])],v.status));
    const heads=['订单 / '+(sales?'客户':'销售员'),sales?'销售员工':'代理','订单完结月份','计划发放月份',...(sales?[]:[['销售提成转分 A1'],['公司分配 A2']]),[sales?'销售提成金额':'代理佣金合计'],'发放状态',sales?'关联工资单':'佣金结算单','操作'];
    const content=result.length?list(heads,groupRows(result),label+'明细'):empty(all.length?'暂无符合条件的'+label:'尚未生成'+label,all.length?'调整单号、人员、月份或状态后重新查询。':'订单财务完结后自动计提，下个月全额发放。',all.length?ctx.btn('重置筛选','reset'):button('前往订单列表','nav','list','od-primary'));
    return titleBar(label,sales?'按订单比例快照计提，核对逐单销售净提成及只读工资关联状态；不因问题订单损失自动扣减或追回。':'按订单比例快照计提，核对逐单代理转分 A1 与公司分配 A2 并独立月结；不因问题订单损失自动重算。',button(sales?'销售薪资':'代理发放','nav',sales?'payroll':'agent-payouts'))+`<div class="od-work">${stats}<div class="fn-commission-guide"><strong>${sales?'11 月完结订单的全部销售提成 → 12 月工资（基本工资＋提成）→ 全额发放':'11 月完结订单的全部代理佣金 → 12 月佣金结算 → 全额发放'}</strong><span>${sales?'默认问题订单损失由公司承担，不改写本页应得金额；例外扣成仅在独立“问题订单”记录待处理责任。':'默认问题订单损失由公司承担，代理佣金按原比例快照独立月结。'}</span></div><section class="od-panel">${filters}${content}</section></div>`;
  }
  function openDetail(id){
    const g=group(id),s=g&&completion(g.completion);if(!s)return;
    const sales=g.role==='sales',last=s.adjustments.at(-1)?.result||s,hasAdj=s.adjustments.length>0,hasAgent=Boolean(s.snapshot.agent),deducts=problemDeducts(g);
    const chips=`<span class="fn-ex-src-item"><span>完结月份</span><strong>${safe(g.month)}</strong></span><span class="fn-ex-src-item"><span>计划发放</span><strong>${safe(g.payoutMonth)}</strong></span>${g.batches.length?`<span class="fn-ex-src-item"><span>${sales?'关联工资单':'佣金结算单'}</span><strong>${safe(g.batches.map(p=>p.id).join('、'))}</strong></span>`:''}`;
    const summaryCard=`<section class="fn-po-card fn-cm-summary" aria-label="提成结果摘要"><header class="fn-ex-card-head"><div class="fn-ex-doc-meta"><strong class="fn-ex-doc-id">${safe(g.person)}</strong><span class="fn-po-count-badge">${sales?'销售员':'代理'}</span>${g.personId?`<span class="fn-cm-code">${safe(g.personId)}</span>`:''}${tag(stateLabel(g))}</div><div class="fn-ex-src-chips">${chips}</div></header><div class="fn-po-card-body fn-ex-summary-body"><div class="fn-ex-amount-grid"><div class="fn-ex-metric is-rem"><span>${roleLabel(g.role)}金额</span><strong>${money(g.amount)}</strong><small>按原订单比例快照计提</small></div><div class="fn-ex-metric"><span>${sales?'已随工资发放':'已发佣金净额'}</span><strong>${money(g.paid)}</strong><small>${g.paid>0n?'实际发放流水净额':'尚未实际发放'}</small></div><div class="fn-ex-metric"><span>${sales?'待随工资发放':'待发佣金'}</span><strong>${money(g.remaining)}</strong><small>${g.status==='无需发放'?'利润未大于零，无需发放':sales?'随月度工资整单发放':'代理佣金独立月结'}</small></div></div></div></section>`;
    const steps=[
      ['提成前利润',BigInt(last.profit)<=0n?'不含税收入 − 全部成本（利润 ≤ 0，不计提）':'不含税收入 − 全部成本 · 计提基数',money(last.profit),''],
      ['原销售提成 S',`提成前利润 × 销售比例 ${safe(s.snapshot.sales)}%`,money(last.originalSales),''],
      ['代理转分 A1',hasAgent?`原销售提成 S × 代理销售分配 ${safe(s.snapshot.agentSales)}%（销售内部转分）`:'无代理 · 不适用',hasAgent?`− ${money(last.a1)}`:money(last.a1),'is-sub'],
      ['公司承担 A2',hasAgent?`提成前利润 × 代理公司分配 ${safe(s.snapshot.agentCompany)}%（公司额外承担）`:'无代理 · 不适用',money(last.a2),'is-sub']
    ];
    const formulaCard=`<section class="fn-po-card" aria-label="计算推导与比例快照"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>计算推导与比例快照</h3><p>${safe(s.snapshot.basis)} · 快照时间 ${safe(s.snapshot.time||s.booked)}</p></div></div><span class="fn-po-count-badge">${hasAdj?'含历史调整记录':'逐步舍入到分'}</span></header><div class="fn-po-card-body fn-cm-calc-body"><div class="fn-cm-steps">${steps.map(([name,expr,val,cls])=>`<div class="fn-cm-step ${cls}"><div><strong>${name}</strong><small>${expr}</small></div><span>${val}</span></div>`).join('')}</div><div class="fn-cm-outcomes"><div class="fn-cm-outcome${sales?' is-active':''}"><span>销售应得 S − A1</span><strong>${money(last.sales)}</strong><small>销售比例 ${safe(s.snapshot.sales)}%${hasAgent?' · 扣除转分 A1':''}</small></div><div class="fn-cm-outcome${!sales?' is-active':''}"><span>代理应得 A1 + A2</span><strong>${money(last.agent)}</strong><small>${hasAgent?`销售分配 ${safe(s.snapshot.agentSales)}% / 公司分配 ${safe(s.snapshot.agentCompany)}%`:'无代理'}</small></div><div class="fn-cm-outcome"><span>公司最终利润</span><strong>${money(last.final)}</strong><small>提成前利润 − S − A2</small></div></div></div></section>`;
    const entriesCard=`<section class="fn-po-card" aria-label="原计提与历史记录"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>原计提与历史记录</h3><p>保留原始计提与真实历史记录，不因问题单自动重算</p></div></div><span class="fn-po-count-badge">${g.entries.length} 条</span></header><div class="fn-cm-table-body">${table(['来源','说明',['金额']],g.entries.map(e=>row(cell(safe(e.adjustment||'原始计提')),cell(safe(e.adjustment?s.adjustments.find(a=>a.id===e.adjustment)?.reason||'历史调整':'完结时确认')),num(e.amount))).join(''),'计提记录')}</div></section>`;
    const payHistoryHtml=paymentHistory(g,true);
    const historyCard=`<section class="fn-po-card" aria-label="已发与历史退回记录"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>实际发放记录</h3><p>实际支付与真实历史流水按本单提成部分只读留存</p></div></div></header><div class="${payHistoryHtml.includes('<table')?'fn-cm-table-body':'fn-po-card-body'}">${payHistoryHtml}</div></section>`;
    const problemNoteCard=deducts.length?`<section class="fn-po-card fn-po-change-card" aria-label="关联问题单例外扣成"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>关联问题单例外扣成（待处理）</h3><p>仅表示独立问题单记录的责任归属，未改写本单原应得或原工资</p></div></div><span class="fn-po-count-badge">${deducts.length} 条</span></header><div class="fn-cm-table-body">${table(['问题单','需扣金额（CNY）','状态','原因依据'],deducts.map(po=>row(cell(button(po.id,'commission-problem',po.id,'od-link')),num(po.confirmed.deductAmount),cell(tag('待处理')),cell(safe(po.confirmed.deductReason)))).join(''),'关联问题单例外扣成')}</div></section>`:'';
    show('commission-detail',roleLabel(g.role)+'计算 · '+g.order,`<div class="fn-ex-layout">${summaryCard}${formulaCard}${entriesCard}${historyCard}${problemNoteCard}</div>`,button('查看订单完结记录','commission-order',s.orderId),{id});
    const cancelBtn=dialog.querySelector('.od-dialog-footer [data-od="modal-close"]');if(cancelBtn)cancelBtn.textContent='关闭';
  }
  function paymentHistory(g,compact=false){
    const ids=new Set(g.entries.map(e=>e.id));
    const history=[...f.ledger.flatMap(l=>(l.allocations||[]).filter(a=>ids.has(a.entry)).map(a=>({id:l.id,time:l.time,amount:a.amount,proof:l.proof,type:BigInt(a.amount)<0n?'真实退回':'本期实际发放'})))];
    if(history.length)return table(['记录','时间','类型',['净发放金额'],'凭证'],history.map(l=>row(cell(safe(l.id)),cell(safe(l.time)),cell(safe(l.type)),num(l.amount),cell(safe(l.proof)))).join(''),'提成支付历史');
    return compact?'<div class="fn-cm-empty"><strong>尚未实际发放</strong><span>归集及复核不代表公司已经付款；实际支付后将在此展示发放流水与凭证。</span></div>':empty('尚未实际发放','归集及复核不代表公司已经付款。');
  }
  function payoutsPage(){
    if(ctx.getDetail())return payoutDetail();
    const role=state.page==='payroll'?'sales':'agent',sales=role==='sales',all=state.scene==='empty'?[]:f.payouts.filter(p=>p.role===role),v=state.filters[state.page];
    const filtered=all.filter(p=>matches(p.id,p.person)&&(!v.status||payoutStatus(p)===v.status));
    const rows=filtered.map(p=>row(cell(link(p.id,'payout-detail',p.id)+`<small>${p.kind==='supplement'?'差额补发':'月度全额发放'}</small>`),cell(safe(p.person)),cell(p.payoutMonth||F.moveMonth(p.month)),cell(p.month),...(sales?[num(p.baseSalary||'0'),num(p.commissionTotal||p.amount)]:[]),num(p.amount),cell(tag(payoutStatus(p))),cell(link('查看明细','payout-detail',p.id))));
    const body=all.length?list([sales?'工资单':'佣金结算单','人员','计划发放月份','订单完结月份',...(sales?[['基本工资'],['订单销售提成']]:[]),['整单应发'],'状态','操作'],rows,'月度发放单'):empty(sales?'暂无销售工资单':'暂无代理佣金结算单',sales?'销售工资单后续由每月定时任务结合基本工资配置及上月完结订单提成自动生成（配置与定时任务待后续实现）。':'上月完结订单的代理佣金可按代理汇总生成月度结算单。',sales?button('查看销售提成','nav','sales-commissions'):button('生成月度佣金结算','generate','agent','od-primary'));
    return titleBar(sales?'销售薪资':'代理发放',sales?'查看与核对销售工资单（基本工资＋上月完结订单销售提成），复核通过后整单全额发放。':'上月完结订单佣金按代理汇总、整单全额发放。',(sales?'':button('生成月度佣金结算','generate','agent','od-primary'))+button('查看'+roleLabel(role),'nav',sales?'sales-commissions':'agent-commissions'))+`<div class="od-work">${notice(sales?'订单完结月份与计划发放月份分别记录：11 月完结订单归入 12 月发放，12 月完结订单归入次年 1 月。销售工资单后续由月度任务读取基本工资配置自动生成（配置与定时任务待后续实现），本页查看、复核并整单全额发放。':'订单完结月份与计划发放月份分别记录：11 月完结订单全部纳入 12 月发放，12 月完结订单纳入次年 1 月。支付金额锁定，核对通过后一次全额发放。')}<section class="od-panel">${filter(select('单据状态','status',[['','全部'],...['待申请','待复核','待付款','已驳回','调整待复核','结果待核对','已发放','已撤销'].map(x=>[x,x])],v.status))}${body}</section></div>`;
  }
  function payoutDetail(){
    const p=payout(ctx.getDetail().id),sales=p.role==='sales',logs=p.history||[],related=groups().filter(g=>p.entries.some(e=>e.completion===g.completion)&&g.role===p.role);
    return titleBar(p.id,`${p.person} · ${p.payoutMonth||F.moveMonth(p.month)} 发放 · ${p.month} 完结订单`,button('查看整单发放记录','payment-records',p.id)+button('核对收款资料','recipient',p.id,'',p.state==='已撤销')+button('撤回复核／重算','payout-reconcile',p.id,'',p.state==='已撤销'||!!request(p.id)?.unresolved)+button('撤销未发放单','payout-cancel',p.id,'',p.state==='已撤销'||F.hasPayoutPayment(f,p.id)||!!request(p.id)?.unresolved))+`<div class="od-work">${p.state==='已撤销'?notice('原单保留，未发放来源已释放。'):request(p.id)?.status==='因调整暂停'?notice('原订单已有差额，暂停发放。重核后重新复核；多付先处理真实退回。'):''}${panel(sales?'工资构成与收款资料':'佣金结算与收款资料',`<div class="od-panel-body">${sales?`<div class="fn-commission-metrics">${stat('基本工资',money(p.baseSalary||'0'),p.kind==='supplement'?'补发不重复基本工资':'本期基本工资（演示）')}${stat('上月订单销售提成',money(p.commissionTotal||p.amount),p.month+' 完结订单全部归集')}${stat('工资整单应发',money(p.amount),'基本工资＋销售提成')}</div>`:''}${metadata([['整单应发',money(p.amount)],['发放状态',payoutStatus(p)],['已发净额（回查）',money(paid(p))],['收款户名',p.recipient?.holder||'待核对'],['银行',p.recipient?.bank||'待核对'],['账号',p.recipient?.number||'待核对']])}</div>`)}${panel(sales?'工资中的订单提成明细':'代理佣金订单明细',p.entries.length?table(['来源订单','完结月份',[sales?'销售提成':'代理佣金'],'计提／调整来源'],p.entries.map(e=>row(cell(link(e.order,'commission-detail',e.completion+':'+e.role)),cell(e.month),num(e.amount),cell(safe(e.adjustment||'原计提')+(e.role==='agent'?`<small>A1 ${money(e.a1||'0')} / A2 ${money(e.a2||'0')}</small>`:'')))).join(''),'全部订单明细'):empty('本期无订单提成','本单只包含已确认的基本工资。'))}${related.map(g=>panel(g.order+' · 发放与历史记录回查',paymentHistory(g))).join('')}${panel('单据操作记录',table(['时间','操作','依据'],logs.map(l=>row(cell(safe(l.time)),cell(safe(l.action)),cell(safe(l.reason||'按来源生成')))).join(''),'发放操作历史'))}${button('前往工资／佣金发放','payout-payments',p.id,'od-primary',p.state==='已撤销')}</div>`;
  }
  function generationData(){const d=values(),month=d.month?F.moveMonth(d.month,-1):'',matched=groups().filter(g=>g.role==='agent'&&F.personKey(g)===d.person&&g.month===month),existing=f.payouts.filter(p=>p.state!=='已撤销'&&p.role==='agent'&&F.personKey(p)===d.person&&p.month===month);return {d,month,matched,supplement:(existing.length>0&&existing.every(p=>paid(p)>=BigInt(p.amount)))||matched.some(g=>g.paid>0n)};}
  function openGenerate(preset){
    const available=groups().filter(g=>g.role==='agent'&&g.remaining>0n),people=new Map(available.map(g=>[F.personKey(g),{id:F.personKey(g),name:g.person}]));
    show('generate','生成月度佣金结算',notice('选择发放月份后，归集该代理上月全部完结订单佣金（含 A1 与 A2），核对后一次全额发放。')+form(field('计划发放月份 *','month',preset?F.moveMonth(preset.month):time().slice(0,7),'type="month"')+select('代理 *','person',[['','请选择代理'],...[...people].map(([key,w])=>[key,w.name+' · '+key])],preset?F.personKey(preset):'')+`<label class="od-check od-wide"><input type="checkbox" name="adjustmentChecked"> 已核对本次归集中的调整差额（存在差额时必选）</label>`)+`<div id="fn-generation-preview" aria-live="polite"></div>`,button('核对并生成','save-generate','','od-primary',!people.size),{role:'agent'});generationPreview();
  }
  function generationPreview(){
    const box=dialog.querySelector('#fn-generation-preview');if(!box)return;
    try{const {d,month,matched,supplement}=generationData();if(!d.person||!month){box.innerHTML=notice('选择代理及计划发放月份后，预览上月全部订单和整单应发金额。');return;}
    const commission=matched.filter(g=>!g.batches.some(p=>paid(p)<BigInt(p.amount))).reduce((n,g)=>n+g.remaining,0n);
    box.innerHTML=notice(`${safe(d.month)} 发放，来源为 ${safe(month)} 完结订单。${supplement?'本次为差额补发。':'全部符合条件的订单自动归集。'}`)+table(['订单','状态',['代理佣金']],matched.map(g=>row(cell(safe(g.order)),cell(stateLabel(g)),num(g.remaining))).join(''),'上月全部订单预览')+`<div class="fn-commission-metrics">${stat('整单应发',money(commission),'一次全额发放')}</div>`;
    }catch(e){box.innerHTML=notice(safe(e.message));}
  }
  const actions={
    'commission-detail':openDetail,
    'commission-order':id=>{closeDialog(true);leave(()=>showDetail(id,'closing'));},
    'commission-problem':id=>{closeDialog(true);ctx.openProblemOrder?.(id);},
    'commission-generate':id=>{const g=group(id);if(!g||g.role!=='agent')return;section('agent-payouts');openGenerate(g);},
    generate:role=>{if(role!=='agent')return;openGenerate();},
    'save-generate':()=>submit(()=>{const {d,month,matched}=generationData();if(matched.some(g=>g.entries.some(e=>e.adjustment))&&!d.adjustmentChecked)throw Error('请勾选确认本次调整差额。');const p=F.generate(f,'agent',month,d.person,time(),{baseSalary:'0'});closeDialog(true);showDetailPage('payout',p.id,'佣金结算单详情');ctx.toast('已归集上月全部订单，核对通过后整单全额发放。');}),
    'payout-payments':id=>{section('payments');ctx.openPersonnel(id);},
    'payout-reconcile':id=>openReconcile(id,false),
    'payout-cancel':id=>openReconcile(id,true),
    'save-payout-reconcile':()=>submit(d=>{F.reconcilePayout(f,state.modal.id,{reason:d.reason,proof:state.modal.proof},time(),state.modal.cancel);finish(state.modal.cancel?'已撤销未付款单，原单保留，来源可重新归集。':'已重核原单，原实付保留；未付部分须重新复核。');})
  };
  function openReconcile(id,cancel){const p=payout(id);show('payout-reconcile',cancel?'撤销未付款发放单':'撤回复核并重算发放单',notice(`原应发 ${money(p.amount)}，已发 ${money(paid(p))}。${cancel?'撤销保留原单，并释放未支付来源。':'重新纳入本单关联订单差额，保留已付，未付须重新复核。'}`)+form(field('原因 *','reason','')+proof()),button(cancel?'确认撤销':'重核并重新提交复核','save-payout-reconcile','','od-primary'),{id,cancel});}
  root.addEventListener('input',e=>{if(state.modal?.kind==='finance-generate'&&e.target.closest('[data-finance-form]'))generationPreview();});
  root.addEventListener('change',e=>{if(state.modal?.kind==='finance-generate'&&e.target.closest('[data-finance-form]'))generationPreview();});
  return {page,payoutsPage,payoutDetail,actions};
};
