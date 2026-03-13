export class RawImageProcessor {

    // static aCb(K) {
    //     var B = Date.now()
    //       , q = K.width
    //       , o = K.height
    //       , n = 0
    //       , s = 0
    //       , M = q
    //       , d = o;
    //     if (K.t50829) {
    //         var z1 = K.t50829;
    //         n = z1[1];
    //         s = z1[0];
    //         M = z1[3];
    //         d = z1[2]
    //     }
    //     if (K.t50720 && K.t50720[0] * 1.8 > q) {
    //         if (K.t50719) {
    //             var f = K.t50719;
    //             n += f[0] >> 1 << 1;
    //             s += f[1] >> 1 << 1
    //         }
    //         if (K.t50720) {
    //             var X2 = K.t50720;
    //             M = n + X2[0];
    //             d = s + X2[1]
    //         }
    //     }
    //     var c = M - n
    //       , U = d - s
    //       , h = RawImageProcessor.akb(K)
    //       , y1 = K.t33422
    //       , j1 = K.t33421;
    //     if (j1) {
    //         var X3 = j1[0]
    //           , k = y1.slice(0);
    //         for (var F3 = 0; F3 < X3; F3++)
    //             for (var b3 = 0; b3 < X3; b3++) {
    //                 var _ = (b3 + (n & 1)) % X3
    //                   , C = (F3 + (s & 1)) % X3;
    //                 k[F3 * X3 + b3] = y1[C * X3 + _]
    //             }
    //         y1 = k
    //     }
    //     if (K.t277[0] == 1 && y1)
    //         RawImageProcessor.awY(h, q, o, K, y1);
    //     RawImageProcessor.be(2, K, h, q, o);
    //     var H = new Float32Array(c * U * 3);
    //     if (K.t277[0] == 1) {
    //         if (j1 == null) {
    //             a.v1.aD0(h, q, o, H, n, s, c, U)
    //         } else if (j1.length != 2 || j1[0] != 2 || j1[1] != 2) {
    //             console.log("Unknown CFA pattern size", j1);
    //             a.v1.II(h, q, o, H, n, s, c, U, j1[0], y1)
    //         } else {
    //             var R = K.t33422.join(",")
    //               , u = 0;
    //             if (R == "0,1,1,2")
    //                 u = 0;
    //             else if (R == "1,0,2,1")
    //                 u = 1;
    //             else if (R == "2,1,1,0")
    //                 u = 2;
    //             else if (R == "1,2,0,1")
    //                 u = 3;
    //             else
    //                 throw "Unknown CFA pattern " + R;
    //             if ((c & 1) != 0 || (U & 1) != 0)
    //                 throw "e";
    //             var B2 = Date.now()
    //               , g = K.t50728
    //               , Q = 1 / g[y1[0]]
    //               , p = 1 / g[y1[1]]
    //               , V = 1 / g[y1[2]]
    //               , N = 1 / g[y1[3]];
    //             for (var F4 = 0; F4 < o; F4 += 2)
    //                 for (var b4 = 0; b4 < q; b4 += 2) {
    //                     var m1 = F4 * q + b4;
    //                     h[m1] *= Q;
    //                     h[m1 + 1] *= p;
    //                     h[m1 + q] *= V;
    //                     h[m1 + q + 1] *= N
    //                 }
    //             a.v1.aFb(h, q, o, H, n, s, c, U, u);
    //             for (var F5 = 0; F5 < U; F5++)
    //                 for (var b5 = 0; b5 < c; b5++) {
    //                     var Z2 = 3 * (F5 * c + b5);
    //                     H[Z2] *= g[0];
    //                     H[Z2 + 1] *= g[1];
    //                     H[Z2 + 2] *= g[2]
    //                 }
    //         }
    //     } else {
    //         for (var F6 = 0; F6 < U; F6++)
    //             for (var b6 = 0; b6 < c; b6++) {
    //                 var e1 = ((F6 + s) * q + b6 + n) * 3
    //                   , Z3 = (F6 * c + b6) * 3;
    //                 H[Z3 + 0] = h[e1 + 0];
    //                 H[Z3 + 1] = h[e1 + 1];
    //                 H[Z3 + 2] = h[e1 + 2]
    //             }
    //     }
    //     var A = H
    //       , G = H.length
    //       , L = RawImageProcessor.md(K)
    //       , v = 1 / L;
    //     for (var m2 = 0; m2 < G; m2 += 3) {
    //         H[m2] = A[m2] * v;
    //         H[m2 + 1] = A[m2 + 1] * v;
    //         H[m2 + 2] = A[m2 + 2] * v
    //     }
    //     RawImageProcessor.be(3, K, H, c, U);
    //     var S = K.wk
    //       , O = c
    //       , Y = U;
    //     if (S == 1 || S == 9) {
    //         // No rotation needed
    //     } else {
    //         var w = RawImageProcessor.arF(S, c, U)
    //           , Z4 = 0;
    //         O = w[0];
    //         Y = w[1];
    //         var D = H.slice(0);
    //         for (var F7 = 0; F7 < Y; F7++)
    //             for (var b7 = 0; b7 < O; b7++) {
    //                 var P = w[2] * b7 + w[3] * F7 + w[4]
    //                   , I = w[5] * b7 + w[6] * F7 + w[7]
    //                   , e2 = (I * c + P) * 3;
    //                 H[Z4] = D[e2];
    //                 H[Z4 + 1] = D[e2 + 1];
    //                 H[Z4 + 2] = D[e2 + 2];
    //                 Z4 += 3
    //             }
    //     }
    //     return {
    //         cV: H,
    //         aou: O,
    //         ae7: Y
    //     }
    // }

    static arF(K, B, q) {
        if (K == 0)
            return [q, B, 0, -1, B - 1, 1, 0, 0];
        else if (K == 2)
            return [B, q, -1, 0, B - 1, 0, 1, 0];
        else if (K == 3)
            return [B, q, -1, 0, B - 1, 0, -1, q - 1];
        else if (K == 4)
            return [B, q, 1, 0, 0, 0, -1, q - 1];
        else if (K == 5)
            return [q, B, 0, 1, 0, 1, 0, 0];
        else if (K == 6)
            return [q, B, 0, 1, 0, -1, 0, q - 1];
        else if (K == 7)
            return [q, B, 0, -1, B - 1, -1, 0, q - 1];
        else if (K == 8)
            return [q, B, 0, -1, B - 1, 1, 0, 0];
        else
            throw "unknown orientation " + K
    }

    // static awY(K, B, q, o, n) {
    //     var h = 0;
    //     if (RawImageProcessor.md(o) > 4e4) {
    //         for (var m = 0; m < K.length; m++)
    //             K[m] >>= 1;
    //         var M = ["t50714", "t50715", "t50712", "t50717"];
    //         for (let m = 0; m < M.length; m++) {
    //             var d = o[M[m]];
    //             if (d)
    //                 for (var z = 0; z < d.length; z++)
    //                     d[z] >>>= 1
    //         }
    //         console.log("remapping to lower bit depth")
    //     }
    //     var f = ~~Math.sqrt(n.length)
    //       , X = ~~(.987 * RawImageProcessor.md(o))
    //       , c = o.t50728;
    //     if (c == null || c[0] == 0)
    //         c = [1, 1, 1];
    //     var U = [];
    //     for (let y = 1; y < q - 1; y++)
    //         for (let j = 1; j < B - 1; j++) {
    //             const m = y * B + j;
    //             if (X < K[m])
    //                 U.push(m);
    //             h = Math.max(h, K[m])
    //         }
    //     if (U.length == 0)
    //         return;
    //     var k = [-1, -1, 0, -1, 0, 1, -1, 0, 0, 0, 1, 0, -1, 1, 0, 1, 1, 1]
    //       , F = [];
    //     for (var y = 0; y < f; y++)
    //         for (var j = 0; j < f; j++) {
    //             const b = F[y * f + j] = [0, 0, 0];
    //             for (let z = 0; z < 18; z += 2) {
    //                 const _ = (f + j + k[z]) % f
    //                   , C = (f + y + k[z + 1]) % f
    //                   , H = n[C * f + _];
    //                 b[H] = k[z + 1] * B + k[z]
    //             }
    //         }
    //     var R = c[1] / c[0]
    //       , u = c[1] / c[2]
    //       , g = new Float32Array(131072);
    //     for (let m = 0; m < 131072; m++)
    //         g[m] = Math.pow(m, 1 / 3);
    //     var Q = K.slice(0);
    //     for (let p = 0; p < U.length; p++) {
    //         const m = U[p]
    //           , y = ~~(m / B)
    //           , j = m - y * B
    //           , V = y % f * f + j % f
    //           , N = n[V];
    //         if (N == 1) {
    //             var Z = g[~~(K[m + F[V][0]] * R + .5)]
    //               , e = g[~~(K[m + F[V][2]] * u + .5)]
    //               , A = (Z + e) * .5
    //               , G = Math.min(65535, ~~(A * A * A));
    //             if (G > Q[m])
    //                 Q[m] = G
    //         }
    //     }
    //     K.set(Q)
    // }

    // static ag2(K, B, q, o, n, s, M) {
    //     var d = Math.max(s[0], s[1], s[2]);
    //     s = [s[0] / d, s[1] / d, s[2] / d];
    //     console.log(s);
    //     var z = new Uint32Array(K.length);
    //     for (let X = 0; X < B; X++) {
    //         RawImageProcessor.aLC(K, z, B, q, 1, 1, X, n, M, s, 0);
    //         RawImageProcessor.aLC(K, z, B, q, 1, -1, X, n, M, s, 1)
    //     }
    //     K.set(z)
    // }

    // static aLC(K, B, q, o, n, s, M, d, z, f, X) {
    //     var c = 1
    //       , U = 1
    //       , h = (n == 0 ? q : o) - 1;
    //     if (s == -1) {
    //         U = h - 1;
    //         h = 0
    //     }
    //     for (var m = U; m != h; m += s) {
    //         var y = m
    //           , j = M;
    //         if (n == 1) {
    //             y = M;
    //             j = m
    //         }
    //         var k = j * q + y
    //           , F = z
    //           , b = z
    //           , _ = n == 0 ? 1 : q
    //           , C = n == 0 ? q : 1
    //           , H = K[k]
    //           , R = K[k + s * _];
    //         if (H < F && R < b && 3 < H && 3 < R) {
    //             var u = 1;
    //             if (m & 1)
    //                 u = H / R;
    //             else
    //                 u = R / H;
    //             c = (3 * c + u) * .25
    //         }
    //         if (F <= H && d[(j & 1) * 2 + (y & 1)] == 1) {
    //             var g = 0;
    //             if (R < b) {
    //                 if (m & 1)
    //                     g = R * c;
    //                 else
    //                     g = R / c
    //             } else {
    //                 if (c < 1) {
    //                     if (m & 1)
    //                         g = H;
    //                     else
    //                         g = R / c
    //                 } else {
    //                     if (m & 1)
    //                         g = R * c;
    //                     else
    //                         g = H
    //                 }
    //             }
    //             if (X == 0)
    //                 B[k] = g;
    //             else if (X == 1)
    //                 B[k] = Math.min(65535, (B[k] + g) / 2);
    //             else
    //                 B[k] += g
    //         } else
    //             B[k] = H
    //     }
    // }

    // static G3(K, B, q, o, n) {
    //     var s = ds.aw(o[0], o[1])
    //       , M = RawImageProcessor.aEy(q, s)
    //       , d = [a.f5.lP, a.f5.asQ, a.f5.aqW, a.f5.ado][n]
    //       , z = a.f5.multiply(d, M)
    //       , f = Math.pow(2, o[2] + (q.t50730 ? q.t50730[0] : 0));
    //     z = a.f5.multiply(z, a.f5.bV(f, f, f));
    //     var X = RawImageProcessor.G3.aHC[n];
    //     if (X == null) {
    //         X = RawImageProcessor.G3.aHC[n] = new Float32Array(5e3);
    //         var c = 1 / [2.4, 2.1992, 1.8, 2.4][n];
    //         if (n == 0 || n == 3)
    //             for (let m = 0; m < 5e3; m++)
    //                 X[m] = a.cw(m * (1 / 4e3));
    //         else
    //             for (let m = 0; m < 5e3; m++)
    //                 X[m] = Math.pow(m * (1 / 4e3), c)
    //     }
    //     var U = K.length;
    //     for (let m = 0; m < U; m += 4) {
    //         var h = K[m]
    //           , y = K[m + 1]
    //           , j = K[m + 2]
    //           , k = z[0] * h + z[1] * y + z[2] * j
    //           , F = z[4] * h + z[5] * y + z[6] * j
    //           , b = z[8] * h + z[9] * y + z[10] * j;
    //         if (k < 0)
    //             k = 0;
    //         else if (k > 1)
    //             k = 1;
    //         if (F < 0)
    //             F = 0;
    //         else if (F > 1)
    //             F = 1;
    //         if (b < 0)
    //             b = 0;
    //         else if (b > 1)
    //             b = 1;
    //         B[m] = X[~~(k * 4e3)];
    //         B[m + 1] = X[~~(F * 4e3)];
    //         B[m + 2] = X[~~(b * 4e3)]
    //     }
    // }

    // static akb(K) {
    //     var B = K.width
    //       , q = K.height
    //       , o = B * q * K.t277
    //       , n = new Uint16Array(o)
    //       , s = null
    //       , M = 0;
    //     RawImageProcessor.aHb(K, n);
    //     RawImageProcessor.be(1, K, n, B, q);
    //     if (K.t50712) {
    //         s = K.t50712;
    //         M = s.length - 1;
    //         if (s[M] > 65535)
    //             throw "too big values"
    //     }
    //     const d = RawImageProcessor.asX(K);
    //     if (s == null)
    //         for (var m = 0; m < o; m++)
    //             n[m] = Math.max(0, n[m] - d);
    //     else
    //         for (let m = 0; m < o; m++) {
    //             let f = n[m];
    //             if (f > M)
    //                 f = M;
    //             f = s[f];
    //             n[m] = Math.max(0, f - d)
    //         }
    //     return n
    // }

    // static asX(K) {
    //     var B = K.t50714
    //       , q = B ? B[0] : 0
    //       , o = K.t50715
    //       , n = K.t50716;
    //     if (o)
    //         q += o[0][0] / o[0][1];
    //     if (n)
    //         q += n[0][0] / n[0][1];
    //     return Math.round(q)
    // }

    // static a1K(K) {
    //     var B = null
    //       , q = 0;
    //     if (K.t50712) {
    //         B = K.t50712;
    //         q = B.length - 1
    //     }
    //     var o = K.t50717 ? K.t50717[0] : (1 << K.t258[0]) - 1;
    //     if (B)
    //         o = Math.min(o, B[q]);
    //     if (o == 1)
    //         o = 32767;
    //     return o
    // }

    // static md(K) {
    //     var B = RawImageProcessor.asX(K)
    //       , q = RawImageProcessor.a1K(K);
    //     return q - B
    // }

    // static aHb(K, B) {
    //     var q = B.length
    //       , o = K.data
    //       , n = K.t258[0]
    //       , M = null;
    //     if (n != 32 && n != 16 && n != 14 && n != 12 && n != 10 && n != 8)
    //         throw "Unsupported Bits Per Sample:" + n;
    //     n = Math.round(o.length * 8 / q);
    //     if (K.t272 && K.t272[0] == "COOLPIX B700")
    //         for (var m = 0; m < o.length; m += 4) {
    //             var s = o[m];
    //             o[m] = o[m + 3];
    //             o[m + 3] = s;
    //             var s1 = o[m + 1];
    //             o[m + 1] = o[m + 2];
    //             o[m + 2] = s1
    //         }
    //     if (n == 16 && K.isLE) {
    //         a.b8(o, B);
    //         return
    //     }
    //     for (let m = 0; m < q; m += 2) {
    //         var d = 0
    //           , z = 0
    //           , f = 0;
    //         if (n == 32) {
    //             if (M == null)
    //                 M = new Float32Array(o.buffer);
    //             z = ~~(M[m] * 32767);
    //             f = ~~(M[m + 1] * 32767)
    //         } else if (n == 16) {
    //             d = m << 1;
    //             z = o[d] << 8 | o[d + 1];
    //             f = o[d + 2] << 8 | o[d + 3]
    //         } else if (n == 14) {
    //             var X = m * 14
    //               , c = X >>> 3
    //               , U = o[c] << 24 | o[c + 1] << 16 | o[c + 2] << 8 | o[c + 3];
    //             if ((X & 7) == 0) {
    //                 z = U >>> 18;
    //                 f = U >>> 4 & 16383
    //             } else {
    //                 z = U >>> 14 & 16383;
    //                 f = U & 16383
    //             }
    //         } else if (n == 12) {
    //             d = m + (m >>> 1);
    //             z = o[d] << 4 | o[d + 1] >> 4;
    //             f = (o[d + 1] & 15) << 8 | o[d + 2]
    //         } else if (n == 10) {
    //             const X = m * 10
    //               , c = X >>> 3;
    //             if ((X & 7) == 0) {
    //                 z = (o[c] << 2 | o[c + 1] >> 6) & 1023;
    //                 f = (o[c + 1] << 4 | o[c + 2] >> 4) & 1023
    //             } else {
    //                 z = (o[c] << 6 | o[c + 1] >> 2) & 1023;
    //                 f = (o[c + 1] << 8 | o[c + 2] >> 0) & 1023
    //             }
    //         } else if (n == 8) {
    //             d = m;
    //             z = o[d];
    //             f = o[d + 1]
    //         }
    //         B[m] = z;
    //         B[m + 1] = f
    //     }
    // }

    // static arU(K, B, q, o, n, s, M) {
    //     var d = K - .499999
    //       , z = B - .499999
    //       , f = ~~d
    //       , X = ~~z
    //       , c = d - f
    //       , U = z - X
    //       , h = (1 - U) * (1 - c)
    //       , y = (1 - U) * c
    //       , j = U * (1 - c)
    //       , k = U * c
    //       , F = (X * o + f) * 3
    //       , b = ((X + 1) * o + f) * 3
    //       , _ = h * q[F] + y * q[F + 3] + j * q[b] + k * q[b + 3]
    //       , C = h * q[F + 1] + y * q[F + 4] + j * q[b + 1] + k * q[b + 4]
    //       , H = h * q[F + 2] + y * q[F + 5] + j * q[b + 2] + k * q[b + 5];
    //     s[M] = _;
    //     s[M + 1] = C;
    //     s[M + 2] = H
    // }

    // static be(K, B, q, o, n) {
    //     var s = B["t" + [51008, 51009, 51022][K - 1]]
    //       , X = 0;
    //     if (s == null)
    //         return;
    //     var M = o * n
    //       , d = T.bW
    //       , z = T.Bb
    //       , f = new Uint8Array(s)
    //       , bw = T.bW(f, X);
    //     X += 4;
    //     for (var c = 0; c < bw; c++) {
    //         var U = d(f, X);
    //         X += 4;
    //         X += 4;
    //         X += 4;
    //         var j = d(f, X);
    //         X += 4;
    //         if (U == 1 && K == 3) {
    //             var k = X
    //               , F = d(f, k);
    //             k += 4;
    //             var b = z(f, k);
    //             k += 8;
    //             var _ = z(f, k);
    //             k += 8;
    //             var C = z(f, k);
    //             k += 8;
    //             var H = z(f, k);
    //             k += 8;
    //             var R = z(f, k);
    //             k += 8;
    //             var u = z(f, k);
    //             k += 8;
    //             k += (F - 1) * 8 * 6;
    //             var g = z(f, k);
    //             k += 8;
    //             var Q = z(f, k);
    //             k += 8;
    //             var p = g * o
    //               , V = Q * n
    //               , N = Math.max(p, o - p)
    //               , Z = Math.max(V, n - V)
    //               , e = Math.sqrt(N * N + Z * Z)
    //               , A = 1 / e
    //               , G = q.slice(0);
    //             for (var L = 0; L < n; L++)
    //                 for (var v = 0; v < o; v++) {
    //                     var S = (v + .5 - p) * A
    //                       , O = (L + .5 - V) * A
    //                       , Y = S * S + O * O
    //                       , w = b + _ * Y + C * (Y * Y) + H * (Y * Y) * Y
    //                       , D = R * (2 * S * O) + u * (Y + 2 * S * S)
    //                       , P = u * (2 * S * O) + R * (Y + 2 * O * O)
    //                       , I = Math.min(p + e * (w * S + D), o - 1)
    //                       , E = Math.min(V + e * (w * O + P), n - 1)
    //                       , r = (L * o + v) * 3;
    //                     RawImageProcessor.arU(I, E, G, o, n, q, r)
    //                 }
    //         } else if (U == 3 && K == 3) {
    //             let k = X
    //               , x = z(f, k);
    //             k += 8;
    //             let ic = z(f, k);
    //             k += 8;
    //             var W = z(f, k);
    //             k += 8;
    //             var l = z(f, k);
    //             k += 8;
    //             var J = z(f, k);
    //             k += 8;
    //             var g = z(f, k);
    //             k += 8;
    //             var Q = z(f, k);
    //             k += 8;
    //             var p = g * o
    //               , V = Q * n
    //               , N = Math.max(p, o - p)
    //               , Z = Math.max(V, n - V)
    //               , e = Math.sqrt(N * N + Z * Z)
    //               , A = 1 / e;
    //             for (var L = 0; L < n; L++)
    //                 for (var v = 0; v < o; v++) {
    //                     var S = (v + .5 - p) * A
    //                       , O = (L + .5 - V) * A
    //                       , Y = S * S + O * O
    //                       , hR = 1 + (x + (ic + (W + (l + J * Y) * Y) * Y) * Y) * Y
    //                       , r = (L * o + v) * 3;
    //                     q[r] = hR * q[r];
    //                     q[r + 1] = hR * q[r + 1];
    //                     q[r + 2] = hR * q[r + 2]
    //                 }
    //         } else if (U == 4 && K == 1) {
    //             var k = X
    //               , fh = d(f, k);
    //             k += 4;
    //             var kH = d(f, k);
    //             k += 4;
    //             for (var m = 0; m < M; m++)
    //                 if (q[m] == fh)
    //                     q[m] = q[m - 2] + q[m + 2] >> 1
    //         } else if (U == 5 && K == 1) {
    //             var k = X
    //               , dd = d(f, k);
    //             k += 4;
    //             var en = d(f, k);
    //             k += 4;
    //             var kA = d(f, k);
    //             k += 4;
    //             for (var m = 0; m < en; m++) {
    //                 var el = d(f, k);
    //                 k += 4;
    //                 var hu = d(f, k);
    //                 k += 4;
    //                 var m = el * o + hu;
    //                 q[m] = q[m - 2] + q[m + 2] >> 1
    //             }
    //         } else if (U == 7 && K == 1) {
    //             var k = X
    //               , eo = T.Kz(f, k);
    //             k += 16;
    //             var ib = d(f, k);
    //             k += 4;
    //             var le = d(f, k);
    //             k += 4;
    //             var fx = d(f, k)
    //               , i0 = d(f, k + 4);
    //             k += 8;
    //             var iq = d(f, k);
    //             k += 4;
    //             var by = new Uint16Array(iq);
    //             for (var m = 0; m < iq; m++)
    //                 by[m] = T.BU(f, k + 2 * m);
    //             var bA = eo.r
    //               , fX = eo.$;
    //             for (var L = 0; L < fX; L += fx)
    //                 for (var v = 0; v < bA; v += i0) {
    //                     var m = (eo.y + L) * o + (eo.x + v);
    //                     q[m] = by[q[m]]
    //                 }
    //         } else if (U == 8 && K == 2) {
    //             var k = X
    //               , eo = T.Kz(f, k);
    //             k += 16;
    //             var ib = d(f, k);
    //             k += 4;
    //             var le = d(f, k);
    //             k += 4;
    //             var fx = d(f, k)
    //               , i0 = d(f, k + 4);
    //             k += 8;
    //             var f6 = d(f, k);
    //             k += 4;
    //             var aS = [];
    //             for (var m = 0; m <= f6; m++)
    //                 aS[m] = T.Bb(f, k + m * 8);
    //             var fa = eo.x
    //               , bm = eo.x + eo.r
    //               , gt = eo.y
    //               , hS = eo.y + eo.$
    //               , gD = B.t50717[0]
    //               , ah = 1 / gD;
    //             for (var fV = 0; fV < le; fV++)
    //                 for (var L = gt; L < hS; L += fx) {
    //                     var r = 3 * L * o + ib + fV;
    //                     for (var v = fa; v < bm; v += i0) {
    //                         var m = r + 3 * v
    //                           , iP = q[m] * ah
    //                           , aU = aS[f6];
    //                         for (var fr = f6; fr > 0; fr--)
    //                             aU = aU * iP + aS[fr - 1];
    //                         q[m] = Math.max(0, Math.min(65535, ~~(aU * gD)))
    //                     }
    //                 }
    //         } else if (U == 9 && (K == 2 || K == 3)) {
    //             var k = X
    //               , eo = T.Kz(f, k)
    //               , cp = !0;
    //             k += 16;
    //             var ib = d(f, k);
    //             k += 4;
    //             var le = d(f, k);
    //             k += 4;
    //             var fx = d(f, k)
    //               , i0 = d(f, k + 4);
    //             k += 8;
    //             var ey = d(f, k)
    //               , cy = d(f, k + 4);
    //             k += 8;
    //             var g$ = z(f, k)
    //               , az = z(f, k + 8);
    //             k += 16;
    //             var g2 = z(f, k)
    //               , kB = z(f, k + 8);
    //             k += 16;
    //             var gQ = d(f, k);
    //             k += 4;
    //             var cm = ey * cy * gQ
    //               , e6 = new Float32Array(cm);
    //             for (var fr = 0; fr < cm; fr++)
    //                 e6[fr] = T.pH(f, k + fr * 4);
    //             for (var fr = 0; fr < cm; fr++)
    //                 if (e6[fr] != 1)
    //                     cp = !1;
    //             if (K == 2 && gQ != 1)
    //                 throw "e";
    //             if (K == 3 && gQ != 3)
    //                 throw "e";
    //             if (!cp) {
    //                 var bA = Math.min(eo.r, o - eo.x)
    //                   , fX = Math.min(eo.$, n - eo.y)
    //                   , gr = .9999 * (cy - 1) / bA
    //                   , aF = .9999 * (ey - 1) / fX;
    //                 for (var L = 0; L < fX; L += fx)
    //                     for (var v = 0; v < bA; v += i0) {
    //                         var m = (eo.y + L) * o + (eo.x + v)
    //                           , dY = v * gr
    //                           , ad = L * aF
    //                           , gK = Math.floor(dY)
    //                           , hy = Math.floor(ad)
    //                           , be = dY - gK
    //                           , eK = ad - hy
    //                           , r = hy * cy + gK;
    //                         if (K == 2) {
    //                             var j1 = e6[r] * (1 - be) + e6[r + 1] * be
    //                               , eQ = e6[r + cy] * (1 - be) + e6[r + 1 + cy] * be
    //                               , kd = j1 * (1 - eK) + eQ * eK;
    //                             q[m] = Math.max(0, Math.min(65535, ~~(q[m] * kd + .5)))
    //                         }
    //                         if (K == 3) {
    //                             for (var jv = 0; jv < 3; jv++) {
    //                                 var d9 = r * 3 + jv
    //                                   , j1 = e6[d9] * (1 - be) + e6[d9 + 3] * be
    //                                   , eQ = e6[d9 + cy * 3] * (1 - be) + e6[d9 + 3 + cy * 3] * be
    //                                   , kd = j1 * (1 - eK) + eQ * eK;
    //                                 q[3 * m + jv] = q[3 * m + jv] * kd
    //                             }
    //                         }
    //                     }
    //             }
    //         } else
    //             console.log("Unknown opcode " + U + " in OpcodeList" + K + ". Length: " + j);
    //         X += j
    //     }
    // }

    // static aEy(K, B) {
    //     var q = ds.YY(B)
    //       , o = RawImageProcessor.a9_(K, B)
    //       , n = a.f5.Rr(o)
    //       , s = ds.akO(q, ds.YY(ds.aCm))
    //       , M = a.f5.multiply(s, n);
    //     return M
    // }

    // static a9f(K) {
    //     var B = K.t50728
    //       , q = K.t50729
    //       , s = 1;
    //     if (q)
    //         return {
    //             x: q[0][0] / q[0][1],
    //             y: q[1][0] / q[1][1]
    //         };
    //     if (B == null || B[0] == 0)
    //         B = [1, 1, 1];
    //     var o = B.slice(0);
    //     o.push(0);
    //     var n = {
    //         x: .34567,
    //         y: .3585
    //     };
    //     do {
    //         var M = a.f5.Rr(RawImageProcessor.a9_(K, n))
    //           , d = a.f5.KN(M, o)
    //           , z = ds.af4(d);
    //         s = Math.abs(n.x - z.x) + Math.abs(n.y - z.y);
    //         n = z
    //     } while (s > 1e-7);
    //     return n
    // }

    // static a9_(K, B) {
    //     var q = ds.ajK(B)
    //       , o = RawImageProcessor.acE
    //       , n = K.t50778 ? K.t50778[0] : 0
    //       , s = K.t50779 ? K.t50779[0] : 0
    //       , M = K.t50723
    //       , d = K.t50724;
    //     if (M && M.length == 3)
    //         M = null;
    //     if (d && d.length == 3)
    //         d = null;
    //     var z = o(K.t50721, K.t50722, n, s, q.jT)
    //       , f = o(M, d, n, s, q.jT);
    //     z = z || [1, 0, 0, 0, 1, 0, 0, 0, 1];
    //     f = f || [1, 0, 0, 0, 1, 0, 0, 0, 1];
    //     var X = K.t50727 ? [K.t50727[0], 0, 0, 0, K.t50727[1], 0, 0, 0, K.t50727[2]] : [1, 0, 0, 0, 1, 0, 0, 0, 1];
    //     return a.f5.multiply(a.f5.zJ(X), a.f5.multiply(a.f5.zJ(f), a.f5.zJ(z)))
    // }

    // static acE(K, B, q, o, n) {
    //     if (!K && !B) {
    //         return null
    //     } else if (K && !B) {
    //         return K
    //     } else if (n < q) {
    //         return K
    //     } else if (n > o) {
    //         return B
    //     } else {
    //         var s = (1 / n - 1 / o) / (1 / q - 1 / o)
    //           , M = 1 - s
    //           , d = [];
    //         for (var m = 0; m < 9; m++)
    //             d[m] = K[m] * s + B[m] * M;
    //         return d
    //     }
    // }
}

// Static property
// RawImageProcessor.G3.aHC = [];