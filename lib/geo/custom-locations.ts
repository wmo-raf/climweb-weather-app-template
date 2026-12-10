import fs from 'fs';
import path from 'path';
const TrieSearch = require('trie-search');

export type Place = { name: string; latitude: number; longitude: number; elevation: number|null; admin1: string|null; admin2: string|null; feature: string|null; geonameId?: string; location_id?: string; aliases?: string[]; names?: Record<string,string>; admin3?: string; admin4?: string; source?: string };
export type LocationConfig = { mode: 'geonames'|'merge'|'replace'; sources: string[] };
export const REQUIRED_LOCATION_FIELDS = ['location_id', 'name', 'latitude', 'longitude'] as const;

// CSV supports quoted cells, escaped quotes, UTF-8 and embedded newlines.
export function parseCsv(input: string, requiredFields: readonly string[] = []): Record<string,string>[] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  for (let i=0; i<input.length; i++) {
    const c=input[i];
    if (c === '"') { if (quoted && input[i+1] === '"') { cell+='"'; i++; } else quoted=!quoted; }
    else if (!quoted && (c===',' || c==='\n' || c==='\r')) {
      row.push(cell); cell=''; if(c!==',') { if(c==='\r' && input[i+1]==='\n') i++; if(row.some(v=>v.trim())) rows.push(row); row=[]; }
    } else cell+=c;
  }
  if(quoted) throw new Error('Unclosed CSV quote'); row.push(cell); if(row.some(v=>v.trim())) rows.push(row);
  const headers=rows.shift()?.map(v=>v.trim().replace(/^\uFEFF/,'')); if(!headers || headers.some(h=>!h) || new Set(headers).size!==headers.length) throw new Error('Invalid CSV header');
  const missing=requiredFields.filter(field=>!headers.includes(field));
  if(missing.length) throw new Error(`Missing required CSV columns: ${missing.join(', ')}`);
  return rows.map((r,i)=>{if(r.length!==headers.length) throw new Error(`CSV row ${i+2}: wrong number of columns`); return Object.fromEntries(headers.map((h,j)=>[h,r[j].trim()]));});
}

export function loadCustomPlaces(root: string, config: LocationConfig, bbox?: number[]): Place[] {
  if(config.mode==='geonames') return [];
  const seen=new Set<string>(); const correctionTargets=new Set<string>(); const result: Place[]=[];
  for(const source of config.sources) {
    const base=path.resolve(root,'data/geo/custom'), file=path.resolve(root,source);
    if(!file.startsWith(base+path.sep)) throw new Error(`Custom location source must be under data/geo/custom: ${source}`);
    const raw=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
    let rows: unknown;
    try { rows=source.endsWith('.csv')?parseCsv(raw, REQUIRED_LOCATION_FIELDS):JSON.parse(raw); }
    catch(error) { throw new Error(`${source}: ${(error as Error).message}`); }
    if(!Array.isArray(rows)) throw new Error(`${source}: expected an array`);
    for(const [i,r] of rows.entries()) {
      const fail=(reason:string)=>{throw new Error(`${source} record ${i+1}: ${reason}`);};
      if(!r || typeof r!=='object' || Array.isArray(r)) fail('invalid record');
      const missing=REQUIRED_LOCATION_FIELDS.filter(field=>!Object.hasOwn(r,field)||r[field]===null||r[field]===undefined||(typeof r[field]==='string'&&!r[field].trim()));
      if(missing.length) fail(`missing required fields: ${missing.join(', ')}`);
      const str=(v:unknown)=>typeof v==='string'?v.trim():'';
      const num=(v:unknown)=> (typeof v==='number'||(typeof v==='string'&&v.trim()))?Number(v):NaN;
      const id=str(r.location_id), name=str(r.name), latitude=num(r.latitude), longitude=num(r.longitude);
      if(!id||!name) fail('location_id and name must be non-empty strings');
      if(seen.has(id)) fail(`duplicate location_id: ${id}`); seen.add(id);
      if(!Number.isFinite(latitude)||Math.abs(latitude)>90) fail('latitude must be a number between -90 and 90');
      if(!Number.isFinite(longitude)||Math.abs(longitude)>180) fail('longitude must be a number between -180 and 180');
      const target=str(r.geonameId)||str(r.geoname_id);
      if(target && correctionTargets.has(target)) fail(`duplicate GeoNames correction target: ${target}`);
      if(target) correctionTargets.add(target);
      if(bbox && (longitude<bbox[0]||latitude<bbox[1]||longitude>bbox[2]||latitude>bbox[3])) fail('outside configured bbox');
      const elevation=r.elevation==null||r.elevation===''?null:num(r.elevation); if(elevation!==null&&!Number.isFinite(elevation)) fail('invalid elevation');
      const aliases=(Array.isArray(r.aliases)?r.aliases:str(r.aliases).split('|')).map(str).filter(Boolean);
      const names:Record<string,string>={}; for(const [k,v] of Object.entries(r.names??{})) if(str(v)) names[k]=str(v);
      for(const k of ['en','am','om','ti','so','sw']) if(str(r['name_'+k])) names[k]=str(r['name_'+k]);
      result.push({location_id:id, name,latitude,longitude,elevation,admin1:str(r.admin1)||null,admin2:str(r.admin2)||null,feature:str(r.feature)||null, ...(str(r.geonameId)||str(r.geoname_id)?{geonameId:str(r.geonameId)||str(r.geoname_id)}:{}),aliases,names,admin3:str(r.admin3),admin4:str(r.admin4),source:str(r.source)||source});
    }
  }
  if(config.mode==='replace'&&!result.length) throw new Error('Replacement dataset cannot be empty');
  return result;
}

// Explicit GeoNames IDs are required for corrections; never merge by name alone.
export function mergePlaces(base: Place[], custom: Place[]): Place[] {
  const result=[...base]; const targets=new Map(base.flatMap((p,i)=>p.geonameId?[[p.geonameId,i] as const]:[])); const corrected=new Set<string>();
  for(const p of custom) {
    if(p.geonameId) { const i=targets.get(p.geonameId); if(i===undefined||corrected.has(p.geonameId)) throw new Error(`Unknown or repeated correction target ${p.geonameId}`); corrected.add(p.geonameId); const old=result[i]; result[i]={...old,...p,aliases:[...new Set([old.name,...(old.aliases??[]),...(p.aliases??[])])],names:{...old.names,...p.names}}; }
    else result.push(p);
  }
  return result;
}

export function writeLocationAssets(places: Place[], outputDir: string): number {
  if(!places.length) throw new Error('Location dataset cannot be empty');
  const dataset=places.map((p,id)=>({id,title:p.name,region:p.admin2||p.admin1||null}));
  const trie=new TrieSearch('title',{idFieldOrFunction:'id'});
  for(const item of dataset) {
    trie.add(item); const p=places[item.id];
    for(const alias of new Set([...(p.aliases??[]),...Object.values(p.names??{})])) if(alias && alias!==p.name) trie.map(alias,item);
  }
  const files={'geonames.json':JSON.stringify(places,null,2),'dataset.json':JSON.stringify(dataset),'trie.json':JSON.stringify(trie.root)};
  fs.mkdirSync(outputDir,{recursive:true});
  for(const [name,data] of Object.entries(files)) fs.writeFileSync(path.join(outputDir,name),data,'utf8');
  console.error(`Wrote ${places.length} places and search index to ${outputDir}`); return places.length;
}
