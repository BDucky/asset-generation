/* eslint-disable no-undef */
/* eslint-disable no-self-assign */
/* eslint-disable no-empty */
/* eslint-disable no-constant-condition */
/* eslint-disable no-redeclare */
/* eslint-disable @typescript-eslint/no-empty-function */
const UDOC = {};
UDOC.B = function() {
    var p = new Uint8Array(4)
      , a = p.buffer
      , V = new Int16Array(a)
      , R = new Uint16Array(a)
      , d = new Int32Array(a)
      , k = new Uint32Array(a)
      , J = new Float32Array(a);
    return {
        readShort: function(n, W) {
            p[0] = n[W];
            p[1] = n[W + 1];
            return V[0]
        },
        readUshort: function(n, W) {
            p[0] = n[W];
            p[1] = n[W + 1];
            return R[0]
        },
        readInt: function(n, W) {
            p[0] = n[W];
            p[1] = n[W + 1];
            p[2] = n[W + 2];
            p[3] = n[W + 3];
            return d[0]
        },
        readUint: function(n, W) {
            p[0] = n[W];
            p[1] = n[W + 1];
            p[2] = n[W + 2];
            p[3] = n[W + 3];
            return k[0]
        },
        readUintBE: function(n, W) {
            p[3] = n[W];
            p[2] = n[W + 1];
            p[1] = n[W + 2];
            p[0] = n[W + 3];
            return k[0]
        },
        readFloat: function(n, W) {
            p[0] = n[W];
            p[1] = n[W + 1];
            p[2] = n[W + 2];
            p[3] = n[W + 3];
            return J[0]
        },
        readASCII: function(n, W, m) {
            var L = "";
            for (var f = 0; f < m; f++)
                L += String.fromCharCode(n[W + f]);
            return L
        }
    }
}();
UDOC.G = {
    concat: function(p, a) {
        for (var V = 0; V < a.cmds.length; V++)
            p.cmds.push(a.cmds[V]);
        for (var V = 0; V < a.crds.length; V++)
            p.crds.push(a.crds[V])
    },
    getBB: function(p) {
        var a = 1e99
          , V = 1e99
          , R = -a
          , d = -V;
        for (var k = 0; k < p.length; k += 2) {
            var J = p[k]
              , n = p[k + 1];
            if (J < a)
                a = J;
            if (J > R)
                R = J;
            if (n < V)
                V = n;
            if (n > d)
                d = n
        }
        return [a, V, R, d]
    },
    rectToPath: function(p) {
        return {
            cmds: ["M", "L", "L", "L", "Z"],
            crds: [p[0], p[1], p[2], p[1], p[2], p[3], p[0], p[3]]
        }
    },
    insideBox: function(p, a) {
        return a[0] <= p[0] && a[1] <= p[1] && p[2] <= a[2] && p[3] <= a[3]
    },
    isBox: function(p, a) {
        var V = function(o, z) {
            for (var $ = 0; $ < 8; $ += 2) {
                var Q = !0;
                for (var H = 0; H < 8; H++)
                    if (Math.abs(z[H] - o[H + $ & 7]) >= 2) {
                        Q = !1;
                        break
                    }
                if (Q)
                    return !0
            }
            return !1
        }
          , k = !1;
        if (p.cmds.length > 10)
            return !1;
        var R = p.cmds.join("")
          , d = p.crds;
        if (R == "MLLLZ" && d.length == 8 || (R == "MLLLLZ" || R == "MLLLL") && d.length == 10) {
            if (d.length == 10)
                d = d.slice(0, 8);
            if (a == null) {
                a = [d[0], d[1], d[0], d[1]];
                for (var J = 0; J < d.length; J += 2) {
                    var n = d[J]
                      , m = d[J + 1];
                    if (n < a[0])
                        a[0] = n;
                    if (m < a[1])
                        a[1] = m;
                    if (a[2] < n)
                        a[2] = n;
                    if (a[3] < m)
                        a[3] = m
                }
            }
            var L = a[0]
              , S = a[1]
              , f = a[2]
              , q = a[3];
            if (!k)
                k = V(d, [L, S, f, S, f, q, L, q]);
            if (!k)
                k = V(d, [L, q, f, q, f, S, L, S])
        }
        return k
    },
    boxArea: function(p) {
        var a = p[2] - p[0]
          , V = p[3] - p[1];
        return a * V
    },
    newPath: function(p) {
        p.pth = {
            cmds: [],
            crds: []
        }
    },
    moveTo: function(p, a, V) {
        var R = UDOC.M.multPoint(p.ctm, [a, V])
          , d = p.pth
          , k = d.cmds.length;
        if (k != 0 && d.cmds[k - 1] == "M") {
            d.cmds.pop();
            d.crds.pop();
            d.crds.pop()
        }
        p.pth.cmds.push("M");
        p.pth.crds.push(R[0], R[1]);
        p.cpos = R
    },
    lineTo: function(p, a, V) {
        var R = UDOC.M.multPoint(p.ctm, [a, V]);
        if (p.cpos[0] == R[0] && p.cpos[1] == R[1])
            return;
        p.pth.cmds.push("L");
        p.pth.crds.push(R[0], R[1]);
        p.cpos = R
    },
    curveTo: function(p, a, V, R, d, k, J) {
        var n;
        if (p.pth.cmds.length == 0)
            UDOC.G.moveTo(p, 0, 0);
        n = UDOC.M.multPoint(p.ctm, [a, V]);
        a = n[0];
        V = n[1];
        n = UDOC.M.multPoint(p.ctm, [R, d]);
        R = n[0];
        d = n[1];
        n = UDOC.M.multPoint(p.ctm, [k, J]);
        k = n[0];
        J = n[1];
        p.cpos = n;
        p.pth.cmds.push("C");
        p.pth.crds.push(a, V, R, d, k, J)
    },
    quadCurveTo: function(p, a, V, R, d) {
        var k;
        if (p.pth.cmds.length == 0)
            UDOC.G.moveTo(p, 0, 0);
        k = UDOC.M.multPoint(p.ctm, [a, V]);
        a = k[0];
        V = k[1];
        k = UDOC.M.multPoint(p.ctm, [R, d]);
        R = k[0];
        d = k[1];
        p.cpos = k;
        p.pth.cmds.push("Q");
        p.pth.crds.push(a, V, R, d)
    },
    closePath: function(p) {
        p.pth.cmds.push("Z")
    },
    arc: function(p, a, V, R, d, k, J) {
        if (J)
            while (k > d)
                k -= 2 * Math.PI;
        else
            while (k < d)
                k += 2 * Math.PI;
        var n = (k - d) / 4
          , W = Math.cos(n / 2)
          , m = -Math.sin(n / 2)
          , L = (4 - W) / 3
          , S = m == 0 ? m : (1 - W) * (3 - W) / (3 * m)
          , f = L
          , q = -S
          , o = W
          , E = -m
          , z = [W, m]
          , Q = [L, S]
          , H = [f, q]
          , K = [o, E]
          , h = {
            cmds: [p.pth.cmds.length == 0 ? "M" : "L"],
            crds: [W, m]
        }
          , r = [1, 0, 0, 1, 0, 0];
        for (var i = 0; i < 4; i++) {
            Q = UDOC.M.multPoint(r, Q);
            H = UDOC.M.multPoint(r, H);
            K = UDOC.M.multPoint(r, K);
            h.crds.push(Q[0], Q[1], H[0], H[1], K[0], K[1]);
            h.cmds.push("C");
            if (i == 0)
                UDOC.M.rotate(r, -n)
        }
        var N = [R, 0, 0, R, a, V];
        UDOC.M.rotate(r, -d + n / 2);
        UDOC.M.concat(r, N);
        UDOC.M.multArray(r, h.crds);
        UDOC.M.multArray(p.ctm, h.crds);
        UDOC.G.concat(p.pth, h);
        var V = h.crds.pop();
        a = h.crds.pop();
        p.cpos = [a, V]
    },
    drawRect: function(p, a, V, R, d) {
        UDOC.G.moveTo(p, a, V);
        UDOC.G.lineTo(p, a + R, V);
        UDOC.G.lineTo(p, a + R, V + d);
        UDOC.G.lineTo(p, a, V + d);
        UDOC.G.closePath(p)
    },
    toPoly: function(p) {
        if (p.cmds[0] != "M" || p.cmds[p.cmds.length - 1] != "Z")
            return null;
        for (var a = 1; a < p.cmds.length - 1; a++)
            if (p.cmds[a] != "L")
                return null;
        var V = []
          , R = p.crds.length;
        if (p.crds[0] == p.crds[R - 2] && p.crds[1] == p.crds[R - 1])
            R -= 2;
        for (var a = 0; a < R; a += 2)
            V.push([p.crds[a], p.crds[a + 1]]);
        if (UDOC.G.polyArea(p.crds) < 0)
            V.reverse();
        return V
    },
    fromPoly: function(p) {
        var a = {
            cmds: [],
            crds: []
        };
        for (var V = 0; V < p.length; V++) {
            a.crds.push(p[V][0], p[V][1]);
            a.cmds.push(V == 0 ? "M" : "L")
        }
        a.cmds.push("Z");
        return a
    },
    polyArea: function(p) {
        if (p.length < 6)
            return 0;
        var a = p.length - 2
          , V = (p[0] - p[a]) * (p[a + 1] + p[1]);
        for (var R = 0; R < a; R += 2)
            V += (p[R + 2] - p[R]) * (p[R + 1] + p[R + 3]);
        return -V * .5
    },
    polyClip: function(p, a) {
        var V, R, d, k, J = function(f) {
            return (R[0] - V[0]) * (f[1] - V[1]) > (R[1] - V[1]) * (f[0] - V[0])
        }, n = function() {
            var f = [V[0] - R[0], V[1] - R[1]]
              , q = [d[0] - k[0], d[1] - k[1]]
              , o = V[0] * R[1] - V[1] * R[0]
              , E = d[0] * k[1] - d[1] * k[0]
              , z = 1 / (f[0] * q[1] - f[1] * q[0]);
            return [(o * q[0] - E * f[0]) * z, (o * q[1] - E * f[1]) * z]
        }, W = p, m, L;
        V = a[a.length - 1];
        for (L in a) {
            var R = a[L]
              , S = W;
            W = [];
            d = S[S.length - 1];
            for (m in S) {
                var k = S[m];
                if (J(k)) {
                    if (!J(d)) {
                        W.push(n())
                    }
                    W.push(k)
                } else if (J(d)) {
                    W.push(n())
                }
                d = k
            }
            V = R
        }
        return W
    }
};
UDOC.M = {
    getScale: function(p) {
        return Math.sqrt(Math.abs(p[0] * p[3] - p[1] * p[2]))
    },
    translate: function(p, a, V) {
        UDOC.M.concat(p, [1, 0, 0, 1, a, V])
    },
    rotate: function(p, a) {
        UDOC.M.concat(p, [Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a), 0, 0])
    },
    scale: function(p, a, V) {
        UDOC.M.concat(p, [a, 0, 0, V, 0, 0])
    },
    concat: function(p, a) {
        var V = p[0]
          , R = p[1]
          , d = p[2]
          , k = p[3]
          , J = p[4]
          , n = p[5];
        p[0] = V * a[0] + R * a[2];
        p[1] = V * a[1] + R * a[3];
        p[2] = d * a[0] + k * a[2];
        p[3] = d * a[1] + k * a[3];
        p[4] = J * a[0] + n * a[2] + a[4];
        p[5] = J * a[1] + n * a[3] + a[5]
    },
    invert: function(p) {
        var a = p[0]
          , V = p[1]
          , R = p[2]
          , d = p[3]
          , k = p[4]
          , J = p[5]
          , n = a * d - V * R;
        p[0] = d / n;
        p[1] = -V / n;
        p[2] = -R / n;
        p[3] = a / n;
        p[4] = (R * J - d * k) / n;
        p[5] = (V * k - a * J) / n
    },
    multPoint: function(p, a) {
        var V = a[0]
          , R = a[1];
        return [V * p[0] + R * p[2] + p[4], V * p[1] + R * p[3] + p[5]]
    },
    multArray: function(p, a) {
        for (var V = 0; V < a.length; V += 2) {
            var R = a[V]
              , d = a[V + 1];
            a[V] = R * p[0] + d * p[2] + p[4];
            a[V + 1] = R * p[1] + d * p[3] + p[5]
        }
    }
};
UDOC.C = {
    srgbGamma: function(p) {
        return p < .0031308 ? 12.92 * p : 1.055 * Math.pow(p, 1 / 2.4) - .055
    },
    cmykToRgb: function(p) {
        var a = p[0]
          , R = p[1]
          , d = p[2]
          , k = p[3]
          , J = 255 + a * (-4.387332384609988 * a + 54.48615194189176 * R + 18.82290502165302 * d + 212.25662451639585 * k + -285.2331026137004) + R * (1.7149763477362134 * R - 5.6096736904047315 * d + -17.873870861415444 * k - 5.497006427196366) + d * (-2.5217340131683033 * d - 21.248923337353073 * k + 17.5119270841813) + k * (-21.86122147463605 * k - 189.48180835922747)
          , n = 255 + a * (8.841041422036149 * a + 60.118027045597366 * R + 6.871425592049007 * d + 31.159100130055922 * k + -79.2970844816548) + R * (-15.310361306967817 * R + 17.575251261109482 * d + 131.35250912493976 * k - 190.9453302588951) + d * (4.444339102852739 * d + 9.8632861493405 * k - 24.86741582555878) + k * (-20.737325471181034 * k - 187.80453709719578)
          , W = 255 + a * (.8842522430003296 * a + 8.078677503112928 * R + 30.89978309703729 * d - .23883238689178934 * k + -14.183576799673286) + R * (10.49593273432072 * R + 63.02378494754052 * d + 50.606957656360734 * k - 112.23884253719248) + d * (.03296041114873217 * d + 115.60384449646641 * k + -193.58209356861505) + k * (-22.33816807309886 * k - 180.12613974708367);
        return [Math.max(0, Math.min(1, J / 255)), Math.max(0, Math.min(1, n / 255)), Math.max(0, Math.min(1, W / 255))]
    },
    labToRgb: function(p) {
        var a = 903.3
          , V = .008856
          , R = p[0]
          , k = p[1]
          , J = p[2]
          , n = (R + 16) / 116
          , W = n * n * n
          , m = n - J / 200
          , S = m * m * m
          , f = k / 500 + n
          , q = f * f * f
          , o = S > V ? S : (116 * m - 16) / a
          , E = W > V ? W : (116 * n - 16) / a
          , z = q > V ? q : (116 * f - 16) / a
          , $ = z * 96.72
          , Q = E * 100
          , H = o * 81.427
          , K = [$ / 100, Q / 100, H / 100]
          , h = [3.1338561, -1.6168667, -.4906146, -.9787684, 1.9161415, .033454, .0719453, -.2289914, 1.4052427]
          , r = [h[0] * K[0] + h[1] * K[1] + h[2] * K[2], h[3] * K[0] + h[4] * K[1] + h[5] * K[2], h[6] * K[0] + h[7] * K[1] + h[8] * K[2]];
        for (var A = 0; A < 3; A++)
            r[A] = Math.max(0, Math.min(1, UDOC.C.srgbGamma(r[A])));
        return r
    }
};
UDOC.getState = function(p) {
    return {
        font: UDOC.getFont(),
        dd: {
            flat: 1
        },
        ca: 1,
        colr: [0, 0, 0],
        space: "/DeviceGray",
        CA: 1,
        COLR: [0, 0, 0],
        sspace: "/DeviceGray",
        bmode: "/Normal",
        SA: !1,
        OPM: 0,
        AIS: !1,
        OP: !1,
        op: !1,
        SMask: "/None",
        lwidth: 1,
        lcap: 0,
        ljoin: 0,
        mlimit: 10,
        SM: .1,
        doff: 0,
        dash: [],
        ctm: [1, 0, 0, 1, 0, 0],
        cpos: [0, 0],
        pth: {
            cmds: [],
            crds: []
        },
        cpth: p ? UDOC.G.rectToPath(p) : null,
        cpstack: []
    }
}
;
UDOC.getFont = function() {
    return {
        Tc: 0,
        Tw: 0,
        Th: 100,
        Tl: 0,
        Tf: "Helvetica-Bold",
        Tfs: 1,
        Tmode: 0,
        Trise: 0,
        Tk: 0,
        Tal: 0,
        Tun: 0,
        Tm: [1, 0, 0, 1, 0, 0],
        Tlm: [1, 0, 0, 1, 0, 0],
        Trm: [1, 0, 0, 1, 0, 0]
    }
}
;

export { UDOC };