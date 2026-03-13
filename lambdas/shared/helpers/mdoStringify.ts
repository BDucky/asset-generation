export function replacer(this: any, key: any, value: any) {
  const originalObject = this[key];
  if (originalObject instanceof Map) {
    return {
      dataType: 'Map',
      value: Array.from([...originalObject]),
    };
  }
  return value;
}

export function reviver(key: any, value: any) {
  if (typeof value === 'object' && value !== null) {
    if (value.dataType === 'Map') {
      return new Map(value.value);
    }
  }
  return value;
}

export function mdoReviver(data: string) {
  return JSON.parse(data, reviver);
}
