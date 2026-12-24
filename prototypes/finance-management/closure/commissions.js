window.createCommissionWorkspace = function(ctx) {
  'use strict';
  const {root,view,dialog,store,state,F,f,safe,money,money6,rawMoney,time,button,link,tag,num,row,cell,metadata,panel,empty,notice,stat,titleBar,filter,matches,list,show,values,form,field,select,proof,submit,finish,completion,showDetailPage,section,leave,showDetail,closeDialog,access,actorName,roleName,render,ledgerTable}=ctx;
  const num6=value=>`<td class="od-number">${money6(value)}</td>`;
  const teamProfiles=()=>window.ERPModules?.team?.payrollProfiles?.()||[];
  const groups=()=>F.commissionGroups(f);
  const group=id=>groups().find(g=>g.id===id);
  const payout=id=>f.payouts.find(p=>p.id===id);
  const request=id=>f.requests.find(r=>r.source===id);
  const paid=p=>F.paid(f,p.id);
  const roleLabel=role=>role==='sales'?'销售提成':'代理佣金';
  const recordLabel=g=>g.role==='sales'?'工资单':'佣金结算单';
  const stateLabel=g=>g.status==='未归集'?(g.role==='sales'?'待纳入工资':'待结算'):g.status==='已归集待发放'?(g.role==='sales'?'已纳入工资':'待全额发放'):g.status==='已发放'?(g.role==='sales'?'已随工资发放':'已发放'):g.status;
  const payoutStatus=p=>F.payoutState(f,p)?.status||'待申请';
  const problemDeducts=g=>g.role==='sales'?(f.problemOrders||[]).filter(po=>po.orderNumber===g.order&&po.processStatus!=='已作废'&&po.confirmed?.deductCommission):[];
  function groupRows(items){return items.map(g=>{
    const source=store.orders.find(o=>o.number===g.order),calculation=completion(g.completion),last=calculation?.adjustments.at(-1)?.result||calculation,deducts=problemDeducts(g);
    const bookedMeta=calculation?.bookedAt?`${calculation.bookedAt.slice(0,10)} ${calculation.bookSource==='auto'?'自动入账':'手动入账'}`:'已入账';
    return row(cell(link(g.order,'commission-detail',g.id)+`<small>${safe(g.role==='sales'?source?.customer:source?.salesperson)} · ${safe(bookedMeta)}</small>`),cell(`${safe(g.person)}<small>${safe(g.personId||'')}</small>`),cell(g.month),cell(g.payoutDate||F.payoutDate(g.month)),...(g.role==='agent'?[num6(last?.a1||'0'),num6(last?.a2||'0')]:[]),num(g.amount),cell(tag(stateLabel(g))+(deducts.length?`<small class="od-muted">问题单待处理扣成 ${money(deducts.reduce((n,x)=>n+BigInt(x.confirmed.deductAmount),0n))}</small>`:'')),cell(g.batches.length?g.batches.map(p=>link(p.id,'payout-detail',p.id)).join('<br>'):'—'),cell(`<div class="od-actions">${link('查看详情','commission-detail',g.id)}${g.status==='调整待复核'?button('重核原单','payout-reconcile',g.batches.find(p=>request(p.id)?.status==='因调整暂停').id,'od-link'):g.role==='agent'&&g.remaining>0n&&!g.batches.some(p=>paid(p)<BigInt(p.amount))?button('生成月度结算','commission-generate',g.id,'od-link'):''}</div>`));
  });}
  function table(heads,rows,label){return ctx.table(heads,rows,label);}
  function ratePage(){
    const rates=(window.ERPModules?.team?.rateTable?.()||{salespeople:[],agents:[]});
    const rows=rates.salespeople.map(person=>row(cell(safe(person.name)),cell(person.id),cell(tag(person.status==='ENABLED'?'启用':'停用')),cell(`${safe(person.commission)}%`),cell(person.agent||'未关联'),cell(person.share==null?'不适用':`${safe(person.share)}%`),cell(person.profit==null?'不适用':`${safe(person.profit)}%`)));
    return titleBar('提成比例查询','按额外查询授权查看当前销售员／代理提成比例；不含工资、佣金金额或发放记录，不可审核、完结或付款。')+`<div class="od-work">${notice('本页仅展示当前比例配置，不因查询授权取得他人订单、全员工资或任何财务执行权限。历史订单仍使用各自建单快照，不按当前比例重算。')}<section class="od-panel">${rows.length?table(['销售员','档案 ID','状态','销售提成比例','所属代理','代理销售分配','公司利润分配'],rows,'当前提成比例'):empty('暂无比例资料','团队档案尚未建立或不可读取。')}</section></div>`;
  }
  function page(){
    if(state.role==='sales'&&!access().financePages)return ratePage();
    const role=state.page==='agent-commissions'?'agent':'sales',sales=role==='sales',label=roleLabel(role),v=state.filters[state.page],all=state.scene==='empty'?[]:groups().filter(g=>g.role===role);
    const result=all.filter(g=>matches(g.order+' '+(store.orders.find(o=>o.number===g.order)?.customer||''),g.person)&&(!v.month||g.month===v.month)&&(!v.payoutMonth||g.payoutMonth===v.payoutMonth)&&(!v.status||g.status===v.status));
    const deductCount=sales?result.filter(g=>problemDeducts(g).length>0).length:0;
    const stats=`<div class="od-stats">${stat(label+'合计',money(result.reduce((n,g)=>n+g.amount,0n)),'按原订单完结快照计提')}${stat(sales?'已随工资发放':'已发佣金',money(result.reduce((n,g)=>n+g.paid,0n)),'实际发放流水均可追溯')}${stat(sales?'待随工资发放':'待发佣金',money(result.reduce((n,g)=>n+g.remaining,0n)),'按月汇总、整单全额发放')}${stat(sales?'关联例外扣成（待处理）':'历史追回余额',sales?`${deductCount} 单`:money(result.reduce((n,g)=>n+g.recovery,0n)),sales?'默认公司承担损失，例外仅在问题单记录':'不因问题单自动重算或追回')}</div>`;
    const filters=filter(field('订单完结月份','month',v.month||'','type="month"')+field('计划发放月份','payoutMonth',v.payoutMonth||'','type="month"')+select('发放状态','status',[['','全部'],...['未归集','已归集待发放','已发放','已发放（含退回）','待补发','调整待复核','无需发放','发放差额待核对'].map(x=>[x,stateLabel({role,status:x})])],v.status));
    const heads=['订单 / '+(sales?'客户':'销售员'),sales?'销售员工':'代理','订单完结月份','计划发放日期',...(sales?[]:[['销售提成转分 A1（六位）'],['公司分配 A2（六位）']]),[sales?'销售提成金额':'代理佣金合计'],'发放状态',sales?'关联工资单':'佣金结算单','操作'];
    const content=result.length?list(heads,groupRows(result),label+'明细'):empty(all.length?'暂无符合条件的'+label:'尚未生成'+label,all.length?'调整单号、人员、月份或状态后重新查询。':'订单财务完结后自动计提，归完结月份、次月 15 日整单全额发放。',all.length?ctx.btn('重置筛选','reset'):button('前往订单列表','nav','list','od-primary'));
    return titleBar(label,sales?'按订单比例快照计提，核对逐单销售净提成及只读工资关联状态；不因问题订单损失自动扣减或追回。':'按订单比例快照计提，核对逐单代理转分 A1 与公司分配 A2 并独立月结；不因问题订单损失自动重算。',button(sales?'销售薪资':'代理发放','nav',sales?'payroll':'agent-payouts'))+`<div class="od-work">${stats}<div class="fn-commission-guide"><strong>${sales?'11 月完结订单的全部销售提成 → 12 月 15 日工资（基本工资＋提成）→ 整单全额发放':'11 月完结订单的全部代理佣金 → 12 月 15 日佣金结算 → 整单全额发放'}</strong><span>${sales?'默认问题订单损失由公司承担，不改写本页应得金额；例外扣成仅在独立“问题订单”记录待处理责任。':'默认问题订单损失由公司承担，代理佣金按原比例快照独立月结。'}</span></div><section class="od-panel">${filters}${content}</section></div>`;
  }
  function openDetail(id){
    const g=group(id),s=g&&completion(g.completion);if(!s)return;
    if(state.role==='sales'&&(g.role!=='sales'||g.personId!==state.currentSalesId))return;
    const sales=g.role==='sales',last=s.adjustments.at(-1)?.result||s,hasAdj=s.adjustments.length>0,hasAgent=Boolean(s.snapshot.agent),deducts=problemDeducts(g);
    const chips=`<span class="fn-ex-src-item"><span>完结月份</span><strong>${safe(g.month)}</strong></span><span class="fn-ex-src-item"><span>实际入账</span><strong>${safe((s.bookedAt||s.booked||'—').slice(0,10))} · ${s.bookSource==='auto'?'自动':'手动'}</strong></span><span class="fn-ex-src-item"><span>计划发放日</span><strong>${safe(g.payoutDate||F.payoutDate(g.month))}</strong></span>${g.batches.length?`<span class="fn-ex-src-item"><span>${sales?'关联工资单':'佣金结算单'}</span><strong>${safe(g.batches.map(p=>p.id).join('、'))}</strong></span>`:''}`;
    const summaryCard=`<section class="fn-po-card fn-cm-summary" aria-label="提成结果摘要"><header class="fn-ex-card-head"><div class="fn-ex-doc-meta"><strong class="fn-ex-doc-id">${safe(g.person)}</strong><span class="fn-po-count-badge">${sales?'销售员':'代理'}</span>${g.personId?`<span class="fn-cm-code">${safe(g.personId)}</span>`:''}${tag(stateLabel(g))}</div><div class="fn-ex-src-chips">${chips}</div></header><div class="fn-po-card-body fn-ex-summary-body"><div class="fn-ex-amount-grid"><div class="fn-ex-metric is-rem"><span>${roleLabel(g.role)}金额</span><strong>${money(g.amount)}</strong><small>按原订单比例快照计提</small></div><div class="fn-ex-metric"><span>${sales?'已随工资发放':'已发佣金净额'}</span><strong>${money(g.paid)}</strong><small>${g.recovered>0n?'含真实退回 '+money(-g.recovered):g.paid>0n?'实际发放流水净额':'尚未实际发放'}</small></div><div class="fn-ex-metric"><span>${sales?'待随工资发放':'待发佣金'}</span><strong>${money(g.remaining)}</strong><small>${g.status==='无需发放'?'利润未大于零，无需发放':g.status==='已发放（含退回）'?'原单已实付后发生退回，按退回记录核对':sales?'随次月 15 日工资整单发放':'代理佣金次月 15 日独立月结'}</small></div></div></div></section>`;
    const steps=[
      ['提成前利润',BigInt(last.profit)<=0n?'服务商人民币结算金额 − 全部成本（利润 ≤ 0，不计提）':'服务商人民币结算金额 − 全部成本 · 计提基数',money(last.profit),''],
      ['原销售提成 S',`提成前利润 × 销售比例 ${safe(s.snapshot.sales)}%（保留六位中间值）`,money6(last.originalSales),''],
      ['代理转分 A1',hasAgent?`原销售提成 S × 代理销售分配 ${safe(s.snapshot.agentSales)}%（销售内部转分 · 六位）`:'无代理 · 不适用',hasAgent?`− ${money6(last.a1)}`:money6(last.a1),'is-sub'],
      ['公司承担 A2',hasAgent?`提成前利润 × 代理公司分配 ${safe(s.snapshot.agentCompany)}%（公司额外承担 · 六位）`:'无代理 · 不适用',money6(last.a2),'is-sub']
    ];
    const formulaCard=`<section class="fn-po-card" aria-label="计算推导与比例快照"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>计算推导与比例快照</h3><p>${safe(s.snapshot.basis)} · 快照时间 ${safe(s.snapshot.time||s.booked)}</p></div></div><span class="fn-po-count-badge">${hasAdj?'含历史调整记录':'中间六位 · 最终两位'}</span></header><div class="fn-po-card-body fn-cm-calc-body"><div class="fn-cm-steps">${steps.map(([name,expr,val,cls])=>`<div class="fn-cm-step ${cls}"><div><strong>${name}</strong><small>${expr}</small></div><span>${val}</span></div>`).join('')}</div><div class="fn-cm-outcomes"><div class="fn-cm-outcome${sales?' is-active':''}"><span>销售应得 round2(S − A1)</span><strong>${money(last.sales)}</strong><small>销售比例 ${safe(s.snapshot.sales)}%${hasAgent?' · 扣除转分 A1':''}</small></div><div class="fn-cm-outcome${!sales?' is-active':''}"><span>代理应得 round2(A1 + A2)</span><strong>${money(last.agent)}</strong><small>${hasAgent?`销售分配 ${safe(s.snapshot.agentSales)}% / 公司分配 ${safe(s.snapshot.agentCompany)}%`:'无代理'}</small></div><div class="fn-cm-outcome"><span>公司最终利润</span><strong>${money(last.final)}</strong><small>提成前利润 − 销售应得 − 代理应得</small></div></div></div></section>`;
    const entriesCard=`<section class="fn-po-card" aria-label="原计提与历史记录"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>原计提与历史记录</h3><p>保留原始计提与真实历史记录，不因问题单自动重算</p></div></div><span class="fn-po-count-badge">${g.entries.length} 条</span></header><div class="fn-cm-table-body">${table(['来源','说明',['金额']],g.entries.map(e=>row(cell(safe(e.adjustment||'原始计提')),cell(safe(e.adjustment?s.adjustments.find(a=>a.id===e.adjustment)?.reason||'历史调整':'完结时确认')),num(e.amount))).join(''),'计提记录')}</div></section>`;
    const payHistoryHtml=paymentHistory(g,true);
    const historyCard=`<section class="fn-po-card" aria-label="已发与历史退回记录"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>实际发放记录</h3><p>实际支付与真实历史流水按本单提成部分只读留存</p></div></div></header><div class="${payHistoryHtml.includes('<table')?'fn-cm-table-body':'fn-po-card-body'}">${payHistoryHtml}</div></section>`;
    const problemNoteCard=deducts.length?`<section class="fn-po-card fn-po-change-card" aria-label="关联问题单例外扣成"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3>关联问题单例外扣成（待处理）</h3><p>仅表示独立问题单记录的责任归属，未改写本单原应得或原工资</p></div></div><span class="fn-po-count-badge">${deducts.length} 条</span></header><div class="fn-cm-table-body">${table(['问题单','需扣金额（CNY）','状态','原因依据'],deducts.map(po=>row(cell(button(po.id,'commission-problem',po.id,'od-link')),num(po.confirmed.deductAmount),cell(tag('待处理')),cell(safe(po.confirmed.deductReason)))).join(''),'关联问题单例外扣成')}</div></section>`:'';
    show('commission-detail',roleLabel(g.role)+'计算 · '+g.order,`<div class="fn-ex-layout">${summaryCard}${formulaCard}${entriesCard}${historyCard}${problemNoteCard}</div>`,button('查看订单完结记录','commission-order',s.orderId),{id});
    const cancelBtn=dialog.querySelector('.od-dialog-footer [data-od="modal-close"]');if(cancelBtn)cancelBtn.textContent='关闭';
  }
  function paymentHistory(g,compact=false){
    const ids=new Set(g.entries.map(e=>e.id)),ownOnly=state.role==='sales';
    const history=[];
    const correctionNotes=[];
    for(const l of f.ledger){
      const matched=(l.allocations||[]).filter(a=>ids.has(a.entry));
      if(!matched.length)continue;
      if(l.correction)continue;
      const replacement=l.correctedBy?f.ledger.find(x=>x.id===l.correctedBy):null;
      for(const a of matched){
        const isRefund=Boolean(l.refundOf);
        history.push({
          id:replacement?replacement.id:l.id,
          originalId:l.id,
          corrected:Boolean(replacement),
          time:(l.time||'').replace('T',' '),
          amount:a.amount,
          proof:l.proof,
          type:isRefund?'真实退回':'本期实际发放',
          isRefund
        });
      }
      if(replacement&&!ownOnly){
        correctionNotes.push(`原实付流水 ${l.id} 已更正记账账户至 ${replacement.accountSnapshot?.title||replacement.account}（${replacement.id}），无新增银行收付，未重复分配或退回订单提成。`);
      }
    }
    if(history.length){
      const tbl=table(ownOnly?['时间','类型',['净发放金额'],'凭证']:['记录','时间','类型',['净发放金额'],'凭证'],history.map(l=>ownOnly
        ?row(cell(safe(l.time)),cell(tag(l.type)),cell(`<span class="od-number ${l.isRefund?'fn-neg-amount':''}" style="display:block">${money(l.amount)}</span>`),cell(safe(l.proof||'—')))
        :row(cell(link(l.id,'ledger-detail',l.id)+(l.corrected?`<small>原流水 ${safe(l.originalId)} · 已更正账户</small>`:'')),cell(safe(l.time)),cell(tag(l.type)),cell(`<span class="od-number ${l.isRefund?'fn-neg-amount':''}" style="display:block">${money(l.amount)}</span>`),cell(safe(l.proof||'—')))
      ).join(''),'提成支付历史');
      const corrNote=correctionNotes.length?`<p class="fn-cm-corr-note">${safe(correctionNotes.join(' '))}</p>`:'';
      return tbl+corrNote;
    }
    if(g.amount===0n){
      return compact?'<div class="fn-cm-empty"><strong>零提成无需发放</strong><span>本单销售提成为 CNY 0.00（无需发放），已作为订单来源关联留痕，不产生支付分配或资金流水。</span></div>':empty('零提成无需发放','本单销售提成为 CNY 0.00（无需发放），已关联留痕，不产生支付分配或资金流水。');
    }
    return compact?'<div class="fn-cm-empty"><strong>尚未实际发放</strong><span>归集及复核不代表公司已经付款；实际支付后将在此展示发放流水与凭证。</span></div>':empty('尚未实际发放','归集及复核不代表公司已经付款。');
  }
  function payrollFailureAlerts(){
    const failures=Object.values(f.payrollFailures||{});
    if(!failures.length)return '';
    const profiles=teamProfiles();
    const cards=[];
    for(const item of failures){
      const live=F.planMonthlyPayroll(store,item.payoutMonth,profiles);
      if(!live.hasMissing){delete f.payrollFailures[item.payoutMonth];continue;}
      const nonUnbookedBlocked=live.blocked.filter(b=>b.code!=='unbooked_orders');
      const actionCount=live.ready.length+(live.zeroReady?.length||0);
      const canManual=access().finance&&actionCount>0;
      const badgeLabel=live.unbookedOrders.length?'待入账阻断':live.existing.length||item.generated?.length?'部分成功':'生成失败';
      const unbookedHtml=live.unbookedOrders.length?`<div class="fn-payroll-alert-block"><strong>上月（${safe(live.completionMonth)}）尚未完成入账的订单（${live.unbookedOrders.length} 笔）</strong><ul class="fn-payroll-alert-list">${live.unbookedOrders.map(o=>`<li><span><strong>${safe(o.number)}</strong> · ${safe(o.salesperson)}（${safe(o.salesId)}）· ${o.failed?'入账失败待重试':'待入账'}（完结 ${safe((o.closedAt||'').slice(0,10))}，计划入账 ${safe((o.plannedBookAt||'').slice(0,10))}）</span>${access().finance?link('前往订单入账','commission-order',o.orderId):''}</li>`).join('')}</ul></div>`:'';
      const blockedHtml=nonUnbookedBlocked.length?`<div class="fn-payroll-alert-block"><strong>无法生成工资的销售员（${nonUnbookedBlocked.length} 人）</strong><ul class="fn-payroll-alert-list">${nonUnbookedBlocked.map(b=>`<li><span><strong>${safe(b.name)}</strong>（${safe(b.salesId)}）— ${safe(b.reason)}</span>${access().finance&&b.missingBaseSalary?link('前往销售档案配置','payroll-goto-team',b.salesId):''}</li>`).join('')}</ul></div>`:'';
      const readyHtml=live.ready.length?`<div class="fn-payroll-alert-block is-ready"><strong>当前可手动补生成（${live.ready.length} 人）</strong><p>${live.ready.map(x=>`${safe(x.name)}（${safe(x.salesId)}：基本工资 ${money(x.baseSalary)}＋提成 ${money(x.commissionTotal)}＝<strong>${money(x.amount)}</strong>）`).join('；')}</p></div>`:'';
      const zeroReadyHtml=live.zeroReady?.length?`<div class="fn-payroll-alert-block"><strong>待留存零应发月份记录（${live.zeroReady.length} 人 · 无需发放，原型建议）</strong><p>${live.zeroReady.map(x=>`${safe(x.name)}（${safe(x.salesId)}：基本工资 CNY 0.00，无正提成，不发起复核或付款）`).join('；')}</p></div>`:'';
      const hintHtml=!actionCount?`<p class="fn-payroll-alert-hint">请先完成上述未入账订单或补齐销售员基本工资配置后，再回到本页执行手动补生成。</p>`:'';
      cards.push(`<section class="fn-payroll-alert" role="alert" aria-label="月度工资生成异常提醒"><header class="fn-payroll-alert-head"><div class="fn-payroll-alert-title"><span class="od-badge od-rejected">${safe(badgeLabel)}</span><div><h3>${safe(item.payoutMonth)} 发放月工资生成异常（归属 ${safe(live.completionMonth)} 完结订单）</h3><small>计划发放日 ${safe(live.payoutDate)} · 最近执行 ${safe(item.updatedAt||'—')} · ${safe(item.actor||'月度工资自动任务')}</small></div></div><div class="od-actions">${canManual?button('手动生成工资','payroll-manual-open',item.payoutMonth,'od-primary'):(!access().finance&&actionCount?`<span class="od-muted">仅财务／管理员可执行手动补生成</span>`:'')}</div></header><div class="fn-payroll-alert-body"><p class="fn-payroll-alert-reason">${safe(item.error)}</p><div class="fn-payroll-alert-counts"><span>已有／成功：<strong>${live.existing.length}</strong> 份（保留不覆盖）</span><span>待补生成：<strong>${live.ready.length}</strong> 人</span>${live.zeroReady?.length?`<span>待留存零应发：<strong>${live.zeroReady.length}</strong> 人</span>`:''}<span>暂无法生成：<strong>${live.blocked.length}</strong> 人</span></div>${unbookedHtml}${blockedHtml}${readyHtml}${zeroReadyHtml}${hintHtml}</div></section>`);
    }
    return cards.join('');
  }
  function latestRunBanner(){
    const last=(f.payrollRuns||[])[0];
    if(!last||f.payrollFailures?.[last.payoutMonth])return '';
    const srcLabel=last.source==='manual'?'手动补生成':'月度自动任务';
    const zeroCount=(last.zeroRecorded||[]).length;
    const resultText=last.status==='noop'
      ?`重复执行未新建工资单（跳过已有 ${last.existing.length} 份，未重复计入基本工资或提成）`
      :`本次新建 ${last.generated.length} 份应付工资单${zeroCount?`、${zeroCount} 份零应发留痕（无需发放）`:''}，跳过已有 ${last.existing.length} 份；生成本身未扣减公司账户余额`;
    return `<div class="fn-payroll-run-banner" role="status"><strong>最近工资生成记录（${safe(last.payoutMonth)} · ${safe(srcLabel)}）</strong><span>${safe(last.time)} · ${safe(last.actor)}：${safe(resultText)}</span></div>`;
  }
  function payoutsPage(){
    if(ctx.getDetail())return payoutDetail();
    const role=state.page==='payroll'?'sales':'agent',sales=role==='sales',ownOnly=sales&&state.role==='sales';
    const all=state.scene==='empty'?[]:f.payouts.filter(p=>p.role===role&&p.state!=='已撤销'&&(!ownOnly||(p.personId&&p.personId===state.currentSalesId))),v=state.filters[state.page];
    const filtered=all.filter(p=>matches(p.id+' '+(p.personId||''),p.person)&&(!v.status||payoutStatus(p)===v.status)&&(!v.payoutMonth||(p.payoutMonth||F.moveMonth(p.month))===v.payoutMonth));
    const rows=filtered.map(p=>{
      const st=F.payoutState(f,p);
      const sourceLabel=p.kind==='supplement'?'差额补发':st.isZero?(p.generationSource==='manual'?'手动补生成 · 零应发留痕':'自动任务生成 · 零应发留痕'):p.generationSource==='manual'?'手动补生成':'自动任务生成';
      const pMonth=p.payoutMonth||F.moveMonth(p.month);
      const statusCell=tag(st.status)+(st.hasPaid&&st.realRefunded>0n?`<small class="od-muted">净发放 ${money(st.netPaid)}</small>`:'');
      return row(
        cell(link(p.id,'payout-detail',p.id)+`<small>${sales?sourceLabel:(p.kind==='supplement'?'差额补发':'月度全额发放')}</small>`),
        cell(`${safe(p.person)}${p.personId?`<small>${safe(p.personId)}</small>`:''}`),
        cell(`${safe(pMonth)}<small>完结 ${safe(p.month)}</small>`),
        cell(p.payoutDate||F.payoutDate(p.month)),
        ...(sales?[num(p.baseSalary||'0'),num(p.commissionTotal||'0')]:[]),
        num(p.amount),
        cell(statusCell),
        cell(link('查看明细','payout-detail',p.id))
      );
    });
    const body=all.length?list([sales?'工资单':'佣金结算单',sales?'销售员':'代理','归属月份','计划发放日期',...(sales?[['基本工资'],['订单销售提成']]:[]),['整单应发'],'状态','操作'],rows,'月度发放单'):empty(ownOnly?'暂无本人工资单':sales?'暂无销售工资单':'暂无代理佣金结算单',ownOnly?'当前仅展示本人范围工资及回执；不展示他人或全员工资。':sales?'销售工资单按完结月份归入次月 15 日整单全额发放。':'上月完结订单的代理佣金可按代理汇总生成月度结算单。',ownOnly?'':sales?button('查看销售提成','nav','sales-commissions'):button('生成月度佣金结算','generate','agent','od-primary'));
    const topActions=ownOnly?'':(sales?'':button('生成月度佣金结算','generate','agent','od-primary'))+button('查看'+roleLabel(role),'nav',sales?'sales-commissions':'agent-commissions');
    const alertsHtml=sales&&!ownOnly&&state.scene!=='empty'?payrollFailureAlerts()+latestRunBanner():'';
    const extraFilters=field('发放月份','payoutMonth',v.payoutMonth||'','type="month"')+select('单据状态','status',[['','全部'],...['待申请','待复核','待付款','已驳回','调整待复核','结果待核对','已发放','已发放（含退回）','无需发放'].map(x=>[x,x])],v.status);
    return titleBar(ownOnly?'销售薪资（本人只读）':sales?'销售薪资':'代理发放',ownOnly?'仅查看本人工资构成、订单提成来源及发放回执；不扩大到全员工资或财务操作。':sales?'查看与核对销售工资单（基本工资＋上月完结订单销售提成），复核通过后于次月 15 日整单全额发放。':'上月完结订单佣金按代理汇总、次月 15 日整单全额发放。',topActions)+`<div class="od-work">${notice(ownOnly?`当前以销售角色只读查看本人（${safe(state.currentSalesName||'当前绑定销售')} · ${safe(state.currentSalesId||'未绑定')}）工资单及发放回执，不包含其他销售工资。`:'归完结月份、次月 15 日整单全额发放：11 月完结订单归入 12 月 15 日发放，12 月完结订单归入次年 1 月 15 日发放。已生成单据继续原单核对及支付，不提供普通撤销、释放来源或重建。')}${alertsHtml}<section class="od-panel">${filter(extraFilters)}${body}</section></div>`;
  }
  function ownerEventSummary(p,ev){
    const orders=p.entries?.length?`（来源订单：${p.entries.map(e=>e.order).join('、')}）`:'';
    return ev.kind==='payment'
      ?`工资单 ${p.id} 整单实际发放${orders}`
      :`工资单 ${p.id} 真实 CNY 退回（冲减已发净额）`;
  }
  function ownerLogSummary(p,l,cf,planDate){
    const kind=l.eventType||'';
    const act=String(l.action||'');
    const orders=p.entries?.length?`（来源订单：${p.entries.map(e=>e.order).join('、')}）`:'（本期无归属完结订单）';
    if(kind==='generate'||kind==='zero-generate'||/生成|归属/.test(act)){
      return `工资单 ${p.id}：基本工资 ${money(p.baseSalary||'0')}＋${p.month} 完结订单提成 ${money(p.commissionTotal||'0')}${orders}；${BigInt(p.amount||'0')===0n?'本期应发 CNY 0.00，无需发放':'整单应发 '+money(p.amount)+'，计划 '+planDate+' 发放'}`;
    }
    if(kind==='payment'||/实际整单发放/.test(act)){
      const amt=l.amount!=null?l.amount:p.amount;
      const prf=l.proof||cf.payments[0]?.proof||'';
      return `工资单 ${p.id} 已整单实际发放 ${money(amt)}${prf?` · 本人回执：${prf}`:''}`;
    }
    if(kind==='refund'||/退回/.test(act)){
      const matched=l.ledgerId?cf.refunds.find(x=>x.id===l.ledgerId):null;
      const amt=l.amount!=null?l.amount:(matched?(-BigInt(matched.amount)).toString():null);
      const prf=l.proof||matched?.proof||'';
      return `工资单 ${p.id} 发生真实退回${amt!=null?' '+money(amt):''}${prf?` · 退回回执：${prf}`:''}`;
    }
    if(kind==='review-approve'||/复核通过/.test(act)){
      return `工资单 ${p.id} 复核通过，计划 ${planDate} 整单全额发放`;
    }
    if(kind==='review-reject'||/驳回/.test(act)){
      return `工资单 ${p.id} 复核未通过，待财务重新核对`;
    }
    if(kind==='recipient'||kind==='request'||/收款资料/.test(act)){
      const rec=l.recipient||p.recipient;
      return `已核对本人收款资料${rec?`（${rec.holder} · ${rec.bank} · ${rec.number}）`:''}${/复核/.test(act)?'并提交发放复核':''}`;
    }
    if(kind==='adjust-pause'||kind==='reconcile'||/调整|重核/.test(act)){
      return `工资单 ${p.id} 订单差额核对处理，保留原实付记录`;
    }
    return `工资单 ${p.id}：${act||'业务状态更新'}`;
  }
  function payoutDetail(){
    const p=payout(ctx.getDetail().id);
    if(!p||(state.role==='sales'&&(p.role!=='sales'||!state.currentSalesId||p.personId!==state.currentSalesId)))return empty('无此工资单的访问权限','销售角色仅可只读查看本人工资及发放回执。');
    const st=F.payoutState(f,p),cf=st.cashflow;
    const sales=p.role==='sales',ownOnly=state.role==='sales';
    const visibleLogs=(p.history||[]).filter(l=>!ownOnly||(!l.internalAccounting&&l.eventType!=='correct-account'&&!/记账账户更正/.test(String(l.action||''))));
    const related=groups().filter(g=>p.entries.some(e=>e.completion===g.completion)&&g.role===p.role);
    const planDate=p.payoutDate||F.payoutDate(p.month),pMonth=p.payoutMonth||F.moveMonth(p.month);
    const headerActions=st.isZero
      ?''
      :button('查看整单发放记录','payment-records',p.id)+(ownOnly?'':(!st.locked?button('核对收款资料','recipient',p.id):'')+(st.paused?button('撤回复核／重核原单','payout-reconcile',p.id,'',st.unresolved):''));
    const baseNote=p.kind==='supplement'
      ?'差额补发不重复基本工资'
      :p.baseSalarySnapshot
        ?`生成时读取档案 ${p.baseSalarySnapshot.salesId} V${p.baseSalarySnapshot.profileVersion} · 后续改档不覆盖`
        :'生成时已冻结基本工资快照 · 后续改档不覆盖';
    const zeroEntryCount=p.entries.filter(e=>BigInt(e.amount||'0')===0n).length;
    const commissionSub=p.entries.length
      ?`${p.month} 完结已入账订单（${p.entries.length} 笔${zeroEntryCount?`，含零提成 ${zeroEntryCount} 笔`:''}）`
      :`${p.month} 无归属完结订单`;
    const sourceText=sales?(p.generationSource==='manual'?'任务失败后手动补生成':'月度自动任务生成'):'代理佣金独立月结';
    const netPaidDisplay=st.realRefunded>0n?`${money(st.netPaid)}（原实付 ${money(st.realPaid)}，真实退回 ${money(-st.realRefunded)}）`:money(st.netPaid);
    const recSnap=st.recipientSnapshot;
    const recSuffix=st.hasPaid?'（实付快照只读）':st.isZero?'':st.unresolved?'（结果待核对已锁定）':'';
    const recPlaceholder=st.isZero?'无需维护':'待核对';
    const reviewDisplay=ownOnly&&st.status==='已驳回'?'已驳回（待财务重新核对）':st.reviewLabel;
    const detailMeta=sales?[
      ['销售员',`${p.person}${p.personId?' · '+p.personId:''}`],
      ['归属订单完结月份',p.month],
      ['发放月份 / 计划发放日',`${pMonth} / ${planDate}`],
      ['生成来源',sourceText],
      ['生成时间',p.time||'—'],
      ['生成操作人 / 任务',`${p.generatedBy||'月度工资自动任务'}${p.generatedRole?`（${p.generatedRole}）`:''}`],
      ['复核与审批状态',reviewDisplay],
      ['发放状态',st.status],
      ['已发净额（回查）',st.isZero?'CNY 0.00（无需发放）':netPaidDisplay],
      ['收款户名'+recSuffix,recSnap?.holder||recPlaceholder],
      ['开户银行'+recSuffix,recSnap?.bank||recPlaceholder],
      ['收款账号'+recSuffix,recSnap?.number||recPlaceholder]
    ]:[
      ['整单应发',money(p.amount)],
      ['计划发放日期',planDate+'（归 '+p.month+' 完结）'],
      ['复核与审批状态',reviewDisplay],
      ['发放状态',st.status],
      ['已发净额（回查）',netPaidDisplay],
      ['收款户名'+recSuffix,recSnap?.holder||recPlaceholder],
      ['开户银行'+recSuffix,recSnap?.bank||recPlaceholder],
      ['收款账号'+recSuffix,recSnap?.number||recPlaceholder]
    ];
    const topNotice=st.isZero
      ?notice(p.proposalNote||'原型建议（待确认）：本期整单应发 CNY 0.00（无需发放），已留存当月配置快照与来源；重跑旧月或后续修改基本工资不覆盖，不发起复核／付款，不产生流水。')
      :st.paused
        ?notice('原订单已有差额，暂停发放。重核原单后重新复核；多付先处理真实退回。')
        :(!ownOnly&&st.locked?notice(st.lockReason):'');
    const receiptBody=st.isZero
      ?empty('本期无需发放','基本工资为 CNY 0.00 且无正销售提成，不发起复核或付款，不产生资金流水。')
      :cf.realEvents.length
        ?(ownOnly
          ?table(['类型','实际发生时间',['净发放金额'],'发放回执','业务说明'],cf.realEvents.map(ev=>row(cell(tag(ev.label)),cell(safe((ev.time||'').replace('T',' '))),cell(`<span class="od-number ${ev.kind==='refund'?'fn-neg-amount':''}" style="display:block">${money(ev.netDelta)}</span>`),cell(safe(ev.proof||'—')),cell(`<span class="od-wrap">${safe(ownerEventSummary(p,ev))}</span>`))).join(''),'本人工资发放与退回回执')
          :table(['流水号','类型','公司账户','实际发生时间',['净发放影响'],'发放回执','备注'],cf.realEvents.map(ev=>row(cell(link(ev.effectiveLedgerId||ev.id,'ledger-detail',ev.effectiveLedgerId||ev.id)+(ev.corrected?`<small>原流水 ${safe(ev.id)} · 已更正记账账户</small>`:ev.refundOf?`<small>关联原流水 ${safe(ev.refundOf)}</small>`:'')),cell(tag(ev.label)),cell(safe(ev.accountTitle||'—')+(ev.corrected?`<small>原账户 ${safe(ev.originalAccountTitle)}</small>`:'')),cell(safe((ev.time||'').replace('T',' '))),cell(`<span class="od-number ${ev.kind==='refund'?'fn-neg-amount':''}" style="display:block">${money(ev.netDelta)}</span>`),cell(safe(ev.proof||'—')),cell(`<span class="od-wrap">${safe(ev.note||'—')}</span>`))).join(''),'整单实际发放与真实退回记录'))
        :empty('尚未实际发放','工资单生成、收款资料核对与复核通过均不产生资金支出；实际支付后将在此展示发放回执。');
    const receiptPanel=panel('整单发放与回执记录',receiptBody);
    const correctionPanel=!ownOnly&&cf.correctionChain.length
      ?panel('内部记账账户更正链（无新增银行收付）',`<div class="od-panel-body">${notice(`以下原流水与正反向更正记录仅用于更正内部记账账户，不构成真实退回或二次发放；实际发放仍为 1 笔（${money(cf.realPaid)}），净发放 ${money(cf.netPaid)}。`)}</div>${ledgerTable(cf.correctionChain)}`)
      :'';
    const orderLinesPanel=panel(sales?'工资中的订单提成明细':'代理佣金订单明细',p.entries.length
      ?table(['来源订单','完结月份','实际入账日期',[sales?'销售提成':'代理佣金'],'计提／状态来源'],p.entries.map(e=>{
        const comp=completion(e.completion),bookedDay=(e.bookedAt||comp?.bookedAt||comp?.booked||'—').slice(0,10);
        const isZeroEntry=BigInt(e.amount||'0')===0n;
        const originText=e.adjustment||(isZeroEntry?'零／亏损订单计提 0（无需发放，已关联留痕）':'订单入账计提');
        return row(cell(link(e.order,'commission-detail',e.completion+':'+e.role)),cell(e.month),cell(safe(bookedDay)),num(e.amount),cell(safe(originText)+(e.role==='agent'?`<small>A1 ${money6(e.a1||'0')} / A2 ${money6(e.a2||'0')}</small>`:'')));
      }).join(''),'全部订单明细')
      :empty('本期无归属完结订单',st.isZero?'上月无归属完结订单且基本工资为 CNY 0.00，已留存无需发放记录。':'上月无归属完结订单，本单仅包含生成时读取的已保存基本工资快照。'));
    return titleBar(p.id,`${p.person} · ${pMonth} 发放（计划 ${planDate}）· 归属 ${p.month} 完结订单`,headerActions)+`<div class="od-work">${topNotice}${panel(sales?'工资构成与收款资料':'佣金结算与收款资料',`<div class="od-panel-body">${sales?`<div class="fn-commission-metrics">${stat('基本工资（生成快照）',money(p.baseSalary||'0'),baseNote)}${stat('上月订单销售提成',money(p.commissionTotal||'0'),commissionSub)}${stat('工资整单应发',money(p.amount),st.isZero?'本期应发 CNY 0.00 · 无需发放（原型建议留痕）':'基本工资＋销售提成 · 次月 15 日全额发放')}</div>`:''}${metadata(detailMeta)}</div>`)}${orderLinesPanel}${receiptPanel}${correctionPanel}${related.map(g=>panel(g.order+' · 订单提成回写记录',paymentHistory(g))).join('')}${panel('单据操作记录',table(['时间','操作人 / 来源','操作','结果 / 说明'],visibleLogs.map(l=>row(cell(safe(l.time)),cell(safe(l.actor?`${l.actor}${l.role?`（${l.role}）`:''}`:p.generatedBy||'系统任务')),cell(safe(l.action)),cell(`<span class="od-wrap">${safe(ownOnly?ownerLogSummary(p,l,cf,planDate):(l.reason||'按来源生成'))}</span>`))).join(''),'发放操作历史'))}${!ownOnly&&!st.isZero&&!st.hasPaid?button(sales?'前往付款管理 · 员工薪资':'前往付款管理 · 代理佣金','payout-payments',p.id,'od-primary'):''}</div>`;
  }
  function openManualPayroll(payoutMonth){
    if(!access().finance)return;
    const plan=F.planMonthlyPayroll(store,payoutMonth,teamProfiles());
    const readyTotal=plan.ready.reduce((n,x)=>n+BigInt(x.amount),0n);
    const totalToProcess=plan.ready.length+(plan.zeroReady?.length||0);
    const readyHtml=plan.ready.length
      ?`<div class="fn-payroll-confirm-section"><h3>待补生成应付工资单（${plan.ready.length} 人 · 预计合计 ${money(readyTotal)}）</h3>${table(['销售员',['已保存基本工资'],['上月已入账提成'],'订单数',['预计整单应发']],plan.ready.map(x=>row(cell(`${safe(x.name)}<small>${safe(x.salesId)} · 档案 V${x.profileVersion}</small>`),num(x.baseSalary),num(x.commissionTotal),cell(`${x.orderCount} 笔`),num(x.amount))).join(''),'待补生成销售员')}</div>`
      :(plan.zeroReady?.length?'':`<div class="fn-payroll-confirm-section">${notice('当前没有符合补生成条件的缺失销售员，请先处理下方受阻项。')}</div>`);
    const blockedNonUnbooked=plan.blocked.filter(b=>b.code!=='unbooked_orders');
    const unbookedHtml=plan.unbookedOrders.length
      ?`<div class="fn-payroll-confirm-section"><h3>上月未完成入账订单（${plan.unbookedOrders.length} 笔 · 阻断生成）</h3>${table(['订单号','销售员','完结时间','入账状态'],plan.unbookedOrders.map(o=>row(cell(safe(o.number)),cell(`${safe(o.salesperson)}<small>${safe(o.salesId)}</small>`),cell(safe(o.closedAt)),cell(tag(o.failed?'入账失败待重试':'待入账')))).join(''),'未完成入账订单')}</div>`
      :'';
    const blockedHtml=blockedNonUnbooked.length
      ?`<div class="fn-payroll-confirm-section"><h3>无法生成人员及原因（${blockedNonUnbooked.length} 人）</h3>${table(['销售员','无法生成原因'],blockedNonUnbooked.map(b=>row(cell(`${safe(b.name)}<small>${safe(b.salesId)}</small>`),cell(`<span class="od-wrap">${safe(b.reason)}</span>`))).join(''),'无法生成销售员')}</div>`
      :'';
    const existingHtml=plan.existing.length
      ?`<div class="fn-payroll-confirm-section"><h3>已有月份记录（跳过不覆盖 · ${plan.existing.length} 份）</h3><p class="fn-payroll-confirm-note">以下单据／零应发留痕已存在，本次手动补生成不会重新生成、不会覆盖基本工资或提成快照，也不会重复归集提成：</p>${table(['已有记录','销售员',['基本工资'],['订单提成'],['整单应发'],'状态'],plan.existing.map(x=>row(cell(safe(x.payoutId)),cell(`${safe(x.name)}<small>${safe(x.salesId)}</small>`),num(x.baseSalary),num(x.commissionTotal),num(x.amount),cell(tag(x.status||'已有')))).join(''),'已有工资单')}</div>`
      :'';
    const zeroHtml=plan.zeroReady?.length
      ?`<div class="fn-payroll-confirm-section"><h3>待留存零应发月份记录（无需发放 · 原型建议 · ${plan.zeroReady.length} 人）</h3><p class="fn-payroll-confirm-note">基本工资显式配置为 0 且上月无正提成，本次将留存当月已处理快照（标明「无需发放」），不发起复核或付款，不产生流水；后续修改基本工资不影响已处理旧月：</p>${table(['销售员',['已保存基本工资'],['上月已入账提成'],'订单数','处理方式'],plan.zeroReady.map(x=>row(cell(`${safe(x.name)}<small>${safe(x.salesId)} · 档案 V${x.profileVersion}</small>`),num(x.baseSalary),num(x.commissionTotal),cell(`${x.orderCount} 笔`),cell(tag('无需发放')))).join(''),'零应发留痕')}</div>`
      :'';
    const headerSummary=`<div class="fn-payroll-confirm-meta"><span><strong>发放月份：</strong>${safe(plan.payoutMonth)}</span><span><strong>对应订单完结月份：</strong>${safe(plan.completionMonth)}</span><span><strong>计划发放日期：</strong>${safe(plan.payoutDate)}</span></div>`;
    show('payroll-manual',`手动生成销售工资 · ${payoutMonth}`,headerSummary+notice('复用正常月度生成规则：读取团队销售档案当前已保存的基本工资（不含未保存草稿）并汇总上月完结且已入账的全部销售净提成。仅补生成缺失记录，不自动付款、不扣减公司账户余额。')+readyHtml+zeroHtml+unbookedHtml+blockedHtml+existingHtml+form(''),button(totalToProcess?`确认补生成缺失记录（${totalToProcess} 份）`:'暂无可补生成记录','save-payroll-manual',payoutMonth,'od-primary',!totalToProcess),{payoutMonth});
  }
  function finishDemoRun(message){
    render();
    const ws=document.getElementById('main-content');if(ws)ws.scrollTop=0;
    ctx.toast(message);
  }
  function runDemoPayroll(){
    if(!access().finance)return;
    let payoutMonth=state.payrollDemoMonth||'2026-12';
    const scenario=state.payrollDemoScenario||'normal';
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(payoutMonth)){ctx.toast('请选择有效的演示发放月份（YYYY-MM）。');return;}
    const stamp=time();
    if(scenario==='unbooked-orders'){
      if(!F.unbookedOrdersForMonth(store,F.moveMonth(payoutMonth,-1)).length&&F.unbookedOrdersForMonth(store,'2026-12').length){
        payoutMonth='2027-01';state.payrollDemoMonth='2027-01';
      }
      const run=F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'auto',actor:'月度工资自动任务（演示）',role:'系统任务',time:stamp});
      finishDemoRun(run.unbookedOrders.length?`已模拟 ${payoutMonth} 工资生成被未入账订单阻断（${run.unbookedOrders.length} 笔待入账，未将未计提金额当作 0）。`:`${payoutMonth} 对应上月订单已全部入账，本次执行结果：新建 ${run.generated.length} 份。`);
      return;
    }
    if(scenario==='missing-base'){
      const currentPlan=F.planMonthlyPayroll(store,payoutMonth,teamProfiles());
      const alreadyMissing=currentPlan.blocked.some(b=>b.missingBaseSalary);
      if(!alreadyMissing){
        const candidate=currentPlan.ready.find(x=>x.salesId==='SP-004')||currentPlan.ready[0]||teamProfiles().find(p=>p.status==='ENABLED'&&!currentPlan.existing.some(e=>e.salesId===p.id));
        if(candidate&&window.ERPModules?.team?.demoSetBaseSalary){
          window.ERPModules.team.demoSetBaseSalary(candidate.salesId||candidate.id,'',stamp);
        }
      }
      const run=F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'auto',actor:'月度工资自动任务（演示）',role:'系统任务',time:stamp});
      const missingNames=run.failed.filter(x=>x.missingBaseSalary).map(x=>`${x.name}（${x.salesId}）`).join('、');
      finishDemoRun(missingNames?`已演示基本工资未配置拦截：${missingNames} 未配置基本工资（未自动补零）；其余符合条件人员已生成 ${run.generated.length} 份。`:`本次执行新建 ${run.generated.length} 份，未检测到未配置基本工资的待生成人员。`);
      return;
    }
    if(scenario==='task-failure'){
      const currentPlan=F.planMonthlyPayroll(store,payoutMonth,teamProfiles());
      if(!currentPlan.hasMissing){ctx.toast(`${payoutMonth} 已无缺失工资单，可切换其他月份（如 2026-11）演练任务失败。`);return;}
      F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'auto',actor:'月度工资自动任务（演示）',role:'系统任务',time:stamp,simulateMode:'task-failure'});
      finishDemoRun(`已模拟 ${payoutMonth} 月度工资任务执行失败：未新建工资单，请在页面异常提示区点击「手动生成工资」补齐。`);
      return;
    }
    if(scenario==='partial-failure'){
      const currentPlan=F.planMonthlyPayroll(store,payoutMonth,teamProfiles());
      if(!currentPlan.ready.length){ctx.toast(`${payoutMonth} 当前没有待生成人员可演示部分成功，可切换其他月份（如 2026-11）。`);return;}
      const run=F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'auto',actor:'月度工资自动任务（演示）',role:'系统任务',time:stamp,simulateMode:'partial-failure'});
      finishDemoRun(`已模拟 ${payoutMonth} 部分成功：成功生成 ${run.generated.length} 份，失败 ${run.failed.length} 人；已成功单据已保留，可手动补生成剩余人员。`);
      return;
    }
    if(scenario==='repeat-run'){
      const before=f.payouts.length;
      let run=F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'auto',actor:'月度工资自动任务（首次）',role:'系统任务',time:stamp});
      if(run.generated.length>0||run.zeroRecorded.length>0){
        run=F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'auto',actor:'月度工资自动任务（重复执行演示）',role:'系统任务',time:stamp});
      }
      finishDemoRun(`重复执行 ${payoutMonth} 任务完成：跳过已有 ${run.existing.length} 份，本次重复执行新建 ${run.generated.length+run.zeroRecorded.length} 份（累计新增 ${f.payouts.length-before} 份），未重复计入基本工资或提成。`);
      return;
    }
    const run=F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'auto',actor:'月度工资自动任务（演示）',role:'系统任务',time:stamp});
    const zMsg=run.zeroRecorded?.length?`、${run.zeroRecorded.length} 份零应发留痕`:'';
    if(run.status==='success')finishDemoRun(`${payoutMonth} 月度工资正常生成完成：新建 ${run.generated.length} 份应付工资单${zMsg}，跳过已有 ${run.existing.length} 份；生成未产生公司账户支出。`);
    else if(run.status==='noop')finishDemoRun(`${payoutMonth} 全部人员已有记录（${run.existing.length} 份），未重复生成。`);
    else finishDemoRun(`${payoutMonth} 工资生成完成（新建 ${run.generated.length} 份${zMsg}，异常 ${run.failed.length} 项），请查看页面异常提示。`);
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
    box.innerHTML=notice(`计划 ${safe(d.month)}-15 整单全额发放，来源为 ${safe(month)} 完结订单。${supplement?'本次为差额补发。':'全部符合条件的订单自动归集。'}`)+table(['订单','状态',['代理佣金']],matched.map(g=>row(cell(safe(g.order)),cell(stateLabel(g)),num(g.remaining))).join(''),'上月全部订单预览')+`<div class="fn-commission-metrics">${stat('整单应发',money(commission),'次月 15 日一次全额发放')}</div>`;
    }catch(e){box.innerHTML=notice(safe(e.message));}
  }
  const actions={
    'commission-detail':openDetail,
    'commission-order':id=>{closeDialog(true);leave(()=>showDetail(id,'closing'));},
    'commission-problem':id=>{closeDialog(true);ctx.openProblemOrder?.(id);},
    'commission-generate':id=>{const g=group(id);if(!g||g.role!=='agent')return;section('agent-payouts');openGenerate(g);},
    generate:role=>{if(role!=='agent')return;openGenerate();},
    'save-generate':()=>submit(()=>{const {d,month,matched}=generationData();if(matched.some(g=>g.entries.some(e=>e.adjustment))&&!d.adjustmentChecked)throw Error('请勾选确认本次调整差额。');const p=F.generate(f,'agent',month,d.person,time(),{baseSalary:'0'});closeDialog(true);showDetailPage('payout',p.id,'佣金结算单详情');ctx.toast('已归集上月全部订单，核对通过后于次月 15 日整单全额发放。');}),
    'payout-payments':id=>{if(state.role==='sales')return;const p=payout(id);section('payments');ctx.openPersonnel(id,p?.role);},
    'payout-reconcile':id=>openReconcile(id),
    'save-payout-reconcile':()=>submit(d=>{F.reconcilePayout(f,state.modal.id,{reason:d.reason,proof:state.modal.proof},time(),false);finish('已重核原单，原实付保留；未付部分须重新复核。');}),
    'payroll-manual-open':month=>openManualPayroll(month),
    'save-payroll-manual':()=>submit(()=>{
      const payoutMonth=state.modal.payoutMonth;
      const run=F.runMonthlyPayroll(store,payoutMonth,teamProfiles(),{source:'manual',actor:actorName(),role:roleName(),time:time()});
      const resolved=!f.payrollFailures?.[payoutMonth];
      const created=run.generated.length+(run.zeroRecorded?.length||0);
      const zMsg=run.zeroRecorded?.length?`（含 ${run.zeroRecorded.length} 份零应发无需发放留痕）`:'';
      const msg=created
        ?(resolved?`已手动补生成 ${created} 份 ${payoutMonth} 销售工资记录${zMsg}，缺失项已全部补齐；生成不自动付款，请继续核对与复核。`:`本次已补生成 ${created} 份记录${zMsg}，仍有 ${run.failed.length} 位销售员待处理；已保留剩余异常提醒。`)
        :`本次未新建工资记录（已有 ${run.existing.length} 份保持不变），未重复计入基本工资或提成。`;
      finish(msg);
    }),
    'payroll-goto-team':id=>{
      if(!access().finance)return;
      leave(()=>{
        window.ERPModules?.team?.queueSalesperson?.(id);
        location.hash='#team/salespeople';
      });
    },
    'demo-run-payroll':()=>runDemoPayroll()
  };
  function openReconcile(id){const p=payout(id);show('payout-reconcile','撤回复核并重核原单',notice(`原应发 ${money(p.amount)}，已发 ${money(paid(p))}。已有单据继续原单核对及支付，不撤销释放来源。`)+form(field('原因 *','reason','')+proof()),button('重核并重新提交复核','save-payout-reconcile','','od-primary'),{id});}
  root.addEventListener('input',e=>{if(state.modal?.kind==='finance-generate'&&e.target.closest('[data-finance-form]'))generationPreview();});
  root.addEventListener('change',e=>{if(state.modal?.kind==='finance-generate'&&e.target.closest('[data-finance-form]'))generationPreview();});
  return {page,payoutsPage,payoutDetail,actions};
};
