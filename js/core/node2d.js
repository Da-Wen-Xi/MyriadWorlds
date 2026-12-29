// 轻量 2D 节点树：对应 Cocos Creator 的 Node / Sprite / HandSocket 父子挂点方案
// 父节点变换时，所有子节点（含 HandSocket → Weapon）自动跟随。

function multiply(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
  ];
}

function localMatrix(node) {
  const rad = (node.rotation * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c * node.scaleX, s * node.scaleX, -s * node.scaleY, c * node.scaleY, node.x, node.y];
}

class Node2D {
  constructor(name, opts) {
    const o = opts || {};
    this.name = name;
    this.x = o.x || 0;
    this.y = o.y || 0;
    this.rotation = o.rotation || 0;
    this.scaleX = o.scaleX !== undefined ? o.scaleX : 1;
    this.scaleY = o.scaleY !== undefined ? o.scaleY : 1;
    this.opacity = o.opacity !== undefined ? o.opacity : 1;
    this.zOrder = o.zOrder || 0;
    this.visible = o.visible !== undefined ? o.visible : true;
    // 占位 spriteFrame：Cocos 迁移时替换为真实图集帧对象即可
    this.spriteFrame = o.spriteFrame || null;
    this.parent = null;
    this.children = [];
    this.worldMatrix = [1, 0, 0, 1, 0, 0];
  }

  addChild(child) {
    if (child.parent) child.parent.removeChild(child);
    child.parent = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const i = this.children.indexOf(child);
    if (i >= 0) {
      this.children.splice(i, 1);
      child.parent = null;
    }
  }

  getChild(name) {
    return this.children.find(c => c.name === name) || null;
  }

  setProps(props) {
    if (props.x !== undefined) this.x = props.x;
    if (props.y !== undefined) this.y = props.y;
    if (props.rotation !== undefined) this.rotation = props.rotation;
    if (props.scale !== undefined) {
      this.scaleX = props.scale;
      this.scaleY = props.scale;
    }
    if (props.scaleX !== undefined) this.scaleX = props.scaleX;
    if (props.scaleY !== undefined) this.scaleY = props.scaleY;
    if (props.opacity !== undefined) this.opacity = props.opacity;
    if (props.visible !== undefined) this.visible = props.visible;
  }

  updateWorld(parentMatrix) {
    const local = localMatrix(this);
    this.worldMatrix = parentMatrix ? multiply(parentMatrix, local) : local;
    for (let i = 0; i < this.children.length; i++) {
      this.children[i].updateWorld(this.worldMatrix);
    }
  }

  localToWorld(x, y) {
    const m = this.worldMatrix;
    return {
      x: m[0] * x + m[2] * y + m[4],
      y: m[1] * x + m[3] * y + m[5]
    };
  }

  // 按 zOrder 升序收集可见节点（渲染用）
  collectRenderables(out) {
    if (!out) out = [];
    if (this.visible && this.spriteFrame) out.push(this);
    const sorted = this.children.slice().sort((a, b) => a.zOrder - b.zOrder);
    for (let i = 0; i < sorted.length; i++) sorted[i].collectRenderables(out);
    return out;
  }

  worldRotation() {
    const m = this.worldMatrix;
    return (Math.atan2(m[1], m[0]) * 180) / Math.PI;
  }

  worldScale() {
    const m = this.worldMatrix;
    return Math.sqrt(m[0] * m[0] + m[1] * m[1]);
  }
}

module.exports = { Node2D };
