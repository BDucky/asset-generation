import { Vector2D } from './Vector2D.js';
import { BinaryUtils } from './BinaryUtils.js';


export class jw {
  static xo(K, B, q, o, n, s) {
    if (o == null)
        o = 1;
    if (n == null)
        n = 1;
    var M = s ? BinaryUtils.readFixedPoint24LittleEndian : BinaryUtils.readFixedPoint24;
    function d(b, _, C) {
        var H = M(b, _) * C
          , R = Math.round(H);
        return Math.abs(H - R) < 1e-4 ? R : H
    }
    var z = s ? BinaryUtils.readInt16LittleEndian : BinaryUtils.readInt16
      , f = s ? BinaryUtils.readUint32 : BinaryUtils.readInt32BigEndian
      , X = []
      , c = Math.floor(q / 26);
    for (var m = 0; m < c; m++) {
        var U = B + m * 26
          , h = {}
          , y = 0;
        X.push(h);
        h.I = z(K, U);
        U += 2;
        if (h.I == 6) {
            y = 24
        }
        if (h.I == 8) {
            h.all = z(K, U);
            U += 2;
            y = 22
        }
        if (h.I == 0 || h.I == 3) {
            h.length = z(K, U);
            U += 2;
            h.ZJ = z(K, U);
            U += 2;
            h.vz = z(K, U);
            U += 2;
            h.oK = f(K, U);
            U += 4;
            h.ta = f(K, U);
            U += 4;
            y = 10
        }
        if (h.I == 1 || h.I == 2 || h.I == 4 || h.I == 5) {
            var j, k;
            k = d(K, U, n);
            U += 4;
            j = d(K, U, o);
            U += 4;
            h.ag = new Vector2D(j,k);
            k = d(K, U, n);
            U += 4;
            j = d(K, U, o);
            U += 4;
            h.FI = new Vector2D(j,k);
            k = d(K, U, n);
            U += 4;
            j = d(K, U, o);
            U += 4;
            h.ZG = new Vector2D(j,k);
            y = 0
        }
        for (var F = 0; F < y; F++)
            if (K[U + F] != 0) {
                console.log("Unexpected non-zero byte!", h, F, K[U + F])
            }
    }
    return X
  }
}