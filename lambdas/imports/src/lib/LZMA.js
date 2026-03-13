/* eslint-disable no-empty */
/* eslint-disable no-constant-condition */
/* eslint-disable no-redeclare */
/* eslint-disable @typescript-eslint/no-empty-function */

var LZMA = LZMA || {};
(function(v) {
    var h = function() {
        this.t = 0
    };
    h.prototype = {
        A: function(q) {
            if (!this.X || this.t != q) {
                this.X = new Uint8Array(q)
            }
            this.t = q;
            this.B = 0;
            this._ = 0
        },
        flush: function() {
            var q = this.B - this._;
            if (q != 0) {
                var t = this.X
                  , x = new Uint8Array(t.buffer,t.byteOffset,Math.min(t.length, this.b.length - this.a));
                this.b.set(x, this.a);
                this.a += x.length;
                if (this.B >= this.t) {
                    this.B = 0
                }
                this._ = this.B
            }
        },
        c: function() {
            this.flush();
            this.b = null
        },
        P: function(q) {
            this.c();
            this.b = q;
            this.a = 0
        },
        q: function(q) {
            if (!q) {
                this._ = 0;
                this.B = 0
            }
        },
        o: function(q, t) {
            var x = this.B - q - 1
              , b = this.t;
            if (x < 0) {
                x += b
            }
            while (t--) {
                if (x >= b) {
                    x = 0
                }
                this.X[this.B++] = this.X[x++];
                if (this.B >= b) {
                    this.flush()
                }
            }
        },
        C: function(q) {
            this.X[this.B++] = q;
            if (this.B >= this.t)
                this.flush()
        },
        z: function(q) {
            var t = this.B - q - 1;
            if (t < 0)
                t += this.t;
            return this.X[t]
        }
    };
    function u() {}
    u.prototype = {
        P: function(q) {
            this.b = q;
            this.a = 0
        },
        c: function() {
            this.b = null
        },
        q: function() {
            var q = 5;
            this.v = 0;
            this.N = -1;
            while (q--) {
                this.v = this.v << 8 | this.b[this.a++]
            }
        },
        j: function(q) {
            var t = 0, x = q, b;
            while (x--) {
                this.N >>>= 1;
                b = this.v - this.N >>> 31;
                this.v -= this.N & b - 1;
                t = t << 1 | 1 - b;
                if ((this.N & 4278190080) == 0) {
                    this.v = this.v << 8 | this.b[this.a++];
                    this.N <<= 8
                }
            }
            return t
        },
        G: function(q, t) {
            var x = q[t]
              , b = (this.N >>> 11) * x;
            if ((this.v ^ 2147483648) < (b ^ 2147483648)) {
                this.N = b;
                q[t] += 2048 - x >>> 5;
                if ((this.N & 4278190080) == 0) {
                    this.v = this.v << 8 | this.b[this.a++];
                    this.N <<= 8
                }
                return 0
            }
            this.N -= b;
            this.v -= b;
            q[t] -= x >>> 5;
            if ((this.N & 4278190080) == 0) {
                this.v = this.v << 8 | this.b[this.a++];
                this.N <<= 8
            }
            return 1
        }
    };
    function f(q, t) {
        while (t--)
            q[t] = 1024
    }
    var r = function(q) {
        this.g = [];
        this.K = q
    };
    r.prototype = {
        q: function() {
            f(this.g, 1 << this.K)
        },
        T: function(q) {
            var t = 1
              , x = this.K;
            while (x--) {
                t = t << 1 | q.G(this.g, t)
            }
            return t - (1 << this.K)
        },
        Z: function(q) {
            var t = 1, x = 0, b = 0, a;
            for (; b < this.K; ++b) {
                a = q.G(this.g, t);
                t = t << 1 | a;
                x |= a << b
            }
            return x
        }
    };
    function e(q, t, x, b) {
        var a = 1, m = 0, p = 0, l;
        for (; p < b; ++p) {
            l = x.G(q, t + a);
            a = a << 1 | l;
            m |= l << p
        }
        return m
    }
    function d() {
        this.M = [];
        this.d = [];
        this.h = [];
        this.u = new r(8);
        this.R = 0
    }
    d.prototype = {
        A: function(q) {
            for (; this.R < q; ++this.R) {
                this.d[this.R] = new r(3);
                this.h[this.R] = new r(3)
            }
        },
        q: function() {
            var q = this.R;
            f(this.M, 2);
            while (q--) {
                this.d[q].q();
                this.h[q].q()
            }
            this.u.q()
        },
        T: function(q, t) {
            if (q.G(this.M, 0) == 0) {
                return this.d[t].T(q)
            }
            if (q.G(this.M, 1) == 0) {
                return 8 + this.h[t].T(q)
            }
            return 16 + this.u.T(q)
        }
    };
    function k() {
        this.w = []
    }
    k.prototype = {
        q: function() {
            f(this.w, 768)
        },
        Y: function(q) {
            var t = 1;
            do {
                t = t << 1 | q.G(this.w, t)
            } while (t < 256);
            return t & 255
        },
        k: function(q, t) {
            var x = 1, b, a;
            do {
                b = t >> 7 & 1;
                t <<= 1;
                a = q.G(this.w, (1 + b << 8) + x);
                x = x << 1 | a;
                if (b != a) {
                    while (x < 256) {
                        x = x << 1 | q.G(this.w, x)
                    }
                    break
                }
            } while (x < 256);
            return x & 255
        }
    };
    function s() {}
    s.prototype = {
        A: function(q, t) {
            var x;
            if (this.D && this.Q == t && this.L == q) {
                return
            }
            this.L = q;
            this.a2 = (1 << q) - 1;
            this.Q = t;
            this.D = [];
            x = 1 << this.Q + this.L;
            while (x--) {
                this.D[x] = new k
            }
        },
        q: function() {
            var q = 1 << this.Q + this.L;
            while (q--)
                this.D[q].q()
        },
        p: function(q, t) {
            return this.D[((q & this.a2) << this.Q) + ((t & 255) >>> 8 - this.Q)]
        }
    };
    function i() {
        this.F = new h;
        this.m = new u;
        this.i = [];
        this.J = [];
        this.V = [];
        this.r = [];
        this.W = [];
        this.O = [];
        this.e = [];
        this.U = [];
        this.f = new r(4);
        this.S = new d;
        this.l = new d;
        this.s = new s;
        this.H = -1;
        this.I = -1;
        this.e[0] = new r(6);
        this.e[1] = new r(6);
        this.e[2] = new r(6);
        this.e[3] = new r(6)
    }
    i.prototype = {
        n: function(q) {
            if (this.H != q) {
                this.H = q;
                this.I = Math.max(this.H, 1);
                this.F.A(Math.max(this.I, 4096))
            }
            return !0
        },
        $: function(q, t, x) {
            var b = 1 << x;
            this.s.A(t, q);
            this.S.A(b);
            this.l.A(b);
            this.a0 = b - 1;
            return !0
        },
        a3: function(q) {
            this.$(q.lc, q.lp, q.pb);
            this.n(q.dsz)
        },
        q: function() {
            var q = 4;
            this.F.q(!1);
            f(this.i, 192);
            f(this.O, 192);
            f(this.J, 12);
            f(this.V, 12);
            f(this.r, 12);
            f(this.W, 12);
            f(this.U, 114);
            this.s.q();
            while (q--) {
                this.e[q].q()
            }
            this.S.q();
            this.l.q();
            this.f.q();
            this.m.q()
        },
        a1: function(q, t, x) {
            var b = 0, a = 0, m = 0, p = 0, l = 0, n = 0, A = 0, c, g, o, y, j, w;
            this.m.P(q);
            this.F.P(t);
            this.q();
            while (x < 0 || n < x) {
                c = n & this.a0;
                if (this.m.G(this.i, (b << 4) + c) == 0) {
                    g = this.s.p(n++, A);
                    if (b >= 7) {
                        A = g.k(this.m, this.F.z(a))
                    } else {
                        A = g.Y(this.m)
                    }
                    this.F.C(A);
                    b = b < 4 ? 0 : b - (b < 10 ? 3 : 6)
                } else {
                    if (this.m.G(this.J, b) == 1) {
                        o = 0;
                        if (this.m.G(this.V, b) == 0) {
                            if (this.m.G(this.O, (b << 4) + c) == 0) {
                                b = b < 7 ? 9 : 11;
                                o = 1
                            }
                        } else {
                            if (this.m.G(this.r, b) == 0) {
                                y = m
                            } else {
                                if (this.m.G(this.W, b) == 0) {
                                    y = p
                                } else {
                                    y = l;
                                    l = p
                                }
                                p = m
                            }
                            m = a;
                            a = y
                        }
                        if (o == 0) {
                            o = 2 + this.l.T(this.m, c);
                            b = b < 7 ? 8 : 11
                        }
                    } else {
                        l = p;
                        p = m;
                        m = a;
                        o = 2 + this.S.T(this.m, c);
                        b = b < 7 ? 7 : 10;
                        j = this.e[o <= 5 ? o - 2 : 3].T(this.m);
                        if (j >= 4) {
                            w = (j >> 1) - 1;
                            a = (2 | j & 1) << w;
                            if (j < 14) {
                                a += e(this.U, a - j - 1, this.m, w)
                            } else {
                                a += this.m.j(w - 4) << 4;
                                a += this.f.Z(this.m);
                                if (a < 0) {
                                    if (a == -1) {
                                        break
                                    }
                                    return !1
                                }
                            }
                        } else {
                            a = j
                        }
                    }
                    if (a >= n || a >= this.I) {
                        return !1
                    }
                    this.F.o(a, o);
                    n += o;
                    A = this.F.z(0)
                }
            }
            this.F.flush();
            this.F.c();
            this.m.c();
            return !0
        }
    };
    var z = v.Decoder = i;
    z.prototype.setProperties = z.prototype.a3;
    z.prototype.decodeBody = z.prototype.a1
}(LZMA));

export { LZMA };