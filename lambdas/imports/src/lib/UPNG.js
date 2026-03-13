/* eslint-disable no-empty */
/* eslint-disable no-constant-condition */
/* eslint-disable no-redeclare */
/* eslint-disable @typescript-eslint/no-empty-function */

import pako from 'pako';
import { UZIP } from './UZIP.js';

var UPNG = function() {
  var f = {
      nextZero: function(O, i) {
          while (O[i] != 0)
              i++;
          return i
      },
      readUshort: function(O, i) {
          return O[i] << 8 | O[i + 1]
      },
      writeUshort: function(O, i, h) {
          O[i] = h >> 8 & 255;
          O[i + 1] = h & 255
      },
      readUint: function(O, i) {
          return O[i] * (256 * 256 * 256) + (O[i + 1] << 16 | O[i + 2] << 8 | O[i + 3])
      },
      writeUint: function(O, i, h) {
          O[i] = h >> 24 & 255;
          O[i + 1] = h >> 16 & 255;
          O[i + 2] = h >> 8 & 255;
          O[i + 3] = h & 255
      },
      readASCII: function(O, i, h) {
          var N = "";
          for (var d = 0; d < h; d++)
              N += String.fromCharCode(O[i + d]);
          return N
      },
      writeASCII: function(O, i, h) {
          for (var N = 0; N < h.length; N++)
              O[i + N] = h.charCodeAt(N)
      },
      readBytes: function(O, i, h) {
          var N = [];
          for (var X = 0; X < h; X++)
              N.push(O[i + X]);
          return N
      },
      pad: function(O) {
          return O.length < 2 ? "0" + O : O
      },
      readUTF8: function(O, i, h) {
          var N = "", d;
          for (var Q = 0; Q < h; Q++)
              N += "%" + f.pad(O[i + Q].toString(16));
          try {
              d = decodeURIComponent(N)
          } catch (ag) {
              return f.readASCII(O, i, h)
          }
          return d
      },
      writeUTF8: function(O, i, R) {
          var h = new TextEncoder("utf8")
            , N = h.encode(O);
          if (i)
              i.set(N, R);
          return N.length
      }
  };
  function av(O) {
      var i = O.width
        , R = O.height;
      if (O.tabs.acTL == null)
          return [ai(O.data, i, R, O).buffer];
      var h = [];
      if (O.frames[0].data == null)
          O.frames[0].data = O.data;
      var N = i * R * 4
        , X = new Uint8Array(N)
        , d = new Uint8Array(N)
        , Q = new Uint8Array(N);
      for (var A = 0; A < O.frames.length; A++) {
          var q = O.frames[A]
            , s = q.rect.x
            , a = q.rect.y
            , V = q.rect.width
            , M = q.rect.height
            , b = ai(q.data, V, M, O);
          if (A != 0)
              for (var S = 0; S < N; S++)
                  Q[S] = X[S];
          if (q.blend == 0)
              aa(b, V, M, X, i, R, s, a, 0);
          else if (q.blend == 1)
              aa(b, V, M, X, i, R, s, a, 1);
          h.push(X.buffer.slice(0));
          if (q.dispose == 0) {} else if (q.dispose == 1)
              aa(d, V, M, X, i, R, s, a, 0);
          else if (q.dispose == 2)
              for (var S = 0; S < N; S++)
                  X[S] = Q[S]
      }
      return h
  }
  function ai(O, i, R, h) {
      var N = i * R
        , X = af(h)
        , d = Math.ceil(i * X / 8)
        , Q = new Uint8Array(N * 4)
        , A = new Uint32Array(Q.buffer)
        , q = h.ctype
        , s = h.depth
        , a = f.readUshort;
      if (q == 6) {
          var M = N << 2;
          if (s == 8)
              for (var b = 0; b < M; b += 4) {
                  Q[b] = O[b];
                  Q[b + 1] = O[b + 1];
                  Q[b + 2] = O[b + 2];
                  Q[b + 3] = O[b + 3]
              }
          if (s == 16)
              for (var b = 0; b < M; b++) {
                  Q[b] = O[b << 1]
              }
      } else if (q == 2) {
          var S = h.tabs.tRNS;
          if (S == null) {
              if (s == 8)
                  for (var b = 0; b < N; b++) {
                      var D = b * 3;
                      A[b] = 255 << 24 | O[D + 2] << 16 | O[D + 1] << 8 | O[D]
                  }
              if (s == 16)
                  for (var b = 0; b < N; b++) {
                      var D = b * 6;
                      A[b] = 255 << 24 | O[D + 4] << 16 | O[D + 2] << 8 | O[D]
                  }
          } else {
              var u = S[0]
                , E = S[1]
                , m = S[2];
              if (s == 8)
                  for (var b = 0; b < N; b++) {
                      var J = b << 2
                        , D = b * 3;
                      A[b] = 255 << 24 | O[D + 2] << 16 | O[D + 1] << 8 | O[D];
                      if (O[D] == u && O[D + 1] == E && O[D + 2] == m)
                          Q[J + 3] = 0
                  }
              if (s == 16)
                  for (var b = 0; b < N; b++) {
                      var J = b << 2
                        , D = b * 6;
                      A[b] = 255 << 24 | O[D + 4] << 16 | O[D + 2] << 8 | O[D];
                      if (a(O, D) == u && a(O, D + 2) == E && a(O, D + 4) == m)
                          Q[J + 3] = 0
                  }
          }
      } else if (q == 3) {
          var c = h.tabs.PLTE
            , F = h.tabs.tRNS
            , n = F ? F.length : 0;
          if (s == 1)
              for (var Y = 0; Y < R; Y++) {
                  var K = Y * d
                    , _ = Y * i;
                  for (var b = 0; b < i; b++) {
                      var J = _ + b << 2
                        , l = O[K + (b >> 3)] >> 7 - ((b & 7) << 0) & 1
                        , p = 3 * l;
                      Q[J] = c[p];
                      Q[J + 1] = c[p + 1];
                      Q[J + 2] = c[p + 2];
                      Q[J + 3] = l < n ? F[l] : 255
                  }
              }
          if (s == 2)
              for (var Y = 0; Y < R; Y++) {
                  var K = Y * d
                    , _ = Y * i;
                  for (var b = 0; b < i; b++) {
                      var J = _ + b << 2
                        , l = O[K + (b >> 2)] >> 6 - ((b & 3) << 1) & 3
                        , p = 3 * l;
                      Q[J] = c[p];
                      Q[J + 1] = c[p + 1];
                      Q[J + 2] = c[p + 2];
                      Q[J + 3] = l < n ? F[l] : 255
                  }
              }
          if (s == 4)
              for (var Y = 0; Y < R; Y++) {
                  var K = Y * d
                    , _ = Y * i;
                  for (var b = 0; b < i; b++) {
                      var J = _ + b << 2
                        , l = O[K + (b >> 1)] >> 4 - ((b & 1) << 2) & 15
                        , p = 3 * l;
                      Q[J] = c[p];
                      Q[J + 1] = c[p + 1];
                      Q[J + 2] = c[p + 2];
                      Q[J + 3] = l < n ? F[l] : 255
                  }
              }
          if (s == 8)
              for (var b = 0; b < N; b++) {
                  var J = b << 2
                    , l = O[b]
                    , p = 3 * l;
                  Q[J] = c[p];
                  Q[J + 1] = c[p + 1];
                  Q[J + 2] = c[p + 2];
                  Q[J + 3] = l < n ? F[l] : 255
              }
      } else if (q == 4) {
          if (s == 8)
              for (var b = 0; b < N; b++) {
                  var J = b << 2
                    , o = b << 1
                    , g = O[o];
                  Q[J] = g;
                  Q[J + 1] = g;
                  Q[J + 2] = g;
                  Q[J + 3] = O[o + 1]
              }
          if (s == 16)
              for (var b = 0; b < N; b++) {
                  var J = b << 2
                    , o = b << 2
                    , g = O[o];
                  Q[J] = g;
                  Q[J + 1] = g;
                  Q[J + 2] = g;
                  Q[J + 3] = O[o + 2]
              }
      } else if (q == 0) {
          var u = h.tabs.tRNS ? h.tabs.tRNS : -1;
          for (var Y = 0; Y < R; Y++) {
              var y = Y * d
                , T = Y * i;
              if (s == 1)
                  for (var L = 0; L < i; L++) {
                      var g = 255 * (O[y + (L >>> 3)] >>> 7 - (L & 7) & 1)
                        , z = g == u * 255 ? 0 : 255;
                      A[T + L] = z << 24 | g << 16 | g << 8 | g
                  }
              else if (s == 2)
                  for (var L = 0; L < i; L++) {
                      var g = 85 * (O[y + (L >>> 2)] >>> 6 - ((L & 3) << 1) & 3)
                        , z = g == u * 85 ? 0 : 255;
                      A[T + L] = z << 24 | g << 16 | g << 8 | g
                  }
              else if (s == 4)
                  for (var L = 0; L < i; L++) {
                      var g = 17 * (O[y + (L >>> 1)] >>> 4 - ((L & 1) << 2) & 15)
                        , z = g == u * 17 ? 0 : 255;
                      A[T + L] = z << 24 | g << 16 | g << 8 | g
                  }
              else if (s == 8)
                  for (var L = 0; L < i; L++) {
                      var g = O[y + L]
                        , z = g == u ? 0 : 255;
                      A[T + L] = z << 24 | g << 16 | g << 8 | g
                  }
              else if (s == 16)
                  for (var L = 0; L < i; L++) {
                      var g = O[y + (L << 1)]
                        , z = a(O, y + (L << 1)) == u ? 0 : 255;
                      A[T + L] = z << 24 | g << 16 | g << 8 | g
                  }
          }
      }
      return Q
  }
  function aj(O) {
      var i = new Uint8Array(O), R = 8, h = f, N = h.readUshort, X = h.readUint, d = {
          tabs: {},
          frames: []
      }, Q = new Uint8Array(i.length), A = 0, ac, q = 0, s = [137, 80, 78, 71, 13, 10, 26, 10];
      for (var a = 0; a < 8; a++)
          if (i[a] != s[a])
              throw "The input is not a PNG file!";
      while (R < i.length) {
          var V = h.readUint(i, R);
          R += 4;
          var M = h.readASCII(i, R, 4);
          R += 4;
          if (M == "IHDR") {
              au(i, R, d)
          } else if (M == "iCCP") {
              var b = R
                , m = !0;
              while (i[b] != 0)
                  b++;
              var S = h.readASCII(i, R, b - R)
                , D = i[b + 1]
                , u = b + 4
                , E = i.slice(u, R + V);
              for (var a = 0; a < E.length - 4; a++)
                  if (E[a] + E[a + 1] + E[a + 2] + E[a + 3] == 0)
                      m = !1;
              d.tabs[M] = m ? ao(E) : E
          } else if (M == "CgBI") {
              d.tabs[M] = i.slice(R, R + 4)
          } else if (M == "IDAT") {
              for (var a = 0; a < V; a++)
                  Q[A + a] = i[R + a];
              A += V
          } else if (M == "acTL") {
              d.tabs[M] = {
                  num_frames: X(i, R),
                  num_plays: X(i, R + 4)
              };
              ac = new Uint8Array(i.length)
          } else if (M == "fcTL") {
              if (q != 0) {
                  var J = d.frames[d.frames.length - 1];
                  J.data = ag(d, ac.slice(0, q), J.rect.width, J.rect.height);
                  q = 0
              }
              var c = {
                  x: X(i, R + 12),
                  y: X(i, R + 16),
                  width: X(i, R + 4),
                  height: X(i, R + 8)
              }
                , F = N(i, R + 22);
              F = N(i, R + 20) / (F == 0 ? 100 : F);
              var n = {
                  rect: c,
                  delay: Math.round(F * 1e3),
                  dispose: i[R + 24],
                  blend: i[R + 25]
              };
              d.frames.push(n)
          } else if (M == "fdAT") {
              for (var a = 0; a < V - 4; a++)
                  ac[q + a] = i[R + a + 4];
              q += V - 4
          } else if (M == "pHYs") {
              d.tabs[M] = [h.readUint(i, R), h.readUint(i, R + 4), i[R + 8]]
          } else if (M == "cHRM") {
              d.tabs[M] = [];
              for (var a = 0; a < 8; a++)
                  d.tabs[M].push(h.readUint(i, R + a * 4))
          } else if (M == "tEXt" || M == "zTXt") {
              if (d.tabs[M] == null)
                  d.tabs[M] = {};
              var Y = h.nextZero(i, R), K = h.readASCII(i, R, Y - R), _, l = R + V - Y - 1;
              if (M == "tEXt")
                  _ = h.readASCII(i, Y + 1, l);
              else {
                  var p = G(i.slice(Y + 2, Y + 2 + l));
                  _ = h.readUTF8(p, 0, p.length)
              }
              d.tabs[M][K] = _
          } else if (M == "iTXt") {
              if (d.tabs[M] == null)
                  d.tabs[M] = {};
              var Y = 0, b = R, _;
              Y = h.nextZero(i, b);
              var K = h.readASCII(i, b, Y - b);
              b = Y + 1;
              var o = i[b]
                , g = i[b + 1];
              b += 2;
              Y = h.nextZero(i, b);
              var y = h.readASCII(i, b, Y - b);
              b = Y + 1;
              Y = h.nextZero(i, b);
              var T = h.readUTF8(i, b, Y - b);
              b = Y + 1;
              var l = V - (b - R);
              if (o == 0)
                  _ = h.readUTF8(i, b, l);
              else {
                  var p = G(i.slice(b, b + l));
                  _ = h.readUTF8(p, 0, p.length)
              }
              d.tabs[M][K] = _
          } else if (M == "PLTE") {
              d.tabs[M] = h.readBytes(i, R, V)
          } else if (M == "hIST") {
              var L = d.tabs.PLTE.length / 3;
              d.tabs[M] = [];
              for (var a = 0; a < L; a++)
                  d.tabs[M].push(N(i, R + a * 2))
          } else if (M == "tRNS") {
              if (d.ctype == 3)
                  d.tabs[M] = h.readBytes(i, R, V);
              else if (d.ctype == 0)
                  d.tabs[M] = N(i, R);
              else if (d.ctype == 2)
                  d.tabs[M] = [N(i, R), N(i, R + 2), N(i, R + 4)]
          } else if (M == "gAMA")
              d.tabs[M] = h.readUint(i, R) / 1e5;
          else if (M == "sRGB")
              d.tabs[M] = i[R];
          else if (M == "bKGD") {
              if (d.ctype == 0 || d.ctype == 4)
                  d.tabs[M] = [N(i, R)];
              else if (d.ctype == 2 || d.ctype == 6)
                  d.tabs[M] = [N(i, R), N(i, R + 2), N(i, R + 4)];
              else if (d.ctype == 3)
                  d.tabs[M] = i[R]
          } else if (M == "IEND") {
              break
          }
          R += V;
          var z = h.readUint(i, R);
          R += 4
      }
      if (q != 0) {
          var J = d.frames[d.frames.length - 1];
          J.data = ag(d, ac.slice(0, q), J.rect.width, J.rect.height)
      }
      d.data = ag(d, Q, d.width, d.height);
      delete d.compress;
      delete d.interlace;
      delete d.filter;
      return d
  }
  function ag(O, i, R, h) {
      var N = Date.now()
        , X = af(O)
        , d = Math.ceil(R * X / 8)
        , Q = new Uint8Array((d + 1 + O.interlace) * h);
      if (O.tabs.CgBI)
          i = ao(i, Q);
      else
          i = G(i, Q);
      var N = Date.now();
      if (O.interlace == 0)
          i = a8(i, O, 0, R, h);
      else if (O.interlace == 1)
          i = an(i, O);
      return i
  }
  function G(O, i) {
      var R = ao(new Uint8Array(O.buffer,2,O.length - 6), i);
      return R
  }
  var ao = function() {
      var O = function() {
          var D = Uint16Array
            , E = Uint32Array;
          return {
              m: new D(16),
              v: new D(16),
              d: [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15],
              o: [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 999, 999, 999],
              z: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0],
              B: new D(32),
              p: [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 65535, 65535],
              w: [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0],
              h: new E(32),
              g: new D(512),
              s: [],
              A: new D(32),
              t: [],
              k: new D(32768),
              c: [],
              a: [],
              n: new D(32768),
              e: [],
              C: new D(512),
              b: [],
              i: new D(1 << 15),
              r: new E(286),
              f: new E(30),
              l: new E(19),
              u: new E(15e3),
              q: new D(1 << 16),
              j: new D(1 << 15)
          }
      }();
      function i(D, E) {
          var J = D.length, c, F, n, Y, K, _ = O.v;
          for (var Y = 0; Y <= E; Y++)
              _[Y] = 0;
          for (Y = 1; Y < J; Y += 2)
              _[D[Y]]++;
          var l = O.m;
          c = 0;
          _[0] = 0;
          for (F = 1; F <= E; F++) {
              c = c + _[F - 1] << 1;
              l[F] = c
          }
          for (n = 0; n < J; n += 2) {
              K = D[n + 1];
              if (K != 0) {
                  D[n] = l[K];
                  l[K]++
              }
          }
      }
      function R(D, E, J) {
          var c = D.length
            , F = O.i;
          for (var n = 0; n < c; n += 2)
              if (D[n + 1] != 0) {
                  var Y = n >> 1
                    , K = D[n + 1]
                    , _ = Y << 4 | K
                    , l = E - K
                    , p = D[n] << l
                    , o = p + (1 << l);
                  while (p != o) {
                      var g = F[p] >>> 15 - E;
                      J[g] = _;
                      p++
                  }
              }
      }
      function h(D, E) {
          var J = O.i
            , c = 15 - E;
          for (var F = 0; F < D.length; F += 2) {
              var n = D[F] << E - D[F + 1];
              D[F] = J[n] >>> c
          }
      }
      (function() {
          var D = 1 << 15;
          for (var E = 0; E < D; E++) {
              var J = E;
              J = (J & 2863311530) >>> 1 | (J & 1431655765) << 1;
              J = (J & 3435973836) >>> 2 | (J & 858993459) << 2;
              J = (J & 4042322160) >>> 4 | (J & 252645135) << 4;
              J = (J & 4278255360) >>> 8 | (J & 16711935) << 8;
              O.i[E] = (J >>> 16 | J << 16) >>> 17
          }
          function c(F, n, Y) {
              while (n-- != 0)
                  F.push(0, Y)
          }
          for (var E = 0; E < 32; E++) {
              O.B[E] = O.o[E] << 3 | O.z[E];
              O.h[E] = O.p[E] << 4 | O.w[E]
          }
          c(O.s, 144, 8);
          c(O.s, 255 - 143, 9);
          c(O.s, 279 - 255, 7);
          c(O.s, 287 - 279, 8);
          i(O.s, 9);
          R(O.s, 9, O.g);
          h(O.s, 9);
          c(O.t, 32, 5);
          i(O.t, 5);
          R(O.t, 5, O.A);
          h(O.t, 5);
          c(O.b, 19, 0);
          c(O.c, 286, 0);
          c(O.e, 30, 0);
          c(O.a, 320, 0)
      }());
      function N(D, E, J) {
          return (D[E >>> 3] | D[(E >>> 3) + 1] << 8) >>> (E & 7) & (1 << J) - 1
      }
      function X(D, E, J) {
          return (D[E >>> 3] | D[(E >>> 3) + 1] << 8 | D[(E >>> 3) + 2] << 16) >>> (E & 7) & (1 << J) - 1
      }
      function Q(D, E) {
          return (D[E >>> 3] | D[(E >>> 3) + 1] << 8 | D[(E >>> 3) + 2] << 16) >>> (E & 7)
      }
      function A(D, E) {
          return (D[E >>> 3] | D[(E >>> 3) + 1] << 8 | D[(E >>> 3) + 2] << 16 | D[(E >>> 3) + 3] << 24) >>> (E & 7)
      }
      function q(D, E) {
          var J = Uint8Array, c = 0, F = 0, n = 0, Y = 0, K = 0, _ = 0, l = 0, p = 0, o = 0, g, y;
          if (D[0] == 3 && D[1] == 0)
              return E ? E : new J(0);
          var T = E == null;
          if (T)
              E = new J(D.length >>> 2 << 3);
          while (c == 0) {
              c = X(D, o, 1);
              F = X(D, o + 1, 2);
              o += 3;
              if (F == 0) {
                  if ((o & 7) != 0)
                      o += 8 - (o & 7);
                  var L = (o >>> 3) + 4
                    , z = D[L - 4] | D[L - 3] << 8;
                  if (T)
                      E = s(E, p + z);
                  E.set(new J(D.buffer,D.byteOffset + L,z), p);
                  o = L + z << 3;
                  p += z;
                  continue
              }
              if (T)
                  E = s(E, p + (1 << 17));
              if (F == 1) {
                  g = O.g;
                  y = O.A;
                  _ = (1 << 9) - 1;
                  l = (1 << 5) - 1
              }
              if (F == 2) {
                  n = N(D, o, 5) + 257;
                  Y = N(D, o + 5, 5) + 1;
                  K = N(D, o + 10, 4) + 4;
                  o += 14;
                  var C = o
                    , P = 1;
                  for (var x = 0; x < 38; x += 2) {
                      O.b[x] = 0;
                      O.b[x + 1] = 0
                  }
                  for (var x = 0; x < K; x++) {
                      var I = N(D, o + x * 3, 3);
                      O.b[(O.d[x] << 1) + 1] = I;
                      if (I > P)
                          P = I
                  }
                  o += 3 * K;
                  i(O.b, P);
                  R(O.b, P, O.C);
                  g = O.k;
                  y = O.n;
                  o = a(O.C, (1 << P) - 1, n + Y, D, o, O.a);
                  var v = V(O.a, 0, n, O.c);
                  _ = (1 << v) - 1;
                  var B = V(O.a, n, Y, O.e);
                  l = (1 << B) - 1;
                  i(O.c, v);
                  R(O.c, v, g);
                  i(O.e, B);
                  R(O.e, B, y)
              }
              while (!0) {
                  var U = g[Q(D, o) & _];
                  o += U & 15;
                  var k = U >>> 4;
                  if (k >>> 8 == 0) {
                      E[p++] = k
                  } else if (k == 256) {
                      break
                  } else {
                      var Z = p + k - 254;
                      if (k > 264) {
                          var W = O.B[k - 257];
                          Z = p + (W >>> 3) + N(D, o, W & 7);
                          o += W & 7
                      }
                      var t = y[Q(D, o) & l];
                      o += t & 15;
                      var w = t >>> 4
                        , $ = O.h[w]
                        , H = ($ >>> 4) + X(D, o, $ & 15);
                      o += $ & 15;
                      if (T)
                          E = s(E, p + (1 << 17));
                      while (p < Z) {
                          E[p] = E[p++ - H];
                          E[p] = E[p++ - H];
                          E[p] = E[p++ - H];
                          E[p] = E[p++ - H]
                      }
                      p = Z
                  }
              }
          }
          return E.length == p ? E : E.slice(0, p)
      }
      function s(D, E) {
          var J = D.length;
          if (E <= J)
              return D;
          var c = new Uint8Array(Math.max(J << 1, E));
          c.set(D, 0);
          return c
      }
      function a(D, E, J, c, F, n) {
          var Y = 0;
          while (Y < J) {
              var K = D[Q(c, F) & E];
              F += K & 15;
              var _ = K >>> 4;
              if (_ <= 15) {
                  n[Y] = _;
                  Y++
              } else {
                  var l = 0
                    , p = 0;
                  if (_ == 16) {
                      p = 3 + N(c, F, 2);
                      F += 2;
                      l = n[Y - 1]
                  } else if (_ == 17) {
                      p = 3 + N(c, F, 3);
                      F += 3
                  } else if (_ == 18) {
                      p = 11 + N(c, F, 7);
                      F += 7
                  }
                  var o = Y + p;
                  while (Y < o) {
                      n[Y] = l;
                      Y++
                  }
              }
          }
          return F
      }
      function V(D, E, J, c) {
          var F = 0
            , n = 0
            , Y = c.length >>> 1;
          while (n < J) {
              var K = D[n + E];
              c[n << 1] = 0;
              c[(n << 1) + 1] = K;
              if (K > F)
                  F = K;
              n++
          }
          while (n < Y) {
              c[n << 1] = 0;
              c[(n << 1) + 1] = 0;
              n++
          }
          return F
      }
      return q
  }();
  function an(O, i) {
      var R = i.width
        , h = i.height
        , N = af(i)
        , X = N >> 3
        , d = Math.ceil(R * N / 8)
        , Q = new Uint8Array(h * d)
        , A = 0
        , q = [0, 0, 4, 0, 2, 0, 1]
        , s = [0, 4, 0, 2, 0, 1, 0]
        , a = [8, 8, 8, 4, 4, 2, 2]
        , V = [8, 8, 4, 4, 2, 2, 1]
        , M = 0;
      while (M < 7) {
          var b = a[M]
            , S = V[M]
            , D = 0
            , u = 0
            , E = q[M]
            , c = 0;
          while (E < h) {
              E += b;
              u++
          }
          var m = s[M];
          while (m < R) {
              m += S;
              D++
          }
          var J = Math.ceil(D * N / 8);
          a8(O, i, A, D, u);
          var F = q[M];
          while (F < h) {
              var n = s[M]
                , Y = A + c * J << 3;
              while (n < R) {
                  if (N == 1) {
                      var K = O[Y >> 3];
                      K = K >> 7 - (Y & 7) & 1;
                      Q[F * d + (n >> 3)] |= K << 7 - ((n & 7) << 0)
                  }
                  if (N == 2) {
                      var K = O[Y >> 3];
                      K = K >> 6 - (Y & 7) & 3;
                      Q[F * d + (n >> 2)] |= K << 6 - ((n & 3) << 1)
                  }
                  if (N == 4) {
                      var K = O[Y >> 3];
                      K = K >> 4 - (Y & 7) & 15;
                      Q[F * d + (n >> 1)] |= K << 4 - ((n & 1) << 2)
                  }
                  if (N >= 8) {
                      var _ = F * d + n * X;
                      for (var l = 0; l < X; l++)
                          Q[_ + l] = O[(Y >> 3) + l]
                  }
                  Y += N;
                  n += S
              }
              c++;
              F += b
          }
          if (D * u != 0)
              A += u * (1 + J);
          M = M + 1
      }
      return Q
  }
  function af(O) {
      var i = [1, null, 3, 1, 2, null, 4][O.ctype];
      return i * O.depth
  }
  function a8(O, i, R, h, N) {
      var X = af(i), d = Math.ceil(h * X / 8), Q, A, s = 0;
      X = Math.ceil(X / 8);
      var q = O[R];
      if (q > 1)
          O[R] = [0, 0, 1][q - 2];
      if (q == 3)
          for (s = X; s < d; s++)
              O[s + 1] = O[s + 1] + (O[s + 1 - X] >>> 1) & 255;
      for (var a = 0; a < N; a++) {
          Q = R + a * d;
          A = Q + a + 1;
          q = O[A - 1];
          s = 0;
          if (q == 0)
              for (; s < d; s++)
                  O[Q + s] = O[A + s];
          else if (q == 1) {
              for (; s < X; s++)
                  O[Q + s] = O[A + s];
              for (; s < d; s++)
                  O[Q + s] = O[A + s] + O[Q + s - X]
          } else if (q == 2) {
              for (; s < d; s++)
                  O[Q + s] = O[A + s] + O[Q + s - d]
          } else if (q == 3) {
              for (; s < X; s++)
                  O[Q + s] = O[A + s] + (O[Q + s - d] >>> 1);
              for (; s < d; s++)
                  O[Q + s] = O[A + s] + (O[Q + s - d] + O[Q + s - X] >>> 1)
          } else {
              for (; s < X; s++)
                  O[Q + s] = O[A + s] + ak(0, O[Q + s - d], 0);
              for (; s < d; s++)
                  O[Q + s] = O[A + s] + ak(O[Q + s - X], O[Q + s - d], O[Q + s - X - d])
          }
      }
      return O
  }
  function ak(O, i, R) {
      var h = O + i - R
        , N = h - O
        , X = h - i
        , d = h - R;
      if (N * N <= X * X && N * N <= d * d)
          return O;
      else if (X * X <= d * d)
          return i;
      return R
  }
  function au(O, i, R) {
      R.width = f.readUint(O, i);
      i += 4;
      R.height = f.readUint(O, i);
      i += 4;
      R.depth = O[i];
      i++;
      R.ctype = O[i];
      i++;
      R.compress = O[i];
      i++;
      R.filter = O[i];
      i++;
      R.interlace = O[i];
      i++
  }
  function aa(O, i, R, h, N, X, d, Q, A) {
      var ac = Math.min(i, N)
        , q = Math.min(R, X)
        , s = 0
        , a = 0;
      for (var V = 0; V < q; V++)
          for (var M = 0; M < ac; M++) {
              if (d >= 0 && Q >= 0) {
                  s = V * i + M << 2;
                  a = (Q + V) * N + d + M << 2
              } else {
                  s = (-Q + V) * i - d + M << 2;
                  a = V * N + M << 2
              }
              if (A == 0) {
                  h[a] = O[s];
                  h[a + 1] = O[s + 1];
                  h[a + 2] = O[s + 2];
                  h[a + 3] = O[s + 3]
              } else if (A == 1) {
                  var b = O[s + 3] * (1 / 255)
                    , S = O[s] * b
                    , D = O[s + 1] * b
                    , u = O[s + 2] * b
                    , E = h[a + 3] * (1 / 255)
                    , m = h[a] * E
                    , J = h[a + 1] * E
                    , c = h[a + 2] * E
                    , F = 1 - b
                    , n = b + E * F
                    , Y = n == 0 ? 0 : 1 / n;
                  h[a + 3] = 255 * n;
                  h[a + 0] = (S + m * F) * Y;
                  h[a + 1] = (D + J * F) * Y;
                  h[a + 2] = (u + c * F) * Y
              } else if (A == 2) {
                  var b = O[s + 3]
                    , S = O[s]
                    , D = O[s + 1]
                    , u = O[s + 2]
                    , E = h[a + 3]
                    , m = h[a]
                    , J = h[a + 1]
                    , c = h[a + 2];
                  if (b == E && S == m && D == J && u == c) {
                      h[a] = 0;
                      h[a + 1] = 0;
                      h[a + 2] = 0;
                      h[a + 3] = 0
                  } else {
                      h[a] = S;
                      h[a + 1] = D;
                      h[a + 2] = u;
                      h[a + 3] = b
                  }
              } else if (A == 3) {
                  var b = O[s + 3]
                    , S = O[s]
                    , D = O[s + 1]
                    , u = O[s + 2]
                    , E = h[a + 3]
                    , m = h[a]
                    , J = h[a + 1]
                    , c = h[a + 2];
                  if (b == E && S == m && D == J && u == c)
                      continue;
                  if (b < 220 && E > 20)
                      return !1
              }
          }
      return !0
  }
  return {
      decode: aj,
      toRGBA8: av,
      _paeth: ak,
      _copyTile: aa,
      _bin: f
  }
}();
(function() {
  var f = UPNG._copyTile
    , av = UPNG._bin
    , ai = UPNG._paeth
    , aj = {
      table: function() {
          var J = new Uint32Array(256);
          for (var c = 0; c < 256; c++) {
              var F = c;
              for (var n = 0; n < 8; n++) {
                  if (F & 1)
                      F = 3988292384 ^ F >>> 1;
                  else
                      F = F >>> 1
              }
              J[c] = F
          }
          return J
      }(),
      update: function(J, c, F, n) {
          for (var Y = 0; Y < n; Y++)
              J = aj.table[(J ^ c[F + Y]) & 255] ^ J >>> 8;
          return J
      },
      crc: function(J, c, F) {
          return aj.update(4294967295, J, c, F) ^ 4294967295
      }
  };
  function ag(J, c, F, n) {
      c[F] += J[0] * n >> 4;
      c[F + 1] += J[1] * n >> 4;
      c[F + 2] += J[2] * n >> 4;
      c[F + 3] += J[3] * n >> 4
  }
  function G(J) {
      return Math.max(0, Math.min(255, J))
  }
  function ao(J, c) {
      var F = J[0] - c[0]
        , n = J[1] - c[1]
        , Y = J[2] - c[2]
        , _ = J[3] - c[3];
      return F * F + n * n + Y * Y + _ * _
  }
  function an(J, c, F, n, Y, _, l) {
      if (l == null)
          l = 1;
      var p = n.length
        , o = []
        , g = []
        , B = 4;
      for (var y = 0; y < p; y++) {
          var T = n[y];
          o.push([T >>> 0 & 255, T >>> 8 & 255, T >>> 16 & 255, T >>> 24 & 255])
      }
      for (var y = 0; y < p; y++) {
          var L = 4294967295
            , z = 0;
          for (var C = 0; C < p; C++) {
              var P = ao(o[y], o[C]);
              if (C != y && P < L) {
                  L = P;
                  z = C
              }
          }
          var x = Math.sqrt(L) / 2;
          g[y] = ~~(x * x)
      }
      var I = new Uint32Array(Y.buffer)
        , v = new Int16Array(c * F * 4)
        , U = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for (var y = 0; y < U.length; y++)
          U[y] = 255 * (-.5 + (U[y] + .5) / (B * B));
      for (var k = 0; k < F; k++) {
          for (var Z = 0; Z < c; Z++) {
              var y = (k * c + Z) * 4, W, z = 0, t = 16777215;
              if (l != 2)
                  W = [G(J[y] + v[y]), G(J[y + 1] + v[y + 1]), G(J[y + 2] + v[y + 2]), G(J[y + 3] + v[y + 3])];
              else {
                  var P = U[(k & B - 1) * B + (Z & B - 1)];
                  W = [G(J[y] + P), G(J[y + 1] + P), G(J[y + 2] + P), G(J[y + 3] + P)]
              }
              for (var C = 0; C < p; C++) {
                  var w = ao(W, o[C]);
                  if (w < t) {
                      t = w;
                      z = C
                  }
              }
              var $ = o[z]
                , H = [W[0] - $[0], W[1] - $[1], W[2] - $[2], W[3] - $[3]];
              if (l == 1) {
                  if (Z != c - 1)
                      ag(H, v, y + 4, 7);
                  if (k != F - 1) {
                      if (Z != 0)
                          ag(H, v, y + 4 * c - 4, 3);
                      ag(H, v, y + 4 * c, 5);
                      if (Z != c - 1)
                          ag(H, v, y + 4 * c + 4, 1)
                  }
              }
              _[y >> 2] = z;
              I[y >> 2] = n[z]
          }
      }
  }
  function af(J, c, F, n, Y, _, l) {
      if (n == null)
          n = 0;
      if (l == null)
          l = !1;
      var p = aa(J, c, F, n, [!1, !1, !1, 0, l, !1]);
      au(p, !1, n != 0);
      return ak(p, c, F, Y, _)
  }
  function a8(J, c, F, n, Y, _, l, p, o) {
      var g = {
          ctype: 0 + (n == 1 ? 0 : 2) + (Y == 0 ? 0 : 4),
          depth: _,
          frames: []
      }
        , y = Date.now()
        , T = (n + Y) * _
        , L = T * c;
      for (var z = 0; z < J.length; z++)
          g.frames.push({
              rect: {
                  x: 0,
                  y: 0,
                  width: c,
                  height: F
              },
              img: new Uint8Array(J[z]),
              blend: 0,
              dispose: 1,
              bpp: Math.ceil(T / 8),
              bpl: Math.ceil(L / 8)
          });
      au(g, o, o);
      var C = ak(g, c, F, l, p);
      return C
  }
  function ak(J, c, F, n, Y) {
      if (Y == null)
          Y = {};
      var _ = aj.crc, l = av.writeUint, p = av.writeUshort, o = av.writeASCII, g = 8, y = J.frames.length > 1, T = !1, L, z = 8 + (16 + 5 + 4) + (y ? 20 : 0), a9 = 0;
      if (Y.sRGB != null)
          z += 8 + 1 + 4;
      if (Y.pHYs != null)
          z += 8 + 9 + 4;
      if (Y.iCCP != null) {
          L = pako.deflate(Y.iCCP);
          z += 8 + 11 + 2 + L.length + 4
      }
      if (Y.iTXt != null) {
          var C = Y.iTXt
            , P = Object.keys(C)[0]
            , x = C[P];
          z += 8 + P.length + 5 + av.writeUTF8(x) + 4
      }
      if (J.ctype == 3) {
          var I = J.plte.length;
          for (var v = 0; v < I; v++)
              if (J.plte[v] >>> 24 != 255)
                  T = !0;
          z += 8 + I * 3 + 4 + (T ? 8 + I * 1 + 4 : 0)
      }
      for (var B = 0; B < J.frames.length; B++) {
          var U = J.frames[B];
          if (y)
              z += 38;
          z += U.cimg.length + 12;
          if (B != 0)
              z += 4
      }
      z += 12;
      var k = new Uint8Array(z)
        , Z = [137, 80, 78, 71, 13, 10, 26, 10];
      for (var v = 0; v < 8; v++)
          k[v] = Z[v];
      l(k, g, 13);
      g += 4;
      o(k, g, "IHDR");
      g += 4;
      l(k, g, c);
      g += 4;
      l(k, g, F);
      g += 4;
      k[g] = J.depth;
      g++;
      k[g] = J.ctype;
      g++;
      k[g] = 0;
      g++;
      k[g] = 0;
      g++;
      k[g] = 0;
      g++;
      l(k, g, _(k, g - 17, 17));
      g += 4;
      if (Y.sRGB != null) {
          l(k, g, 1);
          g += 4;
          o(k, g, "sRGB");
          g += 4;
          k[g] = Y.sRGB;
          g++;
          l(k, g, _(k, g - 5, 5));
          g += 4
      }
      if (Y.iCCP != null) {
          var W = 11 + 2 + L.length;
          l(k, g, W);
          g += 4;
          o(k, g, "iCCP");
          g += 4;
          o(k, g, "ICC profile");
          g += 11;
          g += 2;
          k.set(L, g);
          g += L.length;
          l(k, g, _(k, g - (W + 4), W + 4));
          g += 4
      }
      if (Y.pHYs != null) {
          l(k, g, 9);
          g += 4;
          o(k, g, "pHYs");
          g += 4;
          l(k, g, Y.pHYs[0]);
          g += 4;
          l(k, g, Y.pHYs[1]);
          g += 4;
          k[g] = Y.pHYs[2];
          g++;
          l(k, g, _(k, g - 13, 13));
          g += 4
      }
      if (Y.iTXt != null) {
          var C = Y.iTXt;
          l(k, g, 0);
          g += 4;
          o(k, g, "iTXt");
          g += 4;
          var t = g
            , P = Object.keys(C)[0]
            , x = C[P];
          o(k, g, P);
          g += P.length;
          g += 5;
          av.writeUTF8(x, k, g);
          g += av.writeUTF8(x);
          l(k, t - 8, g - t);
          l(k, g, _(k, t - 4, g - t + 4));
          g += 4
      }
      if (y) {
          l(k, g, 8);
          g += 4;
          o(k, g, "acTL");
          g += 4;
          l(k, g, J.frames.length);
          g += 4;
          l(k, g, Y.loop != null ? Y.loop : 0);
          g += 4;
          l(k, g, _(k, g - 12, 12));
          g += 4
      }
      if (J.ctype == 3) {
          var I = J.plte.length;
          l(k, g, I * 3);
          g += 4;
          o(k, g, "PLTE");
          g += 4;
          for (var v = 0; v < I; v++) {
              var w = v * 3
                , $ = J.plte[v]
                , H = $ & 255
                , a2 = $ >>> 8 & 255
                , j = $ >>> 16 & 255;
              k[g + w + 0] = H;
              k[g + w + 1] = a2;
              k[g + w + 2] = j
          }
          g += I * 3;
          l(k, g, _(k, g - I * 3 - 4, I * 3 + 4));
          g += 4;
          if (T) {
              l(k, g, I);
              g += 4;
              o(k, g, "tRNS");
              g += 4;
              for (var v = 0; v < I; v++)
                  k[g + v] = J.plte[v] >>> 24 & 255;
              g += I;
              l(k, g, _(k, g - I - 4, I + 4));
              g += 4
          }
      }
      for (var B = 0; B < J.frames.length; B++) {
          var U = J.frames[B];
          if (y) {
              l(k, g, 26);
              g += 4;
              o(k, g, "fcTL");
              g += 4;
              l(k, g, a9++);
              g += 4;
              l(k, g, U.rect.width);
              g += 4;
              l(k, g, U.rect.height);
              g += 4;
              l(k, g, U.rect.x);
              g += 4;
              l(k, g, U.rect.y);
              g += 4;
              p(k, g, n[B]);
              g += 2;
              p(k, g, 1e3);
              g += 2;
              k[g] = U.dispose;
              g++;
              k[g] = U.blend;
              g++;
              l(k, g, _(k, g - 30, 30));
              g += 4
          }
          var aq = U.cimg
            , I = aq.length;
          l(k, g, I + (B == 0 ? 0 : 4));
          g += 4;
          var e = g;
          o(k, g, B == 0 ? "IDAT" : "fdAT");
          g += 4;
          if (B != 0) {
              l(k, g, a9++);
              g += 4
          }
          k.set(aq, g);
          g += I;
          l(k, g, _(k, e, g - e));
          g += 4
      }
      l(k, g, 0);
      g += 4;
      o(k, g, "IEND");
      g += 4;
      l(k, g, _(k, g - 4, 4));
      g += 4;
      return k.buffer
  }
  function au(J, c, F) {
      for (var n = 0; n < J.frames.length; n++) {
          var Y = J.frames[n]
            , _ = Y.rect.width
            , l = Y.rect.height
            , p = new Uint8Array(l * Y.bpl + l);
          Y.cimg = h(Y.img, _, l, Y.bpp, Y.bpl, p, c, F)
      }
  }
  function aa(J, c, F, n, Y) {
      var _ = Y[0]
        , l = Y[1]
        , p = Y[2]
        , o = Y[3]
        , g = Y[4]
        , y = Y[5]
        , T = 6
        , L = 8
        , z = 255;
      for (var C = 0; C < J.length; C++) {
          var P = new Uint8Array(J[C])
            , x = P.length;
          for (var I = 0; I < x; I += 4)
              z &= P[I + 3]
      }
      var v = z != 255
        , B = O(J, c, F, _, l, p)
        , U = {}
        , k = []
        , Z = [];
      if (n != 0) {
          var W = []
            , $ = 0;
          for (var I = 0; I < B.length; I++)
              W.push(B[I].img.buffer);
          var t = m(W)
            , w = X(t, n);
          for (var I = 0; I < w.plte.length; I++)
              k.push(w.plte[I].est.rgba);
          for (var I = 0; I < B.length; I++) {
              var H = B[I]
                , a2 = H.img.length
                , j = new Uint8Array(w.inds.buffer,$ >> 2,a2 >> 2);
              Z.push(j);
              var a9 = new Uint8Array(w.abuf,$,a2);
              if (y)
                  an(H.img, H.rect.width, H.rect.height, k, a9, j);
              H.img.set(a9);
              $ += a2
          }
      } else {
          for (var C = 0; C < B.length; C++) {
              var H = B[C]
                , aq = new Uint32Array(H.img.buffer)
                , e = H.rect.width
                , x = aq.length
                , j = new Uint8Array(x);
              Z.push(j);
              for (var I = 0; I < x; I++) {
                  var a6 = aq[I];
                  if (I != 0 && a6 == aq[I - 1])
                      j[I] = j[I - 1];
                  else if (I > e && a6 == aq[I - e])
                      j[I] = j[I - e];
                  else {
                      var a7 = U[a6];
                      if (a7 == null) {
                          U[a6] = a7 = k.length;
                          k.push(a6);
                          if (k.length >= 300)
                              break
                      }
                      j[I] = a7
                  }
              }
          }
      }
      var a4 = k.length;
      if (a4 <= 256 && g == !1) {
          if (a4 <= 2)
              L = 1;
          else if (a4 <= 4)
              L = 2;
          else if (a4 <= 16)
              L = 4;
          else
              L = 8;
          L = Math.max(L, o)
      }
      for (var C = 0; C < B.length; C++) {
          var H = B[C]
            , as = H.rect.x
            , ap = H.rect.y
            , e = H.rect.width
            , ar = H.rect.height
            , a5 = H.img
            , a0 = new Uint32Array(a5.buffer)
            , ah = 4 * e
            , ad = 4;
          if (a4 <= 256 && g == !1) {
              ah = Math.ceil(L * e / 8);
              var a3 = new Uint8Array(ah * ar)
                , at = Z[C];
              for (var ae = 0; ae < ar; ae++) {
                  var I = ae * ah
                    , ab = ae * e;
                  if (L == 8)
                      for (var r = 0; r < e; r++)
                          a3[I + r] = at[ab + r];
                  else if (L == 4)
                      for (var r = 0; r < e; r++)
                          a3[I + (r >> 1)] |= at[ab + r] << 4 - (r & 1) * 4;
                  else if (L == 2)
                      for (var r = 0; r < e; r++)
                          a3[I + (r >> 2)] |= at[ab + r] << 6 - (r & 3) * 2;
                  else if (L == 1)
                      for (var r = 0; r < e; r++)
                          a3[I + (r >> 3)] |= at[ab + r] << 7 - (r & 7) * 1
              }
              a5 = a3;
              T = 3;
              ad = 1
          } else if (v == !1 && B.length == 1) {
              var a3 = new Uint8Array(e * ar * 3)
                , a1 = e * ar;
              for (var I = 0; I < a1; I++) {
                  var am = I * 3
                    , al = I * 4;
                  a3[am] = a5[al];
                  a3[am + 1] = a5[al + 1];
                  a3[am + 2] = a5[al + 2]
              }
              a5 = a3;
              T = 2;
              ad = 3;
              ah = 3 * e
          }
          H.img = a5;
          H.bpl = ah;
          H.bpp = ad
      }
      return {
          ctype: T,
          depth: L,
          plte: k,
          frames: B
      }
  }
  function O(J, c, F, n, Y, _) {
      var l = []
        , ar = 0;
      for (var p = 0; p < J.length; p++) {
          var o = new Uint8Array(J[p]), g = new Uint32Array(o.buffer), y, T = 0, L = 0, z = c, C = F, P = n ? 1 : 0;
          if (p != 0) {
              var x = _ || n || p == 1 || l[p - 2].dispose != 0 ? 1 : 2
                , I = 0
                , v = 1e9;
              for (var B = 0; B < x; B++) {
                  var U = new Uint8Array(J[p - 1 - B])
                    , k = new Uint32Array(J[p - 1 - B])
                    , Z = c
                    , W = F
                    , t = -1
                    , w = -1;
                  for (var $ = 0; $ < F; $++)
                      for (var H = 0; H < c; H++) {
                          var a2 = $ * c + H;
                          if (g[a2] != k[a2]) {
                              if (H < Z)
                                  Z = H;
                              if (H > t)
                                  t = H;
                              if ($ < W)
                                  W = $;
                              if ($ > w)
                                  w = $
                          }
                      }
                  if (t == -1)
                      Z = W = t = w = 0;
                  if (Y) {
                      if ((Z & 1) == 1)
                          Z--;
                      if ((W & 1) == 1)
                          W--
                  }
                  var j = (t - Z + 1) * (w - W + 1);
                  if (j < v) {
                      v = j;
                      I = B;
                      T = Z;
                      L = W;
                      z = t - Z + 1;
                      C = w - W + 1
                  }
              }
              var U = new Uint8Array(J[p - 1 - I]);
              if (I == 1)
                  l[p - 1].dispose = 2;
              y = new Uint8Array(z * C * 4);
              f(U, c, F, y, z, C, -T, -L, 0);
              P = f(o, c, F, y, z, C, -T, -L, 3) ? 1 : 0;
              if (P == 1)
                  R(o, c, F, y, {
                      x: T,
                      y: L,
                      width: z,
                      height: C
                  });
              else
                  f(o, c, F, y, z, C, -T, -L, 0)
          } else
              y = o.slice(0);
          l.push({
              rect: {
                  x: T,
                  y: L,
                  width: z,
                  height: C
              },
              img: y,
              blend: P,
              dispose: 0
          })
      }
      if (n)
          for (var p = 0; p < l.length; p++) {
              var a9 = l[p];
              if (a9.blend == 1)
                  continue;
              var aq = a9.rect
                , e = l[p - 1].rect
                , a6 = Math.min(aq.x, e.x)
                , a7 = Math.min(aq.y, e.y)
                , a4 = Math.max(aq.x + aq.width, e.x + e.width)
                , as = Math.max(aq.y + aq.height, e.y + e.height)
                , ap = {
                  x: a6,
                  y: a7,
                  width: a4 - a6,
                  height: as - a7
              };
              l[p - 1].dispose = 1;
              if (p - 1 != 0)
                  i(J, c, F, l, p - 1, ap, Y);
              i(J, c, F, l, p, ap, Y)
          }
      if (J.length != 1)
          for (var a2 = 0; a2 < l.length; a2++) {
              var a9 = l[a2];
              ar += a9.rect.width * a9.rect.height
          }
      return l
  }
  function i(J, c, F, n, Y, _, l) {
      var p = Uint8Array
        , o = Uint32Array
        , g = new p(J[Y - 1])
        , y = new o(J[Y - 1])
        , T = Y + 1 < J.length ? new p(J[Y + 1]) : null
        , L = new p(J[Y])
        , z = new o(L.buffer)
        , C = c
        , P = F
        , x = -1
        , I = -1;
      for (var v = 0; v < _.height; v++)
          for (var B = 0; B < _.width; B++) {
              var U = _.x + B
                , k = _.y + v
                , Z = k * c + U
                , W = z[Z];
              if (W == 0 || n[Y - 1].dispose == 0 && y[Z] == W && (T == null || T[Z * 4 + 3] != 0)) {} else {
                  if (U < C)
                      C = U;
                  if (U > x)
                      x = U;
                  if (k < P)
                      P = k;
                  if (k > I)
                      I = k
              }
          }
      if (x == -1)
          C = P = x = I = 0;
      if (l) {
          if ((C & 1) == 1)
              C--;
          if ((P & 1) == 1)
              P--
      }
      _ = {
          x: C,
          y: P,
          width: x - C + 1,
          height: I - P + 1
      };
      var t = n[Y];
      t.rect = _;
      t.blend = 1;
      t.img = new Uint8Array(_.width * _.height * 4);
      if (n[Y - 1].dispose == 0) {
          f(g, c, F, t.img, _.width, _.height, -_.x, -_.y, 0);
          R(L, c, F, t.img, _)
      } else
          f(L, c, F, t.img, _.width, _.height, -_.x, -_.y, 0)
  }
  function R(J, c, F, n, Y) {
      f(J, c, F, n, Y.width, Y.height, -Y.x, -Y.y, 2)
  }
  function h(J, c, F, n, Y, _, l, p) {
      var o = [], g = [0, 1, 2, 3, 4], P, x = 1e9;
      if (l)
          g = [0];
      else if (c * F > 5e5 || n == 1)
          g = [p ? 0 : 1];
      var y = l ? {
          level: 0
      } : null
        , T = _.length > 1e7 && UZIP != null ? UZIP : pako
        , L = Date.now();
      for (var z = 0; z < g.length; z++) {
          for (var C = 0; C < F; C++)
              N(_, J, C, Y, n, g[z]);
          o.push(T.deflate(_, y))
      }
      for (var z = 0; z < o.length; z++)
          if (o[z].length < x) {
              P = z;
              x = o[z].length
          }
      return o[P]
  }
  function N(J, c, F, n, Y, _) {
      var l = F * n
        , p = l + F;
      J[p] = _;
      p++;
      if (_ == 0) {
          if (n < 500)
              for (var o = 0; o < n; o++)
                  J[p + o] = c[l + o];
          else
              J.set(new Uint8Array(c.buffer,l,n), p)
      } else if (_ == 1) {
          for (var o = 0; o < Y; o++)
              J[p + o] = c[l + o];
          for (var o = Y; o < n; o++)
              J[p + o] = c[l + o] - c[l + o - Y] + 256 & 255
      } else if (F == 0) {
          for (var o = 0; o < Y; o++)
              J[p + o] = c[l + o];
          if (_ == 2)
              for (var o = Y; o < n; o++)
                  J[p + o] = c[l + o];
          if (_ == 3)
              for (var o = Y; o < n; o++)
                  J[p + o] = c[l + o] - (c[l + o - Y] >> 1) + 256 & 255;
          if (_ == 4)
              for (var o = Y; o < n; o++)
                  J[p + o] = c[l + o] - ai(c[l + o - Y], 0, 0) + 256 & 255
      } else {
          if (_ == 2) {
              for (var o = 0; o < n; o++)
                  J[p + o] = c[l + o] + 256 - c[l + o - n] & 255
          }
          if (_ == 3) {
              for (var o = 0; o < Y; o++)
                  J[p + o] = c[l + o] + 256 - (c[l + o - n] >> 1) & 255;
              for (var o = Y; o < n; o++)
                  J[p + o] = c[l + o] + 256 - (c[l + o - n] + c[l + o - Y] >> 1) & 255
          }
          if (_ == 4) {
              for (var o = 0; o < Y; o++)
                  J[p + o] = c[l + o] + 256 - ai(0, c[l + o - n], 0) & 255;
              for (var o = Y; o < n; o++)
                  J[p + o] = c[l + o] + 256 - ai(c[l + o - Y], c[l + o - n], c[l + o - Y - n]) & 255
          }
      }
  }
  function X(J, c, F) {
      var n = Date.now(), Y = new Uint8Array(J), _ = Y.slice(0), l = new Uint32Array(_.buffer), p = q(_, c), o = p[0], g = p[1], y = g.length, T = new Uint32Array(y), L = new Uint8Array(T.buffer), x;
      for (var z = 0; z < y; z++)
          T[z] = g[z].est.rgba;
      var C = Y.length
        , P = new Uint8Array(C >> 2);
      if (y <= 60) {
          ac(Y, P, L);
          d(P, l, T)
      } else if (Y.length < 32e6)
          for (var z = 0; z < C; z += 4) {
              var I = Y[z] * (1 / 255)
                , v = Y[z + 1] * (1 / 255)
                , B = Y[z + 2] * (1 / 255)
                , U = Y[z + 3] * (1 / 255);
              x = s(o, I, v, B, U);
              P[z >> 2] = x.ind;
              l[z >> 2] = x.est.rgba
          }
      else
          for (var z = 0; z < C; z += 4) {
              var I = Y[z] * (1 / 255)
                , v = Y[z + 1] * (1 / 255)
                , B = Y[z + 2] * (1 / 255)
                , U = Y[z + 3] * (1 / 255);
              x = o;
              while (x.left)
                  x = a(x.est, I, v, B, U) <= 0 ? x.left : x.right;
              P[z >> 2] = x.ind;
              l[z >> 2] = x.est.rgba
          }
      if (F || Y.length * y < 10 * 4e6) {
          var k = 1e9;
          for (var z = 0; z < 10; z++) {
              var Z = Q(Y, P, L);
              if (Z / k > .997)
                  break;
              k = Z
          }
          for (var z = 0; z < y; z++)
              g[z].est.rgba = T[z];
          d(P, l, T)
      }
      return {
          abuf: _.buffer,
          inds: P,
          plte: g
      }
  }
  function d(J, c, F) {
      for (var n = 0; n < J.length; n++)
          c[n] = F[J[n]]
  }
  function Q(J, c, F) {
      A(J, c, F);
      var n = ac(J, c, F);
      return n
  }
  function A(J, c, F) {
      var n = F.length >>> 2
        , Y = new Uint32Array(n * 4)
        , _ = new Uint32Array(n);
      for (var l = 0; l < J.length; l += 4) {
          var p = c[l >>> 2]
            , o = p * 4;
          _[p]++;
          Y[o] += J[l];
          Y[o + 1] += J[l + 1];
          Y[o + 2] += J[l + 2];
          Y[o + 3] += J[l + 3]
      }
      for (var l = 0; l < F.length; l++)
          F[l] = Math.round(Y[l] / _[l >>> 2])
  }
  function ac(J, c, F) {
      var n = 0
        , Y = F.length >>> 2
        , _ = [];
      for (var l = 0; l < Y; l++) {
          var p = l * 4
            , o = F[p]
            , g = F[p + 1]
            , y = F[p + 2]
            , T = F[p + 3]
            , L = 0
            , z = 1e9;
          for (var C = 0; C < Y; C++) {
              if (l == C)
                  continue;
              var P = C * 4
                , x = o - F[P]
                , I = g - F[P + 1]
                , v = y - F[P + 2]
                , B = T - F[P + 3]
                , U = x * x + I * I + v * v + B * B;
              if (U < z) {
                  z = U;
                  L = C
              }
          }
          _[l] = Math.sqrt(z) * .5;
          _[l] = _[l] * _[l]
      }
      for (var l = 0; l < J.length; l += 4) {
          var o = J[l]
            , g = J[l + 1]
            , y = J[l + 2]
            , T = J[l + 3]
            , L = c[l >>> 2]
            , p = L * 4
            , x = o - F[p]
            , I = g - F[p + 1]
            , v = y - F[p + 2]
            , B = T - F[p + 3]
            , z = x * x + I * I + v * v + B * B;
          if (z > _[L])
              for (var C = 0; C < Y; C++) {
                  p = C * 4;
                  x = o - F[p];
                  I = g - F[p + 1];
                  v = y - F[p + 2];
                  B = T - F[p + 3];
                  var U = x * x + I * I + v * v + B * B;
                  if (U < z) {
                      z = U;
                      L = C;
                      if (z < _[C])
                          break
                  }
              }
          c[l >>> 2] = L;
          n += z
      }
      return n / (J.length >>> 2)
  }
  function q(J, c, F) {
      if (F == null)
          F = 1e-4;
      var n = new Uint32Array(J.buffer)
        , Y = {
          i0: 0,
          i1: J.length,
          bst: null,
          est: null,
          tdst: 0,
          left: null,
          right: null
      };
      Y.bst = D(J, Y.i0, Y.i1);
      Y.est = u(Y.bst);
      var _ = [Y];
      while (_.length < c) {
          var l = 0
            , p = 0;
          for (var o = 0; o < _.length; o++)
              if (_[o].est.L > l) {
                  l = _[o].est.L;
                  p = o
              }
          if (l < F)
              break;
          var g = _[p]
            , y = M(J, n, g.i0, g.i1, g.est.e, g.est.eMq255)
            , T = g.i0 >= y || g.i1 <= y;
          if (T) {
              g.est.L = 0;
              continue
          }
          var L = {
              i0: g.i0,
              i1: y,
              bst: null,
              est: null,
              tdst: 0,
              left: null,
              right: null
          };
          L.bst = D(J, L.i0, L.i1);
          L.est = u(L.bst);
          var z = {
              i0: y,
              i1: g.i1,
              bst: null,
              est: null,
              tdst: 0,
              left: null,
              right: null
          };
          z.bst = {
              R: [],
              m: [],
              N: g.bst.N - L.bst.N
          };
          for (var o = 0; o < 16; o++)
              z.bst.R[o] = g.bst.R[o] - L.bst.R[o];
          for (var o = 0; o < 4; o++)
              z.bst.m[o] = g.bst.m[o] - L.bst.m[o];
          z.est = u(z.bst);
          g.left = L;
          g.right = z;
          _[p] = L;
          _.push(z)
      }
      _.sort(function(C, P) {
          return P.bst.N - C.bst.N
      });
      for (var o = 0; o < _.length; o++)
          _[o].ind = o;
      return [Y, _]
  }
  function s(J, c, F, n, Y) {
      if (J.left == null) {
          J.tdst = V(J.est.q, c, F, n, Y);
          return J
      }
      var _ = a(J.est, c, F, n, Y)
        , l = J.left
        , p = J.right;
      if (_ > 0) {
          l = J.right;
          p = J.left
      }
      var o = s(l, c, F, n, Y);
      if (o.tdst <= _ * _)
          return o;
      var g = s(p, c, F, n, Y);
      return g.tdst < o.tdst ? g : o
  }
  function a(J, c, F, n, Y) {
      var _ = J.e;
      return _[0] * c + _[1] * F + _[2] * n + _[3] * Y - J.eMq
  }
  function V(J, c, F, n, Y) {
      var _ = c - J[0]
        , l = F - J[1]
        , p = n - J[2]
        , o = Y - J[3];
      return _ * _ + l * l + p * p + o * o
  }
  function M(J, c, F, n, Y, _) {
      n -= 4;
      var l = 0;
      while (F < n) {
          while (b(J, F, Y) <= _)
              F += 4;
          while (b(J, n, Y) > _)
              n -= 4;
          if (F >= n)
              break;
          var p = c[F >> 2];
          c[F >> 2] = c[n >> 2];
          c[n >> 2] = p;
          F += 4;
          n -= 4
      }
      while (b(J, F, Y) > _)
          F -= 4;
      return F + 4
  }
  function b(J, c, F) {
      return J[c] * F[0] + J[c + 1] * F[1] + J[c + 2] * F[2] + J[c + 3] * F[3]
  }
  function D(J, c, F) {
      var n = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        , Y = [0, 0, 0, 0]
        , G = F - c >> 2;
      for (var _ = c; _ < F; _ += 4) {
          var l = J[_] * (1 / 255)
            , p = J[_ + 1] * (1 / 255)
            , g = J[_ + 2] * (1 / 255)
            , y = J[_ + 3] * (1 / 255);
          Y[0] += l;
          Y[1] += p;
          Y[2] += g;
          Y[3] += y;
          n[0] += l * l;
          n[1] += l * p;
          n[2] += l * g;
          n[3] += l * y;
          n[5] += p * p;
          n[6] += p * g;
          n[7] += p * y;
          n[10] += g * g;
          n[11] += g * y;
          n[15] += y * y
      }
      n[4] = n[1];
      n[8] = n[2];
      n[9] = n[6];
      n[12] = n[3];
      n[13] = n[7];
      n[14] = n[11];
      return {
          R: n,
          m: Y,
          N: G
      }
  }
  function u(D) {
      var J = D.R
        , c = D.m
        , G = D.N
        , F = c[0]
        , n = c[1]
        , Y = c[2]
        , _ = c[3]
        , l = G == 0 ? 0 : 1 / G
        , p = [J[0] - F * F * l, J[1] - F * n * l, J[2] - F * Y * l, J[3] - F * _ * l, J[4] - n * F * l, J[5] - n * n * l, J[6] - n * Y * l, J[7] - n * _ * l, J[8] - Y * F * l, J[9] - Y * n * l, J[10] - Y * Y * l, J[11] - Y * _ * l, J[12] - _ * F * l, J[13] - _ * n * l, J[14] - _ * Y * l, J[15] - _ * _ * l]
        , g = p
        , y = E
        , T = [Math.random(), Math.random(), Math.random(), Math.random()]
        , L = 0
        , z = 0;
      if (G != 0)
          for (var C = 0; C < 16; C++) {
              T = y.multVec(g, T);
              z = Math.sqrt(y.dot(T, T));
              T = y.sml(1 / z, T);
              if (C != 0 && Math.abs(z - L) < 1e-9)
                  break;
              L = z
          }
      var P = [F * l, n * l, Y * l, _ * l]
        , x = y.dot(y.sml(255, P), T);
      return {
          Cov: p,
          q: P,
          e: T,
          L: L,
          eMq255: x,
          eMq: y.dot(T, P),
          rgba: (Math.round(255 * P[3]) << 24 | Math.round(255 * P[2]) << 16 | Math.round(255 * P[1]) << 8 | Math.round(255 * P[0]) << 0) >>> 0
      }
  }
  var E = {
      multVec: function(J, c) {
          return [J[0] * c[0] + J[1] * c[1] + J[2] * c[2] + J[3] * c[3], J[4] * c[0] + J[5] * c[1] + J[6] * c[2] + J[7] * c[3], J[8] * c[0] + J[9] * c[1] + J[10] * c[2] + J[11] * c[3], J[12] * c[0] + J[13] * c[1] + J[14] * c[2] + J[15] * c[3]]
      },
      dot: function(J, c) {
          return J[0] * c[0] + J[1] * c[1] + J[2] * c[2] + J[3] * c[3]
      },
      sml: function(J, c) {
          return [J * c[0], J * c[1], J * c[2], J * c[3]]
      }
  };
  function m(J) {
      var c = 0
        , Y = 0;
      for (var F = 0; F < J.length; F++)
          c += J[F].byteLength;
      var n = new Uint8Array(c);
      for (var F = 0; F < J.length; F++) {
          var _ = new Uint8Array(J[F])
            , l = _.length;
          for (var p = 0; p < l; p += 4) {
              var o = _[p]
                , g = _[p + 1]
                , y = _[p + 2]
                , T = _[p + 3];
              if (T == 0)
                  o = g = y = 0;
              n[Y + p] = o;
              n[Y + p + 1] = g;
              n[Y + p + 2] = y;
              n[Y + p + 3] = T
          }
          Y += l
      }
      return n.buffer
  }
  UPNG.encode = af;
  UPNG.encodeLL = a8;
  UPNG.encode.compress = aa;
  UPNG.encode.dither = an;
  UPNG.quantize = X;
  UPNG.quantize.findNearest = ac;
  UPNG.quantize.getKDtree = q;
  UPNG.quantize.getNearest = s
}());

export { UPNG };