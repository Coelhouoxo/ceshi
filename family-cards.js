/* Shared family-card authorizations. Quota is consumed only when paying. */
(() => {
  'use strict';
  const P=window.MiuPay, {M,h,icon}=P;
  let syncing=false;
  function chats(){return typeof chatList==='undefined'?[]:chatList;}
  function sync(){
    if(syncing)return; syncing=true;
    try {
      const s=P.data(); let changed=false;
      for(const c of chats())for(const m of c.messages||[]){
        if(m.type!=='relative_card')continue;
        const id=String(c.id)+'/'+m.id;
        let f=s.familyCards.find(f=>f.id===id);
        if(!f){
          const limit=M.cents(String(m.amount)); if(limit<=0)continue;
          const outgoing=!!m.isSelf;
          const spent=s.transactions.filter(t=>t.relativeCardId===id).reduce((n,t)=>n+(t.type==='income'?-1:1)*(t.amountCents??Math.round(t.amount*100)),0);
          const oldCredit=!outgoing&&s.transactions.find(t=>t.type==='income'&&t.category==='亲属卡额度 - '+c.name);
          f={id,chatId:String(c.id),messageId:m.id,name:c.name,direction:outgoing?'out':'in',limitCents:limit,spentCents:Math.max(0,spent),bankCardId:m.bankCardId||oldCredit?.bankCardId||s.defaultCardId||s.cards[0].id,legacyCash:!!oldCredit&&!m.familyVersion,status:m.status||'pending',frozen:!!m.walletFrozen};
          s.familyCards.push(f);changed=true;
          const prepaid=outgoing&&!m.familyVersion&&s.transactions.find(t=>t.id===m.walletTransactionId&&t.type==='expense');
          if(prepaid){M.tx(s,{id:'family-release-'+id,type:'income',amount:prepaid.amountCents??Math.round(prepaid.amount*100),bankCardId:f.bankCardId,category:'亲属卡原预扣款退回',note:'改为消费时扣款，授权额度保持不变'});}
        }
        if(f.status==='received'&&!s.transactions.some(t=>t.id==='family-received-'+f.id)){M.familyActivity(s,f,'received');changed=true;}
      }
      if(changed)P.commit(s);
    } finally {syncing=false;}
  }
  function get(chat,msg){sync();return P.data().familyCards.find(f=>f.id===String(chat.id)+'/'+msg.id);}
  function markup(msg,chat){
    const f=get(chat,msg), limit=f?.limitCents??M.cents(String(msg.amount)), remaining=f?M.familyRemaining(f):limit;
    const status=f?.revokedAt?'已解除':f?.frozen?'已冻结':f?.status==='received'?'使用中':f?.status==='refunded'?'已退还':'待领取';
    return `<button type="button" class="rich-family" data-family-message="${h(msg.id)}"><span class="rf-head"><span class="rf-symbol">${icon('heart')}</span><b>亲属卡</b><em>${status}</em></span><span class="rf-owner">${h(msg.isSelf?'我 → '+chat.name:chat.name+' → 我')}</span><span class="rf-main"><span class="rf-amount"><small>${f?.status==='refunded'?'授权已结束':'可用额度'}</small><strong>${M.money(f?.status==='refunded'?0:remaining)}</strong></span><span class="rf-number"><i></i><span>•• ${h(String(msg.id).replace(/\D/g,'').slice(-4).padStart(4,'0'))}</span></span></span><span class="rf-bottom"><span>总额度 ${M.money(limit)}</span><span class="rf-detail">${f?.status==='pending'&&!msg.isSelf?'领取卡片':'额度与明细'}${icon('chevron')}</span></span></button>`;
  }
  function node(msg,chat){const d=document.createElement('div');d.innerHTML=markup(msg,chat);const n=d.firstElementChild;n.onclick=e=>{e.stopPropagation();window.handleRelativeCardClick(msg.id,e);};return n;}
  async function grant(chat,amount,note,auth){
    const outgoing=!!auth;
    const id=Date.now()+'-'+crypto.randomUUID().slice(0,8),vt=window.getVirtualTimeData(chat,true);
    const msg={id,type:'relative_card',isSelf:outgoing,transferBy:outgoing?'me':'ai',familyVersion:1,bankCardId:auth?.cardId,amount:(amount/100).toFixed(2),note:String(note||'').slice(0,100),status:'pending',timestamp:Date.now(),time:vt.timeStr,virtualDate:vt.dateStr,virtualTimestamp:vt.ms,text:'[亲属卡] 额度 '+M.money(amount),contentDescription:'[赠送亲属卡，额度 '+M.money(amount)+']'};
    const f={id:String(chat.id)+'/'+id,chatId:String(chat.id),messageId:id,name:chat.name,direction:outgoing?'out':'in',limitCents:amount,spentCents:0,bankCardId:auth?.cardId||null,status:'pending',frozen:false};
    await P.mutate(s=>{if(auth&&s.security.hash!==auth.verifier)throw Error('支付密码已更新，请重新授权');s.familyCards.push(f);if(outgoing)M.familyActivity(s,f,'authorized');return s;});
    chat.messages.push(msg);chat.msg='[亲属卡]';chat.time=vt.timeStr;await db.chats.put(chat);return msg;
  }
  async function send(){
    const chat=chats().find(c=>c.id===currentChatId);if(!chat)return;
    const amount=M.cents(document.getElementById('rc-amount').value);if(amount<=0)throw Error('请输入正确额度');
    const note=document.getElementById('rc-note').value.trim();
    const auth=await P.authorize({amount:0,displayAmount:amount,title:'赠送亲属卡给 '+chat.name,confirmLabel:'确认授权',hint:'消费时从所选卡片扣款'});if(!auth)return;
    await grant(chat,amount,note,auth);saveData();renderMessages(chat);closeRelativeCardModal();
  }
  function applyMessage(chat, f) {
    const msg=chat.messages.find(m=>String(m.id)===String(f.messageId));
    if(msg){msg.status=f.status;msg.amount=(f.limitCents/100).toFixed(2);msg.walletFrozen=!!f.frozen;msg.walletRevokedAt=f.revokedAt||null;msg.contentDescription='[亲属卡：'+(f.direction==='out'?'用户赠送给你':'你赠送给用户')+'；总额度 '+M.money(f.limitCents)+'；剩余 '+M.money(M.familyRemaining(f))+'；状态 '+(f.revokedAt?'已解除':f.frozen?'已冻结':f.status)+']';}
  }
  async function update(id,action,value,auth,actor='user'){
    sync();let result;
    await P.mutate(s=>{if(auth&&s.security.hash!==auth.verifier)throw Error('支付密码已更新，请重新验证');result=M.familyUpdate(s,id,action,value);return result.state;});
    const f=result.card, chat=chats().find(c=>String(c.id)===f.chatId);
    if(chat){
      applyMessage(chat,f);
      if(!result.duplicate){
        const subject=actor==='ai'?(f.direction==='out'?'你赠送给我的亲属卡':'我赠送给你的亲属卡'):(f.direction==='out'?'我赠送给你的亲属卡':'你赠送给我的亲属卡');
        const detail=action==='limit'?'总额度已调整为 '+M.money(f.limitCents)+'，可用 '+M.money(M.familyRemaining(f)):action==='revoked'?'已解除，不能再用于付款':action==='frozen'?'已冻结，暂时无法使用':action==='resumed'?'已恢复使用':'已领取';
        const text=subject+detail;
        chat.messages.push({id:'family-notice-'+crypto.randomUUID(),type:'family_notice',isSelf:actor==='user',text,contentDescription:'[亲属卡状态变更通知] '+text,time:new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),timestamp:Date.now(),familyCardId:id});
        chat.msg=text;
      }
      await db.chats.put(chat);
      if(String(currentChatId)===String(chat.id))renderMessages(chat);
      if(typeof renderChatList==='function')renderChatList();
    }
    return result;
  }
  async function decision(chat,msg,status){
    sync();const id=String(chat.id)+'/'+msg.id;
    if(status==='received'){
      let result;await P.mutate(s=>{result=M.familyUpdate(s,id,'received');return result.state;});applyMessage(chat,result.card);
    }else{await update(id,'revoked',null,null,msg.isSelf?'ai':'user');return;}
    await db.chats.put(chat);
    if(String(currentChatId)===String(chat.id))renderMessages(chat);
  }
  function aiPrompt(chat){
    sync();const fs=P.data().familyCards.filter(f=>f.chatId===String(chat.id));
    return '\n【双向亲属卡】你也可以赠送亲属卡给用户：[RELATIVE_CARD:额度:备注]，领取只增加可用额度，不是现金。你可以领取或退还用户给你的卡：[FAMILY_CARD_OP:卡ID:ACCEPT] 或 DECLINE。用用户赠送的有效卡为自己购物或点外卖：[FAMILY_BUY:卡ID:商品ID:数量:留言]。消费从用户指定付款卡扣款，不能超过剩余额度及余额。首次消费可自动领取。以下为钱包实时状态，优先于旧消息；额度变更、冻结、解除均已生效，解除后不能继续消费。用户解除或变更时你已收到通知，结合关系自然回应，不要假装卡仍可用。\n'+fs.map(f=>f.id+'；'+(f.direction==='out'?'用户给你':'你给用户')+'；总额度'+M.money(f.limitCents)+'；可用'+M.money(f.status==='refunded'?0:M.familyRemaining(f))+'；状态'+(f.revokedAt?'已解除':f.frozen?'已冻结':f.status)).join('\n');
  }
  async function process(chat,text){
    let clean=text;
    for(const m of [...clean.matchAll(/\[FAMILY_CARD_OP:([^\]\n]+):(ACCEPT|DECLINE)\]/gi)]){clean=clean.replace(m[0],'');const msg=chat.messages.find(x=>String(chat.id)+'/'+x.id===m[1]&&x.isSelf);const f=P.data().familyCards.find(f=>f.id===m[1]&&f.chatId===String(chat.id)&&f.direction==='out');if(msg&&f?.status==='pending')await decision(chat,msg,m[2].toUpperCase()==='ACCEPT'?'received':'refunded');}
    return clean;
  }
  window.MiuFamily={sync,get,markup,node,send,grant,decision,update,aiPrompt,process};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-family-message]');if(b&&!e.defaultPrevented)window.handleRelativeCardClick(b.dataset.familyMessage,e);});
})();
