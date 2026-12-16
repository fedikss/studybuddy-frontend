import { get, getToken } from './api.js';

/** Адрес сигнального WebSocket на том же хосте (в dev проксируется Vite, в проде — nginx). */
export const signalingUrl = (loc = window.location) => `${loc.protocol === 'https:' ? 'wss' : 'ws'}://${loc.host}/ws`;

/**
 * Видеозвонок 1:1 на WebRTC. Сигналинг (SDP/ICE) идёт через WebSocket шлюза, медиа — напрямую между браузерами (или через TURN).
 * Реализован шаблон «perfect negotiation»: обе стороны могут предлагать соединение одновременно, коллизии разрешаются
 * ролью polite/impolite (по сравнению id участников).
 *
 * @param {{ meetingId: string, myId: string, stream: MediaStream|null, onRemoteStream: (s: MediaStream|null) => void,
 *           onStatus: (s: string) => void, onMessage?: (msg: object) => void }} options
 * Статусы: connecting → waiting (ждём партнёра) → connected | reconnecting | failed | ended.
 */
export function startCall({ meetingId, myId, stream: initialStream = null, onRemoteStream, onStatus, onMessage = () => {} }) {
  let stream = initialStream;
  let ws = null;
  let pc = null;
  let iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
  let peerId = null;
  let stopped = false;
  let retry = 0;
  let timer = null;
  let makingOffer = false;
  let ignoreOffer = false;

  const send = (type, payload) => ws && ws.readyState === 1 && ws.send(JSON.stringify({ type, payload }));

  function closePeer() {
    if (pc) {
      pc.onicecandidate = pc.ontrack = pc.onnegotiationneeded = pc.onconnectionstatechange = null;
      pc.close();
      pc = null;
    }
    onRemoteStream(null);
  }

  function createPeer() {
    closePeer();
    pc = new RTCPeerConnection({ iceServers });
    const remote = new MediaStream();
    pc.ontrack = ({ track }) => {
      remote.addTrack(track);
      onRemoteStream(remote);
    };
    pc.onicecandidate = ({ candidate }) => candidate && send('candidate', candidate.toJSON());
    pc.onnegotiationneeded = async () => {
      try {
        makingOffer = true;
        await pc.setLocalDescription();
        send(pc.localDescription.type, pc.localDescription.toJSON());
      } catch {
        onStatus('failed');
      } finally {
        makingOffer = false;
      }
    };
    pc.onconnectionstatechange = () => {
      if (!pc) return;
      if (pc.connectionState === 'connected') onStatus('connected');
      else if (pc.connectionState === 'disconnected') onStatus('reconnecting');
      else if (pc.connectionState === 'failed') {
        onStatus('failed');
        pc.restartIce();
      }
    };
    if (stream) stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    else {
      // камеры нет — всё равно принимаем видео и звук партнёра
      pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.addTransceiver('video', { direction: 'recvonly' });
    }
  }

  async function onDescription(from, description) {
    if (!pc) createPeer();
    const polite = myId > from;
    const collision = description.type === 'offer' && (makingOffer || pc.signalingState !== 'stable');
    ignoreOffer = !polite && collision;
    if (ignoreOffer) return;
    await pc.setRemoteDescription(description);
    if (description.type === 'offer') {
      await pc.setLocalDescription();
      send(pc.localDescription.type, pc.localDescription.toJSON());
    }
  }

  async function onCandidate(candidate) {
    if (!pc) return;
    try {
      await pc.addIceCandidate(candidate);
    } catch (err) {
      if (!ignoreOffer) throw err;
    }
  }

  async function handle(msg) {
    switch (msg.type) {
      case 'joined':
        peerId = msg.peers[0] || null;
        retry = 0;
        if (peerId) {
          onStatus('connecting');
          createPeer();
        } else onStatus('waiting');
        break;
      case 'peer-joined':
        peerId = msg.userId;
        onStatus('connecting');
        createPeer();
        break;
      case 'peer-left':
        peerId = null;
        closePeer();
        onStatus('waiting');
        break;
      case 'offer':
      case 'answer':
        await onDescription(msg.from, msg.payload);
        break;
      case 'candidate':
        await onCandidate(msg.payload);
        break;
      case 'replaced':
        stopped = true;
        onStatus('ended');
        break;
      default:
        onMessage(msg);
    }
  }

  function open() {
    onStatus(retry ? 'reconnecting' : 'connecting');
    ws = new WebSocket(signalingUrl());
    ws.onopen = () => ws.send(JSON.stringify({ type: 'join', meetingId, token: getToken() }));
    ws.onmessage = (e) => {
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      handle(msg).catch(() => onStatus('failed'));
    };
    ws.onclose = (e) => {
      closePeer();
      if (stopped) return;
      // 4003/4004 — токен или занятие недействительны: повторять бессмысленно
      if (e.code === 4003 || e.code === 4004) return onStatus('failed');
      retry += 1;
      timer = setTimeout(open, Math.min(1000 * 2 ** retry, 15000));
      return undefined;
    };
  }

  // ICE-серверы (STUN/TURN) выдаёт шлюз; при ошибке используем публичный STUN
  get('/api/rtc/config')
    .then((cfg) => cfg.iceServers && (iceServers = cfg.iceServers))
    .catch(() => {})
    .finally(() => !stopped && open());

  return {
    send,
    /** Камера/микрофон могут появиться позже (пользователь ответил на запрос доступа): добавляем дорожки в уже созданное соединение. */
    attachStream(next) {
      stream = next;
      if (pc && next) next.getTracks().forEach((t) => !pc.getSenders().some((s) => s.track === t) && pc.addTrack(t, next));
    },
    hangup() {
      stopped = true;
      clearTimeout(timer);
      send('hangup');
      closePeer();
      if (ws) ws.close(1000);
      onStatus('ended');
    },
  };
}
