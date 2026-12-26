// User-approved default for all campaign scenes. Comparison is URL-only and never stored.
export function useNewMaterials(search=''){
 return new URLSearchParams(search).get('materials')!=='old';
}
