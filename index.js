// 只读展示 SillyTavern 已有的数据。绝不拿当前预设填补历史空缺。
import * as st from '../../../../script.js';

const clean = value => typeof value === 'string' ? value.trim() : '';
const className = 'st-reply-lens';
function refresh() {
    const ctx = globalThis.SillyTavern.getContext();
    const prompts = st.itemizedPrompts ?? ctx.itemizedPrompts;
    const byId = new Map();
    if (Array.isArray(prompts)) {
        for (const item of prompts) {
            if (item?.mesId != null && clean(item.presetName)) {
                byId.set(Number(item.mesId), clean(item.presetName));
            }
        }
    }
    for (const row of document.querySelectorAll('#chat .mes[mesid]')) {
        const id = Number(row.getAttribute('mesid'));
        const msg = ctx.chat?.[id];
        let bar = row.querySelector('.' + className);
        if (!msg || msg.is_user || msg.is_system) {
            bar?.remove();
            continue;
        }
        const swipe = msg.swipe_info?.[msg.swipe_id]?.extra;
        const model = clean(msg.extra?.model) || clean(swipe?.model);
        const api = clean(msg.extra?.api) || clean(swipe?.api);
        const preset = byId.get(id);
        if (!model && !preset && !api && id === 0) {
            bar?.remove();
            continue;
        }
        const several = Math.max(msg.swipes?.length || 0, msg.swipe_info?.length || 0) > 1;
        const head = row.querySelector('.ch_name') || row.querySelector('.mes_text');
        if (!head) continue;
        if (!bar) {
            bar = document.createElement('div');
            bar.className = className;
            if (head.matches('.ch_name')) head.after(bar);
            else head.before(bar);
        }
        const label = '模型 ' + (model || '未记录') + '   ·   ' +
            (several ? '本层最近预设 ' : '预设 ') + (preset || '未记录') +
            (several && preset ? '（多版本，仅供参考）' : '');
        if (bar.textContent !== label) bar.textContent = label;
        bar.title = (api ? '接口 ' + api + '\n' : '') +
            '预设取自本楼层的提示词明细。重新生成或续写可能覆盖旧记录。';
    }
}

let frame = 0;
function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; refresh(); });
}
function start() {
    const ctx = globalThis.SillyTavern.getContext();
    const events = ctx.eventTypes ?? st.event_types;
    const bus = ctx.eventSource ?? st.eventSource;
    for (const name of ['APP_READY','CHAT_CHANGED','MESSAGE_SWIPED','MESSAGE_DELETED',
        'MESSAGE_RECEIVED','MORE_MESSAGES_LOADED','CHARACTER_MESSAGE_RENDERED',
        'GENERATION_ENDED','MESSAGE_UPDATED','MESSAGE_EDITED']) {
        if (events?.[name]) bus?.on(events[name], schedule);
    }
    const chat = document.getElementById('chat');
    if (chat) {
        const observer = new MutationObserver(changes => {
            for (const change of changes) {
                if (change.type === 'attributes' || change.target === chat ||
                    Array.from(change.addedNodes).some(n => n.matches?.('.mes,.mes_block,.ch_name'))) {
                    schedule();
                    return;
                }
            }
        });
        observer.observe(chat, {childList:true, subtree:true, attributes:true, attributeFilter:['mesid']});
    }
    schedule();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
else start();
