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

      }
      if(changed)P.commit(s);
    } finally {syncing=false;}
  }
  function get(chat,msg){sync();return P.data().familyCards.find(f=>f.id===String(chat.id)+'/'+msg.id);}
  function markup(msg,chat){
    const f=get(chat,msg), limit=f?.limitCents??M.cents(String(msg.amount)), remaining=f?M.familyRemaining(f):limit;
    const status=f?.frozen?'已冻结':msg.status==='received'?'使用中':msg.status==='refunded'?'已退还':'待领取';
    return `<button type="button" class="rich-family" data-family-message="${h(msg.id)}"><span class="rf-head">${icon('heart')}<b>亲属卡</b><em>${status}</em></span><span class="rf-owner">${h(msg.isSelf?'我赠送给 '+chat.name:chat.name+' 赠送给我')}</span><span class="rf-amount"><small>可用额度</small><strong>${M.money(remaining)}</strong></span><span class="rf-number"><i></i><span>•••• &nbsp; ${h(String(msg.id).replace(/\D/g,'').slice(-4).padStart(4,'0'))}</span></span><span class="rf-bottom"><span>${h(msg.note||'亲属卡')}<small>总额度 ${M.money(limit)}</small></span>${icon('chevron')}</span></button>`;
  }
  function node(msg,chat){const d=document.createElement('div');d.innerHTML=markup(msg,chat);const n=d.firstElementChild;n.onclick=e=>{e.stopPropagation();window.handleRelativeCardClick(msg.id,e);};return n;}
  async function grant(chat,amount,note,auth){
    const outgoing=!!auth;
    const id=Date.now()+'-'+crypto.randomUUID().slice(0,8),vt=window.getVirtualTimeData(chat,true);
    const msg={id,type:'relative_card',isSelf:outgoing,transferBy:outgoing?'me':'ai',familyVersion:1,bankCardId:auth?.cardId,amount:(amount/100).toFixed(2),note:String(note||'').slice(0,100),status:'pending',timestamp:Date.now(),time:vt.timeStr,virtualDate:vt.dateStr,virtualTimestamp:vt.ms,text:'[亲属卡] 额度 '+M.money(amount),contentDescription:'[赠送亲属卡，额度 '+M.money(amount)+']'};
    const f={id:String(chat.id)+'/'+id,chatId:String(chat.id),messageId:id,name:chat.name,direction:outgoing?'out':'in',limitCents:amount,spentCents:0,bankCardId:auth?.cardId||null,status:'pending',frozen:false};
    await P.mutate(s=>{if(auth&&s.security.hash!==auth.verifier)throw Error('支付密码已更新，请重新授权');s.familyCards.push(f);return s;});
    chat.messages.push(msg);chat.msg='[亲属卡]';chat.time=vt.timeStr;await db.chats.put(chat);return msg;
  }
  async function send(){
    const chat=chats().find(c=>c.id===currentChatId);if(!chat)return;
    const amount=M.cents(document.getElementById('rc-amount').value);if(amount<=0)throw Error('请输入正确额度');
    const note=document.getElementById('rc-note').value.trim();
    const auth=await P.authorize({amount:0,displayAmount:amount,title:'赠送亲属卡给 '+chat.name,confirmLabel:'确认授权',hint:'消费时从所选卡片扣款'});if(!auth)return;
    await grant(chat,amount,note,auth);saveData();renderMessages(chat);closeRelativeCardModal();
  }
  async function decision(chat,msg,status){
    sync();const id=String(chat.id)+'/'+msg.id;
    await P.mutate(s=>{const f=s.familyCards.find(f=>f.id===id);if(!f||f.status!=='pending')return s;f.status=status;return s;});
    msg.status=status;await db.chats.put(chat);
    if(String(currentChatId)===String(chat.id))renderMessages(chat);
  }
  function aiPrompt(chat){sync();const fs=P.data().familyCards.filter(f=>f.chatId===String(chat.id)&&f.direction==='out'&&f.status!=='refunded'&&!f.frozen);return '\n【双向亲属卡】你也可以赠送亲属卡给用户：[RELATIVE_CARD:额度:备注]，领取只增加可用额度，不是现金。你可以领取或退还用户给你的卡：[FAMILY_CARD_OP:卡ID:ACCEPT] 或 DECLINE。用已领取的卡为自己购物或点外卖：[FAMILY_BUY:卡ID:商品ID:数量:留言]。只能使用当前聊天下用户给你的卡，消费从用户指定的付款卡扣款，不能超过剩余额度和余额。首次消费可自动领取。当前可用卡：'+fs.map(f=>f.id+'，状态'+f.status+'，剩余'+M.money(M.familyRemaining(f))).join('；');}
  async function process(chat,text){
    let clean=text;
    for(const m of [...clean.matchAll(/\[FAMILY_CARD_OP:([^\]\n]+):(ACCEPT|DECLINE)\]/gi)]){clean=clean.replace(m[0],'');const msg=chat.messages.find(x=>String(chat.id)+'/'+x.id===m[1]&&x.isSelf);if(msg)await decision(chat,msg,m[2].toUpperCase()==='ACCEPT'?'received':'refunded');}
    return clean;
  }
  window.MiuFamily={sync,get,markup,node,send,grant,decision,aiPrompt,process};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-family-message]');if(b&&!e.defaultPrevented)window.handleRelativeCardClick(b.dataset.familyMessage,e);});
})();
