import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {loadCustomPlaces, mergePlaces, writeLocationAssets, parseCsv} from './custom-locations';
const TrieSearch=require('trie-search');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'locations-test-'));
const dir=path.join(root,'data/geo/custom'); fs.mkdirSync(dir,{recursive:true});
const source='data/geo/custom/locations.csv';
fs.writeFileSync(path.join(root,source),'location_id,geoname_id,name,latitude,longitude,admin1,aliases,name_am\ncustom1,123,Addis Ababa,9,38,Addis Ababa,Finfinnee,\u12a0\u12f2\u1235 \u12a0\u1260\u1263\ncustom2,,Addis Ababa,10,39,Other,,\n');
const config={mode:'merge' as const,sources:[source]};
const custom=loadCustomPlaces(root,config,[33,3,48,15]);
const base=[{geonameId:'123',name:'Addis Abeba',latitude:9,longitude:38,elevation:null,admin1:null,admin2:null,feature:null}];
const result=mergePlaces(base,custom); assert.equal(result.length,2); assert.equal(result[0].name,'Addis Ababa');
const out=path.join(root,'output'); writeLocationAssets(result,out);
const trie=new TrieSearch('title'); trie.root=JSON.parse(fs.readFileSync(path.join(out,'trie.json'),'utf8'));
assert.equal(trie.search('Finfinnee')[0].id,0); assert.equal(trie.search('\u12a0\u12f2\u1235')[0].id,0); assert.equal(trie.search('Addis Ababa').length,2); assert.equal(trie.search('Abeba')[0].id,0);
assert.equal(loadCustomPlaces(root,{mode:'replace',sources:[source]}).length,2); assert.throws(()=>loadCustomPlaces(root,{mode:'replace',sources:[]})); assert.throws(()=>loadCustomPlaces(root,config,[0,0,1,1])); assert.throws(()=>mergePlaces([],custom)); assert.equal(parseCsv('a,b\n"one,two","three""four"')[0].a,'one,two');
console.log('Custom location tests passed');
// Required headers must be checked even in a header-only CSV.
const invalidSource='data/geo/custom/invalid.csv';
const invalidConfig={mode:'merge' as const,sources:[invalidSource]};
const invalidFile=path.join(root,invalidSource);
for(const field of ['location_id','name','latitude','longitude']) {
  const header=['location_id','name','latitude','longitude'].filter(x=>x!==field).join(',');
  fs.writeFileSync(invalidFile,header+'\n');
  assert.throws(()=>loadCustomPlaces(root,invalidConfig),new RegExp(`Missing required CSV columns: ${field}`));
}
for(const [row,message] of [
  [',Place,9,38','location_id'], ['id,,9,38','name'], ['id,Place,,38','latitude'], ['id,Place,9,','longitude'],
  ['id,Place,91,38','latitude'], ['id,Place,9,181','longitude'], ['id,Place,abc,38','latitude'],
  ['id,Place,9,38\nid,Other,10,39','duplicate location_id']
]) {
  fs.writeFileSync(invalidFile,'location_id,name,latitude,longitude\n'+row+'\n');
  assert.throws(()=>loadCustomPlaces(root,invalidConfig),new RegExp(message));
}
fs.writeFileSync(invalidFile,'location_id,name,latitude,longitude,geoname_id\na,Place,9,38,123\nb,Other,10,39,123\n');
assert.throws(()=>loadCustomPlaces(root,invalidConfig),/duplicate GeoNames correction target/);
fs.writeFileSync(invalidFile,'location_id,name,latitude,longitude\n');
assert.deepEqual(loadCustomPlaces(root,invalidConfig),[]);
const jsonSource='data/geo/custom/invalid.json';
fs.writeFileSync(path.join(root,jsonSource),JSON.stringify([{location_id:'id',name:'Place',latitude:9}]));
assert.throws(()=>loadCustomPlaces(root,{mode:'merge',sources:[jsonSource]}),/missing required fields: longitude/);
console.log('Required-field validation tests passed');
