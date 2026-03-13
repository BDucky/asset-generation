/* eslint-disable no-constant-condition */
export class UTIF {
  static LosslessJpegDecode(z) {
    let v = z;
    let k = 0;

    const p = () => {
        return v[k++]
    }

    const Y = () => {
        return v[k++] << 8 | v[k++]
    }

    const f = (z) => {
        var w = p()
          , C = [0, 0, 0, 255]
          , c = []
          , n = 8;
        for (var o = 0; o < 16; o++)
            c[o] = p();
        for (let o = 0; o < 16; o++) {
            for (var M = 0; M < c[o]; M++) {
                var Z = V(C, 0, o + 1, 1);
                C[Z + 3] = p()
            }
        }
        var x = new Uint8Array(1 << n);
        z[w] = [new Uint8Array(C), x];
        for (let o = 0; o < 1 << n; o++) {
            var _ = n
              , m = o
              , B = 0
              , e = 0;
            while (C[B + 3] == 255 && _ != 0) {
                e = m >> --_ & 1;
                B = C[B + e]
            }
            x[o] = B
        }
    }

    const V = (z, w, C, c) => {
        if (z[w + 3] != 255)
            return 0;
        if (C == 0)
            return w;
        for (var n = 0; n < 2; n++) {
            if (z[w + n] == 0) {
                z[w + n] = z.length;
                z.push(0, 0, c, 255)
            }
            var M = V(z, z[w + n], C - 1, c + 1);
            if (M != 0)
                return M
        }
        return 0
    }

    const U = (z) => {
        var w = z.c
          , C = z.f;
        while (w < 25 && z.d < z.a) {
            var c = z.data[z.d++];
            if (c == 255 && !z.b)
                z.d++;
            C = C << 8 | c;
            w += 8
        }
        if (w < 0)
            throw "e";
        z.c = w;
        z.f = C
    }

    const K = (z, w) => {
        if (w.c < z)
            U(w);
        return w.f >> (w.c -= z) & 65535 >> 16 - z
    }

    const u = (z, w) => {
        var C = z[0]
          , c = 0
          , n = 255
          , M = 0;
        if (w.c < 16)
            U(w);
        var Z = w.f >> w.c - 8 & 255;
        c = z[1][Z];
        n = C[c + 3];
        w.c -= C[c + 2];
        while (n == 255) {
            M = w.f >> --w.c & 1;
            c = C[c + M];
            n = C[c + 3]
        }
        return n
    }

    const J = (z, w) => {
        if (z < 32768 >> 16 - w)
            z += -(1 << w) + 1;
        return z
    }

    const $ = (z, w) => {
        var C = u(z, w);
        if (C == 0)
            return 0;
        if (C == 16)
            return -32768;
        var c = K(C, w);
        return J(c, C)
    }

    const E = (z, w, C, c, n, M) => {
        var Z = 0;
        for (var x = 0; x < M; x++) {
            var _ = x * w;
            for (var m = 0; m < w; m += n) {
                Z++;
                for (var B = 0; B < n; B++)
                    z[_ + m + B] = $(c[B], C)
            }
            if (C.e != 0 && Z % C.e == 0 && x != 0) {
                var e = C.d
                  , aN = C.data;
                while (aN[e] != 255 || !(208 <= aN[e + 1] && aN[e + 1] <= 215))
                    e--;
                C.d = e + 2;
                C.f = 0;
                C.c = 0
            }
        }
    }

    const P = (z, w) => {
        return J(K(z, w), z)
    }

    const N = (z, w, C, c, n) => {
        var M = v.length - k;
        for (var Z = 0; Z < M; Z += 4) {
            const x = v[k + Z];
            v[k + Z] = v[k + Z + 3];
            v[k + Z + 3] = x;
            const x1 = v[k + Z + 1];
            v[k + Z + 1] = v[k + Z + 2];
            v[k + Z + 2] = x1
        }
        for (var _ = 0; _ < n; _++) {
            var m = 32768
              , B = 32768;
            for (var e = 0; e < w; e += 2) {
                var aN = u(c, C)
                  , O = u(c, C);
                if (aN != 0)
                    m += P(aN, C);
                if (O != 0)
                    B += P(O, C);
                z[_ * w + e] = m & 65535;
                z[_ * w + e + 1] = B & 65535
            }
        }
    }

    const F = (z, w, C, c, n, M, Z, x) => {
      var _ = C * Z;
      for (var m = n; m < M; m++)
          z[m] += 1 << x - 1;
      for (var B = Z; B < _; B += Z)
          for (let m = n; m < M; m++)
              z[B + m] += z[B + m - Z];
      for (var e = 1; e < c; e++) {
          var aN = e * _;
          for (let m = n; m < M; m++)
              z[aN + m] += z[aN + m - _];
          for (let B = Z; B < _; B += Z) {
              for (let m = n; m < M; m++) {
                  var O = aN + B + m
                    , aa = O - _
                    , aT = z[O - Z]
                    , aF = 0;
                  if (w == 0)
                      aF = 0;
                  else if (w == 1)
                      aF = aT;
                  else if (w == 2)
                      aF = z[aa];
                  else if (w == 3)
                      aF = z[aa - Z];
                  else if (w == 4)
                      aF = aT + (z[aa] - z[aa - Z]);
                  else if (w == 5)
                      aF = aT + (z[aa] - z[aa - Z] >>> 1);
                  else if (w == 6)
                      aF = z[aa] + (aT - z[aa - Z] >>> 1);
                  else if (w == 7)
                      aF = aT + z[aa] >>> 1;
                  else
                      throw w;
                  z[O] += aF
              }
          }
      }
    }

    if (Y() != 65496)
        throw "e";
    var w = []
      , C = 0
      , c = 0
      , n = 0
      , M = []
      , Z = []
      , x = []
      , _ = 0
      , m = 0
      , B = 0;
    while (true) {
        var e = Y();
        if (e == 65535) {
            k--;
            continue
        }
        var aN = Y();
        if (e == 65475) {
            c = p();
            m = Y();
            B = Y();
            _ = p();
            for (var O = 0; O < _; O++) {
                var aa = p()
                  , aT = p()
                  , aF = p();
                if (aF != 0)
                    throw "e";
                w[aa] = [O, aT >> 4, aT & 15]
            }
        } else if (e == 65476) {
            var d = k + aN - 2;
            while (k < d)
                f(Z)
        } else if (e == 65498) {
            k++;
            for (let O = 0; O < _; O++) {
                var aY = p()
                  , a = w[aY];
                x[a[0]] = Z[p() >>> 4];
                M[a[0]] = a.slice(1)
            }
            C = p();
            k += 2;
            break
        } else if (e == 65501) {
            n = Y()
        } else {
            k += aN - 2
        }
    }

    var W = c > 8 ? Uint16Array : Uint8Array
      , ak = new W(m * B * _)
      , aP = {
        c: 0,
        f: 0,
        b: C == 8,
        d: k,
        data: v,
        a: v.length,
        e: n
    };
    if (aP.b)
        N(ak, B * _, aP, x[0], m);
    else {
        var ae = []
          , R = 0
          , j = 0;
        for (let O = 0; O < _; O++) {
            var y = M[O]
              , A = y[0]
              , r = y[1];
            if (A > R)
                R = A;
            if (r > j)
                j = r;
            ae.push(A * r)
        }
        if (R != 1 || j != 1) {
            if (_ != 3 || ae[1] != 1 || ae[2] != 1)
                throw "e";
            if (R != 2 || j != 1 && j != 2)
                throw "e";
            var H = []
              , ao = 0;
            for (let O = 0; O < _; O++) {
                for (var a0 = 0; a0 < ae[O]; a0++)
                    H.push(x[O]);
                ao += ae[O]
            }
            var b5 = B / R
              , b7 = m / j
              , ac = b5 * b7;
            E(ak, b5 * ao, aP, H, ao, b7);
            F(ak, C, b5, b7, ao - 2, ao, ao, c);
            var al = new Uint16Array(ac * ae[0]);
            if (R == 2 && j == 2) {
                for (let O = 0; O < ac; O++) {
                    al[4 * O] = ak[6 * O];
                    al[4 * O + 1] = ak[6 * O + 1];
                    al[4 * O + 2] = ak[6 * O + 2];
                    al[4 * O + 3] = ak[6 * O + 3]
                }
                F(al, C, b5 * 4, b7, 0, 1, 1, c);
                for (let O = 0; O < ac; O++) {
                    ak[6 * O] = al[4 * O];
                    ak[6 * O + 1] = al[4 * O + 1];
                    ak[6 * O + 2] = al[4 * O + 2];
                    ak[6 * O + 3] = al[4 * O + 3]
                }
            }
            if (R == 2 && j == 1) {
                for (let O = 0; O < ac; O++) {
                    al[2 * O] = ak[4 * O];
                    al[2 * O + 1] = ak[4 * O + 1]
                }
                F(al, C, b5 * 2, b7, 0, 1, 1, c);
                for (let O = 0; O < ac; O++) {
                    ak[4 * O] = al[2 * O];
                    ak[4 * O + 1] = al[2 * O + 1]
                }
            }
            var a7 = ak.slice(0);
            for (let r = 0; r < m; r++) {
                if (j == 2)
                    for (let A = 0; A < B; A++) {
                        var aX = (r * B + A) * _
                          , a4 = ((r >>> 1) * b5 + (A >>> 1)) * ao
                          , ai = (r & 1) * 2 + (A & 1);
                        ak[aX] = a7[a4 + ai];
                        ak[aX + 1] = a7[a4 + 4];
                        ak[aX + 2] = a7[a4 + 5]
                    }
                else
                    for (let A = 0; A < B; A++) {
                        const aX = (r * B + A) * _
                          , a4 = (r * b5 + (A >>> 1)) * ao
                          , ai = A & 1;
                        ak[aX] = a7[a4 + ai];
                        ak[aX + 1] = a7[a4 + 2];
                        ak[aX + 2] = a7[a4 + 3]
                    }
            }
        } else {
            E(ak, B * _, aP, x, _, m);
            if (n == 0)
                F(ak, C, B, m, 0, _, _, c);
            else {
                var b4 = Math.floor(n / B);
                for (let r = 0; r < m; r += b4) {
                    var aS = ak.slice(r * B * _, (r + b4) * B * _);
                    F(aS, C, B, b4, 0, _, _, c);
                    ak.set(aS, r * B * _)
                }
            }
        }
    }
    return [ak, B, m, _]
  }
}