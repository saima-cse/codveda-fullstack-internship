import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const time = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Chat({ me, rt, notify }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [rt.messages.length]);

  async function send(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    const res = await rt.sendChat(t);
    setSending(false);
    if (res.ok) setText('');
    else notify(res.message || 'Could not send', 'error');
  }

  return (
    <div>
      <div className="ph">
        <div>
          <h2>Team chat</h2>
          <p>Talk to everyone who is online. Messages arrive instantly.</p>
        </div>
        <span className={`live ${rt.connected ? 'on' : ''}`}><i /> {rt.connected ? 'Connected' : 'Reconnecting...'}</span>
      </div>

      <div className="chat-wrap">
        <div className="panel chat-box">
          <div className="chat-list">
            {rt.messages.length === 0 && <p className="empty">No messages yet. Say hello!</p>}
            {rt.messages.map((m) => (
              <div key={m.id} className={`msg ${m.userId === me.id ? 'mine' : ''}`}>
                <span className="msg-meta">{m.userId === me.id ? 'You' : m.userName} · {time(m.createdAt)}</span>
                <div className="bubble">{m.text}</div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <form className="chat-form" onSubmit={send}>
            <input
              placeholder="Type a message..."
              value={text}
              maxLength={500}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="btn" disabled={sending || !rt.connected}>
              <Icon name="send" size={16} /> Send
            </button>
          </form>
        </div>

        <div className="panel">
          <div className="panel-head"><div><h3>Online now</h3><p>{rt.online.length} people</p></div></div>
          <ul className="online-list">
            {rt.online.map((u) => (
              <li key={u.id}>
                <span className="avatar-sm">{u.name[0].toUpperCase()}</span>
                <span>{u.name}{u.id === me.id && <span className="muted"> (you)</span>}</span>
                <i className="presence" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}