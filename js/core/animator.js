// AnimationClip 播放器：对应 Cocos Creator 的 Animation 组件
// 一个 Clip 可同时给多个子节点打 position / rotation / scale / opacity 关键帧。

const PROPS = ['x', 'y', 'rotation', 'scaleX', 'scaleY', 'opacity'];

function sample(frames, prop, t) {
  const keys = frames.filter(f => f[prop] !== undefined);
  if (keys.length === 0) return undefined;
  if (t <= keys[0].t) return keys[0][prop];
  const last = keys[keys.length - 1];
  if (t >= last.t) return last[prop];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
      return a[prop] + (b[prop] - a[prop]) * k;
    }
  }
  return last[prop];
}

function normalizeFrame(frame) {
  const out = Object.assign({}, frame);
  if (frame.scale !== undefined) {
    out.scaleX = frame.scale;
    out.scaleY = frame.scale;
  }
  return out;
}

const DELTA_PROPS = { x: true, y: true, rotation: true };

class Animator {
  constructor(root, clips) {
    this.root = root;
    this.clips = clips;
    this.clip = null;
    this.time = 0;
    this.loop = false;
    this.hitFired = false;
    this.onHit = null;
    this.onComplete = null;
    // 记录每个受控节点的绑定姿态（bind pose），动画关键帧的 x/y/rotation 为相对偏移，
    // scaleX/scaleY/opacity 为绝对值。这样切换动作不会把节点重置到 (0,0)。
    this.bindPose = {};
    Object.keys(clips).forEach(name => {
      Object.keys(clips[name].tracks).forEach(nodeName => {
        if (this.bindPose[nodeName]) return;
        const node = this.getNode(nodeName);
        if (node) {
          this.bindPose[nodeName] = {
            x: node.x, y: node.y, rotation: node.rotation,
            scaleX: node.scaleX, scaleY: node.scaleY, opacity: node.opacity
          };
        }
      });
    });
  }

  getNode(nodeName) {
    return this.root.getChild(nodeName) || (nodeName === 'RoleRoot' ? this.root : null);
  }

  restore(nodeName) {
    const node = this.getNode(nodeName);
    const pose = this.bindPose[nodeName];
    if (node && pose) node.setProps(Object.assign({}, pose));
  }

  play(name, opts) {
    const clip = this.clips[name];
    if (!clip) return false;
    const o = opts || {};
    this.clip = clip;
    this.time = 0;
    this.loop = o.loop !== undefined ? o.loop : !!clip.loop;
    this.hitFired = false;
    this.onHit = o.onHit || null;
    this.onComplete = o.onComplete || null;
    Object.keys(clip.tracks).forEach(nodeName => this.restore(nodeName));
    this.apply(0);
    return true;
  }

  apply(t) {
    if (!this.clip) return;
    const tracks = this.clip.tracks;
    Object.keys(tracks).forEach(nodeName => {
      const node = this.getNode(nodeName);
      const pose = this.bindPose[nodeName];
      if (!node || !pose) return;
      const frames = tracks[nodeName].map(normalizeFrame);
      const patch = {};
      PROPS.forEach(prop => {
        const val = sample(frames, prop, t);
        if (val === undefined) return;
        patch[prop] = DELTA_PROPS[prop] ? pose[prop] + val : val;
      });
      node.setProps(patch);
    });
  }

  update(dt) {
    if (!this.clip) return;
    this.time += dt;
    const clip = this.clip;
    if (this.loop && this.time >= clip.duration) {
      this.time = this.time % clip.duration;
      this.hitFired = false;
    }
    if (!this.loop && this.time >= clip.duration) {
      this.apply(clip.duration);
      const done = this.onComplete;
      this.clip = null;
      if (done) done(clip.name);
      return;
    }
    this.apply(this.time);
    if (!this.hitFired && clip.hitTime !== undefined && this.time >= clip.hitTime) {
      this.hitFired = true;
      if (this.onHit) this.onHit(clip.name);
    }
  }

  get state() {
    return this.clip ? this.clip.name : 'idle';
  }
}

module.exports = { Animator };
