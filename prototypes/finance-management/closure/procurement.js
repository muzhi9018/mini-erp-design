window.createPurchasePayments=function(ctx){
  'use strict';
  const {root,view,dialog,store,state,safe,money,rawMoney,time,field,select,notice,empty,panel,table,metadata,stat,heading,openDialog,closeDialog,modalError,save,toast,render,section,leave,ask,ledgerTable,personnelContent,personnelItems,personnelAction,fnLink}=ctx;
  const P=window.PurchasePaymentModel,F=window.FinanceModel,M=window.OrderModel,f=store.finance;
  let detail=null,sequence=0,inlineThirdParty=null;
  const uid=prefix=>`${prefix}-${Date.now()}-${++sequence}`;
  const isFinance=()=>['finance','admin'].includes(state.role);
  const isFinanceRead=()=>['finance','admin','finance-read'].includes(state.role);
  const can=action=>({edit:['finance','admin','buyer','sales'],approve:['finance','admin'],bill:['finance','admin'],cash:['finance','admin'],read:['finance','admin','finance-read','buyer','sales']})[action]?.includes(state.role);
  const roleLabel=()=>({buyer:'采购员工',sales:'销售',finance:'财务',admin:'管理员'})[state.role]||'经办人';
  const purchaserName=()=>state.role==='sales'?(state.currentSalesName||'销售'):({buyer:'王采购',finance:'陈会计',admin:'管理员'})[state.role]||'经办人';
  const actorLabel=()=>state.role==='sales'?`${purchaserName()} · ${state.salesLogin}`:state.role==='buyer'?'王采购 · buyer.wang':state.role==='admin'?'管理员 · admin':state.role==='finance'?'陈会计 · finance.chen':'经办人';
  const canEditPurchase=p=>isFinance()||(state.role==='buyer'&&p.owner==='王采购')||(state.role==='sales'&&p.owner===state.currentSalesName);
  const canCancelPurchase=p=>isFinance()||p.owner===purchaserName();
  const currentEmployeeId=()=>state.role==='buyer'?'EMP-001':state.role==='sales'?(f.employees.find(e=>e.account===state.salesLogin)?.id||null):null;
  function cancelBlockedReason(id,p,o){
    if(p.state==='已取消')return '本采购已取消，未重复处理。';
    if(BigInt(p.employeeAmount||'0')>0n)return '已有员工实际垫付，首版不提供普通取消，请由财务按采购变更或真实退款留痕处理。';
    if(P.paymentsFor(f,id).some(x=>P.paymentPaid(f,x)>0n))return '已有公司实付，首版不提供普通取消，请保留原付款并另行处理。';
    if(p.acceptance)return '已有收货／验收记录，首版不提供普通取消。';
    if(o?.costs?.some(c=>c.source===p.number))return '已确认来源成本，首版不提供普通取消。';
    if(P.paymentsFor(f,id).some(x=>x.unknown))return '存在付款结果待核对，请先核实原交易。';
    if(o?.closed)return '关联订单已完结，禁止普通取消。';
    return '';
  }
  const displayNumber=p=>p&&!P.isDraftKey(p.number)?p.number:'未编号草稿';
  const own=r=>state.role==='buyer'||state.role==='sales'?r.employee===currentEmployeeId():true;
  const entries=()=>P.purchases(store).filter(({o,p})=>state.role==='buyer'?p.owner==='王采购':state.role==='sales'?(Boolean(state.currentSalesId)&&o?.salesId===state.currentSalesId)||(Boolean(state.currentSalesName)&&p.owner===state.currentSalesName):true);
  const canViewPurchaseEntry=id=>P.purchases(store).some(({o,p,id:entryId})=>entryId===id&&(
    isFinanceRead() ||
    (state.role==='buyer'&&p.owner==='王采购') ||
    (state.role==='sales'&&((Boolean(state.currentSalesId)&&o?.salesId===state.currentSalesId)||(Boolean(state.currentSalesName)&&p.owner===state.currentSalesName)))
  ));
  const canViewPayment=payment=>{
    if(!payment)return false;
    if(isFinanceRead())return true;
    if(state.role==='sales'){
      if(payment.kind==='problem'||!payment.purchase)return false;
      if(payment.kind==='employee'){const r=f.reimbursements.find(x=>x.id===payment.source);return Boolean(r&&own(r));}
      const entry=P.purchases(store).find(x=>x.id===payment.purchase);
      return Boolean(entry&&((Boolean(state.currentSalesId)&&entry.o?.salesId===state.currentSalesId)||(Boolean(state.currentSalesName)&&entry.p.owner===state.currentSalesName)));
    }
    return false;
  };
  const termsLabel=p=>BigInt(p.supplierAmount||'0')===0n?'无需公司直付':({'prepay':'先付款后收货','after-receipt':'验收后付款',deposit:'订金＋尾款'})[p.paymentTerms||'after-receipt'];
  const tag=text=>`<span class="od-badge ${/已通过|通过|已完成|履约完成|已支付|已付清|已结清|核对完成|整单闭环|^已发放$/.test(text)?'od-success':/驳回|差异|异常|作废|撤销/.test(text)?'od-rejected':'od-warning'}">${safe(text)}</span>`;
  const button=(text,action,id='',kind='',disabled=false,title='')=>`<button type="button" class="od-btn ${kind}" data-pr="${action}" data-id="${safe(id)}" ${disabled?'disabled':''}${title?` title="${safe(title)}"`:''}>${safe(text)}</button>`;
  const link=(text,action,id,disabled=false,title='')=>button(text,action,id,'od-link',disabled,title);
  const cell=v=>`<td>${v}</td>`,num=v=>`<td class="od-number">${money(v)}</td>`;
  const form=body=>`<form class="od-grid" data-procurement-form>${body}</form>`;
  const values=()=>Object.fromEntries(new FormData(dialog.querySelector('form')));
  const proof=(label='凭证')=>`<div class="od-wide fn-proof"><strong>${safe(label)} *</strong><p data-pr-proof>${safe(state.modal?.proof||'尚未添加凭证')}</p>${button('添加演示凭证','proof')}<small>仅用于交互演示，不代表真实文件已上传。</small></div>`;
  const logs=items=>(items||[]).map(h=>`<p class="od-log">${safe(h.time)} · ${safe(h.actor||'经办人')}${h.role?`（${safe(h.role)}）`:''} · ${safe(h.action)}${h.from!=null?' · '+money(h.from)+' → '+money(h.to):''}${h.executed?' · '+money(h.executed):''}${h.before?.amount&&h.after?.amount?' · '+money(h.before.amount)+' → '+money(h.after.amount):''}</p>`).join('');
  function header(title,description,actions=''){
    if(!detail)return heading(title,description,actions);
    const label=state.page==='purchases'?'采购单':state.page==='reimbursements'?'报销单':'付款管理';
    return `<header class="erp-page-header">${window.ERPBreadcrumb([{label:state.page==='purchases'?'采购管理':'财务管理'},{label,control:link(label,'back')},{label:detail.type==='purchase'?'采购单详情':detail.type==='bill'?'报销单详情':detail.type==='payable'?'供应商应付详情':'付款单详情'}])}<div class="erp-page-headline"><div><h1>${safe(title)}</h1><p class="erp-page-description">${safe(description)}</p></div><div class="od-actions">${button('返回列表','back')}${actions}</div></div></header>`;
  }
  function go(type,id){
    if(type==='purchase'&&!canViewPurchaseEntry(id)){toast('当前角色无权查看此采购单。');return;}
    if(type==='payment'&&!canViewPayment(f.paymentOrders.find(p=>p.id===id))){toast('当前角色无权查看此付款单。');return;}
    if(type==='payable'&&!isFinanceRead()){toast('当前角色无权查看供应商应付详情。');return;}
    if(type==='bill'&&!isFinanceRead()&&!['buyer','sales'].includes(state.role)){toast('当前角色无权查看报销单详情。');return;}
    leave(()=>{inlineThirdParty=null;const targetPage=type==='purchase'?'purchases':type==='bill'?'reimbursements':(type==='payment'&&state.role==='sales')?'purchases':'payments';section(targetPage);detail={type,id};render();const h=view.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true});document.getElementById('main-content').scrollTop=0;});
  }
  function show(kind,title,body,footer,extra={}){state.modal={...extra,kind:'finance-procurement-'+kind};openDialog(state.modal.kind,title,body,footer);dialog.querySelector('input:not([readonly]),select,button')?.focus();}
  function submit(permission,fn){if(!can(permission))return;save(()=>{try{if(state.outcome==='conflict'){state.outcome='success';throw Error('来源版本或状态已变化，请重新核对；输入已保留。');}fn(values());}catch(e){const orderBtn=dialog.querySelector('[data-pr="pick-order"][aria-invalid="true"]');if(orderBtn){modalError(e.message);orderBtn.focus();return;}const inputs=[...dialog.querySelectorAll('[data-procurement-form] input,[data-procurement-form] select')].filter(x=>x.getClientRects().length&&!x.disabled&&!x.readOnly&&x.type!=='checkbox'&&x.type!=='hidden'&&x.type!=='radio');const empty=inputs.find(x=>x.closest('.od-field')?.innerText.includes('*')&&!x.value.trim());modalError(e.message,empty?.name);if(empty&&!empty.closest('label')){empty.closest('.od-field')?.querySelector('.od-error')?.remove();const error=document.createElement('small');error.className='od-error';error.id=`od-modal-error-${empty.name}`;error.textContent=e.message;empty.closest('.od-field')?.append(error);}}});}
  function done(message){closeDialog(true);P.sync(store);render();const h=view.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true});toast(message);}
  function query(){
    const v=state.filters[state.page],payGroup=state.page==='payments'?paymentGroup():'';
    if(state.page==='purchases')return `<form class="od-filters od-split-filters" data-filter>${field('采购单号','purchaseNumber',v.purchaseNumber||'','type="search" placeholder="输入采购单号"')}${field('第三方采购单号','thirdPartyNumber',v.thirdPartyNumber||'','type="search" placeholder="输入第三方采购单号"')}${field('订单编号','orderNumber',v.orderNumber||'','type="search" placeholder="输入订单编号"')}${field('供应商','supplier',v.supplier||'','type="search" placeholder="输入供应商名称"')}<button type="submit" class="od-btn od-primary">查询</button>${button('重置筛选','reset')}</form>`;
    if(state.page==='payments'&&payGroup==='orders'){
      const statuses=['待执行','部分已支付','已支付','待申请','待复核','待付款','已驳回','已发放','已发放（含退回）','采购变更待审批','变更待确认','调整待复核','结果待核对','已作废'];
      return `<form class="od-filters od-split-filters" data-filter>${field('付款单 / 来源单号','query',v.query,'type="search" placeholder="付款单、问题单、报销、采购或工资单号"')}${field('收款对象','party',v.party,'type="search" placeholder="供应商、员工、代理或赔付收款人"')}${select('付款类型','docType',[['','全部类型'],['supplier','供应商付款'],['employee','员工报销付款'],['problem','问题订单赔付'],['salary','销售工资'],['agent-commission','代理佣金']],v.docType||'')}${select('付款状态','docStatus',[['','全部状态'],...statuses.map(s=>[s,s])],v.docStatus||'')}<button type="submit" class="od-btn od-primary">查询</button>${button('重置筛选','reset')}</form>`;
    }
    if(state.page==='payments'&&payGroup==='problem-compensations'){
      const statuses=['待执行','部分已支付','已支付','变更待确认','结果待核对','已作废'];
      return `<form class="od-filters od-split-filters" data-filter>${field('付款单 / 问题单 / 原订单','query',v.query,'type="search" placeholder="输入付款单、问题单或原订单号"')}${field('收款对象','party',v.party,'type="search" placeholder="输入赔付收款人或户名"')}${select('付款状态','docStatus',[['','全部状态'],...statuses.map(s=>[s,s])],v.docStatus||'')}<button type="submit" class="od-btn od-primary">查询</button>${button('重置筛选','reset')}</form>`;
    }
    if(state.page==='payments'&&payGroup==='payables'){
      const statuses=['未核销','部分核销','已结清'];
      return `<form class="od-filters od-split-filters" data-filter>${field('应付 / 采购单号','query',v.query,'type="search" placeholder="输入应付或采购单号"')}${field('供应商','party',v.party,'type="search" placeholder="输入供应商名称"')}${select('核销状态','docStatus',[['','全部状态'],...statuses.map(s=>[s,s])],v.docStatus||'')}<button type="submit" class="od-btn od-primary">查询</button>${button('重置筛选','reset')}</form>`;
    }
    if(state.page==='payments'&&(payGroup==='employee-salary'||payGroup==='agent-commission')){
      const isSales=payGroup==='employee-salary';
      const statuses=['待申请','待复核','待付款','已驳回','调整待复核','结果待核对','已发放','已发放（含退回）'];
      return `<form class="od-filters od-split-filters" data-filter>${field(isSales?'工资单号 / 月份 / 订单':'佣金单号 / 月份 / 订单','query',v.query,`type="search" placeholder="${isSales?'输入工资单号、月份或订单号':'输入佣金结算单号、月份或订单号'}"`)}${field(isSales?'销售员':'代理','party',v.party,`type="search" placeholder="${isSales?'输入销售员姓名':'输入代理名称'}"`)}${select('发放状态','docStatus',[['','全部状态'],...statuses.map(s=>[s,s])],v.docStatus||'')}<button type="submit" class="od-btn od-primary">查询</button>${button('重置筛选','reset')}</form>`;
    }
    const queryLabel=payGroup==='reimbursement-payments'?'付款单 / 报销 / 采购单号':'采购 / 单据编号';
    const partyLabel=state.page==='reimbursements'?'垫付员工':payGroup==='reimbursement-payments'?'收款员工':'供应商 / 员工';
    const statusList=state.page==='reimbursements'
      ?['待报销核对','已驳回','待执行','部分已付','已付清','已作废']
      :['待执行','部分已支付','已支付','采购变更待审批','待报销核对','结果待核对','已作废'];
    return `<form class="od-filters" data-filter>${field(queryLabel,'query',v.query,'type="search"')}${field(partyLabel,'party',v.party,'type="search"')}${select(payGroup==='reimbursement-payments'?'付款状态':'单据状态','docStatus',[['','全部状态'],...statusList.map(s=>[s,s])],v.docStatus||'')}<button type="submit" class="od-btn od-primary">查询</button>${button('重置筛选','reset')}</form>`;
  }
  function matches(id,party,status=''){const v=state.filters[state.page];return id.toLowerCase().includes(v.query.trim().toLowerCase())&&party.toLowerCase().includes(v.party.trim().toLowerCase())&&(!v.docStatus||v.docStatus===status);}
  const tableOrEmpty=(headers,rows,label,message='暂无符合条件的记录')=>rows.length?table(headers,rows.join(''),label):empty(message,'调整筛选条件，或从采购单完成对应上游环节。',button('查看采购单','purchases'));
  function materialTable(p){
    return table(['来源 / 采购项','采购规格',['采购单价'],'数量',['小计'],'备注'],p.rows.map(r=>`<tr><td><span class="od-badge">${r.origin?'订单带入':'手动录入'}</span><div>${safe(r.name)}</div><small>${safe(r.origin||'仅用于本采购')}</small></td><td>${safe(r.spec||'—')}</td><td class="od-number">${safe(r.price)} CNY</td><td>${safe(r.qty)} ${safe(r.unit)}</td>${num(M.line(r))}<td>${safe(r.note||'—')}</td></tr>`).join(''),'采购明细','fn-material-table');
  }

  function thirdPartyCell(p,id){
    const editable=canEditPurchase(p);
    if(editable&&inlineThirdParty?.id===id){
      return `<div class="fn-po-ext-editor" data-pr-ext-editor="${safe(id)}"><input type="text" class="fn-po-ext-input" data-pr-ext-input="${safe(id)}" value="${safe(inlineThirdParty.value)}" maxlength="128" placeholder="输入单号，留空可清空" aria-label="编辑 ${safe(displayNumber(p))} 第三方采购单号"><button type="button" class="od-btn od-primary fn-po-ext-act" data-pr="save-third-party" data-id="${safe(id)}">保存</button><button type="button" class="od-btn fn-po-ext-act" data-pr="cancel-third-party" data-id="${safe(id)}">取消</button></div>`;
    }
    const text=p.thirdPartyNumber?`<span class="fn-po-ext-num" title="${safe(p.thirdPartyNumber)}">${safe(p.thirdPartyNumber)}</span>`:'<span class="fn-po-ext-empty">未填写</span>';
    const actLabel=p.thirdPartyNumber?'修改':'填写';
    return `<div class="fn-po-ext-cell">${text}${editable?`<button type="button" class="od-btn od-link fn-po-ext-btn" data-pr="edit-third-party" data-id="${safe(id)}" aria-label="${actLabel} ${safe(displayNumber(p))} 第三方采购单号" title="${actLabel}第三方采购单号">${iconEdit}<span>${actLabel}</span></button>`:''}</div>`;
  }
  function purchaseRowActions(o,p,id){
    const cancelled=p.state==='已取消',edit=canEditPurchase(p)&&!o?.closed&&!p.legacy&&!cancelled;
    const status=p.legacy||cancelled?null:P.progress(store,id);
    const cancelReason=cancelBlockedReason(id,p,o);
    const canUnlink=Boolean(o?.cancelled&&!p.orderUnlinked&&canEditPurchase(p));
    const items=[{label:'详情',attr:'data-pr',act:'purchase',id}];
    if(!cancelled&&(p.approval==='pending'||p.change)&&can('approve')){
      items.push({label:p.change?'审批变更':'业务审批',attr:'data-pr',act:'review',id});
    }
    if(!cancelled&&['草稿','已驳回'].includes(p.state)&&edit){
      items.push({label:'编辑采购',attr:'data-pr',act:'edit',id});
    }
    if(canUnlink){
      items.push({label:'解除订单关联',attr:'data-pr',act:'unlink-order',id});
    }
    if(!cancelled&&!p.legacy&&p.approval==='approved'&&!p.change){
      const receiptPassed=P.receiptPassed(p),invoiceDone=status?.invoice==='核对完成';
      if(edit&&!receiptPassed)items.push({label:p.acceptance?'更新验收':'收货验收',attr:'data-pr',act:'receive',id});
      if(canEditPurchase(p)&&!invoiceDone)items.push({label:p.invoice?'补正发票':'登记发票',attr:'data-pr',act:'invoice',id});
      if(edit&&receiptPassed)items.push({label:'更新验收',attr:'data-pr',act:'receive',id});
      if(canEditPurchase(p)&&invoiceDone)items.push({label:'补正发票',attr:'data-pr',act:'invoice',id});
      if(edit)items.push({label:'发起采购变更',attr:'data-pr',act:'change',id});
    }
    if(!cancelled&&canCancelPurchase(p)){
      items.push({label:'取消采购',attr:'data-pr',act:'cancel',id,danger:true,disabled:Boolean(cancelReason),title:cancelReason});
    }
    return ctx.rowActionMenu(`purchase:${id}`,displayNumber(p),items);
  }
  function purchasePage(){
    if(detail?.type==='purchase')return purchaseDetail(detail.id);
    if(detail?.type==='payment')return paymentDetail(detail.id);
    const v=state.filters.purchases,has=(value,keyword)=>!keyword?.trim()||String(value||'').toLowerCase().includes(keyword.trim().toLowerCase());
    const all=entries(),rows=all.filter(({o,p})=>has(displayNumber(p)+' '+p.number,v.purchaseNumber)&&has(p.thirdPartyNumber,v.thirdPartyNumber)&&has(o?.number||'',v.orderNumber)&&has(p.supplierSnapshot?.name||'历史供应商',v.supplier)).map(({o,p,id})=>{
      const orderSub=!o?`<small>无关联订单 · 公司内部支出</small>`:p.orderUnlinked?`<small>无关联 · 原 ${safe(o.number)}（已解除）</small>`:o.cancelled?`<small>${safe(o.number)}（原订单已取消）</small>`:`<small>${safe(o.number)}</small>`;
      return `<tr>${cell(link(displayNumber(p),'purchase',id)+orderSub+(p.demoLabel?`<small>${safe(p.demoLabel)}</small>`:''))}${cell(thirdPartyCell(p,id))}${cell(safe(p.supplierSnapshot?.name||'历史供应商'))}${cell(tag(p.change?'变更待审批':p.state==='已完成'?'履约完成':p.state))}${num(p.amount)}${cell(safe(({none:'不垫付',full:'全额垫付',partial:'部分垫付'})[p.advanceMode]||'历史待核对'))}${num(p.employeeAmount||'0')}${num(p.supplierAmount||'0')}${cell(purchaseRowActions(o,p,id))}</tr>`;
    });
    return header('采购单','业务审批只在采购单完成；审批后锁定拆分，付款由下游自动生成。',button('新建采购单','new','','od-primary',!can('edit')))+`<div class="od-work"><div class="od-stats">${stat('全部采购单',all.length,'按当前身份可见范围统计')}${stat('待业务审批',all.filter(({p})=>p.state!=='已取消'&&(p.approval==='pending'||p.change)).length,'必要性、预算、供应商和价格')}${stat('待收货验收',all.filter(({p})=>p.state!=='已取消'&&!p.legacy&&p.approval==='approved'&&!P.receiptPassed(p)).length,'验收完成归集成本')}${stat('待报销核对',state.role==='sales'?0:f.reimbursements.filter(r=>own(r)&&r.approval==='pending'&&r.state!=='已作废').length,'核对实际垫付，不等发票')}</div><section class="od-panel">${query()}${tableOrEmpty(['采购 / 订单','第三方采购单号','供应商','审批／履约',['采购总额'],'垫付方式',['员工垫付'],['公司直付额'],'操作'],rows,'采购单列表')}</section></div>`;
  }
  const progressTone=value=>/已付清|验收通过|核对完成/.test(value)?'is-ok':/异常|差异|待核对/.test(value)?'is-err':'is-warn';
  const progressIcon=tone=>tone==='is-ok'
    ?`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    :tone==='is-err'
      ?`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 4.25v4.5M8 11.4v.35" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
      :`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 5.25V8l2 1.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const detailLogs=items=>(items||[]).length
    ?`<ol class="fn-pd-timeline">${items.map((h,idx)=>`<li class="${idx===items.length-1?'is-latest':''}"><span class="fn-pd-tl-dot" aria-hidden="true"></span><div class="fn-pd-tl-body"><div class="fn-pd-tl-meta"><time>${safe(h.time)}</time><span class="fn-pd-tl-actor">${safe(h.actor||'经办人')}${h.role?`（${safe(h.role)}）`:''}</span></div><p class="fn-pd-tl-text">${safe(h.action)}${h.from!=null?` <span class="fn-pd-tl-diff">${money(h.from)} → ${money(h.to)}</span>`:''}${h.executed?` <span class="fn-pd-tl-diff">${money(h.executed)}</span>`:''}${h.before?.amount&&h.after?.amount?` <span class="fn-pd-tl-diff">${money(h.before.amount)} → ${money(h.after.amount)}</span>`:''}</p></div></li>`).join('')}</ol>`
    :'<p class="od-muted">暂无审批及变更记录。</p>';
  const docCard=(kind,idEl,subtitle,amount,statusText)=>`<div class="fn-pd-doc-card"><div class="fn-pd-doc-main"><div class="fn-pd-doc-top"><span class="fn-pd-doc-kind">${safe(kind)}</span>${idEl}</div><small>${safe(subtitle)}</small></div><div class="fn-pd-doc-side"><span class="fn-pd-doc-amt">${money(amount)}</span>${tag(statusText)}</div></div>`;
  function purchaseDetail(id){
    const {o,p}=P.find(store,id),t=P.totals(f,id),a=P.payableFor(f,id),r=P.reimbursementFor(f,id),m=p.legacy?{ok:false,issues:['历史资料未核对']}:P.match(store,id),status=P.progress(store,id);
    if(state.role==='sales'&&!((Boolean(state.currentSalesId)&&o?.salesId===state.currentSalesId)||(Boolean(state.currentSalesName)&&p.owner===state.currentSalesName)))return empty('无此采购单的访问权限','销售仅可查看本人订单关联采购或本人发起的采购。');
    if(state.role==='buyer'&&p.owner!=='王采购')return empty('无此采购单的访问权限','仅可查看本人发起的采购。');
    const cancelled=p.state==='已取消',edit=canEditPurchase(p)&&!o?.closed&&!p.legacy&&!cancelled;
    const totalAmt=BigInt(p.amount||'0'),empAmt=BigInt(p.employeeAmount||'0'),supAmt=BigInt(p.supplierAmount||'0'),unpaidAmt=totalAmt-t.total;
    const paidPct=totalAmt>0n?Math.min(100,Math.max(0,Number((t.total*1000n)/totalAmt)/10)):100;
    const empPct=totalAmt>0n?Number((empAmt*1000n)/totalAmt)/10:0,supPct=Math.max(0,Number((100-empPct).toFixed(1)));
    const stateLabel=p.change?'变更待审批':p.state==='已完成'?'履约完成':p.state;
    const cancelReason=cancelBlockedReason(id,p,o);
    const actions=(o?button(p.orderUnlinked?'回查原取消订单':'查看关联订单','order',o.id):'')+(o?.cancelled&&!p.orderUnlinked?button('解除订单关联','unlink-order',id,'',!canEditPurchase(p),canEditPurchase(p)?'':'仅本单采购维护人、财务或管理员可解除'):'')+(['草稿','已驳回'].includes(p.state)&&!cancelled?button('编辑采购','edit',id,'',!edit):'')+(!cancelled&&(p.approval==='pending'||p.change)?button('业务审批','review',id,'od-primary',!can('approve')):'')+(!cancelled&&p.approval==='approved'?button('发起采购变更','change',id,'',!edit||!!p.change):'')+(canCancelPurchase(p)?button('取消采购','cancel',id,'od-danger',!!cancelReason,cancelReason):'');
    const cancelOrderBanner=p.orderUnlinked
      ?`<div class="fn-pd-banner is-info"><span>已解除订单关联</span><p>原关联订单 <strong>${safe(p.unlinkedOrder.orderNumber)}</strong>（已取消）已于 ${safe(p.unlinkedOrder.time)} 由 ${safe(p.unlinkedOrder.actor)}${p.unlinkedOrder.role?`（${safe(p.unlinkedOrder.role)}）`:''} 显式解除（${safe(p.unlinkedOrder.before)} → 无关联）${p.unlinkedOrder.note?`；说明：${safe(p.unlinkedOrder.note)}`:''}。采购、应付、报销及实付继续独立存在，不迁移历史成本，不再向原取消订单新增成本或提成。</p></div>`
      :o?.cancelled
        ?`<div class="fn-pd-banner is-warn"><span>原订单已取消</span><p>关联订单 <strong>${safe(o.number)}</strong> 已于 ${safe(o.cancelled.time)} 取消（原因：${safe(o.cancelled.reason)}）。本采购、报销、供应商应付及付款不随订单取消暂停或作废，可继续推进；本单验收不再向原取消订单新增成本。具备采购维护权限时可显式「解除订单关联」。</p></div>`
        :'';
    const cancelBanner=cancelled?`<div class="fn-pd-banner is-err"><span>采购已取消</span><p>取消原因：${safe(p.cancelled.reason)}。取消前状态：${safe(p.cancelled.previousState||'—')}。操作人 ${safe(p.cancelled.actor||'—')}${p.cancelled.role?`（${safe(p.cancelled.role)}）`:''} · ${safe(p.cancelled.time||'')}。原单号、明细及历史保留；未执行的审批、供应商应付、报销及付款待办已终止，不生成退款、资金流水或自动冲销。采购取消不自动取消销售订单。</p></div>`:'';
    const banner=cancelBanner+cancelOrderBanner+(p.legacy
      ?`<div class="fn-pd-banner is-warn"><span>历史采购</span><p>保留原成本及来源，尚未核对发票与外部已付，不自动补造应付或付款单。</p></div>`
      :p.change
        ?`<div class="fn-pd-banner is-warn"><span>变更待审批</span><p>原拆分继续保留，下游执行暂停。变更原因：${safe(p.change.reason)}（总额 ${money(p.amount)} → ${money(p.change.data.amount)}，员工 ${money(p.change.data.employeeAmount)}／供应商 ${money(p.change.data.supplierAmount)}）。</p></div>`
        :status.closed
          ?`<div class="fn-pd-banner is-ok"><span>整单闭环</span><p>款项已付清、收货验收通过且发票三单核对完成。</p></div>`
          :'');
    const progressHint=status.closed?'款项已付清、验收通过、发票核对完成，整单闭环。':P.receiptPassed(p)?'履约已完成，继续跟进未完成的付款或票据；后补发票不重新审批报销。':'付款、验收与发票分别独立跟进；已付款不代表整单闭环。';
    const progress=p.legacy||cancelled?'':panel('采购进度',`<div class="fn-purchase-progress">${[['公司付款',status.payment,'汇总公司实际报销与直付净额'],['收货验收',status.receipt,'按实际到货登记，不等付款或发票'],['发票核对',status.invoice,'票到随时补齐，同一采购统一核对']].map(([title,value,hint])=>{const tone=progressTone(value);return `<div class="fn-pd-step ${tone}"><div class="fn-pd-step-top"><span class="fn-pd-step-icon" aria-hidden="true">${progressIcon(tone)}</span><span>${safe(title)}</span></div><strong>${tag(value)}</strong><small>${safe(hint)}</small></div>`;}).join('')}</div>`,'',progressHint);
    const splitSection=p.legacy
      ?`<div class="fn-pd-split-box"><div class="fn-pd-split-grid"><div><span>员工垫付方式</span><strong>历史待核对</strong></div><div><span>供应商累计已收</span><strong>历史待核对</strong></div></div></div>`
      :`<div class="fn-pd-split-box"><div class="fn-pd-split-head"><span>审批锁定拆分</span><small>供应商累计已收＝员工实际垫付＋公司直接实付（员工报销不重复计入）</small></div><div class="fn-po-split-bar" aria-hidden="true"><span class="is-emp" style="width:${empPct}%"></span><span class="is-comp" style="width:${supPct}%"></span></div><div class="fn-pd-split-grid"><div><span><i class="fn-po-dot is-emp" aria-hidden="true"></i>员工垫付 · ${safe(({none:'不垫付',full:'全额垫付',partial:'部分垫付'})[p.advanceMode]||'—')}</span><strong>${money(p.employeeAmount||'0')}</strong><small>${p.employeeSnapshot?`${safe(p.employeeSnapshot.name)} · ${safe(p.advanceProof||'未附凭证')}`:'无员工垫付'}</small></div><div><span><i class="fn-po-dot is-comp" aria-hidden="true"></i>公司直付供应商 · ${safe(termsLabel(p))}</span><strong>${money(p.supplierAmount||'0')}</strong><small>见票付款：${supAmt===0n?'不适用':p.invoiceRequired?p.paymentTerms==='deposit'?'尾款需票后付款':'需要':'不要求'}</small></div><div><span>供应商累计已收</span><strong>${money(status.supplierReceived)}</strong><small>实垫 ${money(p.employeeAmount||'0')} ＋ 公司直付 ${money(t.supplier)}</small></div></div></div>`;
    const orderLinkMeta=p.orderUnlinked
      ?`<div><dt>当前关联订单</dt><dd>无关联（独立采购）<small>原关联 ${link(o.number,'order',o.id)} 已取消 · ${safe(p.unlinkedOrder.time)} 解除</small></dd></div>`
      :o?`<div><dt>关联订单</dt><dd>${link(o.number,'order',o.id)}${o.cancelled?' '+tag('已取消'):''}</dd></div>`
        :`<div><dt>关联订单</dt><dd>未关联订单<small>独立采购 · 公司内部支出，不计入任何销售订单成本</small></dd></div>`;
    const basePanel=panel('采购与锁定拆分',`<div class="od-panel-body fn-pd-info-body"><dl class="od-metadata fn-pd-meta-base">${orderLinkMeta}<div><dt>供应商</dt><dd>${safe(p.supplierSnapshot?.name||'历史供应商')}</dd></div><div><dt>采购人</dt><dd>${safe(p.owner||'—')}</dd></div><div><dt>第三方采购单号</dt><dd class="${p.thirdPartyNumber?'fn-pd-mono':'od-muted'}">${safe(p.thirdPartyNumber||'未填写')}</dd></div><div><dt>采购业务状态</dt><dd>${tag(stateLabel)}</dd></div><div><dt>业务日期</dt><dd class="fn-pd-mono">${safe(p.time||'—')}</dd></div><div class="fn-pd-meta-wide"><dt>采购备注</dt><dd>${safe(p.description||'—')}</dd></div></dl>${splitSection}</div>`,button(p.thirdPartyNumber?'修改第三方单号':'填写第三方单号','third-party-dialog',id,'',!canEditPurchase(p)));
    const linesPanel=panel('采购明细',materialTable(p)+`<footer class="fn-pd-items-foot"><span>共 ${p.rows.length} 项明细 · 审批后明细与单价锁定</span><div class="fn-pd-items-total"><span>采购明细合计</span><strong>${money(p.amount)}</strong></div></footer>`);
    const plans=P.paymentPlan(store,id),canOpenFinanceDocs=isFinanceRead();
    const paymentPlan=!p.legacy&&plans.length?panel('供应商付款约定',table(['阶段',['阶段金额'],'付款条件','当前进度','付款单'],plans.map(plan=>{
      const payment=P.paymentsFor(f,id).find(x=>x.kind==='supplier'&&(x.stage||'full')===plan.stage);
      const conditions=[plan.before?'采购审批通过':'采购审批通过、验收通过',p.invoiceRequired&&plan.stage!=='deposit'?'发票资料核对一致':'无需等待发票'];
      return `<tr>${cell(safe(plan.label))}${num(plan.amount)}${cell(safe(conditions.join('；')))}${cell(payment?tag(P.paymentState(store,payment)):safe(plan.issues.join('；')||'条件已满足'))}${cell(payment?canViewPayment(payment)?link(payment.id,'payment',payment.id):safe(payment.id):'<span class="od-muted">条件满足后自动生成</span>')}</tr>`;
    }).join(''),'供应商付款计划')):'';
    const receive=p.legacy||cancelled?'':panel('收货验收',`<div class="od-panel-body fn-pd-compact-body"><dl class="od-metadata fn-pd-kv"><div><dt>验收进度</dt><dd>${tag(status.receipt)}</dd></div><div><dt>实际收货日期</dt><dd class="fn-pd-mono">${safe(p.acceptance?.time||'待收货')}</dd></div><div><dt>规格及质量</dt><dd>${p.acceptance?p.acceptance.quality==='issue'?tag('异常'):tag('符合'):'<span class="od-muted">待核对</span>'}</dd></div><div><dt>验收凭证</dt><dd>${safe(p.acceptance?.proof||'未添加')}</dd></div>${p.acceptance?.note?`<div class="fn-pd-kv-wide"><dt>异常／处理说明</dt><dd>${safe(p.acceptance.note)}</dd></div>`:''}</dl></div>${p.acceptance?table(['采购项','采购数量','实收／完成数量','验收情况'],p.rows.map((line,n)=>`<tr>${cell(safe(line.name))}${cell(safe(line.qty)+' '+safe(line.unit))}${cell(safe(p.acceptance.rows[n]?.qty||'0')+' '+safe(line.unit))}${cell(safe(p.acceptance.issues?.join('；')||'通过'))}</tr>`).join(''),'实际收货明细'):''}`,button(p.acceptance?'更新收货验收':'登记收货验收','receive',id,'',!edit||p.approval!=='approved'||!!p.change));
    const invIssues=P.invoiceIssues(f,p);
    const invoice=p.legacy||cancelled?'':panel('发票核对',`<div class="od-panel-body fn-pd-compact-body"><dl class="od-metadata fn-pd-kv"><div><dt>票据进度</dt><dd>${tag(status.invoice)}</dd></div><div><dt>发票编号</dt><dd class="${p.invoice?.number?'fn-pd-mono':'od-muted'}">${safe(p.invoice?.number||'待补票')}</dd></div><div><dt>公司抬头</dt><dd>${safe(p.invoice?.title||'待补齐')}</dd></div><div><dt>发票全额</dt><dd class="fn-pd-mono">${p.invoice?money(p.invoice.amount):'待补票'}</dd></div><div><dt>资料检查</dt><dd class="${invIssues.length?'fn-pd-text-warn':'fn-pd-text-ok'}">${safe(invIssues.join('；')||'发票资料一致')}</dd></div><div><dt>三单匹配</dt><dd class="${m.ok?'fn-pd-text-ok':'fn-pd-text-warn'}">${safe(m.ok?'已通过':m.issues.join('；'))}</dd></div></dl><p class="fn-pd-foot-note">${p.invoiceRequired?'本采购明确约定见票付款，订金以外的供应商款须先核对发票。':'本采购未约定见票付款，发票后补不阻断已满足条件的付款。'}</p></div>`,button('登记 / 补正发票','invoice',id,'',!canEditPurchase(p)||p.approval!=='approved'||!!p.change));
    const trackGrid=p.legacy||cancelled?'':`<div class="fn-pd-dual">${receive}${invoice}</div>`;
    const docCards=[];
    if(a){
      const aTotals=P.payableTotals(f,a);
      docCards.push(docCard('供应商应付',canOpenFinanceDocs?link(a.id,'payable',a.id):`<strong>${safe(a.id)}</strong>`,`${a.party} · 已核销 ${money(aTotals.paid)}`,a.amount,aTotals.state));
      if(r&&(canOpenFinanceDocs||state.role==='sales'||own(r)))docCards.push(docCard('员工报销单',canOpenFinanceDocs||state.role==='buyer'?link(r.id,'bill',r.id):`<strong>${safe(r.id)}</strong>`,`${r.person} · 已付 ${money(r.paid)}`,r.amount,r.state));
      for(const payment of P.paymentsFor(f,id)){
        const canOpenPay=canViewPayment(payment);
        const payIdEl=canOpenPay?link(payment.id,'payment',payment.id):`<strong>${safe(payment.id)}</strong>`;
        if(canOpenPay||state.role==='sales')docCards.push(docCard(payment.kind==='employee'?'员工付款单':'供应商付款单',payIdEl,`${payment.party} · ${payment.stageLabel||'全款'}`,payment.amount,P.paymentState(store,payment)));
      }
    }
    const docsPanel=a?panel('下游单据与付款',`<div class="od-panel-body"><div class="fn-pd-doc-list">${docCards.join('')}</div></div>`,state.role==='sales'?'':button(state.role==='buyer'?'查看本人报销':'查看报销单','reimbursements')+(state.role==='buyer'?'':button('进入付款管理','payments'))):'';
    const historyPanel=panel('采购审批及变更记录',`<div class="od-panel-body">${detailLogs(p.history)}</div>`);
    const bottomGrid=docsPanel?`<div class="fn-pd-bottom">${docsPanel}${historyPanel}</div>`:historyPanel;
    const statsHtml=`<div class="od-stats fn-pd-stats"><div class="od-stat"><span>采购总额</span><strong>${money(p.amount)}</strong><small>审批后锁定 · 已付 ${paidPct}%</small><div class="fn-pd-meter" aria-hidden="true"><i style="width:${paidPct}%"></i></div></div><div class="od-stat"><span><i class="fn-po-dot is-emp" aria-hidden="true"></i>已付员工</span><strong>${money(t.employee)}</strong><small>员工付款单实际执行净额</small></div><div class="od-stat"><span><i class="fn-po-dot is-comp" aria-hidden="true"></i>已付供应商</span><strong>${money(t.supplier)}</strong><small>公司直接付供应商的净额</small></div><div class="od-stat ${unpaidAmt===0n?'is-settled':'is-due'}"><span>剩余未付</span><strong>${money(unpaidAmt)}</strong><small>${unpaidAmt===0n?'公司应付款项已全部付清':'公司尚需报销及支付的合计'}</small></div></div>`;
    const orderDesc=p.orderUnlinked?`无关联（原 ${o.number} 已解除）`:o?`${o.cancelled?o.number+'（原订单已取消）':o.number} · ${o.customer||'未填写客户'}`:'无关联订单 · 公司内部支出';
    return header(displayNumber(p),`${orderDesc}${p.supplierSnapshot?.name?` · ${p.supplierSnapshot.name}`:''}`,actions)+`<div class="od-work fn-pd-work">${statsHtml}${banner}${progress}${basePanel}${linesPanel}${paymentPlan}${trackGrid}${bottomGrid}</div>`;
  }

  const isExecutable=payment=>['待执行','部分已支付'].includes(P.paymentState(store,payment));
  const remainingAmount=payment=>BigInt(payment.amount)-P.paymentPaid(f,payment);
  const payableSupplierPayments=a=>P.paymentsFor(f,a.purchase).filter(x=>x.kind==='supplier'&&x.offsets.some(y=>y.payable===a.id));
  const payableExecutable=a=>payableSupplierPayments(a).filter(isExecutable);
  function payableBlockedReason(a){
    const {p}=P.find(store,a.purchase),t=P.payableTotals(f,a),supplierPayments=payableSupplierPayments(a);
    if(a.cancelled)return '来源采购已取消，本供应商应付已终止，不再执行付款。';
    if(p.state==='已取消')return '来源采购已取消，本供应商应付已终止，不再执行付款。';
    if(t.remaining<=0n)return '本供应商应付已全部核销结清。';
    if(p.change)return '采购变更待审批，已暂停下游付款执行。';
    if(supplierPayments.some(x=>x.unknown))return '存在原付款结果待核对的供应商付款单，请先核实原交易结果。';
    if(BigInt(p.supplierAmount||'0')===0n)return '本采购为全额员工垫付，无公司直付供应商款项；员工报销请从报销单或付款管理“员工报销”处理。';
    const plans=P.paymentPlan(store,a.purchase),pendingPlans=plans.filter(s=>!supplierPayments.some(x=>(x.stage||'full')===s.stage));
    if(pendingPlans.length)return '尚未满足供应商付款条件：'+pendingPlans.map(s=>`${s.label}（${s.issues.join('、')||'待上游触发'}）`).join('；')+'。';
    if(supplierPayments.length&&supplierPayments.every(x=>P.paymentState(store,x)==='已支付'))return '公司直付供应商款项已全部付清；剩余未核销属于员工垫付报销，请从报销单或付款管理“员工报销”处理，不能向供应商重复支付。';
    return '当前没有可执行的供应商付款单。';
  }
  const reimbursementPayment=r=>P.paymentsFor(f,r.purchase).find(x=>x.kind==='employee'&&x.source===r.id)||null;
  function reimbursementBlockedReason(r){
    if(r.state==='已作废')return '本报销单已作废，不可付款。';
    if(r.approval==='pending')return '报销单尚未完成财务核对，未生成员工付款单。';
    if(r.approval==='rejected')return '报销单已驳回，补正垫付凭证并重新核对通过后才可付款。';
    const {p}=P.find(store,r.purchase),ep=reimbursementPayment(r);
    if(p.change)return '采购变更待审批，已暂停下游付款执行。';
    if(ep?.unknown)return '原员工付款结果待核对，请先核实原交易结果。';
    if(r.state==='已付清'||(ep&&P.paymentState(store,ep)==='已支付'))return '本报销单已全部付清。';
    return '当前没有可执行的员工付款单。';
  }
  const paymentGroups=[['orders','付款汇总'],['reimbursement-payments','员工报销'],['payables','采购货款'],['problem-compensations','订单赔付'],['employee-salary','员工薪资'],['agent-commission','代理佣金']];
  const paymentGroup=()=>{const g=state.filters.payments.group;return paymentGroups.some(([id])=>id===g)?g:'orders';};
  function switchPaymentGroup(next){
    const v=state.filters.payments,current=paymentGroup();
    v.tabs??={};
    v.tabs[current]={query:v.query||'',party:v.party||'',docType:v.docType||'',docStatus:v.docStatus||'',page:v.page||1};
    v.group=paymentGroups.some(([id])=>id===next)?next:'orders';
    const saved=v.tabs[v.group]||{query:'',party:'',docType:'',docStatus:'',page:1};
    v.query=saved.query;v.party=saved.party;v.docType=saved.docType||'';v.docStatus=saved.docStatus;v.page=saved.page;
  }
  const syncPaymentTabFilter=()=>{
    const v=state.filters.payments;
    v.tabs??={};
    v.tabs[paymentGroup()]={query:v.query||'',party:v.party||'',docType:v.docType||'',docStatus:v.docStatus||'',page:v.page||1};
  };
  const isPersonnelExecutable=s=>F.payoutState(f,s.batch)?.status==='待付款';
  const rowActions=items=>`<div class="fn-row-actions">${items.filter(Boolean).join('')}</div>`;
  function paymentRows(){
    const v=state.filters.payments;
    const orderRows=f.paymentOrders.filter(p=>{
      const po=p.kind==='problem'?'':P.find(store,p.purchase).p.number;
      const status=P.paymentState(store,p);
      return (!v.docType||p.kind===v.docType)&&matches(`${p.id} ${p.source} ${po} ${p.order}`,p.party,status);
    }).map(p=>{
      const status=P.paymentState(store,p),paid=P.paymentPaid(f,p),isProb=p.kind==='problem',po=isProb?'':P.find(store,p.purchase).p.number;
      const sourceCell=isProb
        ?`${link(p.source,'problem-order',p.source)}<small>原订单 ${safe(p.order)}</small>`
        :p.kind==='employee'
          ?`${link(p.source,'bill',p.source)}<small>采购单 ${safe(po)}</small>`
          :`${link(po,'purchase',p.purchase)}<small>${p.order?`订单 ${safe(p.order)}`:'无关联订单'}</small>`;
      const typeMeta=`<small class="fn-type-meta"><i class="fn-po-dot ${isProb?'is-prob':p.kind==='employee'?'is-emp':'is-comp'}" aria-hidden="true"></i>${isProb?'问题订单赔付':p.kind==='employee'?'员工报销付款':'供应商付款 · '+safe(p.stageLabel||'全款')}</small>`;
      const partySub=isProb?'赔付收款人':p.kind==='employee'?'垫付员工':'供应商';
      return `<tr>${cell(link(p.id,'payment',p.id)+typeMeta)}${cell(safe(p.party)+`<small>${partySub}</small>`)}${cell(sourceCell)}${num(p.amount)}${num(paid)}${num(BigInt(p.amount)-paid)}${cell(tag(status))}${cell(rowActions([link('详情','payment',p.id),link('执行支付','execute',p.id,!can('cash')||!['待执行','部分已支付'].includes(status)),p.unknown?link('核对原结果','resolve',p.id,!can('cash')):'']))}</tr>`;
    });
    const personnelRows=personnelItems().filter(s=>{
      const kind=s.batch.role==='sales'?'salary':'agent-commission';
      const st=F.payoutState(f,s.batch);
      return (!v.docType||kind===v.docType)&&matches(`${s.id} ${s.description} ${s.batch.month} ${s.order}`,s.party,st.status);
    }).map(s=>{
      const st=F.payoutState(f,s.batch),isSales=s.batch.role==='sales';
      const paid=st.hasPaid?st.netPaid:0n,rem=st.hasPaid?0n:BigInt(s.amount);
      const paidCell=st.hasPaid&&st.realRefunded>0n
        ?`<td class="od-number">${money(st.netPaid)}<small>退回 ${money(-st.realRefunded)}</small></td>`
        :num(paid);
      const primaryAct=personnelAction(s,st);
      const typeMeta=`<small class="fn-type-meta"><i class="fn-po-dot is-pay" aria-hidden="true"></i>${safe(s.type)} · 整单发放</small>`;
      const sourceCell=`${safe(s.batch.month)} 月结 · ${isSales?'销售薪资':'代理发放'}<small>计划 ${safe(s.batch.payoutDate||F.payoutDate(s.batch.month))} 发放</small>`;
      return `<tr>${cell(fnLink(s.description,'source',s.id)+typeMeta)}${cell(safe(s.party)+`<small>${isSales?'销售员':'代理'}</small>`)}${cell(sourceCell)}${num(s.amount)}${paidCell}${num(rem)}${cell(tag(st.status))}${cell(rowActions([fnLink('详情','source',s.id),primaryAct,fnLink('发放记录','payment-records',s.id)]))}</tr>`;
    });
    return [...orderRows,...personnelRows];
  }
  function problemCompensationRows(){
    return f.paymentOrders.filter(p=>p.kind==='problem').filter(p=>{
      const status=P.paymentState(store,p);
      return matches(`${p.id} ${p.source} ${p.order}`,p.party,status);
    }).map(p=>{
      const status=P.paymentState(store,p),paid=P.paymentPaid(f,p),rem=BigInt(p.amount)-paid;
      const orderCell=p.orderId?link(p.order,'problem-source-order',p.orderId):safe(p.order||'—');
      const partyCell=`${safe(p.party)}<small>${safe(p.recipient?.bank||'—')} · <span class="fn-cm-code">${safe(p.recipient?.number||'—')}</span></small>`;
      return `<tr>${cell(link(p.id,'payment',p.id)+`<small>${p.offlineRecorded?'线下已付补记':'问题订单赔付'}</small>`)}${cell(link(p.source,'problem-order',p.source))}${cell(orderCell)}${cell(partyCell)}${num(p.amount)}${num(paid)}${num(rem)}${cell(tag(status))}${cell(rowActions([link('详情','payment',p.id),link('执行支付','execute',p.id,!can('cash')||!isExecutable(p)),p.unknown?link('核对原结果','resolve',p.id,!can('cash')):'']))}</tr>`;
    });
  }
  function reimbursementPaymentRows(){
    return f.paymentOrders.filter(p=>p.kind==='employee').filter(p=>{
      const po=P.find(store,p.purchase).p.number;
      return matches(`${p.id} ${p.source} ${po} ${p.order}`,p.party,P.paymentState(store,p));
    }).map(p=>{
      const status=P.paymentState(store,p),paid=P.paymentPaid(f,p),po=P.find(store,p.purchase).p.number;
      return `<tr>${cell(link(p.id,'payment',p.id))}${cell(link(p.source,'bill',p.source))}${cell(link(po,'purchase',p.purchase))}${cell(safe(p.party))}${num(p.amount)}${num(paid)}${num(BigInt(p.amount)-paid)}${cell(tag(status))}${cell(rowActions([link('详情','payment',p.id),link('执行支付','execute',p.id,!can('cash')||!isExecutable(p)),p.unknown?link('核对原结果','resolve',p.id,!can('cash')):'']))}</tr>`;
    });
  }
  function billRowActions(r){
    const {p}=P.find(store,r.purchase),voided=r.state==='已作废',paused=Boolean(p.change);
    const ep=reimbursementPayment(r),epExec=Boolean(ep&&isExecutable(ep));
    const showPay=!['buyer','sales'].includes(state.role)&&r.approval==='approved'&&Boolean(ep);
    const payReason=!can('cash')?'需要财务或管理员角色才可执行支付':reimbursementBlockedReason(r);
    const canAudit=!voided&&r.approval!=='approved'&&can('bill');
    const canCorrectProof=!voided&&r.approval!=='approved'&&can('edit')&&own(r);
    const canInvoice=!voided&&canEditPurchase(p);
    const invoiceLabel=p.invoice?'补正发票':'补充发票';
    const items=[{label:'详情',attr:'data-pr',act:'bill',id:r.id}];
    if(!voided){
      if(r.approval==='pending'){
        if(canAudit)items.push({label:'财务报销核对',attr:'data-pr',act:'audit',id:r.id,disabled:paused,title:paused?'采购变更待审批，已暂停下游报销核对。':''});
        if(canCorrectProof)items.push({label:'补正垫付凭证',attr:'data-pr',act:'advance-proof',id:r.id,disabled:paused,title:paused?'采购变更待审批，暂停补正垫付凭证。':''});
      }else if(r.approval==='rejected'){
        if(canCorrectProof)items.push({label:'补正垫付凭证',attr:'data-pr',act:'advance-proof',id:r.id,disabled:paused,title:paused?'采购变更待审批，暂停补正垫付凭证。':''});
        if(canAudit)items.push({label:'财务报销核对',attr:'data-pr',act:'audit',id:r.id,disabled:paused,title:paused?'采购变更待审批，已暂停下游报销核对。':''});
      }else if(showPay){
        if(ep.unknown)items.push({label:'核对原结果',attr:'data-pr',act:'resolve',id:ep.id,disabled:!can('cash'),title:!can('cash')?'需要财务或管理员角色才可核对原付款结果':''});
        if(epExec&&can('cash'))items.push({label:'执行支付',attr:'data-pr',act:'pay-bill',id:r.id});
      }
      if(canInvoice&&!paused)items.push({label:invoiceLabel,attr:'data-pr',act:'invoice',id:r.purchase});
      if(showPay&&!(epExec&&can('cash')))items.push({label:'执行支付',attr:'data-pr',act:'pay-bill',id:r.id,disabled:true,title:payReason});
      if(canInvoice&&paused)items.push({label:invoiceLabel,attr:'data-pr',act:'invoice',id:r.purchase,disabled:true,title:'采购变更待审批，变更审批期间不能修改票据。'});
    }
    return ctx.rowActionMenu(`bill:${r.id}`,r.id,items);
  }
  function billRows(){
    return f.reimbursements.filter(r=>own(r)&&matches(r.id+' '+P.find(store,r.purchase).p.number,r.person,r.state)).map(r=>{
      return `<tr>${cell(link(r.id,'bill',r.id)+`<small>${safe(P.find(store,r.purchase).p.number)}</small>`)}${cell(safe(r.person))}${num(r.amount)}${num(r.paid)}${num(BigInt(r.amount)-BigInt(r.paid))}${cell(tag(r.state))}${cell(billRowActions(r))}</tr>`;
    });
  }
  function payableRows(){
    return f.payables.filter(a=>matches(a.id+' '+a.purchase,a.party,a.state)).map(a=>{
      const t=P.payableTotals(f,a),execs=payableExecutable(a),unknownSupplier=payableSupplierPayments(a).find(x=>x.unknown);
      const reason=!can('cash')?'需要财务或管理员角色才可执行支付':payableBlockedReason(a);
      return `<tr>${cell(link(a.id,'payable',a.id))}${cell(safe(a.party))}${num(a.amount)}${num(t.paid)}${num(t.remaining)}${num(t.planned)}${cell(tag(t.state))}${cell(rowActions([link('查看核销明细','payable',a.id),link('执行支付','pay-payable',a.id,!can('cash')||!execs.length,!can('cash')||!execs.length?reason:''),unknownSupplier?link('核对原结果','resolve',unknownSupplier.id,!can('cash')):'']))}</tr>`;
    });
  }
  function reimbursementsPage(){
    P.sync(store);if(detail?.type==='bill')return billDetail(detail.id);
    const records=f.reimbursements.filter(own),active=records.filter(r=>r.state!=='已作废');
    const summary=`<div class="od-stats">${stat(state.role==='buyer'?'本人报销金额':'报销金额',money(M.sum(active.map(r=>r.amount))),'来自已审批采购的实际垫付')}${stat('已实际报销',money(M.sum(records.map(r=>r.paid))),'按员工付款单实付回写')}${stat('待报销核对',active.filter(r=>r.approval==='pending').length,'核对垫付凭证、金额和员工')}${stat('已驳回',active.filter(r=>r.approval==='rejected').length,'补正凭证后回原核对节点')}</div>`;
    return header('报销单',state.role==='buyer'?'查看本人采购报销、补正凭证及实际到账回执。':state.role==='sales'?'查看本人作为实际垫付员工的采购报销、补正凭证及实付回执；不执行审批或付款。':'处理采购报销核对与凭证补正，核对通过后自动生成员工付款单。')+`<div class="od-work">${summary}${notice('当前仅支持采购报销。采购审批通过且有员工实际垫付时自动生成；不等收货或发票。核对通过后自动生成员工付款单，可在本页或付款管理“员工报销”／“付款汇总”点击“执行支付”；原报销单继续保留并同步回写实付。')}<section class="od-panel">${query()}${tableOrEmpty(['报销单 / 采购','垫付员工',['报销金额'],['已付'],['未付'],'状态','操作'],billRows(),'采购报销单','暂无报销单')}</section></div>`;
  }
  function paymentsPage(){
    P.sync(store);if(detail){if(detail.type==='payment')return paymentDetail(detail.id);if(detail.type==='payable')return payableDetail(detail.id);}
    const v=state.filters.payments,group=paymentGroup(),isEmptyScene=state.scene==='empty',allOrders=isEmptyScene?[]:f.paymentOrders,allPayables=isEmptyScene?[]:f.payables,allEmpPayments=allOrders.filter(p=>p.kind==='employee'),allCompPayments=allOrders.filter(p=>p.kind==='problem'),allPersonnel=isEmptyScene?[]:personnelItems();
    const allSalaryPayments=allPersonnel.filter(s=>s.batch.role==='sales'),allAgentPayments=allPersonnel.filter(s=>s.batch.role==='agent');
    const pendingCompCount=allCompPayments.filter(isExecutable).length;
    const pendingSalaryCount=allSalaryPayments.filter(isPersonnelExecutable).length;
    const pendingAgentCount=allAgentPayments.filter(isPersonnelExecutable).length;
    const totalOrdersCount=allOrders.length+allPersonnel.length;
    const totalExecCount=allOrders.filter(isExecutable).length+pendingSalaryCount+pendingAgentCount;
    const empContent=allEmpPayments.length
      ?(()=>{const rows=reimbursementPaymentRows();return rows.length?table(['付款单号','源报销单号','源采购单号','收款员工',['锁定金额'],['已付'],['未付'],'付款状态','操作'],rows.join(''),'报销付款单'):empty('暂无符合条件的报销付款单','请调整单号、收款员工或付款状态筛选条件，或重置筛选后查看。',button('重置筛选','reset'));})()
      :empty('暂无报销付款单','采购报销须先在“报销单”完成财务核对通过后，才会自动生成员工报销付款单进入本页签；此处不提供手工新建付款单。',button('前往报销单','reimbursements'));
    const compContent=allCompPayments.length
      ?(()=>{const rows=problemCompensationRows();return rows.length?table(['付款单号','源问题单','关联原订单','收款对象 / 账号快照',['锁定金额'],['已付'],['未付'],'付款状态','操作'],rows.join(''),'问题订单赔付付款单'):empty('暂无符合条件的问题订单赔付','请调整付款单、问题单、原订单、收款对象或付款状态筛选条件，或重置筛选后查看。',button('重置筛选','reset'));})()
      :empty('暂无问题订单赔付付款单','问题单经财务确认并安排赔付后，对应待执行赔付付款单会自动进入本页签与“付款汇总”；此处不提供手工新建付款单。',button('前往问题订单','problem-orders'));
    const orderRows=isEmptyScene?[]:paymentRows();
    const orderContent=orderRows.length
      ?table(['付款单 / 类型','收款对象','业务来源',['锁定金额'],['已执行'],['未执行'],'状态','操作'],orderRows.join(''),'统一付款单')
      :(v.query||v.party||v.docType||v.docStatus)
        ?empty('暂无符合条件的付款单','请调整单号、收款对象、付款类型或付款状态筛选条件，或重置筛选后查看。',button('重置筛选','reset'))
        :empty('暂无付款单','采购审批、报销核对、问题单赔付安排或工资／佣金月结生成后，对应付款与发放单会自动汇总到此处。');
    const content=group==='orders'
      ?orderContent
      :group==='reimbursement-payments'
        ?empContent
        :group==='payables'
          ?tableOrEmpty(['供应商应付','往来供应商',['账面全额'],['已核销'],['未核销'],['已安排核销'],'状态','操作'],isEmptyScene?[]:payableRows(),'供应商应付')
          :group==='problem-compensations'
            ?compContent
            :group==='employee-salary'
              ?personnelContent('sales')
              :personnelContent('agent');
    const summary=`<div class="od-stats">${stat('供应商应付账面全额',money(M.sum(allPayables.map(a=>a.amount))),'只有供应商应付，不建立员工应付')}${stat('已实际核销',money(M.sum(allPayables.map(a=>a.paid))),'付款执行后才生效')}${stat('付款单',totalOrdersCount,'采购、报销、赔付及工资／佣金全类型汇总')}${stat('待执行付款单',totalExecCount,pendingCompCount?`含待赔付 ${pendingCompCount} 笔 · 工资佣金按整单发放`:'采购／赔付可分笔，工资／佣金整单发放')}</div>`;
    const hint=group==='reimbursement-payments'
      ?'本页签承接采购报销核对通过后自动生成的员工报销付款单（与“付款汇总”及报销单来源入口共用同一付款单，不重复建单或支付）。尚未核对通过或已驳回的报销留在独立“报销单”页面处理。'
      :group==='payables'
        ?'同一采购按采购全额形成一条供应商应付。点击“执行支付”只关联本采购已生成且可执行的供应商付款单（不含员工垫付部分）；存在多个可支付阶段时须先选定单号与阶段。'
        :group==='problem-compensations'
          ?'问题单安排赔付后，赔付付款单在此显示（与“付款汇总”及问题单共用同一付款单）。可分笔支付，实付后同步回写问题单、账户余额和资金流水，不重复计损。'
          :group==='employee-salary'
            ?'仅展示销售工资发放单（基本工资＋上月完结订单销售提成），与“付款汇总”共用同一发放单；复核通过后按整单全额发放，实付后收款资料与状态锁定。'
            :group==='agent-commission'
              ?'仅展示代理佣金结算发放单（独立月结），与“付款汇总”共用同一发放单；复核通过后按整单全额发放，实付后收款资料与状态锁定。'
              :'供应商付款、员工报销和问题订单赔付可分笔支付。销售工资和代理佣金复核通过后，按整单全额发放。';
    const tabCounts={orders:totalExecCount,'reimbursement-payments':allEmpPayments.filter(isExecutable).length,payables:allPayables.filter(a=>P.payableTotals(f,a).remaining>0n).length,'problem-compensations':pendingCompCount,'employee-salary':pendingSalaryCount,'agent-commission':pendingAgentCount};
    const tabsHtml=paymentGroups.map(([id,label])=>{const count=tabCounts[id]||0;return `<button type="button" role="tab" aria-selected="${group===id}" data-pr="group" data-id="${safe(id)}"><span>${safe(label)}</span>${count?`<span class="erp-tab-badge" aria-label="待处理 ${count} 笔">${count}</span>`:''}</button>`;}).join('');
    return header('付款管理','查看全部付款，按业务类型处理待付款项并核对实付记录。')+`<div class="od-work">${summary}<div class="od-tabs fn-payment-tabs erp-tabs erp-tabs-wrap" role="tablist" aria-label="付款业务分组">${tabsHtml}</div>${notice(hint)}<section class="od-panel">${query()}${content}</section></div>`;
  }
  function billDetail(id){
    const r=f.reimbursements.find(r=>r.id===id);if(!r||(!isFinanceRead()&&!(['buyer','sales'].includes(state.role)&&own(r))))return empty('无此报销单的访问权限','仅可查看本人作为实际垫付员工的报销范围。');const {p}=P.find(store,r.purchase),payments=f.paymentOrders.filter(x=>x.source===r.id),ep=reimbursementPayment(r),epExec=!!ep&&isExecutable(ep),showPay=!['buyer','sales'].includes(state.role)&&r.approval==='approved'&&!!ep,reason=!can('cash')?'需要财务或管理员角色才可执行支付':reimbursementBlockedReason(r),status=P.progress(store,r.purchase),paidLogs=f.ledger.filter(l=>payments.some(x=>x.id===l.source));
    const records=['buyer','sales'].includes(state.role)?table(['付款时间',['实付金额'],'凭证'],paidLogs.map(l=>`<tr>${cell(safe(l.time))}${num(-BigInt(l.amount))}${cell(safe(l.proof))}</tr>`).join(''),'本人报销实付记录'):paidLogs.length?ledgerTable(paidLogs):empty('尚未实际报销','财务核对垫付事实后，由财务执行付款单。');
    const paused=Boolean(p.change);
    const headerActions=button('财务报销核对','audit',r.id,showPay?'':'od-primary',!can('bill')||r.approval==='approved'||r.state==='已作废'||paused,paused?'采购变更待审批，已暂停下游报销核对。':'')+(showPay?button('执行支付','pay-bill',r.id,'od-primary',!can('cash')||!epExec,!can('cash')||!epExec?reason:''):'')+(showPay&&ep.unknown?button('核对原结果','resolve',ep.id,'',!can('cash')):'');
    const payHint=showPay&&!epExec&&r.state!=='已付清'?notice(reimbursementBlockedReason(r)):'';
    return header(r.id,'员工已实际支付，采购审批后可先报销；收货及发票后续跟进。',headerActions)+`<div class="od-work">${payHint}${panel('报销资料',`<div class="od-panel-body">${metadata([['采购单',p.number],['供应商',p.supplierSnapshot.name],['采购总额',money(p.amount)],['锁定报销金额',money(r.amount)],['实际垫付员工',r.person],['垫付凭证',p.advanceProof],['状态',r.state],['已付金额',money(r.paid)],['未付金额',money(BigInt(r.amount)-BigInt(r.paid))],['收款户名',r.recipient.holder],['银行',r.recipient.bank],['收款账号',r.recipient.number]])}</div>`,button('补正垫付凭证','advance-proof',r.id,'',!can('edit')||!own(r)||r.approval==='approved'||r.state==='已作废'||paused,paused?'采购变更待审批，暂停补正垫付凭证。':''))}${panel('后补发票与履约',`<div class="od-panel-body">${metadata([['收货验收',status.receipt],['发票进度',status.invoice],['发票编号',p.invoice?.number||'待补票'],['公司抬头',p.invoice?.title||'待补齐'],['发票检查',P.invoiceIssues(f,p).join('；')||'资料一致']])}${notice('发票统一保存在采购单；后补或补正发票不会让已通过的报销重新审批，也不会重复生成应付或付款。')}</div>`,button('补充 / 补正发票','invoice',r.purchase,'',!canEditPurchase(p)||r.state==='已作废'||paused,paused?'采购变更待审批，变更审批期间不能修改票据。':''))}${panel('报销实付与回执',records)}${panel('报销核对记录',`<div class="od-panel-body">${logs(r.history)}</div>`)}${canViewPurchaseEntry(r.purchase)?button('查看来源采购','purchase',r.purchase):''}${state.role==='buyer'?'':payments.map(x=>button(x.id,'payment',x.id)).join('')}</div>`;
  }

  function executionTable(logs,salesReadOnly=false){
    const formatTime=v=>String(v||'').replace('T',' ');
    if(salesReadOnly){
      return table(['付款类型',['实付 / 退回'],'实际付款时间','回单凭证 / 备注'],logs.map(l=>{
        const amt=BigInt(l.amount),isOut=amt<0n;
        const amtCell=`<td class="od-number ${isOut?'':'fn-pd-text-ok'}">${isOut?money(-amt):'退回 '+money(amt)}</td>`;
        return `<tr><td>${safe(l.type)}</td>${amtCell}<td>${safe(formatTime(l.time))}</td><td>${safe(l.proof||'—')}${l.note?`<small>${safe(l.note)}</small>`:''}</td></tr>`;
      }).join(''),'实际付款凭证');
    }
    return table(['资金流水','公司付款账户',['实付 / 退回'],['入账后余额'],'实际发生 / 系统入账','回单凭证 / 备注','操作'],logs.map(l=>{
      const amt=BigInt(l.amount),isOut=amt<0n;
      const amtCell=`<td class="od-number ${isOut?'':'fn-pd-text-ok'}">${isOut?money(-amt):'退回 '+money(amt)}</td>`;
      return `<tr><td><button type="button" class="od-btn od-link" data-fn="ledger-detail" data-id="${safe(l.id)}">${safe(l.id)}</button><small>${safe(l.type)}</small></td><td>${safe(l.accountSnapshot?.title||'—')}</td>${amtCell}${num(l.balance)}<td>${safe(formatTime(l.time))}<small>${safe(l.booked)}</small></td><td>${safe(l.proof||'—')}${l.note?`<small>${safe(l.note)}</small>`:''}</td><td><button type="button" class="od-btn od-link" data-fn="ledger-detail" data-id="${safe(l.id)}">查看</button></td></tr>`;
    }).join(''),'实际执行记录');
  }
  function paymentDetail(id){
    const payment=f.paymentOrders.find(p=>p.id===id);if(!payment||!canViewPayment(payment))return empty('访问受限',state.role==='buyer'?'本人实付请从报销单查看。':'仅可查看本人订单关联采购的付款记录与凭证。');
    const isSalesReadOnly=state.role==='sales';
    const status=P.paymentState(store,payment),paid=P.paymentPaid(f,payment),total=BigInt(payment.amount||'0'),rem=total-paid;
    const isProb=payment.kind==='problem',isEmp=payment.kind==='employee';
    const purchase=isProb?null:P.find(store,payment.purchase).p,po=purchase?.number||'',rb=isEmp?f.reimbursements.find(r=>r.id===payment.source):null;
    const probOrder=isProb?(f.problemOrders||[]).find(x=>x.id===payment.source):null;
    const records=f.ledger.filter(l=>l.source===id),execPct=total>0n?Math.min(100,Math.max(0,Number((paid*1000n)/total)/10)):100;
    const headerDesc=isProb?`问题订单赔付 · 源问题单 ${payment.source} · 原订单 ${payment.order} · ${payment.party}`:isEmp?`员工报销付款 · 源报销单 ${payment.source} · ${payment.party}`:`供应商付款（${payment.stageLabel||'全款'}）· 采购单 ${po} · ${payment.party}`;
    const headerActions=isSalesReadOnly
      ?button('回查采购','purchase',payment.purchase)
      :(isProb?button('回查问题单','problem-order',payment.source)+(payment.orderId?button('查看原订单','problem-source-order',payment.orderId):'') :(canViewPurchaseEntry(payment.purchase)?button('回查采购','purchase',payment.purchase):'')+(isEmp?button('查看来源报销','bill',payment.source):''))+(payment.unknown?button('核对原结果','resolve',id,'',!can('cash')):'')+button('执行支付','execute',id,'od-primary',!can('cash')||!['待执行','部分已支付'].includes(status));
    const dotCls=isProb?'is-prob':isEmp?'is-emp':'is-comp';
    const statsHtml=`<div class="od-stats fn-pd-stats fn-pay-stats"><div class="od-stat"><span><i class="fn-po-dot ${dotCls}" aria-hidden="true"></i>锁定付款金额</span><strong>${money(payment.amount)}</strong><small>${isProb?'问题单赔付额度':'上游锁定'} · 已执行 ${execPct}%</small><div class="fn-pd-meter ${isEmp?'is-emp':isProb?'is-prob':''}" aria-hidden="true"><i style="width:${execPct}%"></i></div></div><div class="od-stat"><span>已执行净额</span><strong>${money(paid)}</strong><small>${records.length?(isSalesReadOnly?`共 ${records.length} 笔实际付款记录`:`共 ${records.length} 笔实际流水`):(isSalesReadOnly?'待实际支付':'待执行不扣减公司余额')}</small></div><div class="od-stat ${rem===0n?'is-settled':'is-due'}"><span>当前未执行金额</span><strong>${money(rem)}</strong><small>${rem===0n?'本付款单已全额支付':'剩余可执行额度'}</small></div></div>`;
    const banner=payment.unknown
      ?`<div class="fn-pd-banner is-warn"><span>结果待核对</span><p>${isProb?'原赔付交易结果尚未核实，暂未登记公司出账或回写问题单；核实前禁止重复支付。':'原交易结果尚未核实，暂未登记出账或核销；核实前禁止重复支付。'}</p></div>`
      :isProb&&probOrder?.financeStatus==='变更待确认'
        ?`<div class="fn-pd-banner is-warn"><span>变更待确认</span><p>源问题单 ${safe(payment.source)} 存在待财务重新确认的金额变更，当前暂停付款执行。</p></div>`
        :!isProb&&purchase?.change
          ?`<div class="fn-pd-banner is-warn"><span>变更暂停</span><p>来源采购单 ${safe(po)} 存在待审批变更，当前暂停付款执行。</p></div>`
          :status==='已作废'
            ?`<div class="fn-pd-banner is-err"><span>已作废</span><p>${isProb?'因源问题单变更或作废，本未执行赔付付款单已作废并保留留痕。':'因上游变更，本未执行付款单已作废并保留留痕。'}</p></div>`
            :status==='已支付'
              ?`<div class="fn-pd-banner is-ok"><span>已支付</span><p>${isProb?'款项已全额实付，已同步回写源问题单实付进度、公司账户余额与资金流水，不重复计损或二次扣减利润。':'款项已全额实付，对应供应商应付核销及来源单据已同步回写。'}</p></div>`
              :'';
    const metaFields=isProb
      ?`<div><dt>付款状态</dt><dd>${tag(status)}</dd></div><div><dt>付款类型</dt><dd><span class="fn-type-inline"><i class="fn-po-dot is-prob" aria-hidden="true"></i>问题订单赔付</span></dd></div><div><dt>源问题单</dt><dd class="fn-pay-src-val">${link(payment.source,'problem-order',payment.source)}${probOrder?tag(probOrder.processStatus):''}</dd></div><div><dt>关联原订单</dt><dd class="fn-pd-mono">${payment.orderId?link(payment.order,'problem-source-order',payment.orderId):safe(payment.order)}</dd></div><div><dt>收款对象</dt><dd>${safe(payment.party)}</dd></div><div><dt>业务口径</dt><dd>独立赔付 · 不核销采购应付，不计入报销／工资</dd></div>`
      :isEmp
        ?`<div><dt>付款状态</dt><dd>${tag(status)}</dd></div><div><dt>付款类型</dt><dd><span class="fn-type-inline"><i class="fn-po-dot is-emp" aria-hidden="true"></i>员工报销付款</span></dd></div><div><dt>源报销单</dt><dd class="fn-pay-src-val">${isSalesReadOnly?`<strong>${safe(payment.source)}</strong>`:link(payment.source,'bill',payment.source)}${rb?tag(rb.state):''}</dd></div><div><dt>源采购单</dt><dd>${link(po,'purchase',payment.purchase)}</dd></div><div><dt>收款员工</dt><dd>${safe(payment.party)}</dd></div><div class="fn-pd-meta-wide"><dt>员工垫付凭证</dt><dd>${safe(purchase.advanceProof||'—')}</dd></div>`
        :`<div><dt>付款状态</dt><dd>${tag(status)}</dd></div><div><dt>付款类型 / 阶段</dt><dd><span class="fn-type-inline"><i class="fn-po-dot is-comp" aria-hidden="true"></i>供应商付款 · ${safe(payment.stageLabel||'全款')}</span></dd></div><div><dt>来源采购单</dt><dd>${link(po,'purchase',payment.purchase)}</dd></div><div><dt>关联订单</dt><dd class="fn-pd-mono">${safe(payment.order||'无关联订单')}</dd></div>`;
    const recipientCard=`<div class="fn-pay-recipient-card"><div class="fn-pay-recipient-head"><span>固定收款资料</span><small>${isProb?'问题单手填快照 · 保留前导零，执行时不可改写历史':'上游审批锁定 · 不可在付款单修改'}</small></div><dl class="fn-pay-recipient-grid"><div><dt>收款户名</dt><dd>${safe(payment.recipient.holder)}</dd></div><div><dt>开户银行</dt><dd>${safe(payment.recipient.bank)}</dd></div><div><dt>收款账号</dt><dd class="fn-pay-acct">${safe(payment.recipient.number)}</dd></div></dl></div>`;
    const infoPanel=panel('锁定付款信息',`<div class="od-panel-body fn-pd-info-body"><dl class="od-metadata fn-pd-meta-base">${metaFields}</dl>${recipientCard}</div>`);
    const execPanel=panel(isSalesReadOnly?'实际付款记录与凭证':'实际执行记录',records.length?executionTable(records,isSalesReadOnly):empty('尚未实付',isProb?'待执行赔付付款单不扣减公司余额；实际出账后同步回写源问题单、公司账户余额与资金流水，不重复计损。':isSalesReadOnly?'财务实际支付后可在此查看付款记录与回单凭证。':'待执行付款单不减少公司余额或供应商应付。'));
    const probSummary=isProb&&probOrder&&window.ProblemOrderModel?window.ProblemOrderModel.paymentTotals(store,probOrder):null;
    const offsetPanel=isProb
      ?panel('源问题单与赔付回写说明',`<div class="od-panel-body fn-pd-compact-body">${probSummary?`<div class="fn-pay-offset-card"><div class="fn-pay-offset-top"><div><span class="fn-pd-doc-kind">源问题单</span>${link(payment.source,'problem-order',payment.source)}</div>${tag(probSummary.status)}</div><div class="fn-pay-offset-nums"><div><span>问题单确认赔付总额</span><strong>${money(probSummary.confirmed)}</strong></div><div><span>问题单累计已付 / 剩余待付</span><strong>${money(probSummary.paid)} / ${money(probSummary.remaining)}</strong></div></div><small>与问题单详情共用同一付款单与剩余额度；实付同步回写问题单、公司账户余额与资金流水，不核销采购应付、不重复计损。</small></div>`:''}${notice(`本付款单关联问题单 ${safe(payment.source)}（原订单 ${safe(payment.order)}），不生成供应商应付或采购报销，不计入员工工资；实际支付仅扣减公司 CNY 账户余额并生成资金流水，不再次扣减经营利润。`)}</div>`)
      :panel('付款核销明细',`<div class="od-panel-body fn-pd-compact-body"><div class="fn-pay-offset-list">${payment.offsets.map(x=>{const ap=f.payables.find(a=>a.id===x.payable),apState=ap?P.payableTotals(f,ap).state:'';return `<div class="fn-pay-offset-card"><div class="fn-pay-offset-top"><div><span class="fn-pd-doc-kind">供应商应付</span>${isSalesReadOnly?`<strong>${safe(x.payable)}</strong>`:link(x.payable,'payable',x.payable)}</div>${apState?tag(apState):''}</div><div class="fn-pay-offset-nums"><div><span>计划核销金额</span><strong>${money(x.amount)}</strong></div><div><span>本单已实际核销</span><strong>${money(paid)}</strong></div></div><small>财务实际执行后按实付净额生效；一张付款单只核销对应采购的唯一供应商应付。</small></div>`;}).join('')}</div></div>`);
    const historyPanel=panel('付款留痕',`<div class="od-panel-body">${detailLogs(payment.history)}</div>`);
    return header(id,headerDesc,headerActions)+`<div class="od-work fn-pd-work">${statsHtml}${banner}${infoPanel}${execPanel}<div class="fn-pd-bottom">${offsetPanel}${historyPanel}</div></div>`;
  }
  function payableDetail(id){
    const a=f.payables.find(a=>a.id===id);if(!a||!isFinanceRead())return empty('访问受限','供应商应付仅供财务查阅。');
    const t=P.payableTotals(f,a),{p}=P.find(store,a.purchase),pt=P.totals(f,a.purchase),pStatus=P.progress(store,a.purchase);
    const payments=f.paymentOrders.filter(x=>x.offsets.some(y=>y.payable===id)),execs=payableExecutable(a),unknownSupplier=payableSupplierPayments(a).find(x=>x.unknown);
    const reason=!can('cash')?'需要财务或管理员角色才可执行支付':payableBlockedReason(a);
    const totalAmt=BigInt(a.amount||'0'),empAmt=BigInt(p.employeeAmount||'0'),supAmt=BigInt(p.supplierAmount||'0');
    const offsetPct=totalAmt>0n?Math.min(100,Math.max(0,Number((t.paid*1000n)/totalAmt)/10)):100;
    const empPct=totalAmt>0n?Number((empAmt*1000n)/totalAmt)/10:0,supPct=Math.max(0,Number((100-empPct).toFixed(1)));
    const headerActions=button('查看采购单','purchase',a.purchase)+(unknownSupplier?button('核对原结果','resolve',unknownSupplier.id,'',!can('cash')):'')+button('执行支付','pay-payable',id,'od-primary',!can('cash')||!execs.length,!can('cash')||!execs.length?reason:'');
    const statsHtml=`<div class="od-stats fn-pd-stats"><div class="od-stat"><span>账面全额</span><strong>${money(a.amount)}</strong><small>已核销 ${offsetPct}% · 仅建供应商应付</small><div class="fn-pd-meter" aria-hidden="true"><i style="width:${offsetPct}%"></i></div></div><div class="od-stat"><span>已实际核销</span><strong>${money(t.paid)}</strong><small>${safe(t.state)}</small></div><div class="od-stat ${t.remaining===0n?'is-settled':'is-due'}"><span>未核销</span><strong>${money(t.remaining)}</strong><small>${t.remaining===0n?'本应付已全部核销结清':'未执行付款不提前核销'}</small></div><div class="od-stat"><span>已安排核销</span><strong>${money(t.planned)}</strong><small>包括尚待执行的付款单</small></div></div>`;
    const banner=execs.length
      ?`<div class="fn-pd-banner is-info"><span>可执行支付</span><p>当前可执行供应商付款（${execs.length} 笔）：${execs.map(x=>`${safe(x.id)}（${safe(x.stageLabel||'全款')}，剩余 ${money(remainingAmount(x))}）`).join('；')}。点击“执行支付”直接关联对应供应商付款单，不包含员工垫付部分。</p></div>`
      :t.remaining===0n
        ?`<div class="fn-pd-banner is-ok"><span>已结清</span><p>本供应商应付已全部核销结清。${p.invoice?'发票已到：'+safe(p.invoice.number)+'。':'发票仍可后续补充核对。'}</p></div>`
        :`<div class="fn-pd-banner is-warn"><span>暂不可付款</span><p>${safe(payableBlockedReason(a))}</p></div>`;
    const splitBox=`<div class="fn-pd-split-box"><div class="fn-pd-split-head"><span>应付核销构成</span><small>同一供应商应付由员工报销付款与公司直付供应商共同核销，互不重复支付</small></div><div class="fn-po-split-bar" aria-hidden="true"><span class="is-emp" style="width:${empPct}%"></span><span class="is-comp" style="width:${supPct}%"></span></div><div class="fn-pd-split-grid"><div><span><i class="fn-po-dot is-emp" aria-hidden="true"></i>员工垫付报销核销</span><strong>${money(empAmt)}</strong><small>${empAmt>0n?`已核销 ${money(pt.employee)} · 剩余 ${money(empAmt-pt.employee)}（由报销单／付款管理“员工报销”执行）`:'无员工垫付'}</small></div><div><span><i class="fn-po-dot is-comp" aria-hidden="true"></i>公司直付供应商</span><strong>${money(supAmt)}</strong><small>${supAmt>0n?`已核销 ${money(pt.supplier)} · 剩余 ${money(supAmt-pt.supplier)}（${safe(termsLabel(p))}）`:'无需公司直付'}</small></div><div><span>发票与见票条件</span><strong>${p.invoice?safe(p.invoice.number):'待补票'}</strong><small>${p.invoice?`发票全额 ${money(p.invoice.amount)} · `:''}${supAmt===0n?'不适用见票付款':p.invoiceRequired?(p.paymentTerms==='deposit'?'尾款须票后付款':'约定见票付款'):'未约定见票付款'}</small></div></div></div>`;
    const contextPanel=panel('应付构成与采购快照',`<div class="od-panel-body fn-pd-info-body"><dl class="od-metadata fn-pd-meta-base"><div><dt>来源采购单</dt><dd>${link(p.number,'purchase',a.purchase)}</dd></div><div><dt>往来供应商</dt><dd>${safe(a.party)}</dd></div><div><dt>供应商付款约定</dt><dd>${safe(termsLabel(p))}</dd></div><div><dt>发票核对进度</dt><dd>${tag(pStatus.invoice)}</dd></div></dl>${splitBox}</div>`);
    const paymentsPanel=panel('关联付款与核销',payments.length?table(['付款单','付款类型 / 阶段','实际收款对象',['计划核销'],['实际核销'],['剩余未付'],'状态','操作'],payments.map(x=>{const st=P.paymentState(store,x),paidAmt=P.paymentPaid(f,x),remAmt=BigInt(x.amount)-paidAmt,isEmp=x.kind==='employee';return `<tr>${cell(link(x.id,'payment',x.id))}${cell(`<span class="fn-type-inline"><i class="fn-po-dot ${isEmp?'is-emp':'is-comp'}" aria-hidden="true"></i>${safe(isEmp?'员工报销付款':'供应商付款 · '+(x.stageLabel||'全款'))}</span>`)}${cell(safe(x.party)+(isEmp?'<small>员工报销实付</small>':'<small>供应商实付</small>'))}${num(x.amount)}${num(paidAmt)}${num(remAmt)}${cell(tag(st))}${cell(rowActions([link('详情','payment',x.id),link('执行支付','execute',x.id,!can('cash')||!isExecutable(x)),x.unknown?link('核对原结果','resolve',x.id,!can('cash')):'']))}</tr>`;}).join(''),'应付关联付款'):empty('尚未生成关联付款单','待上游报销核对通过或满足供应商付款约定后，自动生成待执行付款单。'));
    return header(id,`${a.party} · 采购单 ${p.number} · 一张采购对应一条全额供应商应付`,headerActions)+`<div class="od-work fn-pd-work">${statsHtml}${banner}${contextPanel}${paymentsPanel}</div>`;
  }
  const iconPlus=`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.25v9.5M3.25 8h9.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  const iconRefresh=`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.35-3.42M13 3.25v2.5h-2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const iconTrash=`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 4.5h9M6.25 4.5V3.25h3.5V4.5M5 4.5l.5 8h5l.5-8M6.75 7v3.25M9.25 7v3.25" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const iconCheck=`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const iconClip=`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 4.5 6 9a1.8 1.8 0 0 0 2.55 2.55l4.95-4.95a3.2 3.2 0 1 0-4.53-4.53L3.7 7.34a4.6 4.6 0 0 0 6.5 6.5l4.05-4.05" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const iconClose=`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  const iconSearch=`<svg class="fn-po-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7.25" cy="7.25" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m10.75 10.75 2.75 2.75" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const iconEdit=`<svg class="fn-po-icon fn-po-icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M11.5 2.5a1.5 1.5 0 0 1 2.12 2.12L6.2 12.04l-2.95.71.71-2.95 7.54-7.3Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const moneyField=(label,name,value,attrs='',extra='')=>`<div class="od-field"><span>${safe(label)}</span><div class="od-price-entry fn-po-money-entry"><span class="od-price-prefix" aria-hidden="true">¥</span><input name="${safe(name)}" value="${safe(value)}" ${attrs}></div>${extra}</div>`;
  const choiceCard=(name,value,title,desc,checked)=>`<label class="fn-po-choice"><input type="radio" name="${safe(name)}" value="${safe(value)}" ${checked?'checked':''}><span class="fn-po-choice-radio" aria-hidden="true"></span><span class="fn-po-choice-copy"><strong>${safe(title)}</strong><small>${safe(desc)}</small></span></label>`;
  let pickerDialog=null,pickerState=null;
  function orderTriggerContent(o,locked,placeholder='点击选择关联订单…'){
    return `<span class="fn-po-order-value">${o?`<strong>${safe(o.number)}</strong><span class="fn-po-order-cust">${safe(o.customer)}</span>`:`<span class="fn-po-order-placeholder">${safe(placeholder)}</span>`}</span><span class="fn-po-order-action">${locked?'已锁定':`${iconSearch}<span>${o?'更换':'选择'}</span>`}</span>`;
  }
  function syncOrderTrigger(){
    const d=state.modal?.draft;if(!d)return;
    const o=store.orders.find(x=>x.id===d.order),hidden=dialog.querySelector('input[name="order"]'),btn=dialog.querySelector('[data-pr="pick-order"]');
    if(hidden)hidden.value=d.order||'';
    if(btn){
      btn.classList.toggle('is-selected',!!o);
      btn.setAttribute('aria-invalid','false');
      btn.title=o?`${o.number} · ${o.customer}`:'点击选择关联订单';
      btn.innerHTML=orderTriggerContent(o,btn.disabled);
    }
  }
  function closeOrderPicker(restoreFocus=true){
    const selector=pickerState?.config?.triggerSelector||'[data-pr="pick-order"]';
    if(pickerDialog?.open)pickerDialog.close();
    if(restoreFocus)dialog.querySelector(selector)?.focus();
  }
  function confirmOrderPicker(){
    const chosen=pickerState?.selected;if(!chosen)return;
    const cfg=pickerState.config;
    closeOrderPicker(false);
    cfg.onSelect(chosen);
  }
  function syncOrderPickerSelection(){
    if(!pickerDialog||!pickerState)return;
    const allOrders=pickerState.config.orders();
    pickerDialog.querySelectorAll('tr[data-pr-order-row]').forEach(row=>{
      const sel=row.dataset.prOrderRow===pickerState.selected;
      row.classList.toggle('is-selected',sel);
      row.setAttribute('aria-selected',String(sel));
      const radio=row.querySelector('input[name="pickerOrderChoice"]');
      if(radio)radio.checked=sel;
    });
    const selOrder=allOrders.find(o=>o.id===pickerState.selected);
    const footEl=pickerDialog.querySelector('[data-pr-picker-selected]');
    if(footEl)footEl.innerHTML=selOrder?`已选：<strong>${safe(selOrder.number)}</strong> · ${safe(selOrder.customer)}<span>（${selOrder.rows.length} 项商品 · ${money(selOrder.total,selOrder.currency)}）</span>`:'请点击列表中的订单进行选择';
    const okBtn=pickerDialog.querySelector('[data-pr-picker="confirm"]');
    if(okBtn)okBtn.disabled=!selOrder;
  }
  function renderOrderPickerResults(){
    if(!pickerDialog||!pickerState)return;
    const cfg=pickerState.config,allOrders=cfg.orders();
    const q=pickerState.query.trim().toLowerCase();
    const filtered=allOrders.filter(o=>{
      const hitQ=!q||o.number.toLowerCase().includes(q)||o.customer.toLowerCase().includes(q)||(o.contact||'').toLowerCase().includes(q)||o.rows.some(r=>(r.name||'').toLowerCase().includes(q));
      const hitSales=!pickerState.sales||o.salesId===pickerState.sales;
      const hitStatus=!pickerState.status||M.status(o)===pickerState.status;
      const hitCur=!pickerState.currency||o.currency===pickerState.currency;
      return hitQ&&hitSales&&hitStatus&&hitCur;
    });
    const totalPages=Math.max(1,Math.ceil(filtered.length/pickerState.pageSize));
    pickerState.page=Math.min(Math.max(1,pickerState.page),totalPages);
    const start=(pickerState.page-1)*pickerState.pageSize,pageRows=filtered.slice(start,start+pickerState.pageSize);
    const currentOrder=cfg.currentOrderId||'';
    const metaEl=pickerDialog.querySelector('[data-pr-picker-meta]');
    if(metaEl)metaEl.textContent=filtered.length===allOrders.length?`共 ${allOrders.length} ${cfg.metaUnit}`:`已筛选 ${filtered.length} / ${allOrders.length} ${cfg.metaUnit}`;
    const bodyEl=pickerDialog.querySelector('[data-pr-picker-results]');
    if(bodyEl){
      if(!filtered.length){
        bodyEl.innerHTML=`<div class="fn-po-picker-empty"><strong>${safe(cfg.emptyTitle)}</strong><span>${safe(cfg.emptyHint)}</span><button type="button" class="od-btn" data-pr-picker="reset">重置筛选</button></div>`;
      }else{
        const rowsHtml=pageRows.map(o=>{
          const selected=pickerState.selected===o.id,isCurrent=currentOrder===o.id,st=M.status(o);
          const firstItem=o.rows[0]?.name||'无商品明细';
          const itemsSummary=o.rows.length>1?`${firstItem} 等 ${o.rows.length} 项`:`${firstItem}（1 项）`;
          return `<tr class="fn-po-picker-row${selected?' is-selected':''}" data-pr-order-row="${safe(o.id)}" tabindex="0" aria-selected="${selected}">
            <td class="fn-po-picker-check"><input type="radio" name="pickerOrderChoice" value="${safe(o.id)}" ${selected?'checked':''} aria-label="选择订单 ${safe(o.number)}"></td>
            <td><div class="fn-po-picker-num"><strong>${safe(o.number)}</strong>${isCurrent?'<span class="od-badge">当前关联</span>':''}</div><small>${safe(o.created)}</small></td>
            <td><strong>${safe(o.customer)}</strong><small>${safe(o.contact||'未填写联系人')}</small></td>
            <td>${safe(o.salesperson)}<small>${safe(o.agent||'无代理')}</small></td>
            <td class="fn-po-picker-goods"><span>${safe(itemsSummary)}</span><small>${safe(o.payment||'—')}</small></td>
            <td>${ctx.badge(st)}<small>${safe(cfg.statusSubtext(o))}</small></td>
            <td class="od-number"><strong>${money(o.total,o.currency)}</strong><small>税金 ${money(o.tax,o.currency)}</small></td>
          </tr>`;
        }).join('');
        bodyEl.innerHTML=`<div class="od-tablewrap" role="region" aria-label="${safe(cfg.tableLabel)}" tabindex="0"><table class="fn-po-picker-table"><thead><tr><th scope="col" class="fn-po-picker-check"><span class="od-sr-only">选择</span></th><th scope="col">订单编号 / 下单时间</th><th scope="col">客户 / 联系人</th><th scope="col">销售归属</th><th scope="col">订单商品概览</th><th scope="col">${safe(cfg.statusColHeader)}</th><th scope="col" class="od-number">订单总售价</th></tr></thead><tbody>${rowsHtml}</tbody></table></div><div class="fn-po-picker-pager"><span>第 ${pickerState.page} / ${totalPages} 页 · 共 ${filtered.length} 条</span><div class="od-actions"><button type="button" class="od-btn" data-pr-picker="prev" ${pickerState.page<=1?'disabled':''}>上一页</button><button type="button" class="od-btn" data-pr-picker="next" ${pickerState.page>=totalPages?'disabled':''}>下一页</button></div></div>`;
      }
    }
    syncOrderPickerSelection();
  }
  function openOrderPicker(customConfig=null){
    const cfg=customConfig||{
      orders:()=>store.orders.filter(x=>!x.closed&&!x.cancelled&&(state.role!=='sales'||x.salesId===state.currentSalesId)),
      currentOrderId:state.modal?.draft?.order||'',
      title:'选择关联订单',
      subtitle:'仅展示未完结订单；选定后将自动带入该订单的商品明细作为采购起点（双击行可快速选用）。',
      statusOptions:[['','全部未完结'],['收款中','收款中'],['待完结','待完结']],
      metaUnit:'笔未完结订单',
      emptyTitle:'未找到符合条件的未完结订单',
      emptyHint:'请调整订单编号、客户名称或筛选条件后重试；已完结订单不支持新增采购。',
      tableLabel:'可选未完结订单列表',
      statusColHeader:'状态 / 采购',
      statusSubtext:o=>{const n=o.purchases?.length||0;return n?`已关联 ${n} 张采购`:'暂无关联采购';},
      triggerSelector:'[data-pr="pick-order"]',
      onSelect:chosen=>{
        const current=state.modal?.draft?.order||'';
        if(chosen===current){dialog.querySelector('[data-pr="pick-order"]')?.focus();return;}
        reload(chosen);
      }
    };
    if(!customConfig&&!state.modal?.draft)return;
    const btn=dialog.querySelector(cfg.triggerSelector);
    if(btn?.disabled)return;
    if(!pickerDialog){
      pickerDialog=document.createElement('dialog');
      pickerDialog.className='fn-po-order-dialog';
      pickerDialog.dataset.kind='finance-procurement-order-picker';
      pickerDialog.setAttribute('aria-labelledby','pr-order-picker-title');
      root.append(pickerDialog);
      pickerDialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();closeOrderPicker();});
      pickerDialog.addEventListener('keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeOrderPicker();return;}
        if(e.key==='Enter'){
          const row=e.target.closest('tr[data-pr-order-row]');
          if(row){e.preventDefault();pickerState.selected=row.dataset.prOrderRow;confirmOrderPicker();}
        }
      });
      pickerDialog.addEventListener('input',e=>{
        const fKey=e.target.dataset?.prPickerFilter;if(!fKey||!pickerState)return;
        pickerState[fKey]=e.target.value;pickerState.page=1;renderOrderPickerResults();
      });
      pickerDialog.addEventListener('change',e=>{
        if(!pickerState)return;
        if(e.target.tagName==='SELECT'&&e.target.dataset?.prPickerFilter){pickerState[e.target.dataset.prPickerFilter]=e.target.value;pickerState.page=1;renderOrderPickerResults();return;}
        if(e.target.name==='pickerOrderChoice'){pickerState.selected=e.target.value;syncOrderPickerSelection();}
      });
      pickerDialog.addEventListener('click',e=>{
        const act=e.target.closest('[data-pr-picker]')?.dataset.prPicker;
        if(act==='close'){closeOrderPicker();return;}
        if(act==='confirm'){confirmOrderPicker();return;}
        if(act==='prev'){pickerState.page--;renderOrderPickerResults();return;}
        if(act==='next'){pickerState.page++;renderOrderPickerResults();return;}
        if(act==='reset'){
          pickerState.query='';pickerState.sales='';pickerState.status='';pickerState.currency='';pickerState.page=1;
          pickerDialog.querySelectorAll('[data-pr-picker-filter]').forEach(el=>{el.value='';});
          renderOrderPickerResults();pickerDialog.querySelector('[data-pr-picker-filter="query"]')?.focus();return;
        }
        const row=e.target.closest('tr[data-pr-order-row]');
        if(row){pickerState.selected=row.dataset.prOrderRow;syncOrderPickerSelection();}
      });
      pickerDialog.addEventListener('dblclick',e=>{
        const row=e.target.closest('tr[data-pr-order-row]');
        if(row){pickerState.selected=row.dataset.prOrderRow;confirmOrderPicker();}
      });
    }
    const allOrders=cfg.orders();
    const salesList=[...new Map(allOrders.map(o=>[o.salesId,o.salesperson])).entries()];
    pickerState={query:'',sales:'',status:'',currency:'',page:1,pageSize:6,selected:cfg.currentOrderId||'',config:cfg};
    pickerDialog.innerHTML=`<header class="od-dialog-head"><div class="fn-po-head-copy"><h2 id="pr-order-picker-title">${safe(cfg.title)}</h2><p class="fn-po-head-sub">${safe(cfg.subtitle)}</p></div><button type="button" class="od-btn fn-po-close-btn" data-pr-picker="close" aria-label="关闭订单选择弹窗" title="关闭 (Esc)">${iconClose}</button></header><div class="fn-po-picker-bar"><div class="fn-po-picker-filters"><label class="od-field fn-po-picker-search"><span>关键字搜索</span><div class="fn-po-search-box">${iconSearch}<input type="search" data-pr-picker-filter="query" placeholder="输入订单编号、客户名称、联系人或商品名称…"></div></label><label class="od-field"><span>归属销售</span><select data-pr-picker-filter="sales"><option value="">全部销售</option>${salesList.map(([id,name])=>`<option value="${safe(id)}">${safe(name)}</option>`).join('')}</select></label><label class="od-field"><span>订单状态</span><select data-pr-picker-filter="status">${cfg.statusOptions.map(([val,label])=>`<option value="${safe(val)}">${safe(label)}</option>`).join('')}</select></label><label class="od-field"><span>订单币种</span><select data-pr-picker-filter="currency"><option value="">全部币种</option><option value="CNY">CNY</option><option value="TWD">TWD</option></select></label><button type="button" class="od-btn" data-pr-picker="reset">重置筛选</button></div><div class="fn-po-picker-meta" data-pr-picker-meta></div></div><div class="od-dialog-body fn-po-picker-body" data-pr-picker-results></div><footer class="od-dialog-footer"><div class="fn-po-picker-selected" data-pr-picker-selected aria-live="polite"></div><button type="button" class="od-btn" data-pr-picker="close">取消</button><button type="button" class="od-btn od-primary" data-pr-picker="confirm" disabled>确认选择</button></footer>`;
    renderOrderPickerResults();
    pickerDialog.showModal();
    pickerDialog.querySelector('[data-pr-picker-filter="query"]')?.focus();
  }
  function syncPurchaseProof(){
    const card=dialog.querySelector('.fn-po-proof');if(!card)return;
    const ready=!!state.modal?.proof;
    card.classList.toggle('is-ready',ready);
    const text=card.querySelector('[data-pr-proof]');if(text)text.textContent=ready?state.modal.proof:(text.dataset.emptyText||'尚未添加员工实际付款凭证');
    const trigger=card.querySelector('[data-pr="proof"]');if(trigger)trigger.textContent=ready?'更换演示凭证':'添加演示凭证';
    const clear=card.querySelector('[data-pr="clear-proof"]');if(clear)clear.hidden=!ready;
  }
  function openPurchase(id='',orderId='',changing=false){
    if(!can('edit'))return;const entry=id?P.find(store,id):null,old=entry?.p,o=entry?.o||store.orders.find(o=>o.id===orderId&&!o.closed&&!o.cancelled);
    if(old&&(old.legacy||o?.closed||!canEditPurchase(old)||old.state==='已取消'||(!changing&&!['草稿','已驳回'].includes(old.state))))return;
    const draft={order:o?.id||'',number:old?.number||'',version:old?.version||0,rows:old?structuredClone(old.rows):o?F.purchaseRows(o):[]};
    const initMode=old?.advanceMode||'none',initTerms=old?(old.paymentTerms||'after-receipt'):'prepay',initDeposit=old?.paymentTerms==='deposit'&&BigInt(old?.depositAmount||'0')>0n?rawMoney(old.depositAmount):'';
    const supplierChoices=f.suppliers.filter(s=>s.enabled).map(s=>[s.id,s.name]);
    if(old?.supplier&&!supplierChoices.some(([sid])=>sid===old.supplier)){
      const origSup=f.suppliers.find(s=>s.id===old.supplier);
      supplierChoices.unshift([old.supplier,`${origSup?.name||old.supplierSnapshot?.name||'原供应商'}（已停用 · 保留原供应商）`]);
    }
    state.modal={proof:old?.advanceProof||''};
    const changeBanner=changing?`<section class="fn-po-card fn-po-change-card" aria-labelledby="pr-change-title"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step fn-po-step-warn">变</span><div><h3 id="pr-change-title">采购变更说明</h3><p>原采购单 ${safe(displayNumber(old))}（原总额 ${money(old.amount)}）。变更审批通过前将暂停下游执行，已实付金额与记录保持不变。</p></div></div></header><div class="fn-po-card-body">${field('变更原因 *','reason','','placeholder="请说明价格、数量、供应商或付款约定的调整原因"')}</div></section>`:'';
    const orderControl=`<div class="od-field"><span>关联订单（选填）</span><input type="hidden" name="order" value="${safe(draft.order)}"><button type="button" class="fn-po-order-trigger${o?' is-selected':''}" data-pr="pick-order" ${old?'disabled':''} aria-haspopup="dialog" aria-label="选择关联订单（选填）" title="${safe(o?`${o.number} · ${o.customer}`:'选填；不选择时按独立采购手工维护明细')}">${orderTriggerContent(o,!!old)}</button><small>可不关联订单独立采购；选择订单仅作追溯并带入商品，不回写订单。</small></div>`;
    const baseSection=`<section class="fn-po-card" aria-labelledby="pr-base-title"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">1</span><div><h3 id="pr-base-title">基本信息</h3><p>${old?`单号 ${safe(displayNumber(old))} · 可独立维护明细与付款约定`:'草稿不提前取正式号，首次成功提交审批取得 PO-YYYYMMDD-流水'}</p></div></div></header><div class="fn-po-card-body"><div class="fn-po-base-grid">${orderControl}${select('供应商 *','supplier',[['','请选择供应商'],...supplierChoices],old?.supplier||'')}${field('采购人','owner',old?.owner||purchaserName(),'readonly','系统记录实际创建者，后续维护不改变归属。')}${field('业务日期 *','time',old?.time||time().slice(0,10),'type="date"')}${field('第三方采购单号','thirdPartyNumber',old?.thirdPartyNumber||'','maxlength="128" placeholder="如 1688 / 淘宝 / 供应商平台单号（选填）"')}${field('采购备注','description',old?.description||'','placeholder="补充交期、对账或其他采购说明（选填）"')}</div></div></section>`;
    const linesSection=`<section class="fn-po-card fn-purchase-lines" aria-labelledby="pr-lines-title"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">2</span><div><div class="fn-po-title-row"><h3 id="pr-lines-title">采购明细</h3><span class="fn-po-count-badge" data-pr-row-count>${draft.rows.length} 项</span></div><p>商品、材料及同供应商结算的运费、包装费均作为明细录入，按 CNY 汇总总额</p></div></div><div class="od-actions"><button type="button" class="od-btn fn-po-btn-icon" data-pr="reload" ${draft.order?'':'disabled'}>${iconRefresh}<span>重新带入订单商品</span></button><button type="button" class="od-btn fn-po-btn-accent fn-po-btn-icon" data-pr="add-row">${iconPlus}<span>添加采购项</span></button></div></header><div class="fn-po-card-body fn-po-lines-body"><div id="pr-rows"></div></div></section>`;
    const employeeProof=`<div class="fn-po-proof${old?.advanceProof?' is-ready':''}"><div class="fn-po-proof-lead"><span class="fn-po-proof-icon" aria-hidden="true">${iconClip}${iconCheck}</span><div class="fn-po-proof-copy"><strong>员工垫付凭证 *</strong><p data-pr-proof>${safe(old?.advanceProof||'尚未添加员工实际付款凭证')}</p><small>仅用于原型交互演示，不代表真实文件已上传；审批后用于财务报销核对。</small></div></div><div class="fn-po-proof-actions"><button type="button" class="od-btn" data-pr="proof">${old?.advanceProof?'更换演示凭证':'添加演示凭证'}</button><button type="button" class="od-btn od-link od-danger" data-pr="clear-proof" ${old?.advanceProof?'':'hidden'}>清除</button></div></div>`;
    const employeeSub=`<section id="pr-employee" class="fn-po-subcard" aria-labelledby="pr-employee-title"><header class="fn-po-subhead"><div><h4 id="pr-employee-title">员工垫付信息</h4><p>登记员工已实际支付的金额、时间与凭证，审批后自动生成报销单</p></div><span class="od-badge" data-pr-emp-badge>审批后自动生成报销单</span></header><div class="fn-po-emp-grid">${moneyField('员工实际垫付金额（CNY） *','employeeAmount',rawMoney(old?.employeeAmount||'0'),'inputmode="decimal" placeholder="输入已实际垫付金额"','<small data-pr-emp-hint>审批通过后按此金额锁定报销</small>')}${select('实际垫付员工 *','employee',f.employees.map(e=>[e.id,e.name]),old?.employee||'EMP-001',state.role==='buyer'?'disabled':'')}${field('实际垫付时间 *','advanceTime',old?.advanceTime||time().replace(' ','T'),'type="datetime-local"')}</div>${employeeProof}</section>`;
    const companySub=`<section id="pr-supplier-plan" class="fn-po-subcard" aria-labelledby="pr-company-title"><input type="hidden" name="supplierAmount" value="${safe(rawMoney(old?.supplierAmount||'0'))}"><header class="fn-po-subhead fn-po-company-head"><div><h4 id="pr-company-title">公司直付供应商</h4><p>剩余款项（采购总额 − 员工垫付）由公司按约定条件直接支付给供应商</p></div><div class="fn-po-readout"><span class="fn-po-readout-label">公司直付金额 · 自动计算</span><strong class="fn-po-readout-value is-empty" data-pr-company-badge>待计算</strong></div></header><fieldset class="fn-po-choice-group"><legend>供应商付款约定 *</legend><div class="fn-po-choice-grid">${choiceCard('paymentTerms','prepay','先付款后收货','审批通过后生成全款',initTerms==='prepay')}${choiceCard('paymentTerms','after-receipt','验收后付款','验收通过后生成全款',initTerms==='after-receipt')}${choiceCard('paymentTerms','deposit','订金＋尾款','审批付订金 · 验收付尾款',initTerms==='deposit')}</div></fieldset><div class="fn-po-deposit-box" data-pr-deposit-box ${initTerms==='deposit'?'':'hidden'}>${moneyField('订金金额（CNY） *','depositAmount',initDeposit,'inputmode="decimal" placeholder="输入订金金额"','<small data-pr-deposit-hint>须大于 0 且小于公司直付额，审批通过后生成</small>')}<span class="fn-po-op" aria-hidden="true">+</span><div class="fn-po-calc-pill"><span>尾款金额（验收后生成）</span><strong data-pr-balance-amount>待填写订金</strong></div><span class="fn-po-op" aria-hidden="true">=</span><div class="fn-po-calc-pill is-total"><span>公司直付总额</span><strong data-pr-company-total>CNY 0.00</strong></div></div><label class="fn-po-check-card"><input type="checkbox" name="invoiceRequired" ${old?.invoiceRequired?'checked':''}><span class="fn-po-check-copy"><strong data-pr-invoice-label>须票后付款</strong><small data-pr-invoice-desc>未勾选时发票可后补，不阻断已满足条件的付款。</small></span></label></section>`;
    const paymentSection=`<section class="fn-po-card fn-purchase-payments" aria-labelledby="pr-payment-title"><header class="fn-po-card-head"><div class="fn-po-card-title"><span class="fn-po-step">3</span><div><h3 id="pr-payment-title">付款安排</h3><p>先确认员工垫付方式，再安排公司付款条件；审批后自动锁定，下游不重复业务审批</p></div></div></header><div class="fn-po-card-body fn-po-payment-body"><fieldset class="fn-po-choice-group"><legend>员工垫付方式 *</legend><div class="fn-po-choice-grid">${choiceCard('advanceMode','none','不垫付','公司全额直付供应商',initMode==='none')}${choiceCard('advanceMode','partial','部分垫付','员工先付部分，余款公司直付',initMode==='partial')}${choiceCard('advanceMode','full','全额垫付','员工已全额支付，审批后报销',initMode==='full')}</div></fieldset>${employeeSub}${companySub}<div id="pr-total" class="fn-po-split-card" role="status" aria-live="polite"></div></div></section>`;
    show('purchase',changing?'采购变更申请':old?'编辑采购单':'新建采购单',`<form class="fn-po-form" data-procurement-form novalidate>${changeBanner}${baseSection}${linesSection}${paymentSection}</form>`,(changing?'':button('保存草稿','draft'))+button(changing?'提交变更审批':'提交采购审批','save-purchase','','od-primary'),{draft,id,changing,employee:old?.employee||'EMP-001',proof:old?.advanceProof||'',advanceMode:initMode,partialAdvance:initMode==='partial'?rawMoney(old.employeeAmount):''});
    const head=dialog.querySelector('.od-dialog-head'),titleEl=head?.querySelector('h2'),closeBtn=head?.querySelector('[data-od="modal-close"]');
    if(head&&titleEl){
      const wrap=document.createElement('div');wrap.className='fn-po-head-copy';
      const sub=document.createElement('p');sub.className='fn-po-head-sub';sub.textContent=changing?'调整审批已生效的采购明细、金额或付款约定，提交后需重新审批。':'业务审批只在采购单完成一次；审批通过后明细与拆分自动锁定。';
      titleEl.replaceWith(wrap);wrap.append(titleEl,sub);
    }
    if(closeBtn){closeBtn.className='od-btn fn-po-close-btn';closeBtn.setAttribute('aria-label','关闭弹窗');closeBtn.title='关闭 (Esc)';closeBtn.innerHTML=iconClose;}
    const footerEl=dialog.querySelector('.od-dialog-footer');
    if(footerEl){const summary=document.createElement('div');summary.className='fn-po-footer-summary';summary.dataset.prFooterSummary='';summary.setAttribute('aria-live','polite');footerEl.prepend(summary);}
    renderRows();
  }
  function renderRows(){
    const d=state.modal.draft,box=dialog.querySelector('#pr-rows');
    box.className='fn-purchase-items';
    const countBadge=dialog.querySelector('[data-pr-row-count]');if(countBadge)countBadge.textContent=`${d.rows.length} 项`;
    const reloadBtn=dialog.querySelector('[data-pr="reload"]');if(reloadBtn)reloadBtn.disabled=!d.order;
    const rows=d.rows.map((r,i)=>{
      const bind=key=>`data-pr-row="${i}" data-key="${key}"`;
      const rowScale=r.sku!=null&&r.scale!=null?Number(r.scale):2;
      const sub=M.line({...r,scale:rowScale});
      const originTip=r.origin?`订单带入：${r.origin}`:'手动录入 · 仅用于本采购';
      return `<section class="fn-purchase-item" aria-label="第 ${i+1} 项采购明细">
        <div class="fn-po-row-idx" title="${safe(originTip)}"><span>${i+1}</span>${r.origin?'<i class="fn-po-origin-dot" aria-hidden="true"></i>':''}</div>
        ${field('采购项名称 *',`purchase-name-${i}`,r.name,`${bind('name')} maxlength="256" placeholder="输入商品、材料或费用名称" title="${safe(originTip)}"`)}
        ${field('规格说明',`purchase-spec-${i}`,r.spec,`${bind('spec')} placeholder="规格 / 材质 / 型号"`)}
        <div class="od-quantity-entry">${field('数量 *',`purchase-qty-${i}`,r.qty,`${bind('qty')} inputmode="decimal" placeholder="数量" title="${rowScale===0?'仅支持整数':`最多 ${rowScale} 位小数`}"`)}${field('单位',`purchase-unit-${i}`,r.unit,`${bind('unit')} maxlength="64" placeholder="单位（选填）"`)}</div>
        <div class="od-field"><span>采购单价 · CNY *</span><div class="od-price-entry fn-po-money-entry"><span class="od-price-prefix" aria-hidden="true">¥</span><input name="purchase-price-${i}" aria-label="第 ${i+1} 行采购单价 · CNY" value="${safe(r.price)}" ${bind('price')} inputmode="decimal" placeholder="请输入单价" aria-invalid="false"><button type="button" class="od-price-clear" data-pr="clear-price" data-id="${i}" aria-label="清空第 ${i+1} 行采购单价" ${r.price===''?'hidden':''}><span aria-hidden="true">×</span></button></div></div>
        <div class="fn-purchase-item-subtotal"><output data-pr-subtotal="${i}" class="${sub==null?'is-empty':''}" aria-label="第 ${i+1} 行采购小计 · CNY" aria-live="polite">${sub==null?'待填单价':money(sub,'¥')}</output></div>
        ${field('行备注',`purchase-note-${i}`,r.note,`${bind('note')} maxlength="1024" placeholder="选填备注"`)}
        <div class="fn-purchase-item-remove"><button type="button" class="fn-po-remove-btn" data-pr="remove-row" data-id="${i}" aria-label="移除第 ${i+1} 项采购明细" title="移除此项">${iconTrash}</button></div>
      </section>`;
    }).join('');
    box.innerHTML=rows
      ?`<div class="fn-purchase-item-scroll" role="region" aria-label="采购项明细，可横向滚动" tabindex="0"><div class="fn-purchase-item-grid"><div class="fn-purchase-item-head" aria-hidden="true"><span>#</span><span>采购项名称 *</span><span>规格说明</span><span>数量 * / 单位</span><span>采购单价（CNY）*</span><span class="od-number">小计（CNY）</span><span>行备注</span><span class="fn-po-head-act">操作</span></div>${rows}</div></div><footer class="fn-po-items-foot"><div class="fn-po-items-foot-left"><button type="button" class="od-btn od-link fn-po-inline-add" data-pr="add-row">${iconPlus}<span>继续添加一项</span></button><span class="fn-po-foot-meta">共 ${d.rows.length} 项 · <i class="fn-po-origin-dot" aria-hidden="true"></i> 蓝点为订单带入项</span></div><div class="fn-po-items-foot-total"><span>采购项合计</span><output data-pr-goods-total aria-live="polite">待填写</output></div></footer>`
      :`<div class="fn-po-empty-lines"><p><strong>暂无采购明细</strong><span>请选择关联订单自动带入商品，或直接手动添加采购项（含运费、包装费等）。</span></p><div class="od-actions">${d.order?'':`<button type="button" class="od-btn fn-po-btn-icon" data-pr="pick-order">${iconSearch}<span>选择关联订单</span></button>`}<button type="button" class="od-btn fn-po-btn-accent fn-po-btn-icon" data-pr="add-row">${iconPlus}<span>添加第一项采购</span></button></div></div>`;
    preview();
  }
  function preview(){
    const d=state.modal?.draft;if(!d)return;
    const v=values(),mode=v.advanceMode||'none',terms=v.paymentTerms||'prepay';
    const employee=dialog.querySelector('[name="employeeAmount"]'),supplier=dialog.querySelector('[name="supplierAmount"]'),depositInput=dialog.querySelector('[name="depositAmount"]');
    const empHint=dialog.querySelector('[data-pr-emp-hint]'),empBadge=dialog.querySelector('[data-pr-emp-badge]'),compBadge=dialog.querySelector('[data-pr-company-badge]');
    const depBox=dialog.querySelector('[data-pr-deposit-box]'),depHint=dialog.querySelector('[data-pr-deposit-hint]'),balOut=dialog.querySelector('[data-pr-balance-amount]'),compOut=dialog.querySelector('[data-pr-company-total]');
    const invLabel=dialog.querySelector('[data-pr-invoice-label]'),invDesc=dialog.querySelector('[data-pr-invoice-desc]');
    const totalBox=dialog.querySelector('#pr-total'),footerSummary=dialog.querySelector('[data-pr-footer-summary]');
    if(state.modal.advanceMode!==mode){
      if(state.modal.advanceMode==='partial')state.modal.partialAdvance=employee.value;
      if(mode==='partial')employee.value=state.modal.partialAdvance||'';
      state.modal.advanceMode=mode;
    }
    dialog.querySelector('#pr-employee').hidden=mode==='none';
    employee.readOnly=mode!=='partial';
    if(empBadge)empBadge.textContent=mode==='full'?'自动等于采购总额':'审批后自动生成报销单';
    dialog.querySelector('#pr-supplier-plan').hidden=mode==='full';
    if(depBox)depBox.hidden=terms!=='deposit';
    if(invLabel)invLabel.textContent=terms==='deposit'?'尾款须票后付款（订金不等票）':'须票后付款';
    if(invDesc)invDesc.textContent=terms==='deposit'?'订金在审批通过后即可支付；勾选后，尾款须验收通过且核对发票一致后才生成。':'未勾选时发票可后补，不阻断已满足条件的付款。';
    d.rows.forEach((r,i)=>{
      const rowScale=r.sku!=null&&r.scale!=null?Number(r.scale):2;
      const el=dialog.querySelector(`[data-pr-subtotal="${i}"]`),sub=M.line({...r,scale:rowScale});
      if(el){el.textContent=sub==null?'待填单价':money(sub,'¥');el.classList.toggle('is-empty',sub==null);}
      const clear=dialog.querySelector(`[data-pr="clear-price"][data-id="${i}"]`);if(clear)clear.hidden=r.price==='';
    });
    const goods=dialog.querySelector('[data-pr-goods-total]');
    const setSummary=(kind,html,footHtml)=>{
      if(totalBox){totalBox.className=`fn-po-split-card is-${kind}`;totalBox.innerHTML=html;}
      if(footerSummary){footerSummary.className=`fn-po-footer-summary is-${kind}`;footerSummary.innerHTML=footHtml;}
    };
    let total=null,totalErr='';
    try{total=F.purchaseTotal(d.rows);}catch(e){totalErr=e.message;}
    if(goods){goods.textContent=total!=null?money(total):'待填写';goods.classList.toggle('is-empty',total==null);}
    employee.setAttribute('aria-invalid','false');depositInput?.setAttribute('aria-invalid','false');
    const setCompReadout=(text,empty=false)=>{if(!compBadge)return;compBadge.textContent=text;compBadge.classList.toggle('is-empty',empty);};
    if(total==null){
      supplier.value='';setCompReadout('待计算',true);if(compOut)compOut.textContent='待计算';if(balOut)balOut.textContent='待计算';
      const missingPrice=d.rows.length&&d.rows.some(r=>!String(r.price??'').trim());
      const msg=!d.rows.length?'请先选择关联订单或添加采购明细并填写单价。':missingPrice?'请填写全部采购项的采购单价（CNY）后自动汇总金额。':totalErr;
      setSummary('pending',`<div class="fn-po-split-msg"><strong>待完善采购明细</strong><span>${safe(msg)}</span></div>`,`<span>${safe(msg)}</span>`);
      return;
    }
    if(mode==='none')employee.value='0.00';
    if(mode==='full')employee.value=rawMoney(total);
    if(mode==='partial'&&!employee.value.trim()){
      supplier.value='';setCompReadout('待计算',true);if(compOut)compOut.textContent='待计算';if(balOut)balOut.textContent='待计算';
      if(empHint)empHint.textContent=`请输入大于 0 且小于 ${money(total)} 的已垫付金额`;
      setSummary('pending',`<div class="fn-po-split-msg"><strong>采购总额 ${money(total)}</strong><span>请先填写员工实际垫付金额，系统将自动计算公司直付供应商金额。</span></div>`,`<strong>总额 ${money(total)}</strong><span>待填写员工垫付金额</span>`);
      return;
    }
    let advance;
    try{
      advance=F.amount(employee.value||'0');
      if(advance>total)throw Error('员工垫付金额不能超过采购总额。');
      if(mode==='partial'&&(advance<=0n||advance>=total))throw Error('部分垫付金额须大于 0 且小于采购总额。');
    }catch(e){
      supplier.value='';employee.setAttribute('aria-invalid','true');
      if(empHint)empHint.textContent=e.message;
      setCompReadout('待核对',true);if(compOut)compOut.textContent='待核对';if(balOut)balOut.textContent='待核对';
      setSummary('error',`<div class="fn-po-split-msg"><strong>垫付拆分校验未通过</strong><span>${safe(e.message)}</span></div>`,`<strong>总额 ${money(total)}</strong><span class="fn-po-foot-err">${safe(e.message)}</span>`);
      return;
    }
    const companyAmt=total-advance;
    supplier.value=rawMoney(companyAmt);
    if(empHint)empHint.textContent=mode==='full'?'全额垫付自动等于采购总额，审批后生成全额报销单':`剩余 ${money(companyAmt)} 将由公司直接支付供应商`;
    setCompReadout(money(companyAmt),false);
    if(compOut)compOut.textContent=money(companyAmt);
    let depositText='',depositErr='';
    if(mode!=='full'&&terms==='deposit'){
      if(!depositInput?.value.trim()){
        if(balOut)balOut.textContent='待填写订金';
        if(depHint)depHint.textContent=`须大于 0 且小于 ${money(companyAmt)}，审批通过后生成订金付款单`;
      }else{
        try{
          const dep=F.amount(depositInput.value);
          if(dep<=0n||dep>=companyAmt)throw Error(`订金须大于 0 且小于公司直付额 ${money(companyAmt)}。`);
          const bal=companyAmt-dep;
          if(balOut)balOut.textContent=money(bal);
          if(depHint)depHint.textContent=`审批后付订金 ${money(dep)}，验收后付尾款 ${money(bal)}`;
          depositText=`含订金 ${money(dep)} + 尾款 ${money(bal)}`;
        }catch(e){
          depositErr=e.message;depositInput.setAttribute('aria-invalid','true');
          if(balOut)balOut.textContent='金额有误';if(depHint)depHint.textContent=e.message;
        }
      }
    }
    const empPct=total>0n?Number((advance*1000n)/total)/10:0,compPct=Math.max(0,Number((100-empPct).toFixed(1)));
    const splitHtml=`<div class="fn-po-split-bar" aria-hidden="true"><span class="is-emp" style="width:${empPct}%"></span><span class="is-comp" style="width:${compPct}%"></span></div><div class="fn-po-split-metrics"><div class="fn-po-metric"><span>采购总额</span><strong>${money(total)}</strong><small>审批后总额与拆分锁定</small></div><div class="fn-po-metric"><span><i class="fn-po-dot is-emp" aria-hidden="true"></i>员工垫付</span><strong>${money(advance)}</strong><small>${advance>0n?`占比 ${empPct}% · 审批后报销`:'无员工垫付'}</small></div><div class="fn-po-metric"><span><i class="fn-po-dot is-comp" aria-hidden="true"></i>公司直付供应商</span><strong>${money(companyAmt)}</strong><small>${companyAmt>0n?(depositErr?`<span class="fn-po-inline-err">${safe(depositErr)}</span>`:(depositText||`占比 ${compPct}% · ${terms==='prepay'?'先付款后收货':terms==='after-receipt'?'验收后付款':'订金＋尾款'}`)):'无需公司直付'}</small></div></div>`;
    const footHtml=depositErr
      ?`<strong>总额 ${money(total)}</strong><span class="fn-po-foot-err">${safe(depositErr)}</span>`
      :`<strong>采购总额 ${money(total)}</strong><span class="fn-po-foot-sep" aria-hidden="true">·</span><span>员工垫付 ${money(advance)}</span><span class="fn-po-foot-sep" aria-hidden="true">+</span><span>公司直付 ${money(companyAmt)}${depositText?`（${depositText}）`:''}</span>`;
    setSummary(depositErr?'error':'ok',splitHtml,footHtml);
  }
  function reload(orderId){const d=state.modal.draft,o=store.orders.find(o=>o.id===orderId&&!o.closed&&!o.cancelled);if(!o)return toast('请选择未完结且未取消的订单。');const apply=()=>{d.order=o.id;d.rows=F.purchaseRows(o);syncOrderTrigger();const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;state.modalDirty=true;renderRows();};if(d.rows.length)ask('重新带入订单商品？','将覆盖当前已编辑明细，采购价重新填写；订单资料不变。',apply);else apply();}
  function openUnlinkDialog(id){
    const {o,p}=P.find(store,id);
    if(!o?.cancelled||p.orderUnlinked||!canEditPurchase(p))return;
    show('unlink-order',`解除订单关联 · ${displayNumber(p)}`,
      notice(`原订单 ${safe(o.number)}（${safe(o.customer||'未填写客户')}）已取消。解除关联后，当前关联订单将变为空，本采购继续作为独立采购存在：不修改采购总额、明细、审批、报销、应付或已发生实付，不迁移历史成本，不再向原取消订单新增成本或提成；采购与订单两侧均保留完整历史回查。`)
      +metadata([['采购单号',displayNumber(p)],['解除前关联',o.number+'（已取消）'],['解除后关联','无关联订单（独立采购）'],['采购总额',money(p.amount)]])
      +form(`<label class="od-field od-wide"><span>解除关联说明（选填）</span><textarea name="note" rows="2" maxlength="512" placeholder="可补充后续独立采购用途或备货说明"></textarea></label>`),
      button('确认解除订单关联','save-unlink','','od-primary'),{id});
  }
  function openCancelDialog(id){
    const {o,p}=P.find(store,id);
    if(!canCancelPurchase(p))return toast('仅本单采购人、财务或管理员可取消采购。');
    if(p.state==='已取消')return toast('本采购已取消，未重复处理。');
    const blocked=cancelBlockedReason(id,p,o);
    show('cancel',`取消采购 · ${displayNumber(p)}`,
      notice('取消成功后终止未执行的审批、供应商应付、报销及付款待办，保留原采购单号、历史明细、取消原因、操作人、当前角色及时间；不生成退款、资金流水或自动冲销，也不自动取消销售订单。')
      +(blocked?`<div class="fn-alert" role="alert">当前不可普通取消：${safe(blocked)}</div>`:'')
      +metadata([['采购单号',displayNumber(p)],['关联订单',o?.number||'无关联订单（独立采购）'],['供应商',p.supplierSnapshot?.name||'历史供应商'],['采购总额',money(p.amount)],['采购业务状态',p.state],['供应商累计已收（员工垫付＋公司直付）',money(P.progress(store,id).supplierReceived)]])
      +form(`<label class="od-field od-wide"><span>取消原因 *</span><textarea name="reason" rows="3" maxlength="512" placeholder="请说明取消原因；提交时会重新核对本单实际款项、收货／验收及来源成本"></textarea></label>`),
      button('确认取消采购','confirm-cancel','','od-primary',!!blocked),{id});
  }
  function openReview(id){const {p}=P.find(store,id);show('review',p.change?'审批采购变更':'采购业务审批',metadata([['采购单',p.number],['第三方采购单号',(p.change?.data||p).thirdPartyNumber||'未填写'],['供应商',p.change?.data.supplierSnapshot.name||p.supplierSnapshot.name],['审批总额',money(p.change?.data.amount||p.amount)],['员工垫付',money(p.change?.data.employeeAmount||p.employeeAmount)],['公司直付供应商',money(p.change?.data.supplierAmount||p.supplierAmount)],['供应商付款约定',termsLabel(p.change?.data||p)],['见票付款',(p.change?.data||p).invoiceRequired?'需要（订金除外）':'不要求']])+form(`<label class="od-check od-wide"><input type="checkbox" name="businessChecked"> 已核对采购必要性、预算、供应商选择、价格合理性及金额权限</label>`+field('审批意见 / 驳回原因','reason','')),button('驳回','reject-purchase')+button('通过采购审批','approve-purchase','','od-primary'),{id});}
  function openThirdPartyDialog(id){const {p}=P.find(store,id);if(!canEditPurchase(p))return;show('third-party',`${p.thirdPartyNumber?'修改':'填写'}第三方采购单号 · ${displayNumber(p)}`,notice('第三方采购单号为非必填的外部关联单号；修改或清空后仅留痕，不重走采购审批，也不影响金额、拆分或付款。')+form(`<div class="od-wide">${field('第三方采购单号','thirdPartyNumber',p.thirdPartyNumber||'','maxlength="128" placeholder="如 1688 / 淘宝 / 供应商平台单号，留空可清空"')}</div>`),button('保存单号','save-third-party-dialog','','od-primary'),{id});}
  function openInvoice(id){const {p}=P.find(store,id),i=p.invoice;if(!canEditPurchase(p))return;state.modal={proof:i?.proof||''};show('invoice','登记发票与核对',notice('票到即可登记，不必等待验收或付款。发票差异单独跟进；仅约定见票付款时阻断对应供应商款，后补票不重新审批报销。')+form(field('发票编号 *','number',i?.number||'')+field('发票日期 *','time',i?.time||time().slice(0,10),'type="date"')+field('发票公司抬头 *','title',i?.title||f.companyTitle)+field('发票供应商 *','supplier',i?.supplier||p.supplierSnapshot.name)+field('发票全额（CNY） *','amount',rawMoney(i?.amount||p.amount))+p.rows.map((r,n)=>`<div class="od-wide fn-invoice-row"><strong>${safe(r.name)}</strong>${field('发票数量 *',`invoice-qty-${n}`,i?.rows[n]?.qty??r.qty)}${field('发票单价 *',`invoice-price-${n}`,i?.rows[n]?.price??r.price)}</div>`).join('')+proof('发票凭证')),button('保存发票并检查匹配','save-invoice','','od-primary'),{id,proof:i?.proof||''});}

  function openReceive(id){const {p}=P.find(store,id),a=p.acceptance;if(!canEditPurchase(p))return;state.modal={proof:a?.proof||''};show('receive','登记收货验收',notice('按实际到货或服务完成情况填写，不等付款或发票。短少、破损等可先保存为验收异常；数量一致且规格质量符合后，才确认通过并归集一次成本。')+form(field('实际收货日期 *','time',a?.time||time().slice(0,10),'type="date"')+select('规格及质量 *','quality',[['pass','符合采购约定'],['issue','存在规格／质量问题']],a?.quality||'pass')+p.rows.map((r,n)=>field(`${r.name} · 采购 ${r.qty} ${r.unit} · 实收／完成数量 *`,`receive-${n}`,a?.rows[n]?.qty??r.qty,'inputmode="decimal"')).join('')+field('异常／处理说明','note',a?.note||'','maxlength="1024"')+proof('验收凭证')),button('保存收货验收','save-receive','','od-primary'),{id,proof:a?.proof||''});}

  function openAudit(id){const r=f.reimbursements.find(r=>r.id===id);if(!r||!can('bill'))return;const {p}=P.find(store,r.purchase);show('audit','财务报销核对 · '+r.id,metadata([['采购审批','已通过，明细及拆分锁定'],['锁定垫付金额',money(r.amount)],['实际员工 / 收款人',r.person],['垫付凭证',p.advanceProof],['收货验收',P.progress(store,r.purchase).receipt],['发票',p.invoice?.number||'待后补，不阻断本次报销']])+notice('仅核对实际垫付、锁定金额和收款员工。无需等待收货或发票，不重复采购业务审批。')+form(`<label class="od-check od-wide"><input name="proofChecked" type="checkbox"> 凭证能确认员工已经实际支付</label><label class="od-check od-wide"><input name="advanceChecked" type="checkbox"> 垫付凭证金额与采购锁定垫付金额一致</label><label class="od-check od-wide"><input name="personChecked" type="checkbox"> 收款人为实际垫付员工，收款资料一致</label>`+field('核对意见 / 驳回原因','reason','')),button('核对驳回','reject-bill')+button('核对通过，生成员工付款单','approve-bill','','od-primary'),{id});}
  function openAdvanceProof(id){const r=f.reimbursements.find(r=>r.id===id);if(!r||!own(r)||!can('edit'))return;const {p}=P.find(store,r.purchase);state.modal={proof:p.advanceProof};show('advance-proof','补正员工垫付凭证',notice('仅补充实际付款凭证，不修改已审批的金额、拆分或垫付员工。')+form(proof('员工垫付凭证')),button('保存补正凭证','save-advance-proof','','od-primary'),{id,proof:p.advanceProof});}

  function openPayablePayment(payableId){
    if(!can('cash'))return;
    const a=f.payables.find(x=>x.id===payableId);if(!a)return;
    const execs=payableExecutable(a);
    if(!execs.length){toast(payableBlockedReason(a));return;}
    if(execs.length===1){openExecute(execs[0].id);return;}
    const {p}=P.find(store,a.purchase);
    const choices=execs.map(x=>{
      const paid=P.paymentPaid(f,x),rem=remainingAmount(x),st=P.paymentState(store,x);
      return `<label class="fn-po-choice fn-pay-stage-choice"><input type="radio" name="payablePaymentId" value="${safe(x.id)}"><span class="fn-po-choice-radio" aria-hidden="true"></span><span class="fn-po-choice-copy"><span class="fn-pay-stage-head"><strong>${safe(x.id)} · ${safe(x.stageLabel||'全款')}</strong>${tag(st)}</span><small>锁定金额 ${money(x.amount)} · 已执行 ${money(paid)} · 剩余可付 <b>${money(rem)}</b></small></span></label>`;
    }).join('');
    show('payable-stage','选择供应商付款单',notice(`供应商应付 ${safe(a.id)}（采购 ${safe(p.number)}）存在 ${execs.length} 笔可执行的供应商付款单。请明确选择其中一笔进入支付；不会合并多阶段，也不包含员工垫付报销。`)+`<form class="fn-pay-stage-list" data-procurement-form><fieldset class="fn-po-choice-group"><legend>可执行的供应商付款阶段 *</legend><div class="fn-pay-stage-grid">${choices}</div></fieldset></form>`,button('继续执行支付','confirm-payable-stage','','od-primary',true),{payableId});
  }
  function openBillPayment(billId){
    if(!can('cash')||state.role==='buyer')return;
    const r=f.reimbursements.find(x=>x.id===billId);if(!r||!own(r))return;
    const ep=reimbursementPayment(r);
    if(!ep||r.approval!=='approved'||!isExecutable(ep)){toast(reimbursementBlockedReason(r));return;}
    openExecute(ep.id);
  }
  function previewExecute(){
    if(state.modal?.kind!=='finance-procurement-execute')return;
    const p=f.paymentOrders.find(x=>x.id===state.modal.id);if(!p)return;
    const rem=remainingAmount(p),resolving=!!state.modal.resolving;
    const amountInput=dialog.querySelector('[name="amount"]'),accountSelect=dialog.querySelector('[name="account"]');
    const amountHint=dialog.querySelector('[data-pr-exec-amount-hint]'),accountHint=dialog.querySelector('[data-pr-exec-account-hint]');
    const fillBtn=dialog.querySelector('[data-pr="fill-remaining"]'),footerEl=dialog.querySelector('[data-pr-exec-footer]');
    let amt=null,amtErr='';
    const raw=String(amountInput?.value??'').trim();
    if(!raw){amtErr='请输入本次实际执行金额。';}
    else{
      try{
        amt=F.amount(raw);
        if(amt<=0n)amtErr='实际执行金额须大于 0。';
        else if(amt>rem)amtErr=`不能超过当前剩余可付 ${money(rem)}。`;
      }catch(e){amtErr=e.message;}
    }
    if(amountInput)amountInput.setAttribute('aria-invalid',String(!resolving&&!!amtErr));
    if(fillBtn)fillBtn.hidden=resolving||(amt!=null&&!amtErr&&amt===rem);
    if(amountHint){
      if(resolving){amountHint.className='fn-ex-hint';amountHint.textContent='已按原交易锁定实付金额，补记后一次生效';}
      else if(amtErr){amountHint.className='fn-ex-hint is-err';amountHint.textContent=amtErr;}
      else if(amt===rem){amountHint.className='fn-ex-hint is-ok';amountHint.textContent='本次实付后该付款单将付清（余 CNY 0.00）';}
      else{amountHint.className='fn-ex-hint';amountHint.textContent=`部分支付，付后仍剩余 ${money(rem-amt)}，可继续在原单执行`;}
    }
    const accountId=state.modal.resolvedAccount||accountSelect?.value||'';
    const availCount=f.accounts.filter(a=>state.scene!=='no-config'&&a.enabled&&a.opened&&a.use!=='in').length;
    let acctInsufficient=false;
    if(accountHint){
      if(!accountId){
        accountHint.className=availCount?'fn-ex-hint':'fn-ex-hint is-err';
        accountHint.textContent=availCount?'仅展示已启账且可用于付款的公司 CNY 账户':'暂无可用公司付款账户，请先在公司账户确认启账';
      }else{
        const bal=F.balance(f,accountId);
        if(amt!=null&&!amtErr){
          const after=bal-amt;
          if(after<0n){acctInsufficient=true;accountHint.className='fn-ex-hint is-err';accountHint.textContent=`当前账面 ${money(bal)}，余额不足（差额 ${money(-after)}）`;}
          else{accountHint.className='fn-ex-hint';accountHint.textContent=`当前账面 ${money(bal)} → 扣款后预计 ${money(after)}`;}
        }else{
          accountHint.className='fn-ex-hint';accountHint.textContent=`当前账面余额 ${money(bal)}`;
        }
      }
    }
    if(accountSelect)accountSelect.setAttribute('aria-invalid',String(!resolving&&acctInsufficient));
    if(footerEl){
      if(!resolving&&amtErr){
        footerEl.className='fn-po-footer-summary is-error';
        footerEl.innerHTML=`<span class="fn-po-foot-err">${safe(amtErr)}</span>`;
      }else if(!resolving&&acctInsufficient){
        footerEl.className='fn-po-footer-summary is-error';
        footerEl.innerHTML=`<strong>本次实付 ${money(amt)}</strong><span class="fn-po-foot-sep" aria-hidden="true">·</span><span class="fn-po-foot-err">所选公司账户余额不足</span>`;
      }else if(amt!=null){
        footerEl.className='fn-po-footer-summary is-ok';
        footerEl.innerHTML=`<strong>${resolving?'补记原交易':'本次实付'} ${money(amt)}</strong><span class="fn-po-foot-sep" aria-hidden="true">·</span><span>${amt===rem?'本次付清':`付后余 ${money(rem-amt)}`}</span><span class="fn-po-foot-sep" aria-hidden="true">·</span><span>收款：${safe(p.recipient.holder)}</span>`;
      }else{
        footerEl.className='fn-po-footer-summary';
        footerEl.innerHTML=`<span>当前剩余可付 ${money(rem)} · 收款：${safe(p.recipient.holder)}</span>`;
      }
    }
  }
  function openExecute(id,resolving=false){
    const p=f.paymentOrders.find(p=>p.id===id);if(!p||!can('cash'))return;
    if(!resolving&&!isExecutable(p)){toast('当前付款单不可执行：'+P.paymentState(store,p));return;}
    if(resolving&&!p.unknown)return;
    const d=resolving?p.unknown:null,isProb=p.kind==='problem',isEmp=p.kind==='employee',po=isProb?'':P.find(store,p.purchase).p.number,paid=P.paymentPaid(f,p),rem=remainingAmount(p),totalAmt=BigInt(p.amount||'0');
    const paidPct=totalAmt>0n?Math.min(100,Math.max(0,Number((paid*1000n)/totalAmt)/10)):100;
    const st=P.paymentState(store,p),typeLabel=isProb?'问题订单赔付':isEmp?'员工报销付款':'供应商付款 · '+(p.stageLabel||'全款');
    const initProof=d?.proof||'';
    const accountOptions=[['','请选择启用付款账户'],...f.accounts.filter(a=>state.scene!=='no-config'&&a.enabled&&a.opened&&a.use!=='in').map(a=>[a.id,`${a.title} · ${money(F.balance(f,a.id))}`])];
    const resolveBanner=resolving?`<div class="fn-pd-banner is-warn"><span>原交易补记</span><p>原交易号 <strong>${safe(d.transaction)}</strong>。金额、公司付款账户与付款时间已按原交易锁定，请核对回单后补记一次成功结果，不重复出账。</p></div>`:'';
    const srcChips=isProb
      ?`<span class="fn-ex-src-item"><span>源问题单</span><strong>${safe(p.source)}</strong></span><span class="fn-ex-src-item"><span>原订单</span><strong>${safe(p.order)}</strong></span>`
      :isEmp
        ?`<span class="fn-ex-src-item"><span>源报销</span><strong>${safe(p.source)}</strong></span><span class="fn-ex-src-item"><span>采购单</span><strong>${safe(po)}</strong></span>`
        :`<span class="fn-ex-src-item"><span>采购单</span><strong>${safe(po)}</strong></span><span class="fn-ex-src-item"><span>关联订单</span><strong>${safe(p.order||'无关联订单')}</strong></span>`;
    const recipientNote=isProb?'问题单手填快照，保留前导零':p.party===p.recipient.holder?'上游锁定，执行时不可修改':`收款对象：${p.party} · 上游锁定，不可修改`;
    const dotCls=isProb?'is-prob':isEmp?'is-emp':'is-comp';
    const summaryCard=`<section class="fn-po-card fn-ex-summary-card" aria-label="付款单与固定收款资料"><header class="fn-ex-card-head"><div class="fn-ex-doc-meta"><strong class="fn-ex-doc-id">${safe(p.id)}</strong><span class="fn-type-inline fn-ex-type"><i class="fn-po-dot ${dotCls}" aria-hidden="true"></i>${safe(typeLabel)}</span>${tag(st)}</div><div class="fn-ex-src-chips">${srcChips}</div></header><div class="fn-po-card-body fn-ex-summary-body"><div class="fn-ex-amounts"><div class="fn-ex-amount-grid"><div class="fn-ex-metric"><span>锁定金额</span><strong>${money(p.amount)}</strong><small>${isProb?'问题单赔付额度':isEmp?'报销核对锁定':'采购拆分锁定'}</small></div><div class="fn-ex-metric"><span>已执行净额</span><strong>${money(paid)}</strong><small>${paid>0n?`已完成 ${paidPct}%`:'尚未实付'}</small></div><div class="fn-ex-metric is-rem"><span>当前剩余可付</span><strong>${money(rem)}</strong><small>${resolving?'原交易待补记金额':'本次最多可付额度'}</small></div></div><span class="fn-pd-meter${isEmp?' is-emp':isProb?' is-prob':''}" aria-hidden="true"><i style="width:${paidPct}%"></i></span></div><div class="fn-pay-recipient-card"><div class="fn-pay-recipient-head"><span>固定收款资料</span><small>${safe(recipientNote)}</small></div><dl class="od-metadata fn-pay-recipient-grid"><div><dt>收款户名</dt><dd>${safe(p.recipient.holder)}</dd></div><div><dt>开户银行</dt><dd>${safe(p.recipient.bank)}</dd></div><div><dt>收款账号</dt><dd class="fn-pay-acct">${safe(p.recipient.number)}</dd></div></dl></div></div></section>`;
    const amountField=`<div class="od-field"><div class="fn-ex-label-row"><span>本次实际执行金额（CNY） *</span>${resolving?'':`<button type="button" class="od-btn od-link fn-ex-fill-rem" data-pr="fill-remaining" hidden>填入全部剩余</button>`}</div><div class="od-price-entry fn-po-money-entry"><span class="od-price-prefix" aria-hidden="true">¥</span><input name="amount" value="${safe(d?.amount||rawMoney(rem))}" inputmode="decimal" placeholder="输入本次实付金额" ${resolving?'readonly':''} aria-invalid="false"></div><small class="fn-ex-hint" data-pr-exec-amount-hint aria-live="polite"></small></div>`;
    const accountField=`<div class="od-field"><span>公司付款账户 *</span><select name="account" ${resolving?'disabled':''} aria-invalid="false">${accountOptions.map(([v,t])=>`<option value="${safe(v)}" ${(d?.account||'')===v?'selected':''}>${safe(t)}</option>`).join('')}</select><small class="fn-ex-hint" data-pr-exec-account-hint aria-live="polite"></small></div>`;
    const timeField=resolving
      ?field('实际付款时间 *','time',(d?.time||'').replace('T',' '),'readonly')
      :field('实际付款时间 *','time',d?.time||time().replace(' ','T'),'type="datetime-local"');
    const noteField=field('付款备注','note',d?.note||'','maxlength="1024" placeholder="填写银行流水摘要或对账说明（选填）"');
    const proofCard=`<div class="od-wide fn-po-proof${initProof?' is-ready':''}"><div class="fn-po-proof-lead"><span class="fn-po-proof-icon" aria-hidden="true">${iconClip}${iconCheck}</span><div class="fn-po-proof-copy"><strong>实际付款回单 *</strong><p data-pr-proof data-empty-text="尚未添加实际付款回单">${safe(initProof||'尚未添加实际付款回单')}</p><small>仅用于交互演示，不代表真实文件已上传；实付后将关联到付款记录与来源回执。</small></div></div><div class="fn-po-proof-actions"><button type="button" class="od-btn" data-pr="proof">${initProof?'更换演示凭证':'添加演示凭证'}</button><button type="button" class="od-btn od-link od-danger" data-pr="clear-proof" ${initProof?'':'hidden'}>清除</button></div></div>`;
    const formDesc=resolving
      ?(isProb?'金额、账户与时间与原赔付交易保持一致，核对回单后补记一次成功结果，同步回写问题单、余额与流水':'金额、账户与时间与原交易保持一致，仅核对回单与备注')
      :(isProb?'按银行真实打款结果登记，提交后同步回写源问题单实付进度、公司账户余额与资金流水，不核销采购应付、不重复计损':'按银行真实打款结果登记，提交后同步回写资金流水、应付核销与来源单据');
    const formCard=`<section class="fn-po-card" aria-labelledby="pr-exec-form-title"><header class="fn-po-card-head"><div class="fn-po-card-title"><div><h3 id="pr-exec-form-title">${resolving?'原交易补记资料':'本次实付登记'}</h3><p>${formDesc}</p></div></div><span class="fn-po-count-badge">${resolving?'原交易已锁定':'支持部分支付'}</span></header><div class="fn-po-card-body"><form class="od-grid fn-ex-form" data-procurement-form novalidate>${amountField}${accountField}${timeField}${noteField}${proofCard}</form></div></section>`;
    show('execute','执行支付',`<div class="fn-ex-layout">${resolveBanner}${summaryCard}${formCard}</div>`,button(resolving?'按原交易补记成功结果':'确认实际执行','execute-save','','od-primary'),{id,transaction:d?.transaction||uid('EXEC'),proof:initProof,resolving,resolvedAccount:d?.account,resolvedTime:d?.time});
    const head=dialog.querySelector('.od-dialog-head'),titleEl=head?.querySelector('h2'),closeBtn=head?.querySelector('[data-od="modal-close"]');
    if(head&&titleEl){
      const wrap=document.createElement('div');wrap.className='fn-po-head-copy';
      const sub=document.createElement('p');sub.className='fn-po-head-sub';
      sub.textContent=resolving
        ?(isProb?'已确认银行原赔付交易成功，补记原交易记录一次并回写问题单、余额与流水；不会重复扣账或计损。':'已确认银行原支付成功，补记原交易记录一次；不会重复扣账。')
        :(isProb?'源问题单已财务确认赔付额度，本单不设独立付款审批；确认真实出账后同步回写问题单、余额与流水，不重复计损。':'上游已审批，本付款单不设独立审批；确认真实支付结果后登记，核销明细实付后生效。');
      titleEl.replaceWith(wrap);wrap.append(titleEl,sub);
    }
    if(closeBtn){closeBtn.className='od-btn fn-po-close-btn';closeBtn.setAttribute('aria-label','关闭弹窗');closeBtn.title='关闭 (Esc)';closeBtn.innerHTML=iconClose;}
    const footerEl=dialog.querySelector('.od-dialog-footer');
    if(footerEl){const summary=document.createElement('div');summary.className='fn-po-footer-summary';summary.dataset.prExecFooter='';summary.setAttribute('aria-live','polite');footerEl.prepend(summary);}
    previewExecute();
  }
  const actions={
    back:()=>{detail=null;render();},purchase:id=>go('purchase',id),payment:id=>go('payment',id),bill:id=>go('bill',id),payable:id=>go('payable',id),'problem-order':id=>ctx.openProblemOrder?.(id),'problem-orders':()=>leave(()=>section('problem-orders')),'problem-source-order':id=>leave(()=>ctx.showDetail(id,'closing')),purchases:()=>leave(()=>section('purchases')),reimbursements:()=>leave(()=>section('reimbursements')),payments:()=>leave(()=>section('payments')),order:id=>leave(()=>ctx.showDetail(id,'purchases')),
    group:id=>{switchPaymentGroup(id);render();view.querySelector(`[data-pr="group"][data-id="${CSS.escape(id)}"]`)?.focus();},
    reset:()=>{inlineThirdParty=null;const v=state.filters[state.page];v.query='';v.party='';v.docType='';v.docStatus='';v.purchaseNumber='';v.thirdPartyNumber='';v.orderNumber='';v.supplier='';v.page=1;if(state.page==='payments')syncPaymentTabFilter();render();},
    new:()=>{inlineThirdParty=null;openPurchase();},'new-for-order':id=>{inlineThirdParty=null;openPurchase('',id);},edit:id=>openPurchase(id),change:id=>openPurchase(id,'',true),review:openReview,receive:openReceive,invoice:openInvoice,audit:openAudit,'advance-proof':openAdvanceProof,execute:id=>openExecute(id),
    'pay-payable':openPayablePayment,'pay-bill':openBillPayment,
    'confirm-payable-stage':()=>{if(!can('cash'))return;const chosen=dialog.querySelector('input[name="payablePaymentId"]:checked')?.value;if(!chosen)return modalError('请先选择要支付的供应商付款单。');openExecute(chosen);},
    'edit-third-party':id=>{const {p}=P.find(store,id);if(!canEditPurchase(p))return;inlineThirdParty={id,value:p.thirdPartyNumber||''};render();const input=view.querySelector(`[data-pr-ext-input="${CSS.escape(id)}"]`);if(input){input.focus();input.select();}},
    'cancel-third-party':id=>{inlineThirdParty=null;render();view.querySelector(`[data-pr="edit-third-party"][data-id="${CSS.escape(id)}"]`)?.focus();},
    'save-third-party':id=>{const {p}=P.find(store,id);if(!canEditPurchase(p)||inlineThirdParty?.id!==id)return;if(state.outcome==='failure'){state.outcome='success';toast('模拟保存失败，第三方采购单号输入已保留，请重试。');view.querySelector(`[data-pr-ext-input="${CSS.escape(id)}"]`)?.focus();return;}try{const res=P.updateThirdPartyNumber(store,id,inlineThirdParty.value,time(),actorLabel());inlineThirdParty=null;render();view.querySelector(`[data-pr="edit-third-party"][data-id="${CSS.escape(id)}"]`)?.focus();toast(!res.changed?'第三方采购单号未变化。':res.value?'第三方采购单号已保存。':'第三方采购单号已清空。');}catch(e){toast(e.message);view.querySelector(`[data-pr-ext-input="${CSS.escape(id)}"]`)?.focus();}},
    'third-party-dialog':openThirdPartyDialog,
    'save-third-party-dialog':()=>submit('edit',d=>{const {p}=P.find(store,state.modal.id);if(!canEditPurchase(p))throw Error('无本采购单维护权限。');const res=P.updateThirdPartyNumber(store,state.modal.id,d.thirdPartyNumber,time(),actorLabel());done(!res.changed?'第三方采购单号未变化。':res.value?'第三方采购单号已保存。':'第三方采购单号已清空。');}),
    'unlink-order':openUnlinkDialog,
    'save-unlink':()=>submit('edit',d=>{const {p}=P.find(store,state.modal.id);if(!canEditPurchase(p))throw Error('无本采购单维护权限，无法解除订单关联。');const res=P.unlinkCancelledOrder(store,state.modal.id,{note:d.note,actor:actorLabel(),role:roleLabel(),time:time()});done(res.alreadyUnlinked?'该采购单已解除订单关联，未重复处理。':'已解除与原取消订单的关联；采购、应付、报销及实付继续独立保留，两侧均可回查历史。');}),
    cancel:openCancelDialog,
    'confirm-cancel':()=>submit('edit',d=>{const {p}=P.find(store,state.modal.id);if(!canCancelPurchase(p))throw Error('仅本单采购人、财务或管理员可取消采购。');const res=P.cancel(store,state.modal.id,{reason:d.reason,actor:actorLabel(),role:roleLabel(),time:time()});done(res.alreadyCancelled?'采购已取消，未重复终止待办。':'采购已取消；未执行的审批、供应商应付、报销及付款待办已终止，原单号及历史保留，不生成退款或资金流水。');}),
    'pick-order':()=>openOrderPicker(),
    proof:()=>{if(state.outcome==='proof-error'){state.outcome='success';return modalError('凭证加载失败，请重试；尚未添加有效凭证。');}state.modal.proof='已核对凭证（演示）';state.modalDirty=true;const proofEl=dialog.querySelector('[data-pr-proof]');if(proofEl)proofEl.textContent=state.modal.proof;syncPurchaseProof();const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;},
    'clear-proof':()=>{state.modal.proof='';state.modalDirty=true;syncPurchaseProof();},
    'fill-remaining':()=>{if(state.modal?.kind!=='finance-procurement-execute'||state.modal.resolving)return;const p=f.paymentOrders.find(x=>x.id===state.modal.id),input=dialog.querySelector('[name="amount"]');if(!p||!input)return;input.value=rawMoney(remainingAmount(p));state.modalDirty=true;const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;previewExecute();input.focus();},
    'add-row':()=>{state.modal.draft.rows.push({name:'',spec:'',qty:'1',unit:'',sku:null,price:'',scale:2,note:''});state.modalDirty=true;renderRows();dialog.querySelector(`[name="purchase-name-${state.modal.draft.rows.length-1}"]`)?.focus();},'remove-row':index=>{const rows=state.modal.draft.rows;rows.splice(Number(index),1);state.modalDirty=true;renderRows();(dialog.querySelector(`[name="purchase-name-${Math.min(Number(index),rows.length-1)}"]`)||dialog.querySelector('[data-pr="add-row"]'))?.focus();},reload:()=>reload(state.modal.draft.order),
    'clear-price':index=>{const input=dialog.querySelector(`[name="purchase-price-${index}"]`);if(!input)return;input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();},
    draft:()=>savePurchase(false),'save-purchase':()=>savePurchase(true),
    'approve-purchase':()=>submit('approve',d=>{P.review(store,state.modal.id,true,d.reason,!!d.businessChecked,time(),actorLabel(),roleLabel());done('采购审批通过，拆分锁定；全额应付及适用报销单已自动生成。');}),
    'reject-purchase':()=>submit('approve',d=>{P.review(store,state.modal.id,false,d.reason,false,time(),actorLabel(),roleLabel());done('采购审批已驳回，原因保留。');}),
    'save-receive':()=>submit('edit',d=>{const {p}=P.find(store,state.modal.id);const received=P.receive(store,state.modal.id,{time:d.time,quality:d.quality,note:d.note,rows:p.rows.map((r,n)=>({qty:d[`receive-${n}`]})),proof:state.modal.proof},time(),actorLabel(),roleLabel());done(received.passed?'验收通过，按采购来源归集一次成本；已检查后付款或尾款条件。':'验收异常已保存，待处理；未确认通过或新增成本。');}),
    'save-invoice':()=>submit('edit',d=>{const {p}=P.find(store,state.modal.id);P.invoice(store,state.modal.id,{...d,rows:p.rows.map((r,n)=>({...r,qty:d[`invoice-qty-${n}`],price:d[`invoice-price-${n}`]})),proof:state.modal.proof},time(),actorLabel(),roleLabel());done('发票已保存并核对，按采购付款约定检查待付款；已通过的报销保持原结果。');}),
    'save-advance-proof':()=>submit('edit',()=>{const r=f.reimbursements.find(x=>x.id===state.modal.id);if(!r||!own(r))throw Error('仅本人可补正本人实际垫付凭证。');P.correctAdvanceProof(store,state.modal.id,state.modal.proof,time(),actorLabel(),roleLabel());done('垫付凭证已补正，回到报销核对；金额及员工保持锁定。');}),
    'approve-bill':()=>submit('bill',d=>{P.auditBill(store,state.modal.id,true,d,time(),actorLabel(),roleLabel());done('报销核对通过，已生成员工待执行付款单；无需等待收货或发票。');}),
    'reject-bill':()=>submit('bill',d=>{P.auditBill(store,state.modal.id,false,d,time(),actorLabel(),roleLabel());done('报销核对已驳回，员工可补正垫付凭证，不重复采购业务审批。');}),
    'execute-save':()=>submit('cash',d=>{const p=f.paymentOrders.find(p=>p.id===state.modal.id),payload={...d,account:state.modal.resolvedAccount||d.account,time:state.modal.resolvedTime||d.time,proof:state.modal.proof},transaction=state.modal.transaction,isProb=p?.kind==='problem',resolving=!!state.modal.resolving;if(state.outcome==='unknown'&&!resolving){P.execute(structuredClone(store),p.id,payload,time(),transaction,false,actorLabel(),roleLabel());p.unknown={...payload,transaction};state.outcome='success';done(isProb?'原赔付交易结果待核对，未登记公司出账或回写问题单；核实前禁止重付。':'原付款结果待核对，未登记出账或核销；核实前禁止重付。');return;}P.execute(store,p.id,payload,time(),transaction,resolving,actorLabel(),roleLabel());done(isProb?(resolving?'原赔付交易已补记成功：实付已同步回写源问题单、公司账户余额与资金流水，不重复扣账或计损。':'问题订单赔付已确认出账：实付已同步回写源问题单、公司账户余额与资金流水，不重复计损。'):'付款执行已确认：公司出账、应付核销、报销及采购实付已同步回写。');}),
    resolve:id=>{if(!can('cash'))return;show('resolve','核对原付款结果',notice('先核对银行原结果；成功只补记原交易，失败且未扣款才允许重试。')+form(select('原付款结果 *','result',[['','请选择'],['success','原支付已成功'],['failure','确认失败且未扣款']],'')),button('确认原结果','resolve-save','','od-primary'),{id});},
    'resolve-save':()=>submit('cash',d=>{if(!d.result)throw Error('请选择原付款结果。');const id=state.modal.id,p=f.paymentOrders.find(p=>p.id===id);if(d.result==='failure'){delete p.unknown;done('已确认未扣款，可继续执行原付款单。');}else{closeDialog(true);openExecute(id,true);}})
  };
  function savePurchase(submitNow){submit('edit',d=>{const m=state.modal,p=m.draft;const data={...d,owner:d.owner||purchaserName(),actor:actorLabel(),role:roleLabel(),rows:p.rows,version:p.version,employee:state.role==='buyer'?'EMP-001':d.employee,advanceProof:m.proof};if(m.changing){P.change(store,m.id,data,time());done('采购变更已提交业务审批，下游暂停执行，原金额与记录保留。');}else{const orderId=String(p.order||'').trim(),saved=P.save(store,orderId,data,time(),p.number,submitNow);const stayInList=Boolean(m.id&&state.page==='purchases'&&!detail);closeDialog(true);if(stayInList){P.sync(store);render();}else{section('purchases');detail={type:'purchase',id:orderId?`${orderId}:${saved.number}`:saved.number};render();}toast(submitNow?`已提交采购业务审批，正式单号 ${saved.number}。`:'采购草稿已保存（未取正式单号）。');}});}
  root.addEventListener('click',event=>{const b=event.target.closest('[data-pr]');if(!b||b.disabled||state.busy)return;const action=b.dataset.pr;if(action==='clear-proof'&&!(state.modal?.kind==='finance-procurement-execute'?can('cash'):can('edit')))return;if(['new','edit','change','pick-order','add-row','remove-row','reload','invoice','receive','edit-third-party','save-third-party','third-party-dialog','save-third-party-dialog','unlink-order','save-unlink','cancel','confirm-cancel'].includes(action)&&!can('edit'))return;if(action==='review'&&!can('approve'))return;if(['execute','pay-payable','confirm-payable-stage','pay-bill','fill-remaining','resolve','execute-save','resolve-save'].includes(action)&&!can('cash'))return;actions[action]?.(b.dataset.id);});
  root.addEventListener('input',event=>{const e=event.target;if(e.dataset.prExtInput!=null&&inlineThirdParty?.id===e.dataset.prExtInput){inlineThirdParty.value=e.value;return;}if(state.modal?.kind==='finance-procurement-execute'&&e.closest('[data-procurement-form]')){state.modalDirty=true;const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;previewExecute();return;}if(!state.modal?.draft||!e.closest('[data-procurement-form]'))return;if(e.dataset.prRow!=null)state.modal.draft.rows[Number(e.dataset.prRow)][e.dataset.key]=e.value;state.modalDirty=true;const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;preview();});
  root.addEventListener('keydown',event=>{const e=event.target;if(e.dataset?.prExtInput!=null){if(event.key==='Enter'){event.preventDefault();actions['save-third-party'](e.dataset.prExtInput);}else if(event.key==='Escape'){event.preventDefault();actions['cancel-third-party'](e.dataset.prExtInput);}}});
  root.addEventListener('change',event=>{const e=event.target;if(e.name==='payablePaymentId'&&state.modal?.kind==='finance-procurement-payable-stage'){state.modalDirty=false;const btn=dialog.querySelector('[data-pr="confirm-payable-stage"]');if(btn)btn.disabled=false;const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;return;}if(state.modal?.kind==='finance-procurement-execute'&&e.closest('[data-procurement-form]')){state.modalDirty=true;const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;previewExecute();return;}if(!state.modal?.draft||!e.closest('[data-procurement-form]'))return;if(['advanceMode','paymentTerms','invoiceRequired'].includes(e.name)){state.modalDirty=true;const errEl=dialog.querySelector('.od-dialog-error');if(errEl)errEl.hidden=true;preview();}});
  return {purchasePage,reimbursementsPage,paymentsPage,openExecute,openResolve:id=>actions.resolve(id),openPaymentDetail:id=>go('payment',id),openOrderPicker,orderTriggerContent,openPersonnel(id,role){detail=null;const batch=id?f.payouts.find(p=>p.id===id):null;const targetRole=role||batch?.role;switchPaymentGroup(targetRole==='agent'?'agent-commission':'employee-salary');const v=state.filters.payments;v.query=id||'';v.party='';v.docType='';v.docStatus='';v.page=1;syncPaymentTabFilter();render();},reset(){detail=null;inlineThirdParty=null;closeOrderPicker(false);},openPurchase,related(id){const p=f.paymentOrders.find(p=>p.id===id);if(p){go('payment',p.id);return true;}return false;},orderPanel(o){
    const canOpenPurchase=can('read'),showAmounts=can('read')||ctx.access().cost;
    const cancelNote=o.cancelled?notice('本订单已取消：关联采购、报销、供应商应付及付款不随订单取消暂停或作废，仍独立推进；不再向本取消订单新增采购成本或提成。具备采购维护权限时可在采购详情显式解除订单关联。'):'';
    const unlinkLogs=o.unlinkLogs||[];
    const unlinkHistory=unlinkLogs.length?panel('已解除采购关联回查',table(['采购单号','解除前后关系','操作人 / 角色','解除时间','说明'],unlinkLogs.slice().reverse().map(log=>`<tr>${cell(canOpenPurchase?link(log.purchaseNumber,'purchase',log.purchaseId):safe(log.purchaseNumber))}${cell(`${safe(log.before)} → ${safe(log.after)}`)}${cell(`${safe(log.actor)}${log.role?`<small>${safe(log.role)}</small>`:''}`)}${cell(safe(log.time))}${cell(`<span class="od-wrap">${safe(log.note||'—')}</span>`)}</tr>`).join(''),'解除订单关联历史')):'';
    return cancelNote+panel('关联采购',o.purchases.length?table(['采购单','关联与履约状态',['采购总额'],['已付员工'],['已付供应商'],['剩余未付']],o.purchases.map(p=>{
      const id=P.key(o,p),t=P.totals(f,id);
      const linkState=p.orderUnlinked?`<small>已于 ${safe(p.unlinkedOrder.time)} 解除关联（独立采购）</small>`:o.cancelled?'<small>原订单已取消 · 采购独立跟进</small>':'';
      const titleEl=canOpenPurchase?link(displayNumber(p),'purchase',id):`<strong>${safe(displayNumber(p))}</strong>`;
      return `<tr>${cell(titleEl+(p.thirdPartyNumber?`<small>第三方：${safe(p.thirdPartyNumber)}</small>`:'')+linkState)}${cell(tag(p.state==='已完成'?'履约完成':p.state)+(p.orderUnlinked?' '+tag('已解除关联'):''))}${cell(showAmounts?money(p.amount):'无成本权限')}${cell(showAmounts?money(t.employee):'—')}${cell(showAmounts?money(t.supplier):'—')}${cell(showAmounts?money(BigInt(p.amount)-t.total):'—')}</tr>`;
    }).join(''),'订单关联采购'):empty('尚无关联采购','从订单明细带入采购，保存后独立维护。'),can('edit')?button('从本订单新建采购','new-for-order',o.id,'od-primary',!!o.closed||!!o.cancelled):'')+unlinkHistory;
  }};
};
