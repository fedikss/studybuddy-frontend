import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { get, post } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Avatar, ErrorBox, Icon, Skeleton } from '../components/ui.jsx';
import { formatTimeRange, formatTimer } from '../lib.js';
import { startCall } from '../call.js';

const STATUS = {
  connecting: 'Подключение…',
  waiting: 'Ждём партнёра…',
  connected: 'Связь установлена',
  reconnecting: 'Связь прервалась, переподключаем…',
  failed: 'Не удалось установить связь',
  ended: 'Звонок завершён',
};

export default function Room() {
  const { meetingId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [meeting, setMeeting] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('chat');
  const [seconds, setSeconds] = useState(0);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [camState, setCamState] = useState('pending');
  const videoRef = useRef(null);
  const remoteRef = useRef(null);
  const streamRef = useRef(null);
  const callRef = useRef(null);
  const [remote, setRemote] = useState(null);
  const [callStatus, setCallStatus] = useState('connecting');
  const [peerMedia, setPeerMedia] = useState({ mic: true, cam: true });
  const [boardEvent, setBoardEvent] = useState(null);

  useEffect(() => {
    get(`/api/meetings/${meetingId}`).then(setMeeting).catch((e) => setError(e.message));
  }, [meetingId]);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Звонок запускается сразу и не ждёт камеру: ответ на запрос доступа может занять время или не прийти вовсе.
  // Дорожки добавляются в соединение, когда доступ получен.
  useEffect(() => {
    let cancelled = false;
    callRef.current = startCall({
      meetingId,
      myId: user.id,
      onRemoteStream: setRemote,
      onStatus: setCallStatus,
      onMessage: (msg) => {
        if (msg.type === 'media') setPeerMedia(msg.payload);
        else if (msg.type === 'draw' || msg.type === 'clear') setBoardEvent({ ...msg, n: Math.random() });
      },
    });
    if (!navigator.mediaDevices?.getUserMedia) setCamState('unavailable');
    else {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: true })
        .then((stream) => {
          if (cancelled) return stream.getTracks().forEach((t) => t.stop());
          streamRef.current = stream;
          if (videoRef.current) videoRef.current.srcObject = stream;
          setCamState('on');
          return callRef.current?.attachStream(stream);
        })
        .catch(() => !cancelled && setCamState('denied'));
    }
    return () => {
      cancelled = true;
      callRef.current?.hangup();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingId]);

  // локальное превью появляется вместе с элементом <video>, поэтому привязываем поток после отрисовки
  useEffect(() => {
    if (videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current;
  }, [camState, cam]);

  useEffect(() => {
    if (remoteRef.current) remoteRef.current.srcObject = remote;
  }, [remote]);

  // сообщаем партнёру о состоянии микрофона/камеры, чтобы показать заглушку вместо чёрного кадра
  useEffect(() => {
    if (callStatus === 'connected') callRef.current?.send('media', { mic, cam });
  }, [mic, cam, callStatus]);

  const toggle = (kind, value, setter) => {
    setter(!value);
    streamRef.current?.[kind === 'video' ? 'getVideoTracks' : 'getAudioTracks']().forEach((t) => (t.enabled = value ? false : true));
  };

  const leave = () => {
    callRef.current?.hangup();
    navigate(`/review/${meetingId}`);
  };

  if (!meeting) return error ? <ErrorBox>{error}</ErrorBox> : <div className="col"><Skeleton h={40} w="30%" /><Skeleton h={480} r={24} /></div>;
  const partner = meeting.partner;

  return (
    <div className="col">
      <div className="row wrap">
        <button className="btn ghost icon" onClick={() => navigate('/meetings')} aria-label="К списку занятий"><Icon name="arrowLeft" /></button>
        <div className="grow"><h1 style={{ fontSize: 22 }}>{meeting.topic || 'Занятие'}</h1><span className="muted small">с {partner?.name} · {formatTimeRange(meeting.start, meeting.end)}</span></div>
      </div>
      <div className="room">
        <div className="stage">
          <div className="peer">
            {remote && peerMedia.cam && <video ref={remoteRef} className="remote" autoPlay playsInline />}
            {!(remote && peerMedia.cam) && (
              <div className="col" style={{ alignItems: 'center', color: '#fff', gap: 10 }}>
                {remote && <audio ref={remoteRef} autoPlay />}
                <Avatar name={partner?.name} size="lg" />
                <strong style={{ fontSize: 18 }}>{partner?.name}</strong>
                <span className="small" style={{ opacity: 0.75 }}>{remote && !peerMedia.cam ? 'Камера партнёра выключена' : STATUS[callStatus]}</span>
              </div>
            )}
            {remote && !peerMedia.mic && <span className="muted-badge"><Icon name="micOff" size={13} /> Микрофон партнёра выключен</span>}
          </div>
          <div className="timer">{formatTimer(seconds)}</div>
          <div className="net" data-status={callStatus}>{STATUS[callStatus]}</div>
          <div className="self">
            {camState === 'on' && cam ? <video ref={videoRef} autoPlay muted playsInline /> : <span>{camState === 'denied' ? 'Нет доступа к камере' : camState === 'unavailable' ? 'Камера недоступна' : camState === 'pending' ? 'Запрашиваем камеру…' : 'Камера выключена'}</span>}
          </div>
          <div className="toolbar">
            <button className={mic ? '' : 'off'} onClick={() => toggle('audio', mic, setMic)} aria-pressed={!mic} aria-label={mic ? 'Выключить микрофон' : 'Включить микрофон'} title="Микрофон"><Icon name={mic ? 'mic' : 'micOff'} size={22} /></button>
            <button className={cam ? '' : 'off'} onClick={() => toggle('video', cam, setCam)} aria-pressed={!cam} aria-label={cam ? 'Выключить камеру' : 'Включить камеру'} title="Камера"><Icon name={cam ? 'video' : 'videoOff'} size={22} /></button>
            <button className="leave" onClick={leave} aria-label="Завершить занятие" title="Завершить"><Icon name="phone" size={24} style={{ transform: 'rotate(135deg)' }} /></button>
          </div>
        </div>

        <aside className="side">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}><Icon name="chat" size={18} />Чат</button>
            <button role="tab" aria-selected={tab === 'board'} className={tab === 'board' ? 'on' : ''} onClick={() => setTab('board')}><Icon name="pen" size={18} />Доска</button>
          </div>
          {tab === 'chat' ? <Chat meetingId={meeting.id} me={user.id} /> : <Whiteboard send={(type, payload) => callRef.current?.send(type, payload)} incoming={boardEvent} />}
        </aside>
      </div>
    </div>
  );
}

function Chat({ meetingId, me }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const lastSeq = useRef(0);
  const endRef = useRef(null);

  useEffect(() => {
    let alive = true;
    const poll = () =>
      get(`/api/meetings/${meetingId}/messages?after=${lastSeq.current}`)
        .then((d) => {
          if (!alive || d.messages.length === 0) return;
          lastSeq.current = d.messages[d.messages.length - 1].seq;
          setMessages((prev) => [...prev, ...d.messages]);
        })
        .catch(() => {});
    poll();
    const timer = setInterval(poll, 2000);
    return () => { alive = false; clearInterval(timer); };
  }, [meetingId]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const msg = await post(`/api/meetings/${meetingId}/messages`, { text });
      lastSeq.current = Math.max(lastSeq.current, msg.seq);
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setText('');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="msgs">
        {messages.length === 0 && <span className="muted small center" style={{ margin: 'auto' }}>Сообщений пока нет. Напишите первым 👋</span>}
        {messages.map((m) => <div key={m.id} className={`msg ${m.authorId === me ? 'mine' : ''}`}>{m.text}</div>)}
        <div ref={endRef} />
      </div>
      <ErrorBox>{error}</ErrorBox>
      <form className="compose" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Сообщение…" aria-label="Сообщение" maxLength={1000} />
        <button className="btn primary icon" aria-label="Отправить"><Icon name="send" size={18} /></button>
      </form>
    </>
  );
}

/** Общая доска: штрихи в нормированных координатах (0..1) пересылаются партнёру через сигнальный канал. */
function Whiteboard({ send, incoming }) {
  const canvas = useRef(null);
  const drawing = useRef(false);
  const last = useRef(0);
  const remoteDrawing = useRef(false);

  const ctx = () => {
    const c = canvas.current.getContext('2d');
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.strokeStyle = '#1f2430';
    return c;
  };
  const norm = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const px = (p) => ({ x: p.x * canvas.current.width, y: p.y * canvas.current.height });

  const down = (e) => {
    drawing.current = true;
    const p = norm(e);
    const c = ctx();
    c.beginPath();
    c.moveTo(px(p).x, px(p).y);
    send('draw', { k: 's', ...p });
  };
  const move = (e) => {
    if (!drawing.current) return;
    const p = norm(e);
    ctx().lineTo(px(p).x, px(p).y);
    ctx().stroke();
    // не чаще ~25 раз в секунду, чтобы не упереться в лимит сообщений
    if (Date.now() - last.current > 40) {
      last.current = Date.now();
      send('draw', { k: 'm', ...p });
    }
  };
  const up = () => {
    drawing.current = false;
  };
  const clear = () => {
    canvas.current.getContext('2d').clearRect(0, 0, canvas.current.width, canvas.current.height);
    send('clear');
  };

  useEffect(() => {
    if (!incoming || !canvas.current) return;
    const c = canvas.current.getContext('2d');
    if (incoming.type === 'clear') return c.clearRect(0, 0, canvas.current.width, canvas.current.height);
    const { k, x, y } = incoming.payload || {};
    if (typeof x !== 'number' || typeof y !== 'number') return undefined;
    const p = px({ x, y });
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.strokeStyle = '#3b5bdb';
    if (k === 's') {
      c.beginPath();
      c.moveTo(p.x, p.y);
      remoteDrawing.current = true;
    } else if (remoteDrawing.current) {
      c.lineTo(p.x, p.y);
      c.stroke();
    }
    return undefined;
  }, [incoming]);

  return (
    <>
      <canvas ref={canvas} className="board" width={640} height={900} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} />
      <div className="compose"><button className="btn sm" onClick={clear}><Icon name="eraser" size={16} />Очистить доску</button><span className="hint" style={{ alignSelf: 'center' }}>Рисуете вы — видит и партнёр</span></div>
    </>
  );
}
