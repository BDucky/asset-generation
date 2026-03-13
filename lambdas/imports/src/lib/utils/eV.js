import { BinaryUtils } from './BinaryUtils.js';


export class eV {
  static ayI(K, B) {
    B += 12;
    const q = BinaryUtils.readInt32BigEndian(K, B)
    const o = [];
    B += 4;
    const q1 = Math.min(q, Math.floor((K.length - B) / 5));
    for (let m = 0; m < q1; m++) {
        const n = Math.min(K[B + m * 5 + 4], 1)
        const s = BinaryUtils.readInt32(K, B + m * 5) / 32;
        o.push([n, s])
    }
    return o
  }
}