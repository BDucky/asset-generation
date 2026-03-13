class Effect {
  toHexColor(c: number[] | string = []): string {
    if (typeof c === 'string') {
      return c;
    }
    const [r = 0, g = 0, b = 0] = c;
    return `#${this.toHex(r)}${this.toHex(g)}${this.toHex(b)}`
  }

  toHex(n: string | number): string {
    return parseInt(String(n), 10).toString(16).padStart(2, '0');
  }

  getFillColor(node: any): string | null {
    try {
      const solidColorData = node.get('solidColor');
      const clr = solidColorData.data['Clr '];
      return this.toHexColor([
        Math.round(clr['Rd  ']),
        Math.round(clr['Grn ']),
        Math.round(clr['Bl  '])
      ]);
    } catch (e) {
      return null;
    }
  }

  getStroke (node: any) {
    const effect = node.get('objectEffects');
    const result: {
      stroke: string | null;
      strokeWidth: string | null;
      paintFirst: string | null;
      opacity: number;
      blendMode: string | null;
    } = {
      stroke: null,
      strokeWidth: null,
      paintFirst: null,
      opacity: 0,
      blendMode: null
    };
    try {
      const { 'FrFX': data } = effect.data;
      if (data.enab === true) { // stroke enabled
        const clr = data['Clr '];
        const style = data.Styl.value;
        const size = data['Sz  '].value;
        const blendMode = data['Md  '].value;
        const opacity = data['Opct'].value / 100;
        result.stroke = this.toHexColor([
          Math.round(clr['Rd  ']),
          Math.round(clr['Grn ']),
          Math.round(clr['Bl  '])
        ])
        result.strokeWidth = size;
        result.opacity = opacity;
        result.blendMode = blendMode;
        if (style === 'OutF') { //outside
          result.paintFirst = 'stroke';
        } else if (style === 'CtrF') { //center // typeOfStroke === 'CtrF'
          result.paintFirst = 'fill';
        } else { //inside, now fabricjs only support fill and stroke.
          result.paintFirst = 'fill';
        }
      }
      return result;
    } catch (e) {
      return result;
    }
  }

  getInnerShadow(node: any) {
      const effect = node.get('objectEffects');
      const result: {
        color: string | null;
        blur: string | null;
        opacity: number;
        blendMode: string | null;
        angle: number;
        noise: number;
        offsetX: number | null;
        offsetY: number | null;
      } = { 
        color: null,
        blur: null,
        opacity: 0,
        blendMode: null,
        angle: 0,
        noise: 0,
        offsetX: null,
        offsetY: null
      };
      try {
        const { 'IrSh': data } = effect.data;
        if (data && data.enab === true) { // InnerShadow enabled
          const clr = data['Clr '];
          const blur = data['blur'].value;
          const angle = data['lagl'].value;
          const blendMode = data['Md  '].value;
          const noise = data['Nose'].value;
          const distance = data['Dstn'].value;
          const opacity = data['Opct'].value / 100;
          result.color = this.toHexColor([
            Math.round(clr['Rd  ']),
            Math.round(clr['Grn ']),
            Math.round(clr['Bl  '])
          ])
          result.blur = blur;
          result.opacity = opacity;
          result.blendMode = blendMode;
          result.angle = angle;
          result.noise = noise;
          result.offsetX = -distance;
          result.offsetY = distance;
          return {
            globalCompositeOperation: 'destination-atop',
            value: result
          }
        }
        return null;
      } catch (e) {
        return null;
      }
  }

  getDropShadow(node: any) {
    const effect = node.get('objectEffects');
    const result: {
      color: string | null;
      blur: string | null;
      opacity: number;
      blendMode: string | null;
      angle: number;
      noise: number;
      offsetX: number | null;
      offsetY: number | null;
      affectStroke: boolean;
    } = {
      color: null,
      blur: null,
      opacity: 0,
      blendMode: null,
      angle: 0,
      noise: 0,
      offsetX: null,
      offsetY: null,
      affectStroke:true
    };
    try {
      const { 'DrSh': data } = effect.data;
      if (data && data.enab === true) { // DropShadow enabled
        const clr = data['Clr '];
        const blur = data['blur'].value;
        const angle = data['lagl'].value;
        const blendMode = data['Md  '].value;
        const noise = data['Nose'].value;
        const distance = data['Dstn'].value;
        const opacity = data['Opct'].value / 100;
        result.color = this.toHexColor([
          Math.round(clr['Rd  ']),
          Math.round(clr['Grn ']),
          Math.round(clr['Bl  '])
        ])
        result.color = `rgba(0,0,0,0.5)`;
        result.blur = blur;
        result.opacity = opacity;
        result.blendMode = blendMode;
        result.angle = angle;
        result.noise = noise;
        result.offsetX = -distance;
        result.offsetY = distance;
        return result;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  getInnerGlow(node: any) {
    const effect = node.get('objectEffects');
    const result: {
      color: string | null;
      blur: string | null;
      opacity: number;
      blendMode: string | null;
      noise: number;
    } = {
      color: null,
      blur: null,
      opacity: 0,
      blendMode: null,
      noise: 0
    };
    try {
      const { 'IrGl': data } = effect.data;
      if (data && data.enab === true) { // InnerGlow enabled
        const clr = data['Clr '];
        const blur = data['blur'].value;
        const blendMode = data['Md  '].value;
        const noise = data['Nose'].value;
        const opacity = data['Opct'].value / 100;
        result.color = this.toHexColor([
          Math.round(clr['Rd  ']),
          Math.round(clr['Grn ']),
          Math.round(clr['Bl  '])
        ])
        result.blur = blur;
        result.opacity = opacity;
        result.blendMode = blendMode;
        result.noise = noise;
        return result;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  getOuterGlow (node: any) {
    const effect = node.get('objectEffects');
    const result: {
      color: string | null;
      blur: string | null;
      opacity: number;
      blendMode: string | null;
      noise: number;
    } = {
      color: null,
      blur: null,
      opacity: 0,
      blendMode: null,
      noise: 0
    };
    try {
      const { 'OrGl': data } = effect.data;
      if (data && data.enab === true) {
        const clr = data['Clr '];
        const blur = data['blur'].value;
        const blendMode = data['Md  '].value;
        const noise = data['Nose'].value;
        const opacity = data['Opct'].value / 100;
        result.color = this.toHexColor([
          Math.round(clr['Rd  ']),
          Math.round(clr['Grn ']),
          Math.round(clr['Bl  '])
        ])
        result.blur = blur;
        result.opacity = opacity;
        result.blendMode = blendMode;
        result.noise = noise;
        return result;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  getGradientOverlay(node: any) {
    const effect = node.get('objectEffects');
    const result: {
      colorStops: {
        color: string;
        offset: string;
      }[];
      coords: { x1: number; x2: number; y1: number; y2: number; r1:number; r2: number; },
      opacity: number;
      blendMode: string | null;
      angle: number;
      type: string;
      scale: number;
      reverse: boolean;
      dither: boolean;
      alignWithLayer: boolean;
      trns: string | null;
      hrzn: string | null;
      vrtc: string | null;
    } = {
      colorStops: [],
      coords: { x1: 0, x2: 0, y1: 0, y2: 0, r1:0,r2:0 },
      opacity: 0,
      blendMode: null,
      angle: 0,
      type: '',
      scale: 0,
      reverse: false,
      dither: false,
      alignWithLayer: false,
      trns: null,
      hrzn: null,
      vrtc: null
    };

    try {
      const { 'GrFl': data } = effect.data;
      const height = node.layer.height;
      const width = node.layer.width;
      if (data && data.enab === true) {
        const clrs = data.Grad['Clrs'];
        const trns = data.Grad['Trns'];
        const blendMode = data['Md  '].value;
        const opacity = data['Opct'].value / 100;
        const angle = data['Angl'].value;
        // const angle = Math.atan2(radius, height) + Math.PI / 2;
        const type = data['Type'].value;
        const reverse = data['Rvrs'];
        const dither = data['Dthr'];
        const alignWithLayer = data['Algn'];
        const scale = data['Scl '].value;
        const hrzn = data['Ofst']["Hrzn"].value;
        const vrtc = data['Ofst']["Vrtc"].value;
        for (let index = 0; index < clrs.length; index++) {
          const clr = clrs[index]['Clr '];
          const lctn = clrs[index]['Lctn'];
          const hexClr = this.toHexColor([
            Math.round(clr['Rd  ']),
            Math.round(clr['Grn ']),
            Math.round(clr['Bl  '])
          ])
          result.colorStops.push({
            color: hexClr,
            offset: lctn > 0 ? `${(lctn / 4096)}` : '0',
          });
        }
        if (type === 'Lnr '){
          result.type = 'linear';
        } else if (type === 'Rdl '){
          result.coords.r1 = 50;
          result.coords.r2 = 50;
          result.type = 'radial';
        } else {
          return null;
        }
        result.opacity = opacity;
        result.blendMode = blendMode;
        result.angle = angle;
        result.reverse = reverse;
        result.dither = dither;
        result.alignWithLayer = alignWithLayer;
        result.trns = trns;
        result.scale = scale;
        result.hrzn = hrzn;
        result.vrtc = vrtc;
        result.coords.x1 = 0
        result.coords.y1 = 0
        result.coords.x2 = width + (hrzn* -1)
        result.coords.y2 = height  + (vrtc * -1)
        return result;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  getColorOverlay(node: any) {
    const effect = node.get('objectEffects');
    try {
      const { 'SoFi': data } = effect.data;
      if (data && data.enab === true) {
        const clr = data['Clr '];
        const blendMode = data['Md  '].value;
        const opacity = data['Opct'].value / 100;
        return {
          color: this.toHexColor([
            Math.round(clr['Rd  ']),
            Math.round(clr['Grn ']),
            Math.round(clr['Bl  '])
          ]),
          opacity,
          blendMode
        };
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  getPatternOverlay(node: any) {
    const effect = node.get('objectEffects');
    try {
      const { 'patternFill': data } = effect.data;
      if (data && data.enab === true) {
        console.log(effect.file)
        const fs = require('fs');
        fs.writeFileSync("ahihi.txt",effect.file.data)
        return {
          opacity: data['Opct'].value / 100,
          blendMode: data['Md  '].value,
          scale: data['Scl '].value,
          pattern: data['Ptrn'],
          linkWithLayer: data['Algn'],
          hrzn: data['phase']['Hrzn'],
          vrtc: data['phase']['Vrtc'],
          data
        };
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  getSatin(node: any) {
      const effect = node.get('objectEffects');
      try {
        const { 'ChFX': data } = effect.data;
        if (data && data.enab === true) { // DropShadow enabled
          const clr = data['Clr '];
          return {
            color: this.toHexColor([
              Math.round(clr['Rd  ']),
              Math.round(clr['Grn ']),
              Math.round(clr['Bl  '])
            ]),
            blur: data['blur'].value,
            opacity: data['Opct'].value / 100,
            blendMode: data['Md  '].value,
            angle: data['lagl'].value,
            antiAliased: data['AntA'],
            invert: data['Invr'],
            distance: data['Dstn'].value,
            MpgS: data['MpgS'],
          };
        }
        return null;
      } catch (e) {
        return null;
      }
  }

  getBevelAndEmboss(node: any) {
    const effect = node.get('objectEffects');
    //const result = { color: null, blur: null, opacity: 0, blendMode: null, angle: 0, antiAliased: false, invert: true, distance: 0, MpgS: null };
    try {
      const { 'ebbl': data } = effect.data;
      if (data && data.enab === true) { // DropShadow enabled
        // const clr = data['Clr '];
        // const blur = data['blur'].value;
        // const angle = data['lagl'].value;
        // const blendMode = data['Md  '].value;
        // const distance = data['Dstn'].value;
        // const opacity = data['Opct'].value / 100;
        // const antiAliased = data['AntA'];
        // const invert = data['Invr'];
        // const MpgS = data['MpgS'];
        // result.color = toHexColor([
        //     Math.round(clr['Rd  ']),
        //     Math.round(clr['Grn ']),
        //     Math.round(clr['Bl  '])
        // ])
        // result.blur = blur;
        // result.opacity = opacity;
        // result.blendMode = blendMode;
        // result.angle = angle;
        // result.antiAliased = antiAliased;
        // result.invert = invert;
        // result.distance = distance;
        // result.MpgS = MpgS;
        return data;
      }
      return null;
    } catch (e) {
        return null;
    }
  }
}

export default new Effect();