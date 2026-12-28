// Independent, intentionally slow reference for test and local microbenchmark.
// The canonical public predicate is called separately for each facet so the
// indexed implementation is not reproduced here. Not part of runtime files.
import {ARSENAL,catalogMatches,CATALOG_DOMAINS,CATALOG_READINESS_LABELS} from '../public/the-don/arsenal.js';

const readinessKeys=Object.keys(CATALOG_READINESS_LABELS);
const domainKeys=['all',...CATALOG_DOMAINS];

export function referenceEquipment({readiness='all',query='',domain='all',modelIds=[],chapter=null}={}){
 const ids=(mode,category)=>ARSENAL.filter(item=>catalogMatches(item,mode,query,category,modelIds,chapter)).map(item=>item.id);
 return {
  ids:ids(readiness,domain),
  readinessCounts:Object.fromEntries(readinessKeys.map(key=>[key,ids(key,domain).length])),
  domainCounts:Object.fromEntries(domainKeys.map(key=>[key,ids(readiness,key).length]))
 };
}
