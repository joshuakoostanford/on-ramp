const plain = (value: unknown): value is Record<string,unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

// Old notebooks predate some studio slices. Fill missing fields without replacing a
// user's array (including an intentionally empty cohort, workshop list, or allocation).
export function withDefaults<T>(base:T, saved:unknown):T {
  if(saved===undefined)return base
  if(Array.isArray(base))return (Array.isArray(saved)?saved:base) as T
  if(!plain(base))return (base===null || typeof saved===typeof base?saved:base) as T
  if(!plain(saved))return base
  const result:Record<string,unknown>={...base}
  for(const [key,value] of Object.entries(saved)){
    if(key==='__proto__'||key==='prototype'||key==='constructor')continue
    result[key]=Object.hasOwn(base,key)?withDefaults(base[key],value):value
  }
  return result as T
}
